use atomicwrites::{AllowOverwrite, AtomicFile};
use serde::Serialize;
use std::{
    fs,
    fs::OpenOptions,
    io::Write,
    path::{Path, PathBuf},
    process::Command as ProcessCommand,
    sync::Mutex,
    time::UNIX_EPOCH,
};
use tauri::{AppHandle, State, WebviewWindow};
use walkdir::{DirEntry, WalkDir};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

use crate::watcher::WorkspaceWatcher;

const MARKDOWN_EXTENSIONS: [&str; 3] = ["md", "markdown", "txt"];
const SKIPPED_DIRECTORIES: [&str; 5] = [".git", ".scribblemark", "node_modules", "target", "dist"];

#[derive(Default)]
pub struct WorkspaceState {
    root: Mutex<Option<PathBuf>>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarkdownFile {
    path: String,
    name: String,
    relative_path: String,
    modified: Option<u64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceSnapshot {
    root_path: String,
    root_name: String,
    files: Vec<MarkdownFile>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileMutation {
    snapshot: WorkspaceSnapshot,
    active_path: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveWorkspaceResult {
    status: String,
    disk_content: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceDirectory {
    path: String,
    relative_path: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileProperties {
    path: String,
    name: String,
    relative_path: String,
    size: u64,
    created_at: Option<u64>,
    modified_at: Option<u64>,
    readonly: bool,
    encoding: String,
    line_count: u64,
}

fn is_markdown(path: &Path) -> bool {
    path.extension()
        .and_then(|extension| extension.to_str())
        .map(|extension| {
            MARKDOWN_EXTENSIONS
                .iter()
                .any(|candidate| candidate.eq_ignore_ascii_case(extension))
        })
        .unwrap_or(false)
}

fn should_skip(entry: &DirEntry) -> bool {
    if entry.depth() == 0 {
        return false;
    }
    let name = entry.file_name().to_string_lossy();
    if entry.file_type().is_dir() {
        name.starts_with('.')
            || SKIPPED_DIRECTORIES
                .iter()
                .any(|candidate| candidate.eq_ignore_ascii_case(&name))
    } else {
        name.starts_with('.')
    }
}

fn display_path(path: &Path) -> String {
    let display = path.to_string_lossy();
    #[cfg(target_os = "windows")]
    {
        if let Some(rest) = display.strip_prefix(r"\\?\UNC\") {
            return format!(r"\\{rest}");
        }
        if let Some(rest) = display.strip_prefix(r"\\?\") {
            return rest.to_string();
        }
    }
    display.into_owned()
}

fn relative_path(root: &Path, path: &Path) -> String {
    path.strip_prefix(root)
        .unwrap_or(path)
        .components()
        .map(|component| component.as_os_str().to_string_lossy())
        .collect::<Vec<_>>()
        .join("/")
}

fn file_entry(root: &Path, path: &Path) -> MarkdownFile {
    let modified = fs::metadata(path)
        .ok()
        .and_then(|metadata| metadata.modified().ok())
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|duration| duration.as_millis() as u64);

    MarkdownFile {
        path: display_path(path),
        name: path
            .file_name()
            .map(|name| name.to_string_lossy().into_owned())
            .unwrap_or_default(),
        relative_path: relative_path(root, path),
        modified,
    }
}

fn snapshot_for_root(root: &Path) -> Result<WorkspaceSnapshot, String> {
    let mut files = WalkDir::new(root)
        .follow_links(false)
        .into_iter()
        .filter_entry(|entry| !should_skip(entry))
        .filter_map(Result::ok)
        .filter(|entry| entry.file_type().is_file() && is_markdown(entry.path()))
        .map(|entry| file_entry(root, entry.path()))
        .collect::<Vec<_>>();

    files.sort_by_key(|file| file.relative_path.to_lowercase());

    Ok(WorkspaceSnapshot {
        root_path: display_path(root),
        root_name: root
            .file_name()
            .map(|name| name.to_string_lossy().into_owned())
            .unwrap_or_else(|| display_path(root)),
        files,
    })
}

fn set_root(state: &WorkspaceState, root: PathBuf) -> Result<(), String> {
    let mut current = state
        .root
        .lock()
        .map_err(|_| "The workspace lock is unavailable.".to_string())?;
    *current = Some(root);
    Ok(())
}

fn current_root(state: &WorkspaceState) -> Result<PathBuf, String> {
    state
        .root
        .lock()
        .map_err(|_| "The workspace lock is unavailable.".to_string())?
        .clone()
        .ok_or_else(|| "Open a workspace before accessing files.".to_string())
}

fn ensure_inside_workspace(root: &Path, path: &Path) -> Result<(), String> {
    if path.starts_with(root) {
        Ok(())
    } else {
        Err("The path is outside the active workspace.".to_string())
    }
}

fn validate_markdown_file(path: &Path) -> Result<(), String> {
    if path.is_file() && is_markdown(path) {
        Ok(())
    } else {
        Err("Only Markdown files can be opened.".to_string())
    }
}

fn canonical_existing_path(path: &Path) -> Result<PathBuf, String> {
    path.canonicalize()
        .map_err(|error| format!("Could not resolve the file path: {error}"))
}

fn write_atomic(path: &Path, contents: &str) -> Result<(), String> {
    AtomicFile::new(path, AllowOverwrite)
        .write(|file| file.write_all(contents.as_bytes()))
        .map_err(|error| format!("Could not write the file: {error}"))
}

fn timestamp_ms(time: std::time::SystemTime) -> Option<u64> {
    time.duration_since(UNIX_EPOCH)
        .ok()
        .map(|duration| duration.as_millis() as u64)
}

fn metadata_timestamp(metadata: &fs::Metadata, created: bool) -> Option<u64> {
    let time = if created {
        metadata.created().or_else(|_| metadata.modified())
    } else {
        metadata.modified()
    };
    time.ok().and_then(timestamp_ms)
}

fn normalized_file_name(name: &str) -> Result<String, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() || trimmed == "." || trimmed == ".." {
        return Err("Enter a valid file name.".to_string());
    }
    if trimmed.contains('/') || trimmed.contains('\\') {
        return Err("File names cannot contain path separators.".to_string());
    }
    if trimmed.chars().any(char::is_control) {
        return Err("invalidName".to_string());
    }
    validate_platform_file_name(trimmed)?;

    let has_markdown_extension = Path::new(trimmed)
        .extension()
        .and_then(|extension| extension.to_str())
        .map(|extension| {
            MARKDOWN_EXTENSIONS
                .iter()
                .any(|candidate| candidate.eq_ignore_ascii_case(extension))
        })
        .unwrap_or(false);

    if has_markdown_extension {
        Ok(trimmed.to_string())
    } else {
        Ok(format!("{trimmed}.md"))
    }
}

#[cfg(target_os = "windows")]
fn validate_platform_file_name(name: &str) -> Result<(), String> {
    const INVALID_CHARACTERS: [char; 9] = ['<', '>', ':', '"', '|', '?', '*', '/', '\\'];
    const RESERVED_NAMES: [&str; 22] = [
        "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8",
        "COM9", "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
    ];

    if name
        .chars()
        .any(|character| INVALID_CHARACTERS.contains(&character))
        || name.ends_with(' ')
        || name.ends_with('.')
    {
        return Err("invalidName".to_string());
    }

    let stem = name
        .split('.')
        .next()
        .unwrap_or_default()
        .trim_end_matches(' ')
        .to_ascii_uppercase();
    if RESERVED_NAMES.contains(&stem.as_str()) {
        return Err("invalidName".to_string());
    }

    Ok(())
}

#[cfg(not(target_os = "windows"))]
fn validate_platform_file_name(_name: &str) -> Result<(), String> {
    Ok(())
}

fn target_markdown_path(path: &Path) -> Result<PathBuf, String> {
    if is_markdown(path) {
        return Ok(path.to_path_buf());
    }
    if path.extension().is_none() {
        return Ok(path.with_extension("md"));
    }
    Err("onlyMarkdownFiles".to_string())
}

fn workspace_file(root: &Path, path: &Path) -> Result<PathBuf, String> {
    let file = canonical_existing_path(path)?;
    ensure_inside_workspace(root, &file)?;
    validate_markdown_file(&file)?;
    Ok(file)
}

fn validate_save_source(root: &Path, path: &Path) -> Result<(), String> {
    if path.exists() {
        workspace_file(root, path)?;
        return Ok(());
    }
    let parent = path
        .parent()
        .ok_or_else(|| "The selected file has no parent folder.".to_string())?;
    let parent = canonical_existing_path(parent)?;
    ensure_inside_workspace(root, &parent)?;
    if !is_markdown(path) {
        return Err("onlyMarkdownFiles".to_string());
    }
    Ok(())
}

#[derive(Debug, PartialEq)]
enum SaveGuard {
    Proceed,
    ExternalModified(String),
    ExternalDeleted,
}

fn guard_expected_content(
    path: &Path,
    expected_content: Option<&str>,
) -> Result<SaveGuard, String> {
    let Some(expected) = expected_content else {
        return Ok(SaveGuard::Proceed);
    };
    if !path.exists() {
        return Ok(SaveGuard::ExternalDeleted);
    }
    let disk_content = fs::read_to_string(path)
        .map_err(|error| format!("Could not read the file before saving: {error}"))?;
    if disk_content == expected {
        Ok(SaveGuard::Proceed)
    } else {
        Ok(SaveGuard::ExternalModified(disk_content))
    }
}

fn file_mutation(root: &Path, path: &Path) -> Result<FileMutation, String> {
    Ok(FileMutation {
        snapshot: snapshot_for_root(root)?,
        active_path: display_path(path),
    })
}

fn is_readonly(path: &Path) -> bool {
    let Ok(metadata) = fs::metadata(path) else {
        return false;
    };
    if metadata.permissions().readonly() {
        return true;
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        metadata.permissions().mode() & 0o222 == 0
    }
    #[cfg(not(unix))]
    {
        false
    }
}

#[tauri::command]
pub fn open_workspace(
    app: AppHandle,
    root_path: String,
    state: State<'_, WorkspaceState>,
    watcher: State<'_, WorkspaceWatcher>,
) -> Result<WorkspaceSnapshot, String> {
    let path = PathBuf::from(root_path);
    if !path.is_dir() {
        return Err("The selected workspace is not a folder.".to_string());
    }
    let root = canonical_existing_path(&path)?;
    set_root(&state, root.clone())?;
    if let Err(error) = watcher.watch(app, root.clone()) {
        eprintln!("Could not watch the workspace: {error}");
    }
    snapshot_for_root(&root)
}

#[tauri::command]
pub fn open_single_file(
    app: AppHandle,
    file_path: String,
    state: State<'_, WorkspaceState>,
    watcher: State<'_, WorkspaceWatcher>,
) -> Result<WorkspaceSnapshot, String> {
    let path = PathBuf::from(file_path);
    let file = canonical_existing_path(&path)?;
    validate_markdown_file(&file)?;
    let root = file
        .parent()
        .ok_or_else(|| "The selected file has no parent folder.".to_string())?
        .to_path_buf();
    set_root(&state, root.clone())?;
    if let Err(error) = watcher.watch(app, root.clone()) {
        eprintln!("Could not watch the workspace: {error}");
    }
    snapshot_for_root(&root)
}

#[tauri::command]
pub fn refresh_workspace(state: State<'_, WorkspaceState>) -> Result<WorkspaceSnapshot, String> {
    let root = current_root(&state)?;
    snapshot_for_root(&root)
}

#[tauri::command]
pub fn existing_paths(paths: Vec<String>) -> Vec<bool> {
    paths
        .iter()
        .map(|path| Path::new(path).exists())
        .collect()
}

#[tauri::command]
pub fn read_workspace_file(
    path: String,
    state: State<'_, WorkspaceState>,
) -> Result<String, String> {
    let root = current_root(&state)?;
    let file = canonical_existing_path(Path::new(&path))?;
    ensure_inside_workspace(&root, &file)?;
    validate_markdown_file(&file)?;
    fs::read_to_string(&file).map_err(|error| format!("Could not read the file: {error}"))
}

#[tauri::command]
pub fn save_workspace_file(
    path: String,
    content: String,
    expected_content: Option<String>,
    state: State<'_, WorkspaceState>,
) -> Result<SaveWorkspaceResult, String> {
    let root = current_root(&state)?;
    let requested = Path::new(&path);
    match guard_expected_content(requested, expected_content.as_deref())? {
        SaveGuard::ExternalDeleted => {
            return Ok(SaveWorkspaceResult {
                status: "externalDeleted".to_string(),
                disk_content: None,
            });
        }
        SaveGuard::ExternalModified(disk_content) => {
            return Ok(SaveWorkspaceResult {
                status: "externalModified".to_string(),
                disk_content: Some(disk_content),
            });
        }
        SaveGuard::Proceed => {}
    }
    let file = canonical_existing_path(Path::new(&path))?;
    ensure_inside_workspace(&root, &file)?;
    validate_markdown_file(&file)?;
    write_atomic(&file, &content)?;
    Ok(SaveWorkspaceResult {
        status: "saved".to_string(),
        disk_content: None,
    })
}

#[tauri::command]
pub fn create_workspace_file(
    name: String,
    content: String,
    state: State<'_, WorkspaceState>,
) -> Result<MarkdownFile, String> {
    let root = current_root(&state)?;
    let file_name = normalized_file_name(&name)?;
    let target = root.join(&file_name);

    let mut file = OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&target)
        .map_err(|error| format!("Could not create the file: {error}"))?;
    file.write_all(content.as_bytes())
        .map_err(|error| format!("Could not write the new file: {error}"))?;
    file.sync_all()
        .map_err(|error| format!("Could not sync the new file: {error}"))?;

    Ok(file_entry(&root, &target))
}

#[tauri::command]
pub fn save_workspace_file_as(
    app: AppHandle,
    path: String,
    target_path: String,
    content: String,
    state: State<'_, WorkspaceState>,
    watcher: State<'_, WorkspaceWatcher>,
) -> Result<FileMutation, String> {
    let root = current_root(&state)?;
    validate_save_source(&root, Path::new(&path))?;
    let target = target_markdown_path(Path::new(&target_path))?;
    let parent = target
        .parent()
        .ok_or_else(|| "The save target has no parent folder.".to_string())?;
    let parent = canonical_existing_path(parent)?;
    if !parent.is_dir() {
        return Err("The save target folder does not exist.".to_string());
    }
    if target.is_dir() {
        return Err("The save target must be a file.".to_string());
    }
    let target = parent.join(
        target
            .file_name()
            .ok_or_else(|| "Enter a valid save target.".to_string())?,
    );

    write_atomic(&target, &content)?;

    let next_root = if target.starts_with(&root) {
        root
    } else {
        parent.clone()
    };
    set_root(&state, next_root.clone())?;
    if let Err(error) = watcher.watch(app, next_root.clone()) {
        eprintln!("Could not watch the workspace: {error}");
    }

    file_mutation(&next_root, &target)
}

#[tauri::command]
pub fn move_workspace_file(
    path: String,
    target_directory: String,
    state: State<'_, WorkspaceState>,
) -> Result<FileMutation, String> {
    let root = current_root(&state)?;
    let source = workspace_file(&root, Path::new(&path))?;
    let directory = canonical_existing_path(Path::new(&target_directory))?;
    if !directory.is_dir() {
        return Err("moveTargetInvalid".to_string());
    }
    ensure_inside_workspace(&root, &directory)?;

    if source.parent() == Some(directory.as_path()) {
        return file_mutation(&root, &source);
    }

    let file_name = source
        .file_name()
        .ok_or_else(|| "The selected file has no name.".to_string())?;
    let target = directory.join(file_name);
    if target.exists() {
        return Err("fileExists".to_string());
    }

    fs::rename(&source, &target)
        .map_err(|error| format!("Could not move the file: {error}"))?;
    file_mutation(&root, &target)
}

#[tauri::command]
pub fn rename_workspace_file(
    path: String,
    name: String,
    state: State<'_, WorkspaceState>,
) -> Result<FileMutation, String> {
    let root = current_root(&state)?;
    let source = workspace_file(&root, Path::new(&path))?;
    let file_name = normalized_file_name(&name)?;
    let parent = source
        .parent()
        .ok_or_else(|| "The selected file has no parent folder.".to_string())?;
    let target = parent.join(&file_name);

    if target == source {
        return file_mutation(&root, &source);
    }
    if target.exists() {
        let existing = canonical_existing_path(&target)?;
        if existing != source {
            return Err("fileExists".to_string());
        }
    }

    fs::rename(&source, &target)
        .map_err(|error| format!("Could not rename the file: {error}"))?;
    file_mutation(&root, &target)
}

#[tauri::command]
pub fn trash_workspace_file(
    path: String,
    state: State<'_, WorkspaceState>,
) -> Result<WorkspaceSnapshot, String> {
    let root = current_root(&state)?;
    let source = workspace_file(&root, Path::new(&path))?;
    trash::delete(&source)
        .map_err(|error| format!("Could not move the file to the trash: {error}"))?;
    snapshot_for_root(&root)
}

#[tauri::command]
pub fn list_workspace_directories(
    state: State<'_, WorkspaceState>,
) -> Result<Vec<WorkspaceDirectory>, String> {
    let root = current_root(&state)?;
    let mut directories = WalkDir::new(&root)
        .follow_links(false)
        .into_iter()
        .filter_entry(|entry| !should_skip(entry))
        .filter_map(Result::ok)
        .filter(|entry| entry.file_type().is_dir())
        .map(|entry| WorkspaceDirectory {
            path: display_path(entry.path()),
            relative_path: relative_path(&root, entry.path()),
        })
        .collect::<Vec<_>>();

    directories.sort_by_key(|directory| directory.relative_path.to_lowercase());
    Ok(directories)
}

#[tauri::command]
pub fn workspace_file_properties(
    path: String,
    state: State<'_, WorkspaceState>,
) -> Result<FileProperties, String> {
    let root = current_root(&state)?;
    let file = workspace_file(&root, Path::new(&path))?;
    let metadata = fs::metadata(&file)
        .map_err(|error| format!("Could not read the file properties: {error}"))?;
    let bytes =
        fs::read(&file).map_err(|error| format!("Could not read the file: {error}"))?;
    let encoding = if bytes.starts_with(&[0xef, 0xbb, 0xbf]) {
        "UTF-8 BOM"
    } else {
        "UTF-8"
    };

    Ok(FileProperties {
        path: display_path(&file),
        name: file
            .file_name()
            .map(|name| name.to_string_lossy().into_owned())
            .unwrap_or_default(),
        relative_path: relative_path(&root, &file),
        size: metadata.len(),
        created_at: metadata_timestamp(&metadata, true),
        modified_at: metadata_timestamp(&metadata, false),
        readonly: is_readonly(&file),
        encoding: encoding.to_string(),
        line_count: bytes.iter().filter(|byte| **byte == b'\n').count() as u64
            + u64::from(!bytes.is_empty()),
    })
}

#[cfg(target_os = "macos")]
fn reveal_in_file_manager(path: &Path) -> Result<(), String> {
    ProcessCommand::new("open")
        .arg("-R")
        .arg(path)
        .spawn()
        .map(|_| ())
        .map_err(|error| format!("Could not reveal the file: {error}"))
}

#[cfg(target_os = "windows")]
fn reveal_in_file_manager(path: &Path) -> Result<(), String> {
    let mut command = ProcessCommand::new("explorer");
    command.raw_arg(format!(r#"/select,"{}""#, display_path(path)));
    command
        .spawn()
        .map(|_| ())
        .map_err(|error| format!("Could not reveal the file: {error}"))
}

#[cfg(target_os = "linux")]
fn reveal_in_file_manager(path: &Path) -> Result<(), String> {
    let parent = path
        .parent()
        .ok_or_else(|| "The selected file has no parent folder.".to_string())?;
    ProcessCommand::new("xdg-open")
        .arg(parent)
        .spawn()
        .map(|_| ())
        .map_err(|error| format!("Could not reveal the file: {error}"))
}

#[cfg(not(any(target_os = "macos", target_os = "windows", target_os = "linux")))]
fn reveal_in_file_manager(_path: &Path) -> Result<(), String> {
    Err("revealUnavailable".to_string())
}

#[tauri::command]
pub fn reveal_workspace_file(
    path: String,
    state: State<'_, WorkspaceState>,
) -> Result<(), String> {
    let root = current_root(&state)?;
    let file = workspace_file(&root, Path::new(&path))?;
    reveal_in_file_manager(&file)
}

#[tauri::command]
pub fn close_active_window(window: WebviewWindow) -> Result<(), String> {
    window
        .close()
        .map_err(|error| format!("Could not close the window: {error}"))
}

#[tauri::command]
pub fn quit_app(app: AppHandle) -> Result<(), String> {
    app.exit(0);
    Ok(())
}

#[tauri::command]
pub fn write_export_file(path: String, contents: String) -> Result<(), String> {
    let target = PathBuf::from(path);
    let extension = target
        .extension()
        .and_then(|value| value.to_str())
        .unwrap_or_default();
    if !extension.eq_ignore_ascii_case("html") && !extension.eq_ignore_ascii_case("htm") {
        return Err("HTML exports must use an .html or .htm file.".to_string());
    }
    write_atomic(&target, &contents)
}

#[tauri::command]
pub fn print_active_window(window: WebviewWindow) -> Result<(), String> {
    window
        .print()
        .map_err(|error| format!("Could not open the print dialog: {error}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_markdown_names() {
        assert_eq!(normalized_file_name("notes").unwrap(), "notes.md");
        assert_eq!(normalized_file_name("notes.MD").unwrap(), "notes.MD");
        assert_eq!(normalized_file_name("notes.markdown").unwrap(), "notes.markdown");
    }

    #[test]
    fn rejects_path_segments() {
        assert!(normalized_file_name("../notes").is_err());
        assert!(normalized_file_name("folder/notes.md").is_err());
        assert!(normalized_file_name("folder\\notes.md").is_err());
    }

    #[test]
    fn rejects_control_characters() {
        assert!(normalized_file_name("notes\u{0000}.md").is_err());
    }

    #[cfg(target_os = "windows")]
    #[test]
    fn rejects_windows_reserved_names_and_characters() {
        for name in [
            "CON",
            "con.md",
            "PRN.markdown",
            "AUX.txt",
            "NUL",
            "COM1.md",
            "LPT9",
            "notes?.md",
            "notes*.md",
            "notes.md.",
        ] {
            assert_eq!(
                normalized_file_name(name).unwrap_err(),
                "invalidName",
                "{name}"
            );
        }
        assert!(normalized_file_name("console.md").is_ok());
        assert!(normalized_file_name("COM10.md").is_ok());
    }

    #[test]
    fn recognizes_markdown_extensions() {
        assert!(is_markdown(Path::new("notes.md")));
        assert!(is_markdown(Path::new("notes.MARKDOWN")));
        assert!(is_markdown(Path::new("notes.txt")));
        assert!(!is_markdown(Path::new("notes.pdf")));
        assert!(!is_markdown(Path::new("notes")));
    }

    #[test]
    fn resolves_save_target_extension() {
        assert_eq!(
            target_markdown_path(Path::new("/tmp/notes")).unwrap(),
            PathBuf::from("/tmp/notes.md")
        );
        assert_eq!(
            target_markdown_path(Path::new("/tmp/notes.markdown")).unwrap(),
            PathBuf::from("/tmp/notes.markdown")
        );
        assert_eq!(
            target_markdown_path(Path::new("/tmp/notes.pdf")).unwrap_err(),
            "onlyMarkdownFiles"
        );
    }

    #[test]
    fn enforces_workspace_boundary() {
        let root = Path::new("/tmp/workspace");
        assert!(ensure_inside_workspace(root, Path::new("/tmp/workspace/notes/a.md")).is_ok());
        assert!(ensure_inside_workspace(root, Path::new("/tmp/workspace-other/a.md")).is_err());
    }

    #[test]
    fn allows_save_as_after_source_was_removed() {
        let root = std::env::temp_dir().join(format!(
            "scribblemark-save-as-test-{}",
            std::process::id()
        ));
        fs::create_dir_all(&root).unwrap();
        let root = root.canonicalize().unwrap();
        let missing = root.join("removed.md");

        assert!(validate_save_source(&root, &missing).is_ok());

        fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn detects_external_changes_before_save() {
        let root = std::env::temp_dir().join(format!(
            "scribblemark-save-guard-test-{}",
            std::process::id()
        ));
        fs::create_dir_all(&root).unwrap();
        let file = root.join("note.md");

        fs::write(&file, "original").unwrap();
        assert_eq!(
            guard_expected_content(&file, Some("original")).unwrap(),
            SaveGuard::Proceed
        );

        fs::write(&file, "external").unwrap();
        assert_eq!(
            guard_expected_content(&file, Some("original")).unwrap(),
            SaveGuard::ExternalModified("external".to_string())
        );

        fs::remove_file(&file).unwrap();
        assert_eq!(
            guard_expected_content(&file, Some("original")).unwrap(),
            SaveGuard::ExternalDeleted
        );
        assert_eq!(
            guard_expected_content(&file, None).unwrap(),
            SaveGuard::Proceed
        );

        fs::remove_dir_all(&root).unwrap();
    }
}
