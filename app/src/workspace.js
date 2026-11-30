const STORAGE_KEY = "scribblemark-workspace";

function createId() {
  return `file-${Math.random().toString(36).slice(2, 10)}`;
}

const sampleFiles = [
  {
    id: createId(),
    name: "welcome.md",
    path: "welcome.md",
    content: `# Welcome to Scribblemark\n\nWrite Markdown here. The preview updates as you type.\n\n## Local-first writing\n\n- Plain files you own\n- No opaque database\n- HTML and PDF export\n\n\`\`\`ts\nexport function save(doc: string) {\n  return doc.trim();\n}\n\`\`\`\n\n> The interface should disappear so the writing can stay.\n\n| Feature | Status |\n| --- | --- |\n| Markdown editing | Ready |\n| Outline | Ready |\n| HTML export | Ready |`,
    handle: null,
    savedContent: null
  },
  {
    id: createId(),
    name: "release-notes.md",
    path: "release-notes.md",
    content: `# Release notes\n\n## 0.1.0\n\n- First local writing version\n- Live Markdown preview\n- Outline navigation`,
    handle: null,
    savedContent: null
  }
];

export function supportsFileSystem() {
  return typeof window.showDirectoryPicker === "function";
}

export function loadSampleWorkspace() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed.files) && parsed.files.length) return parsed.files;
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return structuredClone(sampleFiles);
}

export function persistSampleWorkspace(files) {
  const serializable = files.map(file => ({
    id: file.id,
    name: file.name,
    path: file.path,
    content: file.content,
    savedContent: file.savedContent,
    handle: null
  }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ files: serializable }));
}

export class Workspace {
  constructor() {
    this.files = supportsFileSystem() ? [] : loadSampleWorkspace();
    this.rootHandle = null;
  }

  get isLocalSample() {
    return !this.rootHandle;
  }

  async openDirectory() {
    if (!supportsFileSystem()) throw new Error("Folder access is not supported in this browser.");
    const handle = await window.showDirectoryPicker({ mode: "readwrite" });
    this.rootHandle = handle;
    this.files = [];
    await this.readDirectory(handle, "");
    return this.files;
  }

  async readDirectory(directory, prefix) {
    for await (const entry of directory.values()) {
      if (entry.name.startsWith(".")) continue;
      if (entry.kind === "directory") {
        await this.readDirectory(entry, prefix ? `${prefix}/${entry.name}` : entry.name);
      } else if (/\.(md|markdown|txt)$/i.test(entry.name)) {
        const file = await entry.getFile();
        const content = await file.text();
        this.files.push({
          id: createId(),
          name: entry.name,
          path: prefix ? `${prefix}/${entry.name}` : entry.name,
          content,
          savedContent: content,
          handle: entry
        });
      }
    }
  }

  async openFile() {
    if (!supportsFileSystem()) throw new Error("File access is not supported in this browser.");
    const [handle] = await window.showOpenFilePicker({
      types: [{ description: "Markdown", accept: { "text/markdown": [".md", ".markdown", ".txt"] } }]
    });
    const file = await handle.getFile();
    const content = await file.text();
    const entry = {
      id: createId(),
      name: file.name,
      path: file.name,
      content,
      savedContent: content,
      handle
    };
    this.files.push(entry);
    return entry;
  }

  async createFile(name, content = "") {
    const safeName = name.trim() || "untitled.md";
    if (!/\.md$|\.markdown$|\.txt$/i.test(safeName)) safeName = `${safeName}.md`;
    if (this.files.some(file => file.path === safeName)) throw new Error("A file with this name already exists.");
    let handle = null;
    if (this.rootHandle) {
      handle = await this.rootHandle.getFileHandle(safeName, { create: true });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
    }
    const entry = {
      id: createId(),
      name: safeName,
      path: safeName,
      content,
      savedContent: content,
      handle
    };
    this.files.push(entry);
    if (this.isLocalSample) persistSampleWorkspace(this.files);
    return entry;
  }

  async save(file, content) {
    file.content = content;
    if (file.handle) {
      const writable = await file.handle.createWritable();
      await writable.write(content);
      await writable.close();
    } else {
      persistSampleWorkspace(this.files);
    }
    file.savedContent = content;
  }

  async rename(file, newName) {
    const safeName = newName.trim();
    if (!safeName || safeName === file.name) return;
    const targetPath = file.path.replace(/[^/]+$/, safeName);
    if (this.files.some(entry => entry.path === targetPath)) throw new Error("A file with this name already exists.");
    if (file.handle && this.rootHandle) {
      const newHandle = await this.rootHandle.getFileHandle(safeName, { create: true });
      const writable = await newHandle.createWritable();
      await writable.write(file.content);
      await writable.close();
      await this.rootHandle.removeEntry(file.name);
      file.handle = newHandle;
    }
    file.name = safeName;
    file.path = targetPath;
    if (this.isLocalSample) persistSampleWorkspace(this.files);
  }

  async remove(file) {
    if (file.handle && this.rootHandle) await this.rootHandle.removeEntry(file.name);
    this.files = this.files.filter(entry => entry.id !== file.id);
    if (this.isLocalSample) persistSampleWorkspace(this.files);
  }
}
