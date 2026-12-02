import { useEffect, useState } from "react";
import type { Copy } from "../i18n";
import { Icon } from "./Icon";

interface NewFileDialogProps {
  open: boolean;
  copy: Copy;
  error?: string | null;
  onClose: () => void;
  onCreate: (name: string) => Promise<boolean>;
}

export function NewFileDialog({
  open,
  copy,
  error,
  onClose,
  onCreate
}: NewFileDialogProps) {
  const [name, setName] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setLocalError(null);
    setBusy(false);
    const timer = window.setTimeout(() => {
      document.querySelector<HTMLInputElement>("#new-file-name")?.focus();
    }, 20);
    return () => window.clearTimeout(timer);
  }, [open]);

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
    const created = await onCreate(name || copy.untitled);
    setBusy(false);
    if (created) onClose();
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
        aria-labelledby="new-file-title"
      >
        <header className="dialog-head">
          <div>
            <span className="eyebrow">{copy.newFile}</span>
            <h2 id="new-file-title">{copy.newFileTitle}</h2>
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
          <label htmlFor="new-file-name">{copy.newFile}</label>
          <div className="input-with-extension">
            <input
              id="new-file-name"
              value={name}
              onChange={event => setName(event.target.value)}
              placeholder={copy.newFilePlaceholder}
              spellCheck={false}
              autoComplete="off"
            />
            <span>.md</span>
          </div>
          <p className="field-hint">{copy.newFileHint}</p>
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
              {copy.create}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
