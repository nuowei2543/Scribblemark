import { useEffect } from "react";
import type { Copy } from "../i18n";
import type { ExternalFileConflict } from "../types";
import { Icon } from "./Icon";

interface ExternalConflictDialogProps {
  open: boolean;
  copy: Copy;
  conflict: ExternalFileConflict | null;
  busy: boolean;
  onReload: () => void;
  onKeepLocal: () => void;
  onSaveAs: () => void;
  onCloseFile: () => void;
  onDismiss: () => void;
}

export function ExternalConflictDialog({
  open,
  copy,
  conflict,
  busy,
  onReload,
  onKeepLocal,
  onSaveAs,
  onCloseFile,
  onDismiss
}: ExternalConflictDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) {
        event.preventDefault();
        onDismiss();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [busy, onDismiss, open]);

  if (!open || !conflict) return null;

  const deleted = conflict.kind === "deleted";
  return (
    <div
      className="overlay"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !busy) onDismiss();
      }}
    >
      <div
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="external-conflict-title"
        aria-describedby="external-conflict-body"
      >
        <header className="dialog-head">
          <div className="confirm-dialog__heading">
            <span className="confirm-dialog__icon">
              <Icon name="alert" size={18} />
            </span>
            <div>
              <span className="eyebrow">{copy.externallyModified}</span>
              <h2 id="external-conflict-title">
                {copy.externalConflictTitle}
              </h2>
            </div>
          </div>
          <button
            className="icon-button"
            type="button"
            title={copy.close}
            aria-label={copy.close}
            disabled={busy}
            onClick={onDismiss}
          >
            <Icon name="close" />
          </button>
        </header>

        <p className="confirm-dialog__body" id="external-conflict-body">
          {deleted
            ? copy.externalDeletedBody(conflict.name)
            : copy.externalConflictBody(conflict.name)}
        </p>

        <div className="dialog-foot external-conflict__foot">
          <p className="confirm-dialog__hint">
            {deleted
              ? copy.externalDeletedHint
              : copy.externalConflictHint}
          </p>
          <div className="dialog-foot__actions">
            {deleted ? (
              <button
                className="button button--danger"
                type="button"
                disabled={busy}
                onClick={onCloseFile}
              >
                {copy.closeFile}
              </button>
            ) : (
              <>
                <button
                  className="button"
                  type="button"
                  disabled={busy}
                  onClick={onReload}
                >
                  {copy.reloadFromDisk}
                </button>
                <button
                  className="button button--primary"
                  type="button"
                  disabled={busy}
                  onClick={onKeepLocal}
                >
                  {copy.keepMyVersion}
                </button>
              </>
            )}
            <button
              className="button"
              type="button"
              disabled={busy}
              onClick={onSaveAs}
            >
              {copy.saveAs}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
