import { useEffect } from "react";
import type { Copy } from "../i18n";
import type { FileProperties, Language } from "../types";
import { Icon } from "./Icon";

interface FilePropertiesSheetProps {
  open: boolean;
  copy: Copy;
  language: Language;
  properties: FileProperties | null;
  loading: boolean;
  error?: string | null;
  canReveal: boolean;
  onClose: () => void;
  onReveal: () => void;
  onShowInSidebar: () => void;
  onRename: () => void;
  onMove: () => void;
  onTrash: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTimestamp(
  value: number | null,
  language: "en" | "zh"
): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

export function FilePropertiesSheet({
  open,
  copy,
  language,
  properties,
  loading,
  error,
  canReveal,
  onClose,
  onReveal,
  onShowInSidebar,
  onRename,
  onMove,
  onTrash
}: FilePropertiesSheetProps) {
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

  return (
    <div
      className="sheet-scrim"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        className="file-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="file-sheet-title"
      >
        <header className="file-sheet__head">
          <div>
            <span className="eyebrow">{copy.fileProperties}</span>
            <h2 id="file-sheet-title">
              {properties?.name ?? copy.filePropertiesTitle}
            </h2>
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

        <div className="file-sheet__body">
          {loading ? (
            <div className="file-sheet__status">
              {copy.loadingProperties}
            </div>
          ) : properties ? (
            <dl className="file-meta">
              <div>
                <dt>{copy.filePathLabel}</dt>
                <dd title={properties.relativePath}>
                  {properties.relativePath}
                </dd>
              </div>
              <div>
                <dt>{copy.fileSizeLabel}</dt>
                <dd>{formatBytes(properties.size)}</dd>
              </div>
              <div>
                <dt>{copy.fileCreatedLabel}</dt>
                <dd>
                  {formatTimestamp(
                    properties.createdAt,
                    language
                  )}
                </dd>
              </div>
              <div>
                <dt>{copy.fileModifiedLabel}</dt>
                <dd>
                  {formatTimestamp(
                    properties.modifiedAt,
                    language
                  )}
                </dd>
              </div>
              <div>
                <dt>{copy.fileEncodingLabel}</dt>
                <dd>{properties.encoding}</dd>
              </div>
              <div>
                <dt>{copy.fileLinesLabel}</dt>
                <dd>{properties.lineCount}</dd>
              </div>
              <div>
                <dt>{copy.fileAccessLabel}</dt>
                <dd>
                  {properties.readonly ? copy.readOnly : copy.writable}
                </dd>
              </div>
            </dl>
          ) : (
            <div className="file-sheet__status">
              {error ?? copy.propertiesFailed}
            </div>
          )}

          <div className="file-sheet__section">
            <span className="file-sheet__section-title">
              {copy.fileActions}
            </span>
            <button
              className="file-action"
              type="button"
              disabled={!properties || !canReveal}
              onClick={onReveal}
            >
              <Icon name="external" size={16} />
              <span>{copy.revealInFileManager}</span>
            </button>
            <button
              className="file-action"
              type="button"
              disabled={!properties}
              onClick={onShowInSidebar}
            >
              <Icon name="sidebar" size={16} />
              <span>{copy.showInSidebar}</span>
            </button>
            <button
              className="file-action"
              type="button"
              disabled={!properties || properties.readonly}
              onClick={onRename}
            >
              <Icon name="rename" size={16} />
              <span>{copy.renameFile}</span>
            </button>
            <button
              className="file-action"
              type="button"
              disabled={!properties || properties.readonly}
              onClick={onMove}
            >
              <Icon name="move" size={16} />
              <span>{copy.moveFile}</span>
            </button>
          </div>

          <div className="file-sheet__section file-sheet__section--danger">
            <span className="file-sheet__section-title">
              {copy.dangerZone}
            </span>
            <button
              className="file-action file-action--danger"
              type="button"
              disabled={!properties || properties.readonly}
              onClick={onTrash}
            >
              <Icon name="trash" size={16} />
              <span>{copy.deleteFile}</span>
            </button>
            <p>{copy.trashHint}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
