import { create } from "zustand";
import type {
  Language,
  RecentFile,
  RecentWorkspace,
  SidebarTab,
  Theme
} from "../types";

const THEME_KEY = "scribblemark.theme";
const LANGUAGE_KEY = "scribblemark.language";
const CSS_KEY = "scribblemark.custom-css";
const SIDEBAR_TAB_KEY = "scribblemark.sidebar-tab";
const SIDEBAR_VISIBLE_KEY = "scribblemark.sidebar-visible";
const RECENT_FILES_KEY = "scribblemark.recent-files";
const RECENT_WORKSPACES_KEY = "scribblemark.recent-workspaces";
const MAX_RECENT_FILES = 20;
const MAX_RECENT_WORKSPACES = 10;

function readTheme(): Theme {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia?.("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

function readLanguage(): Language {
  const stored = localStorage.getItem(LANGUAGE_KEY);
  if (stored === "en" || stored === "zh") return stored;
  return navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en";
}

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  localStorage.setItem(THEME_KEY, theme);
}

function applyLanguage(language: Language): void {
  document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
  localStorage.setItem(LANGUAGE_KEY, language);
}

function readSidebarTab(): SidebarTab {
  const stored = localStorage.getItem(SIDEBAR_TAB_KEY);
  if (
    stored === "files" ||
    stored === "outline" ||
    stored === "documents" ||
    stored === "search"
  ) {
    return stored;
  }
  return "files";
}

function readSidebarVisible(): boolean {
  return localStorage.getItem(SIDEBAR_VISIBLE_KEY) !== "false";
}

function readRecentFiles(): RecentFile[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_FILES_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed
      .filter(
        (item): item is RecentFile =>
          typeof item?.path === "string" &&
          typeof item?.name === "string" &&
          typeof item?.relativePath === "string" &&
          typeof item?.rootName === "string" &&
          typeof item?.openedAt === "number" &&
          !seen.has(item.path) &&
          Boolean(seen.add(item.path))
      )
      .map(item => ({
        ...item,
        rootPath:
          typeof item.rootPath === "string" && item.rootPath
            ? item.rootPath
            : parentDirectory(item.path)
      }))
      .slice(0, MAX_RECENT_FILES);
  } catch {
    return [];
  }
}

function parentDirectory(path: string): string {
  const index = Math.max(
    path.lastIndexOf("/"),
    path.lastIndexOf("\\")
  );
  return index > 0 ? path.slice(0, index) : "";
}

function readRecentWorkspaces(): RecentWorkspace[] {
  try {
    const parsed = JSON.parse(
      localStorage.getItem(RECENT_WORKSPACES_KEY) ?? "[]"
    );
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed
      .filter(
        (item): item is RecentWorkspace =>
          typeof item?.path === "string" &&
          typeof item?.name === "string" &&
          typeof item?.openedAt === "number" &&
          !seen.has(item.path) &&
          Boolean(seen.add(item.path))
      )
      .slice(0, MAX_RECENT_WORKSPACES);
  } catch {
    return [];
  }
}

const initialTheme = readTheme();
const initialLanguage = readLanguage();

applyTheme(initialTheme);
applyLanguage(initialLanguage);

interface PreferencesStore {
  theme: Theme;
  language: Language;
  customCss: string;
  sidebarTab: SidebarTab;
  sidebarVisible: boolean;
  recentFiles: RecentFile[];
  recentWorkspaces: RecentWorkspace[];
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
  setCustomCss: (css: string) => void;
  setSidebarTab: (tab: SidebarTab) => void;
  toggleSidebar: () => void;
  addRecentFile: (file: RecentFile) => void;
  removeRecentFile: (path: string) => void;
  addRecentWorkspace: (workspace: RecentWorkspace) => void;
  removeRecentWorkspace: (path: string) => void;
}

export const usePreferencesStore = create<PreferencesStore>((set, get) => ({
  theme: initialTheme,
  language: initialLanguage,
  customCss: localStorage.getItem(CSS_KEY) ?? "",
  sidebarTab: readSidebarTab(),
  sidebarVisible: readSidebarVisible(),
  recentFiles: readRecentFiles(),
  recentWorkspaces: readRecentWorkspaces(),

  setTheme(theme) {
    applyTheme(theme);
    set({ theme });
  },

  toggleTheme() {
    get().setTheme(get().theme === "dark" ? "light" : "dark");
  },

  setLanguage(language) {
    applyLanguage(language);
    set({ language });
  },

  toggleLanguage() {
    get().setLanguage(get().language === "zh" ? "en" : "zh");
  },

  setCustomCss(css) {
    localStorage.setItem(CSS_KEY, css);
    set({ customCss: css });
  },

  setSidebarTab(tab) {
    localStorage.setItem(SIDEBAR_TAB_KEY, tab);
    localStorage.setItem(SIDEBAR_VISIBLE_KEY, "true");
    set({ sidebarTab: tab, sidebarVisible: true });
  },

  toggleSidebar() {
    set(state => {
      const sidebarVisible = !state.sidebarVisible;
      localStorage.setItem(SIDEBAR_VISIBLE_KEY, String(sidebarVisible));
      return { sidebarVisible };
    });
  },

  addRecentFile(file) {
    const next = [
      file,
      ...get().recentFiles.filter(item => item.path !== file.path)
    ].slice(0, MAX_RECENT_FILES);
    localStorage.setItem(RECENT_FILES_KEY, JSON.stringify(next));
    set({ recentFiles: next });
  },

  removeRecentFile(path) {
    const next = get().recentFiles.filter(file => file.path !== path);
    localStorage.setItem(RECENT_FILES_KEY, JSON.stringify(next));
    set({ recentFiles: next });
  },

  addRecentWorkspace(workspace) {
    const next = [
      workspace,
      ...get().recentWorkspaces.filter(
        item => item.path !== workspace.path
      )
    ].slice(0, MAX_RECENT_WORKSPACES);
    localStorage.setItem(
      RECENT_WORKSPACES_KEY,
      JSON.stringify(next)
    );
    set({ recentWorkspaces: next });
  },

  removeRecentWorkspace(path) {
    const next = get().recentWorkspaces.filter(
      workspace => workspace.path !== path
    );
    localStorage.setItem(
      RECENT_WORKSPACES_KEY,
      JSON.stringify(next)
    );
    set({ recentWorkspaces: next });
  }
}));
