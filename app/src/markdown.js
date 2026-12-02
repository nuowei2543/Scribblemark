function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function slugify(value) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
}

function renderInline(value) {
  return escapeHtml(value)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (match, alt, src, title) => {
      return `<img src="${src}" alt="${alt}"${title ? ` title="${title}"` : ""}>`;
    })
    .replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (match, text, href, title) => {
      return `<a href="${href}"${title ? ` title="${title}"` : ""}>${text}</a>`;
    })
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/~~([^~]+)~~/g, "<del>$1</del>");
}

function parseFrontMatter(lines) {
  if (lines[0] !== "---") return { metadata: {}, lines };
  const end = lines.indexOf("---", 1);
  if (end === -1) return { metadata: {}, lines };
  const metadata = {};
  lines.slice(1, end).forEach(line => {
    const separator = line.indexOf(":");
    if (separator === -1) return;
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    if (key) metadata[key] = value;
  });
  return { metadata, lines: lines.slice(end + 1) };
}

function parseBlocks(lines) {
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (line.startsWith("```")) {
      const language = line.slice(3).trim();
      const start = index + 1;
      let end = start;
      while (end < lines.length && !lines[end].startsWith("```")) end += 1;
      blocks.push({ type: "code", language, raw: lines.slice(start, end).join("\n") });
      index = end + 1;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      blocks.push({ type: "heading", level: heading[1].length, text: heading[2], raw: line });
      index += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      blocks.push({ type: "hr" });
      index += 1;
      continue;
    }

    if (line.startsWith("> ")) {
      const start = index;
      while (index < lines.length && lines[index].startsWith("> ")) index += 1;
      blocks.push({ type: "quote", raw: lines.slice(start, index).map(item => item.slice(2)).join("\n") });
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const start = index;
      while (index < lines.length && /^[-*]\s+/.test(lines[index])) index += 1;
      blocks.push({
        type: "list",
        ordered: false,
        items: lines.slice(start, index).map(item => item.replace(/^[-*]\s+/, "")),
        raw: lines.slice(start, index).join("\n")
      });
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const start = index;
      while (index < lines.length && /^\d+\.\s+/.test(lines[index])) index += 1;
      blocks.push({
        type: "list",
        ordered: true,
        items: lines.slice(start, index).map(item => item.replace(/^\d+\.\s+/, "")),
        raw: lines.slice(start, index).join("\n")
      });
      continue;
    }

    if (line.includes("|") && lines[index + 1] && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(lines[index + 1])) {
      const start = index;
      const header = line.split("|").map(cell => cell.trim()).filter(Boolean);
      index += 2;
      const rows = [];
      while (index < lines.length && lines[index].includes("|")) {
        rows.push(lines[index].split("|").map(cell => cell.trim()).filter(Boolean));
        index += 1;
      }
      blocks.push({ type: "table", header, rows, raw: lines.slice(start, index).join("\n") });
      continue;
    }

    const start = index;
    while (index < lines.length && lines[index].trim() && !lines[index].startsWith("```") && !/^#{1,6}\s+/.test(lines[index])) index += 1;
    blocks.push({ type: "paragraph", raw: lines.slice(start, index).join("\n") });
  }

  return blocks;
}

export function parseMarkdown(source) {
  const normalized = String(source || "").replace(/\r\n/g, "\n");
  const { metadata, lines } = parseFrontMatter(normalized.split("\n"));
  const blocks = parseBlocks(lines);
  let headingIndex = 0;
  blocks.forEach(block => {
    if (block.type !== "heading") return;
    const slug = slugify(block.text) || `section-${headingIndex + 1}`;
    block.id = `h-${slug}-${headingIndex + 1}`;
    headingIndex += 1;
  });
  return { metadata, blocks };
}

export function renderMarkdown(source) {
  const { blocks } = parseMarkdown(source);
  return blocks.map((block, blockIndex) => {
    const isActive = false;
    const activeAttribute = ` data-block="${blockIndex}"`;
    switch (block.type) {
      case "heading": {
        const tag = `h${block.level}`;
        return `<${tag} id="${block.id}"${activeAttribute}>${renderInline(block.text)}</${tag}>`;
      }
      case "paragraph":
        return `<p${activeAttribute}>${renderInline(block.raw).replace(/\n/g, "<br>")}</p>`;
      case "quote":
        return `<blockquote${activeAttribute}>${renderInline(block.raw).replace(/\n/g, "<br>")}</blockquote>`;
      case "hr":
        return `<hr${activeAttribute}>`;
      case "code":
        return `<pre${activeAttribute}><code${block.language ? ` data-language="${escapeHtml(block.language)}"` : ""}>${escapeHtml(block.raw)}</code></pre>`;
      case "list": {
        const tag = block.ordered ? "ol" : "ul";
        return `<${tag}${activeAttribute}>${block.items.map(item => `<li>${renderInline(item)}</li>`).join("")}</${tag}>`;
      }
      case "table":
        return `<table${activeAttribute}><thead><tr>${block.header.map(cell => `<th>${renderInline(cell)}</th>`).join("")}</tr></thead><tbody>${block.rows.map(row => `<tr>${row.map(cell => `<td>${renderInline(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      default:
        return "";
    }
  }).join("");
}


export function parseOutline(source) {
  return parseMarkdown(source).blocks
    .filter(block => block.type === "heading")
    .map(block => ({ id: block.id, level: block.level, text: block.text }));
}
