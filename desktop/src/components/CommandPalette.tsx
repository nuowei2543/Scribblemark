import { useEffect, useMemo, useState } from "react";
import type { Copy } from "../i18n";
import { Icon, type IconName } from "./Icon";

export interface CommandItem {
  id: string;
  label: string;
  detail?: string;
  hint?: string;
  keywords?: string;
  kind?: "command" | "recent-file" | "file";
  group?: string;
  quick?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  icon: IconName;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  copy: Copy;
  commands: CommandItem[];
  mode: "commands" | "quick-open";
  onClose: () => void;
}

export function CommandPalette({
  open,
  copy,
  commands,
  mode,
  onClose
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);

  const filtered = useMemo(() => {
    const rawQuery = query.trim();
    const commandOnly =
      mode === "commands" || rawQuery.startsWith(">");
    const needle = commandOnly
      ? rawQuery.replace(/^>\s*/, "").toLocaleLowerCase()
      : rawQuery.toLocaleLowerCase();
    return commands.filter(command => {
      if (commandOnly && command.kind !== "command") return false;
      if (
        !needle &&
        !commandOnly &&
        command.kind === "command" &&
        !command.quick
      ) {
        return false;
      }
      if (!needle) return true;
      return `${command.label} ${command.detail ?? ""} ${
        command.keywords ?? ""
      }`
        .toLocaleLowerCase()
        .includes(needle);
    });
  }, [commands, mode, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSelected(0);
    const timer = window.setTimeout(() => {
      document.querySelector<HTMLInputElement>("#command-search")?.focus();
    }, 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    setSelected(index => Math.min(index, Math.max(filtered.length - 1, 0)));
  }, [filtered.length]);

  useEffect(() => {
    if (!filtered[selected]?.disabled) return;
    const firstEnabled = filtered.findIndex(command => !command.disabled);
    if (firstEnabled >= 0) setSelected(firstEnabled);
  }, [filtered, selected]);

  useEffect(() => {
    if (!open) return;
    document
      .querySelector<HTMLElement>(
        `[data-command-index="${selected}"]`
      )
      ?.scrollIntoView({ block: "nearest" });
  }, [open, selected]);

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

  const runCommand = (command: CommandItem | undefined) => {
    if (!command || command.disabled) return;
    onClose();
    window.setTimeout(command.action, 0);
  };

  const moveSelection = (direction: 1 | -1) => {
    if (filtered.length === 0) return;
    setSelected(current => {
      for (let step = 1; step <= filtered.length; step += 1) {
        const next =
          (current + direction * step + filtered.length) %
          filtered.length;
        if (!filtered[next]?.disabled) return next;
      }
      return current;
    });
  };

  return (
    <div
      className="overlay"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="command-palette"
        role="dialog"
        aria-modal="true"
        aria-label={
          mode === "commands" ? copy.commandPalette : copy.quickOpen
        }
      >
        <div className="command-palette__search">
          <Icon name="search" size={18} />
          <input
            id="command-search"
            value={query}
            onChange={event => {
              setQuery(event.target.value);
              setSelected(0);
            }}
            onKeyDown={event => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                moveSelection(1);
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                moveSelection(-1);
              }
              if (event.key === "Enter") {
                event.preventDefault();
                runCommand(filtered[selected]);
              }
            }}
            placeholder={
              mode === "commands"
                ? copy.commandPlaceholder
                : copy.quickOpenPlaceholder
            }
            aria-label={
              mode === "commands"
                ? copy.commandPlaceholder
                : copy.quickOpenPlaceholder
            }
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>esc</kbd>
        </div>

        <div className="command-palette__list">
          {filtered.length === 0 ? (
            <div className="command-palette__empty">
              {mode === "commands"
                ? copy.noCommands
                : copy.noQuickOpenResults}
            </div>
          ) : (
            filtered.map((command, index) => {
              const showGroup =
                command.group &&
                command.group !== filtered[index - 1]?.group;
              return (
                <div key={command.id}>
                  {showGroup ? (
                    <div className="command-group__label">
                      {command.group}
                    </div>
                  ) : null}
                  <button
                    className={`command-row${
                      index === selected ? " is-selected" : ""
                    }${command.disabled ? " is-disabled" : ""}`}
                    type="button"
                    data-command-index={index}
                    disabled={command.disabled}
                    title={command.disabledReason}
                    onMouseEnter={() => {
                      if (!command.disabled) setSelected(index);
                    }}
                    onClick={() => runCommand(command)}
                  >
                    <span className="command-row__icon">
                      <Icon name={command.icon} size={15} />
                    </span>
                    <span className="command-row__copy">
                      <span>{command.label}</span>
                      {command.detail ? <small>{command.detail}</small> : null}
                    </span>
                    {command.hint ? <kbd>{command.hint}</kbd> : null}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
