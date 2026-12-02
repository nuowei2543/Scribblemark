import { indentWithTab } from "@codemirror/commands";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { defaultHighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import {
  crosshairCursor,
  drawSelection,
  dropCursor,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers,
  placeholder,
  rectangularSelection
} from "@codemirror/view";
import { useEffect, useRef } from "react";

interface SourceEditorProps {
  value: string;
  ariaLabel: string;
  placeholderText: string;
  onChange: (value: string) => void;
}

const sourceTheme = EditorView.theme({
  "&": {
    height: "100%",
    backgroundColor: "transparent",
    color: "var(--ink-soft)"
  },
  ".cm-scroller": {
    overflow: "auto",
    fontFamily: "var(--font-mono)",
    fontSize: "13.5px",
    lineHeight: "1.8"
  },
  ".cm-content": {
    width: "100%",
    maxWidth: "812px",
    minHeight: "100%",
    margin: "0 auto",
    padding: "52px 48px 44vh",
    outline: "none",
    caretColor: "var(--accent)"
  },
  ".cm-line": {
    padding: "0"
  },
  ".cm-gutters": {
    border: "none",
    backgroundColor: "transparent",
    color: "var(--faint)",
    fontSize: "10px"
  },
  ".cm-activeLine": {
    backgroundColor: "var(--accent-softer)"
  },
  ".cm-activeLineGutter": {
    backgroundColor: "transparent",
    color: "var(--accent)"
  },
  ".cm-selectionBackground, ::selection": {
    backgroundColor: "var(--selection) !important"
  },
  ".cm-cursor": {
    borderLeftColor: "var(--accent)"
  },
  "&.cm-focused": {
    outline: "none"
  }
});

export default function SourceEditor({
  value,
  ariaLabel,
  placeholderText,
  onChange
}: SourceEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const changeHandler = useRef(onChange);
  changeHandler.current = onChange;

  useEffect(() => {
    if (!hostRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightSpecialChars(),
        history(),
        drawSelection(),
        dropCursor(),
        EditorView.lineWrapping,
        rectangularSelection(),
        crosshairCursor(),
        highlightActiveLine(),
        placeholder(placeholderText),
        markdown(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        sourceTheme,
        EditorView.contentAttributes.of({
          "aria-label": ariaLabel,
          spellcheck: "true"
        }),
        EditorView.updateListener.of(update => {
          if (update.docChanged) {
            changeHandler.current(update.state.doc.toString());
          }
        })
      ]
    });

    const view = new EditorView({
      state,
      parent: hostRef.current
    });
    viewRef.current = view;
    view.focus();

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [ariaLabel, placeholderText]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current === value) return;
    view.dispatch({
      changes: {
        from: 0,
        to: current.length,
        insert: value
      }
    });
  }, [value]);

  return <div className="source-editor" ref={hostRef} />;
}
