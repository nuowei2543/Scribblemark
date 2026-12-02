import { useEffect } from "react";
import type { Copy } from "../i18n";
import type { WordStats } from "../types";
import { Icon } from "./Icon";

interface WordCountDialogProps {
  open: boolean;
  copy: Copy;
  stats: WordStats;
  onClose: () => void;
}

export function WordCountDialog({
  open,
  copy,
  stats,
  onClose
}: WordCountDialogProps) {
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

  const rows = [
    [copy.wordsLabel, stats.words],
    [copy.charactersLabel, stats.characters],
    [copy.charactersNoSpaces, stats.charactersNoSpaces],
    [copy.linesLabel, stats.lines],
    [copy.paragraphsLabel, stats.paragraphs],
    [copy.readingTimeLabel, copy.minutes(stats.readingMinutes)]
  ] as const;

  return (
    <div
      className="overlay"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="word-count-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="word-count-title"
      >
        <header className="dialog-head">
          <div>
            <span className="eyebrow">{copy.wordCount}</span>
            <h2 id="word-count-title">{copy.wordCountTitle}</h2>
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
        <dl className="word-count-list">
          {rows.map(([label, value]) => (
            <div className="word-count-row" key={label}>
              <dt>{label}</dt>
              <dd>{value.toLocaleString()}</dd>
            </div>
          ))}
        </dl>
        <footer className="dialog-foot">
          <span className="field-hint">{copy.localFirst}</span>
          <button
            className="button button--primary"
            type="button"
            onClick={onClose}
          >
            {copy.done}
          </button>
        </footer>
      </div>
    </div>
  );
}
