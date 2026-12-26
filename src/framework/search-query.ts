import { normalizeText } from "./dom";

type Searchable = { title: string; searchText: string; kindLabel: string };

function fold(text: string): string {
  return normalizeText(text).replace(/[-–—]/gu, " ");
}

export function prepareSearch<T extends Searchable>(entries: readonly T[]) {
  return entries.map((entry) => {
    const title = fold(entry.title);
    return { entry, title, heading: fold(entry.kindLabel + " " + entry.title), body: fold(entry.searchText) };
  });
}

export function searchTerms(query: string): string[] {
  const normalized = fold(query).replace(/\s+/gu, " ").trim()
    .replace(/^ex\.?\s+(?=\d)/u, "exercicio ")
    .replace(/^eq\.?\s+(?=\d)/u, "equacao ")
    .replace(/^(?:sec\.?|§)\s*(?=\d)/u, "secao ");
  const terms = (normalized.match(/"[^"]+"|\S+/gu) ?? [])
    .map((term) => term.replace(/^"|"$/gu, "").trim())
    .filter(Boolean);
  return [...new Set(terms)];
}

export function findMatches<T extends Searchable>(entries: ReturnType<typeof prepareSearch<T>>, terms: string[]) {
  const phrase = terms.join(" ");
  return entries.flatMap(({ entry, title, heading, body }) => {
    if (!terms.length || !terms.every((term) => heading.includes(term) || body.includes(term))) return [];
    const score = title === phrase ? 5
      : title.startsWith(phrase + " ") ? 4
      : title.includes(phrase) ? 3
      : terms.every((term) => heading.includes(term)) ? 2
      : body.includes(phrase) ? 1 : 0;
    return [{ entry, score }];
  }).sort((a, b) => b.score - a.score).map(({ entry }) => entry);
}

/** O índice conserva o texto original. Os realces usam a grafia do livro, inclusive os acentos. */
export function renderMatch(target: Element, value: string, terms: string[], excerpt = false): void {
  const text = value.normalize("NFC").replace(/\s+/gu, " ").trim();
  const normalized = fold(text);
  const phrase = terms.join(" ");
  const phraseAt = normalized.indexOf(phrase);
  const first = phraseAt >= 0
    ? phraseAt
    : terms.map((term) => normalized.indexOf(term)).find((index) => index >= 0) ?? 0;
  const start = excerpt ? Math.max(0, first - 70) : 0;
  const end = excerpt ? Math.min(text.length, first + 210) : text.length;
  const snippet = text.slice(start, end);
  const folded = normalized.slice(start, end);
  const matches = terms.filter(Boolean).flatMap((term) => {
    const indices: Array<{ start: number; end: number }> = [];
    for (let index = folded.indexOf(term); index >= 0; index = folded.indexOf(term, index + term.length)) {
      indices.push({ start: index, end: index + term.length });
    }
    return indices;
  }).sort((a, b) => a.start - b.start || b.end - a.end);
  let cursor = 0;
  if (start) target.append("…");
  for (const match of matches) {
    if (match.start < cursor) continue;
    const mark = document.createElement("mark");
    mark.textContent = snippet.slice(match.start, match.end);
    target.append(snippet.slice(cursor, match.start), mark);
    cursor = match.end;
  }
  target.append(snippet.slice(cursor));
  if (end < text.length) target.append("…");
}

export function navigateResults(event: KeyboardEvent, input: HTMLInputElement, results: HTMLElement): void {
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
  if (!["Enter", "ArrowUp", "ArrowDown", "Escape"].includes(event.key)) return;
  const links = Array.from(results.querySelectorAll<HTMLAnchorElement>("a[href]"));
  if (!links.length) return;
  const focused = links.findIndex((link) => link === event.target);
  if (event.target === input && event.key === "Enter") {
    event.preventDefault();
    links[0]?.click();
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const next = focused + (event.key === "ArrowDown" ? 1 : -1);
    (links[next] ?? input).focus();
  } else if (event.key === "Escape" && focused >= 0) {
    event.preventDefault();
    event.stopPropagation();
    input.focus();
  }
}
