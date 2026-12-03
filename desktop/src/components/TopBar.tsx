import { useEffect, useRef, useState } from "react";
import type { Copy } from "../i18n";
import { formatShortcut } from "../lib/platform";
import type { Language, SaveState, Theme } from "../types";
import { Icon } from "./Icon";

interface TopBarProps {
  copy: Copy;
  theme: Theme;
  language: Language;
  workspaceName: string;
  activeName: string;
  saveState: SaveState;
  hasDocument: boolean;
  onToggleSidebar: () => void;
  onOpenFolder: () => void;
  onNewFile: () => void;
  onSave: () => void;
  onExportHtml: () => void;
  onExportPdf: () => void;
  onOpenCommands: () => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
  onToggleLanguage: () => void;
}

export function TopBar({
  copy,
  theme,
  language,
  workspaceName,
  activeName,
  saveState,
  hasDocument,
  onToggleSidebar,
  onOpenFolder,
  onNewFile,
  onSave,
  onExportHtml,
  onExportPdf,
  onOpenCommands,
  onOpenSettings,
  onToggleTheme,
  onToggleLanguage
}: TopBarProps) {
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!exportRef.current?.contains(event.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [exportOpen]);

  const saveLabel =
    saveState === "saved"
      ? copy.saved
      : saveState === "saving"
        ? copy.saving
        : saveState === "error"
          ? copy.saveError
          : copy.save;

  return (
    <header className="topbar">
      <div className="topbar__identity">
        <button
          className="icon-button"
          type="button"
          title={`${copy.toggleSidebar} (${formatShortcut(copy.shortcutSidebar)})`}
          aria-label={copy.toggleSidebar}
          onClick={onToggleSidebar}
        >
          <Icon name="sidebar" />
        </button>
        <span className="brand-mark" aria-hidden="true" />
        <div className="brand-copy">
          <span className="brand-name">{copy.appName}</span>
          <span className="brand-context" title={workspaceName || activeName}>
            {workspaceName || activeName || copy.localFirst}
          </span>
        </div>
      </div>

      <button
        className="command-trigger"
        type="button"
        onClick={onOpenCommands}
      >
        <Icon name="search" size={15} />
        <span>{copy.commandButton}</span>
        <kbd>{formatShortcut(copy.shortcutCommands)}</kbd>
      </button>

      <div className="topbar__actions">
        <button className="text-button" type="button" onClick={onOpenFolder}>
          <Icon name="folder" />
          <span>{copy.openFolder}</span>
        </button>
        <button className="text-button" type="button" onClick={onNewFile}>
          <Icon name="plus" />
          <span>{copy.newFile}</span>
        </button>
        <button
          className="text-button text-button--primary"
          type="button"
          onClick={onSave}
          disabled={!hasDocument || saveState === "saving"}
          data-state={saveState}
        >
          <Icon name={saveState === "saved" ? "check" : "save"} />
          <span>{saveLabel}</span>
        </button>

        <div className="export-menu" ref={exportRef}>
          <button
            className="icon-button"
            type="button"
            title={copy.export}
            aria-label={copy.export}
            aria-expanded={exportOpen}
            disabled={!hasDocument}
            onClick={() => setExportOpen(open => !open)}
          >
            <Icon name="export" />
          </button>
          {exportOpen ? (
            <div className="export-menu__panel">
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onExportHtml();
                }}
              >
                <Icon name="code" />
                <span>{copy.exportHtml}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onExportPdf();
                }}
              >
                <Icon name="printer" />
                <span>{copy.exportPdf}</span>
              </button>
            </div>
          ) : null}
        </div>

        <button
          className="icon-button"
          type="button"
          title={copy.appearance}
          aria-label={copy.appearance}
          onClick={onToggleTheme}
        >
          <Icon name={theme === "dark" ? "sun" : "moon"} />
        </button>
        <button
          className="language-button"
          type="button"
          title={copy.language}
          onClick={onToggleLanguage}
        >
          {language === "zh" ? "EN" : "中文"}
        </button>
        <button
          className="icon-button"
          type="button"
          title={copy.settings}
          aria-label={copy.settings}
          onClick={onOpenSettings}
        >
          <Icon name="settings" />
        </button>
      </div>
    </header>
  );
}
