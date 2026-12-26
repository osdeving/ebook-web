import { listen, normalizeText } from "./dom";
import { revealHash } from "./accessibility";
import { mountLineAnnotations, updateBookmarkCount } from "./line-annotations";
import type { ReaderPreferences } from "./types";

export interface NotesBookmarksOptions {
  article: HTMLElement;
  preferences: ReaderPreferences;
  persist(): void;
  persistNow?(): boolean;
  announce(message: string): void;
}

export function mountNotesAndBookmarks(options: NotesBookmarksOptions): () => void {
  const cleanups: Array<() => void> = [];
  const sections = Array.from(options.article.querySelectorAll<HTMLElement>("section[id]"));

  for (const section of sections) {
    const heading = section.querySelector<HTMLElement>("h2, h3");
    if (!heading || section.closest('[data-origin="editorial"]') || section.querySelector(":scope > .enrichment-section-tools")) continue;
    const tools = document.createElement("div");
    tools.className = "enrichment-section-tools";
    tools.dataset.sectionTools = section.id;

    const bookmark = document.createElement("button");
    bookmark.type = "button";
    bookmark.className = "enrichment-bookmark-toggle";
    bookmark.dataset.bookmarkSection = section.id;
    bookmark.setAttribute("aria-label", `Marcar ${heading.textContent?.trim() ?? "seção"}`);

    const noteButton = document.createElement("button");
    noteButton.type = "button";
    noteButton.className = "enrichment-note-toggle";
    noteButton.textContent = "Nota local";

    const panel = createNotePanel(section.id, options, cleanups);
    noteButton.setAttribute("aria-controls", panel.id);
    noteButton.setAttribute("aria-expanded", "false");
    panel.hidden = true;

    cleanups.push(listen(bookmark, "click", () => {
      const previous = options.preferences.bookmarks;
      const bookmarks = new Set(options.preferences.bookmarks);
      const adding = !bookmarks.has(section.id);
      if (adding) bookmarks.add(section.id);
      else bookmarks.delete(section.id);
      options.preferences.bookmarks = [...bookmarks];
      syncBookmark(bookmark, adding);
      if (!persistExplicitly(options)) {
        options.preferences.bookmarks = previous;
        syncBookmark(bookmark, !adding);
        renderBookmarkList(options);
        return;
      }
      renderBookmarkList(options);
      options.announce(adding ? "Seção adicionada aos marcadores." : "Seção removida dos marcadores.");
    }));
    cleanups.push(listen(noteButton, "click", () => {
      panel.hidden = !panel.hidden;
      noteButton.setAttribute("aria-expanded", String(!panel.hidden));
      if (!panel.hidden) panel.querySelector<HTMLTextAreaElement>("textarea")?.focus();
    }));

    tools.append(bookmark, noteButton, panel);
    heading.after(tools);
    syncBookmark(bookmark, options.preferences.bookmarks.includes(section.id));
  }

  renderBookmarkList(options);
  cleanups.push(mountLineAnnotations(options));
  cleanups.push(mountBookmarkFinder());
  cleanups.push(listen(document, "click", ((event: Event) => {
    const target = event.target as Element;
    const link = target.closest<HTMLAnchorElement>("[data-bookmark-link]");
    const mouse = event as MouseEvent;
    if (link && !event.defaultPrevented && !mouse.ctrlKey && !mouse.metaKey && !mouse.shiftKey && !mouse.altKey) {
      event.preventDefault();
      const section = options.article.querySelector<HTMLElement>(link.hash);
      document.querySelector<HTMLButtonElement>("[data-reader-drawer-close]")?.click();
      if (location.hash !== link.hash) history.pushState(history.state, "", link.hash);
      revealHash(options.article);
      const heading = section?.querySelector<HTMLElement>("h2, h3");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
    const remove = target.closest<HTMLButtonElement>("[data-remove-bookmark]");
    if (remove?.dataset.removeBookmark) {
      const previous = options.preferences.bookmarks;
      options.preferences.bookmarks = options.preferences.bookmarks.filter((id) => id !== remove.dataset.removeBookmark);
      if (!persistExplicitly(options)) {
        options.preferences.bookmarks = previous;
        renderBookmarkList(options);
        return;
      }
      renderBookmarkList(options);
      const toggle = options.article.querySelector<HTMLButtonElement>(`[data-bookmark-section="${CSS.escape(remove.dataset.removeBookmark)}"]`);
      if (toggle) syncBookmark(toggle, false);
      options.announce("Seção removida dos marcadores.");
    }
  }) as EventListener));

  return () => cleanups.reverse().forEach((cleanup) => cleanup());
}

function mountBookmarkFinder(): () => void {
  const panel = document.querySelector<HTMLDetailsElement>(".bookmark-panel");
  const content = panel?.querySelector<HTMLElement>(".bookmark-panel__content");
  const summary = panel?.querySelector<HTMLElement>("summary");
  if (!panel || !content || !summary) return () => undefined;
  const groups = Array.from(content.querySelectorAll<HTMLElement>(".bookmark-panel__group"));
  const shortcut = document.createElement("button");
  shortcut.type = "button";
  shortcut.className = "icon-button bookmark-shortcut";
  shortcut.title = "Abrir marcadores (Alt+Shift+B)";
  shortcut.setAttribute("aria-label", "Abrir marcadores");
  shortcut.setAttribute("aria-keyshortcuts", "Alt+Shift+B");
  const counter = document.createElement("span");
  counter.dataset.bookmarkCount = "";
  shortcut.append(counter);
  document.body.append(shortcut);

  const filter = document.createElement("input");
  filter.type = "search";
  filter.placeholder = "Filtrar marcadores";
  filter.setAttribute("aria-label", "Filtrar marcadores e rascunhos");
  filter.className = "bookmark-panel__filter";
  const result = document.createElement("p");
  result.className = "bookmark-panel__result";
  result.setAttribute("role", "status");
  content.prepend(filter, result);
  const refresh = () => {
    const query = normalizeText(filter.value);
    let count = 0;
    let matches = 0;
    for (const group of groups) {
      let visible = 0;
      for (const item of group.querySelectorAll<HTMLElement>(".bookmark-list__item")) {
        item.hidden = Boolean(query) && !normalizeText(item.textContent ?? "").includes(query);
        if (!item.hidden) visible++;
        count++;
      }
      group.hidden = Boolean(query) && visible === 0;
      matches += visible;
    }
    shortcut.hidden = count === 0;
    counter.textContent = String(count);
    filter.hidden = count < 2 && !query;
    result.hidden = !query;
    result.textContent = matches ? `${matches} de ${count}` : "Nenhum marcador encontrado.";
  };
  const observer = new MutationObserver(refresh);
  groups.forEach((group) => observer.observe(group, { childList: true, subtree: true }));
  refresh();
  const open = () => {
    panel.open = true;
    const drawerButton = document.querySelector<HTMLButtonElement>("[data-reader-drawer-open]");
    if (drawerButton?.getAttribute("aria-expanded") === "false") drawerButton.click();
    requestAnimationFrame(() => {
      summary.focus({ preventScroll: true });
      panel.scrollIntoView({ block: "start" });
    });
  };
  const cleanups = [
    listen(shortcut, "click", open),
    listen(filter, "input", refresh),
    listen(filter, "keydown", (event) => {
      if (event.key !== "Escape" || !filter.value) return;
      event.preventDefault();
      event.stopPropagation();
      filter.value = "";
      refresh();
    }),
    listen(document, "keydown", (event) => {
      if (event.code !== "KeyB" || !event.altKey || !event.shiftKey || event.metaKey || event.ctrlKey) return;
      if (document.querySelector("dialog[open], body.menu-open")) return;
      event.preventDefault();
      open();
    }),
  ];
  return () => {
    observer.disconnect();
    cleanups.forEach((cleanup) => cleanup());
    shortcut.remove();
    filter.remove();
    result.remove();
  };
}

function createNotePanel(
  sectionId: string,
  options: NotesBookmarksOptions,
  cleanups: Array<() => void>,
): HTMLElement {
  const panel = document.createElement("div");
  panel.className = "notes-panel";
  panel.id = `reader-note-${sectionId}`;
  const label = document.createElement("label");
  label.textContent = "Sua nota privada neste navegador";
  const textarea = document.createElement("textarea");
  textarea.rows = 4;
  textarea.maxLength = 4000;
  textarea.value = options.preferences.notes[sectionId] ?? "";
  label.append(textarea);
  const footer = document.createElement("div");
  footer.className = "notes-panel__actions";
  const status = document.createElement("span");
  status.className = "notes-panel__status";
  status.textContent = textarea.value ? "Nota salva localmente" : "";
  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Apagar nota";
  footer.append(status, remove);
  panel.append(label, footer);

  let timer = 0;
  cleanups.push(listen(textarea, "input", () => {
    window.clearTimeout(timer);
    const value = textarea.value.trim();
    if (value) options.preferences.notes[sectionId] = value;
    else delete options.preferences.notes[sectionId];
    status.textContent = "Salvando…";
    timer = window.setTimeout(() => {
      const saved = persistExplicitly(options);
      status.textContent = saved ? (value ? "Nota salva localmente" : "") : "Não foi possível salvar";
    }, 220);
  }));
  cleanups.push(() => window.clearTimeout(timer));
  cleanups.push(listen(remove, "click", () => {
    if (!textarea.value && !options.preferences.notes[sectionId]) return;
    if (!window.confirm("Apagar esta nota local?")) return;
    const previous = options.preferences.notes[sectionId];
    textarea.value = "";
    delete options.preferences.notes[sectionId];
    if (!persistExplicitly(options)) {
      if (previous !== undefined) options.preferences.notes[sectionId] = previous;
      textarea.value = previous ?? "";
      status.textContent = "Não foi possível apagar";
      return;
    }
    status.textContent = "Nota apagada";
  }));
  return panel;
}

function syncBookmark(button: HTMLButtonElement, marked: boolean): void {
  button.setAttribute("aria-pressed", String(marked));
  button.textContent = marked ? "★ Marcado" : "☆ Marcar";
}

function renderBookmarkList(options: NotesBookmarksOptions): void {
  const host = document.querySelector<HTMLElement>("[data-section-bookmark-list]");
  const valid = options.preferences.bookmarks.filter((id) => options.article.querySelector(`#${CSS.escape(id)}`));
  options.preferences.bookmarks = valid;
  updateBookmarkCount(options);
  if (!host) return;
  host.replaceChildren();
  if (!valid.length) {
    const empty = document.createElement("p");
    empty.className = "enrichment-empty";
    empty.textContent = "Nenhuma seção marcada ainda. Use ☆ Marcar junto ao título de uma seção.";
    host.append(empty);
    return;
  }
  const list = document.createElement("ul");
  list.className = "bookmark-list";
  for (const id of valid) {
    const section = options.article.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    const item = document.createElement("li");
    item.className = "bookmark-list__item";
    const link = document.createElement("a");
    link.href = `#${id}`;
    link.dataset.bookmarkLink = "";
    link.className = "bookmark-list__link";
    link.textContent = section?.querySelector("h2, h3")?.textContent?.trim() ?? id;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.dataset.removeBookmark = id;
    remove.setAttribute("aria-label", `Remover marcador ${link.textContent}`);
    remove.className = "bookmark-list__remove";
    remove.textContent = "×";
    item.append(link, remove);
    list.append(item);
  }
  host.append(list);
}

function persistExplicitly(options: NotesBookmarksOptions): boolean {
  if (options.persistNow) return options.persistNow();
  options.persist();
  return true;
}
