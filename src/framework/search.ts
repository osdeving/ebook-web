import { composeCleanup, listen, queryOptional } from "./dom";
import { revealHash } from "./accessibility";
import { findMatches, navigateResults, prepareSearch, renderMatch, searchTerms } from "./search-query";
import { compactText, describeSourceNode, SOURCE_TARGET_SELECTOR } from "./search-targets";
import type { EnrichmentLayer } from "./types";

export interface SearchOptions {
  article: HTMLElement;
  ensureLayer(layer: EnrichmentLayer): void;
  closeDrawer?(): void;
}

export function mountSearch(options: SearchOptions): () => void {
  const input = queryOptional<HTMLInputElement>("[data-reader-search]");
  const results = queryOptional<HTMLElement>("[data-reader-search-results]");
  const status = queryOptional<HTMLElement>("[data-reader-search-status]");
  if (!input || !results || !status) return () => undefined;
  let index: ReturnType<typeof buildIndex> | undefined;

  const run = () => {
    const terms = searchTerms(input.value);
    results.replaceChildren();
    if (!terms.length) {
      status.textContent = "Digite um termo ou número de seção.";
      return;
    }
    index ??= buildIndex(options.article);
    const matches = findMatches(index, terms);
    status.textContent = matches.length
      ? matches.length + (matches.length === 1 ? " resultado" : " resultados")
      : "Nenhum resultado neste capítulo.";
    if (matches.length > 40) status.textContent += " · refine a busca para ver outros.";
    const links = matches.slice(0, 40).map((entry) => {
      const link = document.createElement("a");
      link.href = "#" + entry.id;
      link.className = "enrichment-search__result";
      link.dataset.searchLayer = entry.layer;
      const title = document.createElement("strong");
      title.className = "enrichment-search__result-title";
      renderMatch(title, entry.title, terms);
      const excerpt = document.createElement("span");
      excerpt.className = "enrichment-search__result-excerpt";
      renderMatch(excerpt, entry.searchText, terms, true);
      link.append(title, excerpt);
      return link;
    });
    results.append(...links);
    results.scrollTop = 0;
  };

  return composeCleanup(
    listen(input, "input", run),
    listen(input, "keydown", (event) => navigateResults(event, input, results)),
    listen(results, "keydown", (event) => navigateResults(event, input, results)),
    listen(results, "click", (event) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[href^='#']");
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const layer = link.dataset.searchLayer as EnrichmentLayer | "source";
      if (layer !== "source") options.ensureLayer(layer);
      options.closeDrawer?.();
      history.pushState(history.state, "", link.hash);
      requestAnimationFrame(() => revealHash(options.article, true));
    }),
  );
}

function buildIndex(article: HTMLElement) {
  const targets = article.querySelectorAll<HTMLElement>(SOURCE_TARGET_SELECTOR + ", [data-enrichment-id][id]");
  const entries = Array.from(targets).filter((node) => !node.parentElement?.closest("[data-enrichment-id]")).map((node) => {
    const layer = node.dataset.enrichmentId ? node.dataset.layer as EnrichmentLayer : "source";
    const { title, kindLabel } = layer === "source" ? describeSourceNode(node) : {
      title: node.dataset.enrichmentTitle ?? node.id,
      kindLabel: node.querySelector(".supplement__kicker")?.textContent ?? "",
    };
    return { id: node.id, title, kindLabel, layer, searchText: searchableText(node) };
  });
  return prepareSearch(entries);
}

function searchableText(root: HTMLElement): string {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (node instanceof Element && node.matches(
        "[data-origin=editorial], .source-backlinks, .katex-html, button, textarea, input, script, style",
      )) return NodeFilter.FILTER_REJECT;
      return node.nodeType === Node.TEXT_NODE ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    },
  });
  const parts: string[] = [];
  while (walker.nextNode()) parts.push(walker.currentNode.textContent ?? "");
  return compactText(parts.join(" "));
}
