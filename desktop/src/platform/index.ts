import { isTauri } from "@tauri-apps/api/core";
import { browserAdapter } from "./browser";
import { desktopAdapter } from "./desktop";

export const platform = isTauri() ? desktopAdapter : browserAdapter;
export const isDesktop = platform.mode === "desktop";
