import { useEffect, useState } from "react";
import type { Copy } from "../i18n";
import type { Language, Theme } from "../types";
import { Icon } from "./Icon";

interface SettingsDialogProps {
  open: boolean;
  copy: Copy;
  language: Language;
  theme: Theme;
  customCss: string;
  onClose: () => void;
  onSetLanguage: (language: Language) => void;
  onSetTheme: (theme: Theme) => void;
  onSaveCss: (css: string) => void;
}

export function SettingsDialog({
  open,
  copy,
  language,
  theme,
  customCss,
  onClose,
  onSetLanguage,
  onSetTheme,
  onSaveCss
}: SettingsDialogProps) {
  const [draftCss, setDraftCss] = useState(customCss);

  useEffect(() => {
    if (open) setDraftCss(customCss);
  }, [customCss, open]);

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

  const finish = () => {
    onSaveCss(draftCss);
    onClose();
  };

  return (
    <div
      className="overlay"
      onMouseDown={event => {
        if (event.target === event.currentTarget) finish();
      }}
    >
      <div
        className="settings-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <header className="dialog-head">
          <div>
            <span className="eyebrow">{copy.appName}</span>
            <h2 id="settings-title">{copy.settingsTitle}</h2>
          </div>
          <button
            className="icon-button"
            type="button"
            title={copy.close}
            aria-label={copy.close}
            onClick={finish}
          >
            <Icon name="close" />
          </button>
        </header>

        <div className="settings-dialog__body">
          <section className="setting-group">
            <div className="setting-group__label">
              <span>{copy.appearance}</span>
            </div>
            <div className="segmented" role="group" aria-label={copy.appearance}>
              <button
                className={theme === "dark" ? "is-active" : ""}
                type="button"
                onClick={() => onSetTheme("dark")}
              >
                <Icon name="moon" size={14} />
                {copy.dark}
              </button>
              <button
                className={theme === "light" ? "is-active" : ""}
                type="button"
                onClick={() => onSetTheme("light")}
              >
                <Icon name="sun" size={14} />
                {copy.light}
              </button>
            </div>
          </section>

          <section className="setting-group">
            <div className="setting-group__label">
              <span>{copy.language}</span>
            </div>
            <div className="segmented" role="group" aria-label={copy.language}>
              <button
                className={language === "en" ? "is-active" : ""}
                type="button"
                onClick={() => onSetLanguage("en")}
              >
                {copy.english}
              </button>
              <button
                className={language === "zh" ? "is-active" : ""}
                type="button"
                onClick={() => onSetLanguage("zh")}
              >
                {copy.chinese}
              </button>
            </div>
          </section>

          <section className="setting-group setting-group--stack">
            <div className="setting-group__label">
              <span>{copy.typography}</span>
              <small>{copy.typographyHint}</small>
            </div>
            <textarea
              className="css-editor"
              value={draftCss}
              onChange={event => setDraftCss(event.target.value)}
              placeholder={copy.typographyPlaceholder}
              spellCheck={false}
            />
          </section>

          <section className="about-card">
            <span className="eyebrow">{copy.about}</span>
            <p>{copy.aboutBody}</p>
          </section>
        </div>

        <footer className="dialog-foot">
          <button className="button button--ghost" type="button" onClick={() => setDraftCss("")}>
            {copy.reset}
          </button>
          <div className="dialog-foot__actions">
            <button className="button" type="button" onClick={onClose}>
              {copy.cancel}
            </button>
            <button className="button button--primary" type="button" onClick={finish}>
              {copy.done}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
