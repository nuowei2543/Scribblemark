export interface SearchOptions {
  caseSensitive: boolean;
  wholeWord: boolean;
  regex: boolean;
}

export interface SearchMatch {
  start: number;
  end: number;
  text: string;
  groups: Array<string | undefined>;
  namedGroups?: Record<string, string | undefined>;
}

export interface SearchResult {
  matches: SearchMatch[];
  error: string | null;
}

function isWordCharacter(value: string | undefined): boolean {
  return Boolean(value && /[\p{L}\p{N}_]/u.test(value));
}

function isWholeWord(
  source: string,
  start: number,
  end: number
): boolean {
  return (
    !isWordCharacter(source[start - 1]) && !isWordCharacter(source[end])
  );
}

function matchFromRegExp(
  source: string,
  match: RegExpExecArray,
  wholeWord: boolean
): SearchMatch | null {
  const start = match.index;
  const end = start + match[0].length;
  if (wholeWord && !isWholeWord(source, start, end)) return null;
  return {
    start,
    end,
    text: match[0],
    groups: match.slice(1),
    namedGroups: match.groups
  };
}

export function findMatches(
  source: string,
  query: string,
  options: SearchOptions
): SearchResult {
  if (!source || !query) return { matches: [], error: null };

  if (options.regex) {
    let expression: RegExp;
    try {
      expression = new RegExp(
        query,
        options.caseSensitive ? "gu" : "giu"
      );
    } catch (error) {
      return {
        matches: [],
        error: error instanceof Error ? error.message : String(error)
      };
    }

    const matches: SearchMatch[] = [];
    let match: RegExpExecArray | null;
    while ((match = expression.exec(source)) !== null) {
      const item = matchFromRegExp(source, match, options.wholeWord);
      if (item) matches.push(item);
      if (match[0].length === 0) {
        expression.lastIndex += 1;
      }
    }
    return { matches, error: null };
  }

  const haystack = options.caseSensitive ? source : source.toLocaleLowerCase();
  const needle = options.caseSensitive ? query : query.toLocaleLowerCase();
  const matches: SearchMatch[] = [];
  let offset = 0;

  while (offset <= haystack.length) {
    const index = haystack.indexOf(needle, offset);
    if (index === -1) break;
    const end = index + needle.length;
    if (!options.wholeWord || isWholeWord(source, index, end)) {
      matches.push({
        start: index,
        end,
        text: source.slice(index, end),
        groups: []
      });
    }
    offset = end;
  }

  return { matches, error: null };
}

export function expandReplacement(
  replacement: string,
  match: SearchMatch,
  regex: boolean
): string {
  if (!regex) return replacement;
  return replacement.replace(
    /\$(\$|&|\d{1,2}|<[^>]+>)/g,
    (token, expression: string) => {
      if (expression === "$") return "$";
      if (expression === "&") return match.text;
      if (expression.startsWith("<")) {
        const name = expression.slice(1, -1);
        return match.namedGroups?.[name] ?? token;
      }
      const index = Number(expression);
      if (index === 0) return match.text;
      return match.groups[index - 1] ?? token;
    }
  );
}

export function replaceAllMatches(
  source: string,
  matches: SearchMatch[],
  replacement: string,
  regex: boolean
): string {
  let result = source;
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const match = matches[index];
    result =
      result.slice(0, match.start) +
      expandReplacement(replacement, match, regex) +
      result.slice(match.end);
  }
  return result;
}
