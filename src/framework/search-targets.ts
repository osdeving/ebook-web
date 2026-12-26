import type { SearchKind } from "../lib/discovery";

export const SOURCE_TARGET_SELECTOR = [
  "section[id]",
  ".semantic[id]",
  ".algorithm[id]",
  ".proof[id]",
  ".exercise[id]",
  ".equation[id]",
  ".numbered-equation[id]",
  "figure[id]",
  ".figure[id]",
  ".table-wrap[id]",
  "table[id]",
].join(",");

export function compactText(value: string): string {
  return value.replace(/\s+/gu, " ").trim();
}

export function describeSourceNode(node: HTMLElement): { title: string; kind: SearchKind; kindLabel: string } {
  if (node.matches(".exercise")) {
    const number = compactText(node.querySelector(".exercise-number")?.textContent ?? node.id.replace("exercicio-", ""));
    return { title: `Exercício ${number.replace(/\.$/u, "")}`, kind: "exercise", kindLabel: "Exercício" };
  }
  if (node.matches(".algorithm")) {
    const title = compactText(node.querySelector("h3, h4, strong")?.textContent ?? node.id);
    return { title, kind: "algorithm", kindLabel: "Algoritmo" };
  }
  if (node.matches(".semantic")) {
    const label = compactText(node.querySelector(".semantic-label")?.textContent ?? "");
    const explicitTitle = compactText(node.querySelector(".semantic-title")?.textContent ?? "");
    const namedTerm = compactText(node.querySelector("p strong")?.textContent ?? "");
    const title = [label, explicitTitle || namedTerm].filter(Boolean).join(" · ");
    return { title: title || "Resultado", kind: semanticKind(node), kindLabel: label || namedTerm };
  }
  if (node.matches(".equation, .numbered-equation")) {
    const number = compactText(node.querySelector(".equation-number")?.textContent ?? node.id);
    return { title: `Equação ${number}`, kind: "equation", kindLabel: "Equação" };
  }
  if (node.matches("figure, .figure")) {
    const caption = compactText(node.querySelector("figcaption")?.textContent ?? node.id);
    return { title: caption, kind: "figure", kindLabel: "Figura" };
  }
  if (node.matches(".table-wrap, table")) {
    const caption = compactText(node.querySelector("caption")?.textContent ?? node.id);
    return { title: caption, kind: "table", kindLabel: "Tabela" };
  }
  const heading = compactText(node.querySelector("h2, h3")?.textContent ?? node.id);
  return { title: heading, kind: "section", kindLabel: "Seção" };
}

function semanticKind(node: HTMLElement): SearchKind {
  if (node.classList.contains("definition")) return "definition";
  if (node.classList.contains("theorem")) return "theorem";
  if (node.classList.contains("proposition")) return "proposition";
  if (node.classList.contains("corollary")) return "corollary";
  if (node.classList.contains("example")) return "example";
  if (node.classList.contains("proof")) return "proof";
  return "remark";
}
