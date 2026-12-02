import type { Copy } from "../i18n";
import { Icon } from "./Icon";

interface EmptyStateProps {
  copy: Copy;
  onOpenFolder: () => void;
  onOpenFile: () => void;
}

export function EmptyState({ copy, onOpenFolder, onOpenFile }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-state__mark" aria-hidden="true">
        <span />
      </div>
      <span className="eyebrow">{copy.localFirst}</span>
      <h1>{copy.noDocumentTitle}</h1>
      <p>{copy.noDocumentBody}</p>
      <div className="empty-state__actions">
        <button className="button button--primary" type="button" onClick={onOpenFolder}>
          <Icon name="folder" />
          {copy.openFolderAction}
        </button>
        <button className="button" type="button" onClick={onOpenFile}>
          <Icon name="file" />
          {copy.openFileAction}
        </button>
      </div>
    </div>
  );
}
