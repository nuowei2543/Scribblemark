import { useEffect, useMemo, useRef, useState } from "react";
import type { Copy } from "../i18n";
import {
  expandReplacement,
  findMatches,
  replaceAllMatches
} from "../lib/search";
import { Icon } from "./Icon";

interface FindReplaceBarProps {
  open: boolean;
  copy: Copy;
  content: string;
  showReplace: boolean;
  onShowReplace: () => void;
  onContentChange: (content: string) => void;
  onClose: () => void;
}

export function FindReplaceBar({
  open,
  copy,
  content,
  showReplace,
  onShowReplace,
  onContentChange,
  onClose
}: FindReplaceBarProps) {
  const [query, setQuery] = useState("");
  const [replacement, setReplacement] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [regex, setRegex] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const findRef = useRef<HTMLInputElement>(null);

  const result = useMemo(
    () =>
      findMatches(content, query, {
        caseSensitive,
        wholeWord,
        regex
      }),
    [caseSensitive, content, query, regex, wholeWord]
  );
  const matches = result.matches;
  const currentMatch = matches[currentIndex];

  useEffect(() => {
    if (!open) return;
    setCurrentIndex(0);
    setNotice(null);
    const timer = window.setTimeout(() => {
      findRef.current?.focus();
      findRef.current?.select();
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

  useEffect(() => {
    setCurrentIndex(index =>
      Math.min(index, Math.max(matches.length - 1, 0))
    );
  }, [matches.length]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 1800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (!open) return null;

  const move = (direction: 1 | -1) => {
    if (matches.length === 0) return;
    setCurrentIndex(index => {
      const next = index + direction;
      return (next + matches.length) % matches.length;
    });
  };

  const replaceCurrent = () => {
    if (!currentMatch) return;
    const next =
      content.slice(0, currentMatch.start) +
      expandReplacement(replacement, currentMatch, regex) +
      content.slice(currentMatch.end);
    onContentChange(next);
    setNotice(copy.replacedCount(1));
  };

  const replaceAll = () => {
    if (matches.length === 0) return;
    onContentChange(
      replaceAllMatches(content, matches, replacement, regex)
    );
    setNotice(copy.replacedCount(matches.length));
    setCurrentIndex(0);
  };

  const lineNumber = currentMatch
    ? content.slice(0, currentMatch.start).split(/\r?\n/).length
    : null;

  return (
    <div
      className={`find-bar${showReplace ? " is-expanded" : ""}`}
      role="search"
      aria-label={copy.findReplace}
    >
      <div className="find-bar__row">
        <label className="find-bar__input">
          <Icon name="search" size={14} />
          <input
            ref={findRef}
            value={query}
            onChange={event => {
              setQuery(event.target.value);
              setCurrentIndex(0);
            }}
            onKeyDown={event => {
              if (event.key === "Enter") {
                event.preventDefault();
                move(event.shiftKey ? -1 : 1);
              }
            }}
            placeholder={copy.findPlaceholder}
            aria-label={copy.find}
            aria-invalid={Boolean(result.error)}
            spellCheck={false}
          />
        </label>

        <span className="find-bar__count" aria-live="polite">
          {result.error
            ? copy.invalidExpression
            : query
              ? matches.length
                ? copy.matchCount(currentIndex + 1, matches.length)
                : copy.noMatches
              : ""}
        </span>
        {lineNumber ? (
          <span className="find-bar__line">L{lineNumber}</span>
        ) : null}

        <div className="find-bar__options" role="group">
          <button
            type="button"
            aria-label={copy.caseSensitive}
            title={copy.caseSensitive}
            aria-pressed={caseSensitive}
            className={caseSensitive ? "is-active" : ""}
            onClick={() => setCaseSensitive(value => !value)}
          >
            Aa
          </button>
          <button
            type="button"
            aria-label={copy.wholeWord}
            title={copy.wholeWord}
            aria-pressed={wholeWord}
            className={wholeWord ? "is-active" : ""}
            onClick={() => setWholeWord(value => !value)}
          >
            ab
          </button>
          <button
            type="button"
            aria-label={copy.regularExpression}
            title={copy.regularExpression}
            aria-pressed={regex}
            className={regex ? "is-active" : ""}
            onClick={() => setRegex(value => !value)}
          >
            .*
          </button>
        </div>

        <div className="find-bar__nav">
          <button
            type="button"
            title={copy.previousMatch}
            aria-label={copy.previousMatch}
            disabled={matches.length === 0}
            onClick={() => move(-1)}
          >
            ↑
          </button>
          <button
            type="button"
            title={copy.nextMatch}
            aria-label={copy.nextMatch}
            disabled={matches.length === 0}
            onClick={() => move(1)}
          >
            ↓
          </button>
          <button
            type="button"
            title={copy.replace}
            aria-label={copy.replace}
            aria-pressed={showReplace}
            className={showReplace ? "is-active" : ""}
            onClick={onShowReplace}
          >
            ⇄
          </button>
          <button
            type="button"
            title={copy.close}
            aria-label={copy.close}
            onClick={onClose}
          >
            <Icon name="close" size={13} />
          </button>
        </div>
      </div>

      {showReplace ? (
        <div className="find-bar__row find-bar__row--replace">
          <label className="find-bar__input">
            <Icon name="code" size={14} />
            <input
              value={replacement}
              onChange={event => setReplacement(event.target.value)}
              onKeyDown={event => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (event.metaKey || event.ctrlKey) replaceAll();
                  else replaceCurrent();
                }
              }}
              placeholder={copy.replacePlaceholder}
              aria-label={copy.replace}
              spellCheck={false}
            />
          </label>
          <div className="find-bar__actions">
            <button
              className="find-bar__action"
              type="button"
              disabled={!currentMatch}
              onClick={replaceCurrent}
            >
              {copy.replaceCurrent}
            </button>
            <button
              className="find-bar__action"
              type="button"
              disabled={matches.length === 0}
              onClick={replaceAll}
            >
              {copy.replaceAll}
            </button>
          </div>
        </div>
      ) : null}

      {result.error ? (
        <div className="find-bar__error">{result.error}</div>
      ) : notice ? (
        <div className="find-bar__notice" aria-live="polite">
          {notice}
        </div>
      ) : null}
    </div>
  );
}
