import { useEffect } from "react";
import type { Copy } from "../i18n";
import { Icon } from "./Icon";

interface ConfirmDialogProps {
  open: boolean;
  copy: Copy;
  title: string;
  body: string;
  confirmLabel: string;
  busy?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  copy,
  title,
  body,
  confirmLabel,
  busy = false,
  onClose,
  onConfirm
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [busy, onClose, open]);

  if (!open) return null;

  return (
    <div
      className="overlay"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
      >
        <header className="dialog-head">
          <div className="confirm-dialog__heading">
            <span className="confirm-dialog__icon">
              <Icon name="alert" size={18} />
            </span>
            <div>
              <span className="eyebrow">{copy.dangerZone}</span>
              <h2 id="confirm-title">{title}</h2>
            </div>
          </div>
          <button
            className="icon-button"
            type="button"
            title={copy.close}
            aria-label={copy.close}
            disabled={busy}
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </header>
        <p className="confirm-dialog__body" id="confirm-body">
          {body}
        </p>
        <div className="dialog-foot">
          <p className="confirm-dialog__hint">{copy.trashHint}</p>
          <div className="dialog-foot__actions">
            <button
              className="button"
              type="button"
              disabled={busy}
              onClick={onClose}
            >
              {copy.cancel}
            </button>
            <button
              className="button button--danger"
              type="button"
              disabled={busy}
              onClick={onConfirm}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
