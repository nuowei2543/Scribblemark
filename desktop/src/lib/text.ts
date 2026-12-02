import type { OutlineItem, WordStats } from "../types";

export function countWords(markdown: string): number {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_~\-+|]/g, " ")
    .trim();

  if (!text) return 0;

  const latinWords = text.match(/[A-Za-z0-9À-ÖØ-öø-ÿ]+(?:['’-][A-Za-z0-9]+)*/g) ?? [];
  const cjkCharacters = text.match(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g) ?? [];

  return latinWords.length + cjkCharacters.length;
}

export function countLines(markdown: string): number {
  return markdown ? markdown.split(/\r?\n/).length : 0;
}

export function extractOutline(markdown: string): OutlineItem[] {
  const items: OutlineItem[] = [];
  let insideFence = false;

  markdown.split(/\r?\n/).forEach(line => {
    if (/^\s*(```|~~~)/.test(line)) {
      insideFence = !insideFence;
      return;
    }
    if (insideFence) return;

    const match = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!match) return;

    items.push({
      level: match[1].length,
      text: match[2].replace(/[*_`~[\]]/g, "").trim(),
      index: items.length
    });
  });

  return items;
}

export function normalizeFileName(value: string): string {
  const name = value.trim();
  if (!name) return "untitled.md";
  return /\.(md|markdown|txt)$/i.test(name) ? name : `${name}.md`;
}

export function stripMarkdownExtension(name: string): string {
  return name.replace(/\.(md|markdown|txt)$/i, "");
}

function plainTextForStats(markdown: string): string {
  return markdown
    .replace(/```[^\n]*\n([\s\S]*?)```/g, "$1")
    .replace(/~~~[^\n]*\n([\s\S]*?)~~~/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^\s*[-+*]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/[|*_~]/g, " ")
    .replace(/<[^>]+>/g, " ");
}

export function getWordStats(markdown: string): WordStats {
  const plainText = plainTextForStats(markdown);
  const latinWords =
    plainText.match(/[A-Za-z0-9À-ÖØ-öø-ÿ]+(?:['’-][A-Za-z0-9]+)*/g)
      ?.length ?? 0;
  const cjkCharacters =
    plainText.match(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g)?.length ??
    0;
  const readingMinutes =
    cjkCharacters / 400 + latinWords / 220 > 0
      ? Math.max(1, Math.ceil(cjkCharacters / 400 + latinWords / 220))
      : 0;

  return {
    words: latinWords + cjkCharacters,
    characters: plainText.length,
    charactersNoSpaces: plainText.replace(/\s/g, "").length,
    lines: countLines(markdown),
    paragraphs: plainText
      .split(/\n\s*\n/)
      .filter(paragraph => paragraph.trim().length > 0).length,
    readingMinutes
  };
}
