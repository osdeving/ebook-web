import { recoverSourceOffset, sourceSectionStamp } from "./source-position";
import type { ReaderPreferences } from "./types";

// Na primeira migração, os leitores ainda não têm identificadores por seção.
// Estes hashes correspondem à edição publicada antes da revisão de dezembro.
const revisedSections: Record<string, readonly string[]> = {
  "5ce4847d9dd0a9f2df5e3bfe461e1b48e31b9b92f1f7fdf64cd96cbf1e717f4c": ["sec-1-1", "sec-1-2", "sec-1-3", "sec-1-4", "sec-1-6"],
  "edcbb6db451e1bfce00264e02b41f1597f760d1d06290f05bbe8d662257b8b91": ["sec-2-1", "sec-2-2"],
  "6c9dfb0f00f6ce11a715fae0092b11b53d9f0e76c9a5a4dec4b215a46ace1180": ["sec-3-4-1"],
};

export function reconcileAnnotations(article: HTMLElement, preferences: ReaderPreferences, sourceHash?: string): void {
  const previous = preferences.sourceHash;
  const changed = Boolean(sourceHash && sourceHash !== previous);
  const revised = previous ? revisedSections[previous] : undefined;
  const stamps = new Map<string, string | undefined>();
  for (const item of [...preferences.textBookmarks, ...preferences.inkNotes]) {
    if (!stamps.has(item.sectionId)) stamps.set(item.sectionId, sourceSectionStamp(article, item.sectionId));
    const stamp = stamps.get(item.sectionId);
    const unchanged = item.sectionStamp
      ? item.sectionStamp === stamp
      : !changed || Boolean(revised && !revised.includes(item.sectionId));
    if (!stamp || item.detached || !unchanged) {
      // Uma posição antiga sem correspondência fica acessível no painel.
      const offset = stamp && "quote" in item
        ? recoverSourceOffset(article, item.sectionId, item.quote)
        : undefined;
      if (offset === undefined) {
        item.detached = true;
        continue;
      }
      item.offset = offset;
      delete item.detached;
    }
    item.sectionStamp = stamp;
  }
  if (sourceHash) preferences.sourceHash = sourceHash;
}
