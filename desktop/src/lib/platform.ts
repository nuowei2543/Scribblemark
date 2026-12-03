const MODIFIER_LABELS: Record<string, string> = {
  "⌘": "Ctrl+",
  "⇧": "Shift+",
  "⌥": "Alt+"
};

export function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const platform = navigator.platform ?? "";
  return /mac/i.test(platform) || /macintosh/i.test(navigator.userAgent);
}

export function formatShortcut(shortcut: string): string {
  if (isMacPlatform()) return shortcut;
  return shortcut.replace(
    /[⌘⇧⌥]/g,
    modifier => MODIFIER_LABELS[modifier] ?? modifier
  );
}
