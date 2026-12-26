import { useEffect, useMemo, useState } from "react";
import { normalizeText } from "../../framework/dom";
import { createSafeStorage, defaultPreferences, validatePreferences, recentChapterStorage } from "../../framework/storage";

export interface ChapterSummary {
  slug: string;
  number: string;
  title: string;
  description: string;
  href: string;
  sections: number;
  partial: boolean;
  toc: readonly { id: string; title: string; number: string }[];
  counts: Record<"explanation" | "lab" | "practice" | "history" | "reading", number>;
}

interface Props {
  chapters: ChapterSummary[];
}

const singularLabels = {
  explanation: "explicação",
  lab: "laboratório",
  practice: "prática",
  history: "história",
  reading: "leitura",
} as const;

const layerLabels = {
  explanation: "explicações",
  lab: "laboratórios",
  practice: "práticas",
  history: "histórias",
  reading: "leituras",
} as const;

export default function ChapterLibrary({ chapters }: Props) {
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [layer, setLayer] = useState<keyof typeof layerLabels | "all">("all");
  const [recent, setRecent] = useState<{ href: string; label: string }>();
  useEffect(() => {
    const refresh = () => {
      const slug = recentChapterStorage().load();
      const chapter = chapters.find((item) => item.slug === slug);
      const sectionId = chapter && createSafeStorage(
        "ebook-web." + slug + ".reader.v1", defaultPreferences, validatePreferences,
      ).load().lastSection;
      const section = chapter?.toc.find((item) => item.id === sectionId);
      setRecent(chapter && section ? {
        href: chapter.href + "#" + section.id,
        label: section.number + " · " + section.title,
      } : undefined);
    };
    refresh();
    setReady(true);
    window.addEventListener("pageshow", refresh);
    return () => window.removeEventListener("pageshow", refresh);
  }, [chapters]);

  const visible = useMemo(() => {
    const normalized = normalizeText(query);
    return chapters.filter((chapter) => {
      const textMatches = !normalized || normalizeText(`${chapter.title} ${chapter.description}`).includes(normalized)
        || chapter.toc.some((item) => normalizeText(item.number + " " + item.title).includes(normalized));
      const layerMatches = layer === "all" || chapter.counts[layer] > 0;
      return textMatches && layerMatches;
    });
  }, [chapters, layer, query]);

  return (
    <>
      <header className="library-hero" id="page-content">
        <div className="library-hero__copy">
          <p className="library-kicker">2ª edição · Tradução de estudo</p>
          <h1>Introdução à <em>criptografia matemática</em></h1>
          <p>Jeffrey Hoffstein, Jill Pipher e Joseph H. Silverman</p>
          <div className="library-actions">
            <a className="library-start" href={recent?.href ?? chapters[0]?.href ?? "#library-title"}>
              {recent ? "Continuar leitura" : "Começar a ler"} <span aria-hidden="true">→</span>
            </a>
            <a href="#library-title">Ver capítulos</a>
          </div>
          {recent && <p className="library-recent">{recent.label}</p>}
        </div>
        <div className="library-cover" aria-hidden="true">
          <span>Hoffstein · Pipher · Silverman</span>
          <strong>Introdução à<br />criptografia<br />matemática</strong>
          <div className="library-engraving" />
          <small>2ª edição</small>
        </div>
      </header>
      <section className="library-browser" aria-labelledby="library-title">
        <div className="library-browser__heading">
          <h2 id="library-title">Capítulos</h2>
          <p role="status">{visible.length} de {chapters.length}</p>
        </div>
        <fieldset className="library-filters" disabled={!ready} aria-label="Filtrar capítulos">
          <label>
            <span>Buscar</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Título ou assunto"
            />
          </label>
          <label>
            <span>Recurso</span>
            <select value={layer} onChange={(event) => setLayer(event.target.value as typeof layer)}>
              <option value="all">Todos</option>
              {Object.entries(layerLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
        </fieldset>
        <div className="chapter-grid">
          {visible.map((chapter) => (
            <article className="chapter-card" key={chapter.slug}>
              <span className="chapter-card__number">{chapter.number}</span>
              <div>
                {chapter.partial && <p className="library-kicker">Seleção traduzida</p>}
                <h3><a href={chapter.href}>{chapter.title}</a></h3>
                <p>{chapter.description}</p>
                <ul aria-label="Recursos disponíveis">
                  <li>{chapter.sections} seções</li>
                  {Object.entries(chapter.counts).filter(([, count]) => count > 0).map(([kind, count]) => (
                    <li key={kind}>{count} {(count === 1 ? singularLabels : layerLabels)[kind as keyof typeof layerLabels]}</li>
                  ))}
                </ul>
              </div>
              <a className="chapter-card__open" href={chapter.href}>Abrir capítulo <span aria-hidden="true">→</span></a>
            </article>
          ))}
        </div>
        {visible.length === 0 ? <p className="library-empty">Nenhum capítulo corresponde a esses filtros.</p> : null}
      </section>
    </>
  );
}
