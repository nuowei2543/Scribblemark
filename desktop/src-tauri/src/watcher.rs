use notify::{RecommendedWatcher, RecursiveMode, Watcher};
use serde::Serialize;
use std::{
    path::{Component, Path, PathBuf},
    sync::{
        mpsc::{self, RecvTimeoutError, Sender},
        Mutex,
    },
    thread,
    time::{Duration, Instant},
};
use tauri::{AppHandle, Emitter};

const DEBOUNCE: Duration = Duration::from_millis(300);
const POLL_INTERVAL: Duration = Duration::from_millis(100);
const SKIPPED_DIRECTORIES: [&str; 5] =
    [".git", ".scribblemark", "node_modules", "target", "dist"];

#[derive(Default)]
pub struct WorkspaceWatcher {
    stop: Mutex<Option<Sender<()>>>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct WorkspaceChanged {
    root_path: String,
}

impl WorkspaceWatcher {
    pub fn watch(&self, app: AppHandle, root: PathBuf) -> Result<(), String> {
        self.stop_current();

        let (event_tx, event_rx) = mpsc::channel();
        let (stop_tx, stop_rx) = mpsc::channel::<()>();
        let mut watcher: RecommendedWatcher =
            notify::recommended_watcher(move |event| {
                let _ = event_tx.send(event);
            })
            .map_err(|error| format!("watchUnavailable: {error}"))?;
        watcher
            .watch(&root, RecursiveMode::Recursive)
            .map_err(|error| format!("watchUnavailable: {error}"))?;

        let root_path = root.to_string_lossy().into_owned();
        thread::Builder::new()
            .name("scribblemark-workspace-watcher".to_string())
            .spawn(move || {
                let mut dirty = false;
                let mut last_event = Instant::now();
                loop {
                    if stop_rx.try_recv().is_ok() {
                        break;
                    }
                    match event_rx.recv_timeout(POLL_INTERVAL) {
                        Ok(Ok(event)) => {
                            if event
                                .paths
                                .iter()
                                .any(|path| is_relevant(&root, path))
                            {
                                dirty = true;
                                last_event = Instant::now();
                            }
                        }
                        Ok(Err(_)) => {}
                        Err(RecvTimeoutError::Timeout) => {
                            if dirty && last_event.elapsed() >= DEBOUNCE {
                                let _ = app.emit(
                                    "workspace-changed",
                                    WorkspaceChanged {
                                        root_path: root_path.clone(),
                                    },
                                );
                                dirty = false;
                            }
                        }
                        Err(RecvTimeoutError::Disconnected) => break,
                    }
                }
                drop(watcher);
            })
            .map_err(|error| format!("watchUnavailable: {error}"))?;

        let mut stop = self
            .stop
            .lock()
            .map_err(|_| "The file watcher lock is unavailable.".to_string())?;
        *stop = Some(stop_tx);
        Ok(())
    }

    fn stop_current(&self) {
        if let Ok(mut stop) = self.stop.lock() {
            if let Some(previous) = stop.take() {
                let _ = previous.send(());
            }
        }
    }
}

fn is_relevant(root: &Path, path: &Path) -> bool {
    let relative = path.strip_prefix(root).unwrap_or(path);
    for component in relative.components() {
        let Component::Normal(name) = component else {
            continue;
        };
        let name = name.to_string_lossy();
        if name.starts_with('.')
            || SKIPPED_DIRECTORIES
                .iter()
                .any(|skipped| skipped.eq_ignore_ascii_case(&name))
        {
            return false;
        }
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ignores_hidden_and_build_directories() {
        let root = Path::new("/tmp/scribblemark-workspace");

        assert!(is_relevant(root, Path::new("/tmp/scribblemark-workspace/notes/a.md")));
        assert!(!is_relevant(root, Path::new("/tmp/scribblemark-workspace/.git/config")));
        assert!(!is_relevant(root, Path::new("/tmp/scribblemark-workspace/target/debug/a.md")));
        assert!(!is_relevant(root, Path::new("/tmp/scribblemark-workspace/node_modules/a.md")));
    }
}
