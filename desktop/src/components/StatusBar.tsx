import type { Copy } from "../i18n";
import type { SaveState } from "../types";

interface StatusBarProps {
  copy: Copy;
  path: string;
  saveState: SaveState;
  words: number;
  lines: number;
  mode: "desktop" | "browser";
  sourceMode: boolean;
  focusMode: boolean;
  typewriterMode: boolean;
  conflict: boolean;
  onOpenConflict: () => void;
  onOpenWordCount: () => void;
}

export function StatusBar({
  copy,
  path,
  saveState,
  words,
  lines,
  mode,
  sourceMode,
  focusMode,
  typewriterMode,
  conflict,
  onOpenConflict,
  onOpenWordCount
}: StatusBarProps) {
  const saveLabel =
    saveState === "saved"
      ? copy.saved
      : saveState === "saving"
        ? copy.saving
        : saveState === "error"
          ? copy.saveError
          : copy.unsaved;

  return (
    <footer className="statusbar">
      <div className="statusbar__group">
        <span
          className={`save-indicator save-indicator--${saveState}`}
          aria-hidden="true"
        />
        {conflict ? (
          <button
            className="statusbar__conflict"
            type="button"
            onClick={onOpenConflict}
          >
            {copy.externallyModified}
          </button>
        ) : null}
        <span className="statusbar__path">{path || copy.noDocumentTitle}</span>
        <span className="statusbar__mode">
          {mode === "desktop" ? copy.modeDesktop : copy.modeBrowser}
        </span>
      </div>
      <div className="statusbar__group statusbar__group--right">
        <span>{saveLabel}</span>
        <span>
          {sourceMode ? copy.sourceMode : copy.directMode}
          {!sourceMode && focusMode ? ` · ${copy.focusMode}` : ""}
          {!sourceMode && typewriterMode
            ? ` · ${copy.typewriterMode}`
            : ""}
        </span>
        <button
          className="statusbar__button"
          type="button"
          title={copy.wordCountTitle}
          onClick={onOpenWordCount}
        >
          {copy.words(words)}
        </button>
        <button
          className="statusbar__button"
          type="button"
          title={copy.wordCountTitle}
          onClick={onOpenWordCount}
        >
          {copy.lines(lines)}
        </button>
      </div>
    </footer>
  );
}
