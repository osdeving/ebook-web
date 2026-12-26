import { parseHTML } from "linkedom";
import { describe, expect, it, vi } from "vitest";
import { findMatches, prepareSearch, renderMatch, searchTerms } from "./search-query";

const entries = prepareSearch([
  { title: "Lista", kindLabel: "Seção", searchText: "Veja o exercício 1.25." },
  { title: "Exercício 1.25", kindLabel: "Exercício", searchText: "Consulte a definição." },
  { title: "Definição", kindLabel: "Definição", searchText: "Uma função de domínio limitado." },
]);

describe("busca no livro", () => {
  it("prioriza o alvo numerado, mesmo quando outro trecho o cita antes", () => {
    expect(findMatches(entries, searchTerms("ex. 1.25"))[0]?.title).toBe("Exercício 1.25");
  });

  it("aceita termos fora de ordem, respeita aspas e ignora acentos", () => {
    expect(findMatches(entries, searchTerms("dominio FUNÇÃO"))).toHaveLength(1);
    expect(findMatches(entries, searchTerms('"dominio funcao"'))).toHaveLength(0);
    expect(findMatches(entries, searchTerms('"função de domínio"'))).toHaveLength(1);
    expect(searchTerms("   ")).toEqual([]);
  });

  it("realça a grafia original de uma ocorrência distante sem inserir HTML", () => {
    const { document } = parseHTML("<html><body></body></html>");
    vi.stubGlobal("document", document);
    try {
      const result = document.createElement("p");
      renderMatch(result, "texto ".repeat(100) + "Ação <img src=x>", searchTerms("acao"), true);
      expect(result.textContent).toContain("Ação <img src=x>");
      expect(result.querySelector("mark")?.textContent).toBe("Ação");
      expect(result.querySelector("img")).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
