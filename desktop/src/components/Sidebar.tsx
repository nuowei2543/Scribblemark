import { useEffect, useMemo, useRef, useState } from "react";
import type { Copy } from "../i18n";
import type { FileEntry, OutlineItem, SidebarTab } from "../types";
import { Icon } from "./Icon";

interface SidebarProps {
  copy: Copy;
  files: FileEntry[];
  outline: OutlineItem[];
  activePath: string | null;
  rootName: string;
  tab: SidebarTab;
  onSetTab: (tab: SidebarTab) => void;
  onSelectFile: (path: string) => void;
  onFileActions: (path: string) => void;
  onScrollToHeading: (index: number) => void;
  onOpenFolder: () => void;
  onNewFile: () => void;
}

function FileList({
  copy,
  files,
  activePath,
  onSelectFile,
  onFileActions
}: Pick<
  SidebarProps,
  "copy" | "files" | "activePath" | "onSelectFile" | "onFileActions"
>) {
  return (
    <nav className="file-list" aria-label={copy.files}>
      {files.map(file => (
        <div className="file-item-wrap" key={file.path}>
          <button
            className="file-item"
            type="button"
            aria-current={file.path === activePath}
            onClick={() => onSelectFile(file.path)}
            onContextMenu={event => {
              event.preventDefault();
              onFileActions(file.path);
            }}
            title={file.relativePath}
          >
            <Icon name="file" size={14} />
            <span className="file-item__copy">
              <span className="file-item__name">{file.name}</span>
              <span className="file-item__path">{file.relativePath}</span>
            </span>
          </button>
          <button
            className="file-item__more"
            type="button"
            title={copy.fileProperties}
            aria-label={copy.fileProperties}
            onClick={() => onFileActions(file.path)}
          >
            <Icon name="more" size={14} />
          </button>
        </div>
      ))}
    </nav>
  );
}

export function Sidebar({
  copy,
  files,
  outline,
  activePath,
  rootName,
  tab,
  onSetTab,
  onSelectFile,
  onFileActions,
  onScrollToHeading,
  onOpenFolder,
  onNewFile
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const sortedFiles = useMemo(
    () =>
      [...files].sort((left, right) =>
        left.relativePath.localeCompare(right.relativePath)
      ),
    [files]
  );
  const searchResults = useMemo(() => {
    const terms = debouncedQuery
      .trim()
      .toLocaleLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    if (terms.length === 0) return [];
    return sortedFiles
      .filter(file => {
        const haystack =
          `${file.name} ${file.relativePath}`.toLocaleLowerCase();
        return terms.every(term => haystack.includes(term));
      })
      .slice(0, 100);
  }, [debouncedQuery, sortedFiles]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (tab !== "search") return;
    const timer = window.setTimeout(() => searchRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [tab]);

  const tabs: Array<{ id: SidebarTab; label: string }> = [
    { id: "files", label: copy.files },
    { id: "outline", label: copy.outline },
    { id: "documents", label: copy.documents },
    { id: "search", label: copy.search }
  ];

  return (
    <aside className="sidebar" aria-label={copy.totalFiles}>
      <div className="sidebar__tabs" role="tablist">
        {tabs.map(item => (
          <button
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? "is-active" : ""}
            key={item.id}
            onClick={() => onSetTab(item.id)}
          >
            {item.label}
            {item.id === "files" ? (
              <span className="tab-count">{files.length}</span>
            ) : null}
          </button>
        ))}
      </div>

      {tab === "files" ? (
        <div className="sidebar__panel" role="tabpanel">
          <div className="sidebar__section-head">
            <div>
              <span className="eyebrow">{copy.totalFiles}</span>
              <strong>{rootName || copy.localFirst}</strong>
            </div>
            <div className="sidebar__section-actions">
              <button
                className="mini-button"
                type="button"
                title={copy.openFolder}
                aria-label={copy.openFolder}
                onClick={onOpenFolder}
              >
                <Icon name="folder" size={14} />
              </button>
              <button
                className="mini-button"
                type="button"
                title={copy.newFile}
                aria-label={copy.newFile}
                onClick={onNewFile}
              >
                <Icon name="plus" size={14} />
              </button>
            </div>
          </div>

          {files.length === 0 ? (
            <div className="sidebar__empty">
              <Icon name="folder" size={22} />
              <p>{copy.noFiles}</p>
              <button
                className="text-button"
                type="button"
                onClick={onOpenFolder}
              >
                {copy.openFolderAction}
              </button>
            </div>
          ) : (
            <FileList
              copy={copy}
              files={files}
              activePath={activePath}
              onSelectFile={onSelectFile}
              onFileActions={onFileActions}
            />
          )}
        </div>
      ) : null}

      {tab === "outline" ? (
        <div className="sidebar__panel" role="tabpanel">
          <div className="sidebar__section-head sidebar__section-head--compact">
            <div>
              <span className="eyebrow">{copy.outline}</span>
              <strong>{outline.length}</strong>
            </div>
          </div>
          {outline.length === 0 ? (
            <div className="sidebar__empty">
              <Icon name="code" size={22} />
              <p>{copy.noHeadings}</p>
            </div>
          ) : (
            <nav className="outline-list" aria-label={copy.outline}>
              {outline.map(item => (
                <button
                  className="outline-item"
                  type="button"
                  key={`${item.index}-${item.text}`}
                  style={{ paddingLeft: 10 + (item.level - 1) * 12 }}
                  onClick={() => onScrollToHeading(item.index)}
                >
                  <span className="outline-item__level">H{item.level}</span>
                  <span>{item.text}</span>
                </button>
              ))}
            </nav>
          )}
        </div>
      ) : null}

      {tab === "documents" ? (
        <div className="sidebar__panel" role="tabpanel">
          <div className="sidebar__section-head sidebar__section-head--compact">
            <div>
              <span className="eyebrow">{copy.documentsHint}</span>
              <strong>{copy.filesCount(sortedFiles.length)}</strong>
            </div>
          </div>
          {sortedFiles.length === 0 ? (
            <div className="sidebar__empty">
              <Icon name="file" size={22} />
              <p>{copy.noDocuments}</p>
            </div>
          ) : (
            <FileList
              copy={copy}
              files={sortedFiles}
              activePath={activePath}
              onSelectFile={onSelectFile}
              onFileActions={onFileActions}
            />
          )}
        </div>
      ) : null}

      {tab === "search" ? (
        <div className="sidebar__panel sidebar__panel--search" role="tabpanel">
          <label className="sidebar-search">
            <Icon name="search" size={14} />
            <input
              ref={searchRef}
              value={searchQuery}
              onChange={event => setSearchQuery(event.target.value)}
              placeholder={copy.searchPlaceholder}
              aria-label={copy.searchPlaceholder}
              spellCheck={false}
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label={copy.close}
                onClick={() => setSearchQuery("")}
              >
                <Icon name="close" size={12} />
              </button>
            ) : null}
          </label>
          <p className="sidebar__hint">{copy.searchHint}</p>

          {debouncedQuery.trim() && searchResults.length === 0 ? (
            <div className="sidebar__empty">
              <Icon name="search" size={22} />
              <p>{copy.noSearchResults}</p>
            </div>
          ) : null}

          {searchResults.length > 0 ? (
            <>
              <div className="sidebar__result-count">
                {copy.filesCount(searchResults.length)}
              </div>
              <FileList
                copy={copy}
                files={searchResults}
                activePath={activePath}
                onSelectFile={onSelectFile}
                onFileActions={onFileActions}
              />
            </>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}
