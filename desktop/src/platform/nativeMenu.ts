import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

export type NativeMenuKind =
  | "normal"
  | "checkbox"
  | "separator"
  | "predefined"
  | "submenu";

export interface NativeMenuSpec {
  kind: NativeMenuKind;
  id?: string;
  label?: string;
  role?: string;
  accelerator?: string;
  enabled?: boolean;
  checked?: boolean;
  children?: NativeMenuSpec[];
}

export async function configureNativeMenu(
  menus: NativeMenuSpec[]
): Promise<void> {
  if (!isTauri()) return;
  await invoke("configure_app_menu", { menus });
}

export async function listenNativeMenuCommands(
  handler: (id: string) => void
): Promise<UnlistenFn> {
  if (!isTauri()) return () => undefined;
  return listen<{ id: string }>("native-menu-command", event => {
    handler(event.payload.id);
  });
}
