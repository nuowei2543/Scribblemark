import { useEffect, useMemo, useState } from "react";
import type { Copy } from "../i18n";
import type { WorkspaceDirectory } from "../types";
import { Icon } from "./Icon";

interface MoveFileDialogProps {
  open: boolean;
  copy: Copy;
  directories: WorkspaceDirectory[];
  currentDirectory: string;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
  onMove: (targetDirectory: string) => Promise<boolean>;
}

export function MoveFileDialog({
  open,
  copy,
  directories,
  currentDirectory,
  loading = false,
  error,
  onClose,
  onMove
}: MoveFileDialogProps) {
  const targets = useMemo(
    () =>
      directories.filter(
        directory => directory.relativePath !== currentDirectory
      ),
    [currentDirectory, directories]
  );
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelected(targets[0]?.path ?? "");
    setBusy(false);
  }, [open, targets]);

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
    if (!selected) return;
    setBusy(true);
    const moved = await onMove(selected);
    setBusy(false);
    if (moved) onClose();
  };

  return (
    <div
      className="overlay"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="new-file-dialog move-file-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="move-file-title"
      >
        <header className="dialog-head">
          <div>
            <span className="eyebrow">{copy.moveFile}</span>
            <h2 id="move-file-title">{copy.moveFileTitle}</h2>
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

        <div className="move-file-dialog__body">
          <span className="move-file-dialog__label">
            {copy.selectFolder}
          </span>
          {loading ? (
            <div className="file-sheet__status">
              {copy.loadingDirectories}
            </div>
          ) : targets.length === 0 ? (
            <p className="field-hint">{copy.noMoveTargets}</p>
          ) : (
            <div className="move-file-list" role="listbox">
              {targets.map(directory => {
                const label =
                  directory.relativePath || copy.workspaceRoot;
                return (
                  <button
                    className={`move-file-option${
                      selected === directory.path ? " is-selected" : ""
                    }`}
                    type="button"
                    role="option"
                    aria-selected={selected === directory.path}
                    key={directory.path}
                    onClick={() => setSelected(directory.path)}
                  >
                    <Icon name="folder" size={15} />
                    <span>
                      <strong>{label.split("/").at(-1)}</strong>
                      <small>{label}</small>
                    </span>
                    {selected === directory.path ? (
                      <Icon name="check" size={15} />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
          <p className="field-hint">{copy.moveFileHint}</p>
          {error ? <p className="field-error">{error}</p> : null}
        </div>

        <div className="dialog-foot">
          <button className="button" type="button" onClick={onClose}>
            {copy.cancel}
          </button>
          <button
            className="button button--primary"
            type="button"
            disabled={busy || !selected}
            onClick={() => void submit()}
          >
            {copy.moveAction}
          </button>
        </div>
      </div>
    </div>
  );
}
