const PRINT_STYLES = `
:root {
  color-scheme: light;
  --ink: #171816;
  --muted: #5e625b;
  --line: #d9dcd4;
  --code: #f3f4ef;
  --accent: #4f6f33;
  --sans: "Instrument Sans", "Helvetica Neue", Arial, sans-serif;
  --mono: "SFMono-Regular", Menlo, Consolas, monospace;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: #fff;
  color: var(--ink);
  font-family: var(--sans);
  line-height: 1.72;
}
.document {
  width: min(760px, calc(100% - 48px));
  margin: 64px auto;
}
h1, h2, h3, h4, h5, h6 {
  line-height: 1.22;
  letter-spacing: -0.02em;
  margin: 1.8em 0 0.6em;
}
h1 { font-size: 2.25em; margin-top: 0; }
h2 { font-size: 1.7em; }
h3 { font-size: 1.35em; }
p, ul, ol, blockquote, pre, table { margin: 0 0 1.1em; }
ul, ol { padding-left: 1.4em; }
a { color: var(--accent); }
code {
  font-family: var(--mono);
  font-size: 0.9em;
  background: var(--code);
  border-radius: 4px;
  padding: 0.15em 0.35em;
}
pre {
  background: var(--code);
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 16px;
  overflow: auto;
}
pre code { background: transparent; padding: 0; }
blockquote {
  border-left: 3px solid var(--accent);
  padding-left: 16px;
  color: var(--muted);
}
table { border-collapse: collapse; width: 100%; }
th, td { border: 1px solid var(--line); padding: 8px 10px; text-align: left; }
th { background: var(--code); }
img { max-width: 100%; height: auto; border-radius: 8px; }
hr { border: 0; border-top: 1px solid var(--line); margin: 2em 0; }
@page { margin: 18mm; }
@media print {
  .document { width: 100%; margin: 0; }
}
`;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildHtmlDocument(
  title: string,
  bodyHtml: string,
  customCss: string
): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>${PRINT_STYLES}</style>
  <style>${customCss}</style>
</head>
<body>
  <main class="document">${bodyHtml}</main>
</body>
</html>`;
}
