import { parseOutline, renderMarkdown } from "./markdown.js";
import { Workspace, loadSampleWorkspace, persistSampleWorkspace, supportsFileSystem } from "./workspace.js";

const editor = document.querySelector("#editor");
const preview = document.querySelector("#preview");
const filesPanel = document.querySelector("#files-panel");
const outlinePanel = document.querySelector("#outline-panel");
const statusPath = document.querySelector("#status-path");
const statusSave = document.querySelector("#status-save");
const statusCount = document.querySelector("#status-count");
const commandDialog = document.querySelector("#command-dialog");
const commandList = document.querySelector("#command-list");
const commandSearch = document.querySelector("#command-search");
const settingsDialog = document.querySelector("#settings-dialog");
const customCssField = document.querySelector("#custom-css");
const fileInput = document.querySelector("#file-input");

const workspace = new Workspace();
let currentFileId = null;
let activeTab = "files";
let renderTimer = null;

function getCurrentFile() {
  return workspace.files.find(file => file.id === currentFileId) || workspace.files[0] || null;
}

function setCurrentFile(file) {
  currentFileId = file?.id || null;
  editor.value = file?.content || "";
  statusPath.textContent = file?.path || "No document";
  render();
  renderFiles();
}

function renderFiles() {
  filesPanel.innerHTML = "";
  if (!workspace.files.length) {
    filesPanel.innerHTML = `<div class="empty">No markdown files yet.</div>`;
    return;
  }

  workspace.files
    .slice()
    .sort((a, b) => a.path.localeCompare(b.path))
    .forEach(file => {
      const button = document.createElement("button");
      button.className = "file";
      button.type = "button";
      button.setAttribute("aria-current", String(file.id === currentFileId));
      button.innerHTML = `<span class="file-name"></span><span class="file-path"></span>`;
      button.querySelector(".file-name").textContent = file.name;
      button.querySelector(".file-path").textContent = file.path;
      button.addEventListener("click", () => setCurrentFile(file));
      filesPanel.append(button);
    });
}

function renderOutline() {
  outlinePanel.innerHTML = "";
  const outline = parseOutline(editor.value);
  if (!outline.length) {
    outlinePanel.innerHTML = `<div class="empty">No headings yet.</div>`;
    return;
  }

  outline.forEach(item => {
    const button = document.createElement("button");
    button.className = "outline-item";
    button.type = "button";
    button.innerHTML = `<span class="level">H${item.level}</span><span class="text"></span>`;
    button.querySelector(".text").textContent = item.text;
    button.addEventListener("click", () => {
      preview.querySelector(`#${CSS.escape(item.id)}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    outlinePanel.append(button);
  });
}

function renderPreview() {
  preview.innerHTML = renderMarkdown(editor.value);
}

function updateStatus() {
  const file = getCurrentFile();
  const words = editor.value.trim() ? editor.value.trim().split(/\s+/).length : 0;
  statusCount.textContent = `${words} words`;
  statusSave.textContent = file && file.content !== file.savedContent ? "Unsaved" : "Saved";
}

function render() {
  renderPreview();
  renderOutline();
  updateStatus();
}

function scheduleRender() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(render, 120);
}

function applyTheme() {
  const saved = localStorage.getItem("scribblemark-theme") || "dark";
  document.documentElement.dataset.theme = saved;
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("scribblemark-theme", next);
}

function applyCustomCss(css) {
  let style = document.querySelector("#app-custom-css");
  if (!style) {
    style = document.createElement("style");
    style.id = "app-custom-css";
    document.head.append(style);
  }
  style.textContent = css || "";
  localStorage.setItem("scribblemark-custom-css", css || "");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportHtml() {
  const file = getCurrentFile();
  if (!file) return;
  const filename = file.name.replace(/\.(md|markdown|txt)$/i, "") + ".html";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${file.name}</title><style>body{font-family:system-ui,sans-serif;line-height:1.7;margin:48px auto;max-width:760px;padding:0 20px;color:#111}code,pre{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}pre{background:#f4f4f4;padding:16px;border-radius:10px;overflow:auto}blockquote{border-left:3px solid #ddd;padding-left:16px;color:#555}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:8px 10px;text-align:left}</style></head><body>${preview.innerHTML}</body></html>`;
  downloadBlob(new Blob([html], { type: "text/html" }), filename);
}

function exportPdf() {
  window.print();
}

async function saveCurrent() {
  const file = getCurrentFile();
  if (!file) return;
  await workspace.save(file, editor.value);
  updateStatus();
  renderFiles();
}

async function createNewFile() {
  const name = prompt("New file name", "untitled.md");
  if (!name) return;
  try {
    const file = await workspace.createFile(name, `# ${name.replace(/\.(md|markdown|txt)$/i, "")}\n\n`);
    setCurrentFile(file);
  } catch (error) {
    alert(error.message);
  }
}

async function openFolder() {
  if (!supportsFileSystem()) {
    alert("Folder access is not supported in this browser. Use Chrome or Edge, or open individual files.");
    return;
  }
  try {
    const files = await workspace.openDirectory();
    if (!files.length) alert("No markdown files found in this folder.");
    setCurrentFile(files[0] || null);
  } catch (error) {
    if (error.name !== "AbortError") alert(error.message);
  }
}

async function openFile() {
  if (supportsFileSystem()) {
    try {
      const file = await workspace.openFile();
      setCurrentFile(file);
    } catch (error) {
      if (error.name !== "AbortError") alert(error.message);
    }
    return;
  }
  fileInput.click();
}

function readFallbackFiles() {
  Array.from(fileInput.files || []).forEach(file => {
    const reader = new FileReader();
    reader.onload = () => {
      const entry = {
        id: `file-${Math.random().toString(36).slice(2, 10)}`,
        name: file.name,
        path: file.name,
        content: String(reader.result || ""),
        savedContent: String(reader.result || ""),
        handle: null
      };
      workspace.files.push(entry);
      setCurrentFile(entry);
    };
    reader.readAsText(file);
  });
}

const commands = [
  { label: "New file", hint: "⌘N", action: createNewFile },
  { label: "Save document", hint: "⌘S", action: saveCurrent },
  { label: "Open folder", hint: "", action: openFolder },
  { label: "Open file", hint: "", action: openFile },
  { label: "Export HTML", hint: "", action: exportHtml },
  { label: "Export PDF", hint: "", action: exportPdf },
  { label: "Toggle theme", hint: "", action: toggleTheme },
  { label: "Custom CSS", hint: "", action: () => settingsDialog.showModal() }
];

function renderCommands(filter = "") {
  commandList.innerHTML = "";
  const query = filter.trim().toLowerCase();
  const visible = commands.filter(command => command.label.toLowerCase().includes(query));
  if (!visible.length) {
    commandList.innerHTML = `<div class="empty">No commands found.</div>`;
    return;
  }
  visible.forEach(command => {
    const button = document.createElement("button");
    button.className = "command";
    button.type = "button";
    button.innerHTML = `<span></span><kbd></kbd>`;
    button.querySelector("span").textContent = command.label;
    button.querySelector("kbd").textContent = command.hint;
    button.addEventListener("click", () => {
      commandDialog.close();
      command.action();
    });
    commandList.append(button);
  });
}

document.querySelectorAll(".sidebar-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".sidebar-tab").forEach(item => {
      item.classList.toggle("is-on", item === tab);
      item.setAttribute("aria-selected", String(item === tab));
    });
    activeTab = tab.dataset.tab;
    filesPanel.hidden = activeTab !== "files";
    outlinePanel.hidden = activeTab !== "outline";
  });
});

document.querySelector("#open-folder").addEventListener("click", openFolder);
document.querySelector("#open-file").addEventListener("click", openFile);
document.querySelector("#new-file").addEventListener("click", createNewFile);
document.querySelector("#save").addEventListener("click", saveCurrent);
document.querySelector("#export-html").addEventListener("click", exportHtml);
document.querySelector("#export-pdf").addEventListener("click", exportPdf);
document.querySelector("#theme-toggle").addEventListener("click", toggleTheme);
document.querySelector("#settings").addEventListener("click", () => settingsDialog.showModal());
document.querySelector("#command-palette").addEventListener("click", () => {
  commandSearch.value = "";
  renderCommands();
  commandDialog.showModal();
});

document.querySelector("#save-css").addEventListener("click", () => {
  applyCustomCss(customCssField.value);
  settingsDialog.close();
});

document.querySelector("#clear-css").addEventListener("click", () => {
  customCssField.value = "";
  applyCustomCss("");
  settingsDialog.close();
});

commandSearch.addEventListener("input", () => renderCommands(commandSearch.value));

fileInput.addEventListener("change", readFallbackFiles);

editor.addEventListener("input", () => {
  const file = getCurrentFile();
  if (!file) return;
  file.content = editor.value;
  scheduleRender();
  updateStatus();
});

editor.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    saveCurrent();
  }
});

document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    commandSearch.value = "";
    renderCommands();
    commandDialog.showModal();
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "n") {
    event.preventDefault();
    createNewFile();
  }
});

applyTheme();
applyCustomCss(localStorage.getItem("scribblemark-custom-css") || "");
customCssField.value = localStorage.getItem("scribblemark-custom-css") || "";
if (!workspace.files.length) workspace.files = loadSampleWorkspace();
setCurrentFile(getCurrentFile());
