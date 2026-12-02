import { useEffect, useState } from "react";
import type { Copy } from "../i18n";
import { Icon } from "./Icon";

interface RenameFileDialogProps {
  open: boolean;
  copy: Copy;
  initialName: string;
  error?: string | null;
  onClose: () => void;
  onRename: (name: string) => Promise<boolean>;
}

export function RenameFileDialog({
  open,
  copy,
  initialName,
  error,
  onClose,
  onRename
}: RenameFileDialogProps) {
  const [name, setName] = useState(initialName);
  const [localError, setLocalError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initialName);
    setLocalError(null);
    setBusy(false);
    const timer = window.setTimeout(() => {
      const input =
        document.querySelector<HTMLInputElement>("#rename-file-name");
      input?.focus();
      input?.select();
    }, 20);
    return () => window.clearTimeout(timer);
  }, [initialName, open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  const submit = async () => {
    if (/[/\\]/.test(name.trim())) {
      setLocalError(copy.invalidName);
      return;
    }
    setBusy(true);
    setLocalError(null);
    const renamed = await onRename(name.trim());
    setBusy(false);
    if (renamed) onClose();
  };

  return (
    <div
      className="overlay"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="new-file-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rename-file-title"
      >
        <header className="dialog-head">
          <div>
            <span className="eyebrow">{copy.renameFile}</span>
            <h2 id="rename-file-title">{copy.renameFileTitle}</h2>
          </div>
          <button
            className="icon-button"
            type="button"
            title={copy.close}
            aria-label={copy.close}
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </header>

        <form
          className="new-file-dialog__form"
          onSubmit={event => {
            event.preventDefault();
            void submit();
          }}
        >
          <label htmlFor="rename-file-name">{copy.fileNameLabel}</label>
          <div className="input-with-extension">
            <input
              id="rename-file-name"
              value={name}
              onChange={event => setName(event.target.value)}
              placeholder={copy.untitled}
              spellCheck={false}
              autoComplete="off"
            />
          </div>
          <p className="field-hint">{copy.renameFileHint}</p>
          {localError || error ? (
            <p className="field-error">{localError ?? error}</p>
          ) : null}
          <div className="dialog-foot">
            <button className="button" type="button" onClick={onClose}>
              {copy.cancel}
            </button>
            <button
              className="button button--primary"
              type="submit"
              disabled={busy}
            >
              {copy.renameAction}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
