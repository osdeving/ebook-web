import { trustedHtml } from "../../../../framework/trusted-html";
import type { EnrichmentDefinition, EnrichmentMountContext } from "../../../../framework/types";

export const practice73Coordenadas: EnrichmentDefinition = Object.freeze({
  id: "practice-7-3-coordenadas",
  layer: "practice",
  anchor: "sec-7-3",
  title: "As coordenadas de um ponto em outra base",
  kicker: "Prática",
  collapsible: true,
  content: trustedHtml(String.raw`
    <div class="practice-widget">
      <p class="practice-prompt">Na base usual do plano, o vetor \(\mathbf p\) tem coordenadas \((3,0)\). Na base formada por \(\mathbf u=(2,1)\) e \(\mathbf v=(1,2)\), quais são os coeficientes \(a\) e \(b\) que satisfazem \(\mathbf p=a\mathbf u+b\mathbf v\)?</p>
      <form class="practice-widget" data-interactive-only>
        <label class="practice-input-label">Coeficiente de u
          <input class="practice-input" type="number" step="any" required name="a">
        </label>
        <label class="practice-input-label">Coeficiente de v
          <input class="practice-input" type="number" step="any" required name="b">
        </label>
        <div class="practice-actions">
          <button type="submit">Verificar</button>
          <button type="reset">Recomeçar</button>
        </div>
        <p class="practice-feedback" role="status" aria-live="polite" data-practice-feedback></p>
      </form>
      <details class="practice-solution">
        <summary>Ver resolução comentada</summary>
        <div>
          <p>O determinante da matriz com linhas \(\mathbf u\) e \(\mathbf v\) é \(2\cdot2-1\cdot1=3\). Pela Proposição 7.11, esses vetores formam uma base.</p>
          <p>Igualando as duas coordenadas, encontramos o sistema</p>
          <div class="display-math">\[2a+b=3,\qquad a+2b=0.\]</div>
          <p>Da segunda equação vem \(a=-2b\). Substituindo na primeira, obtemos \(-3b=3\), logo \(b=-1\) e \(a=2\).</p>
          <p>Na nova base, as coordenadas são \((2,-1)\). Para conferir, caminhe duas vezes na direção de \(\mathbf u\) e uma vez no sentido oposto a \(\mathbf v\).</p>
          <div class="display-math">\[2(2,1)-(1,2)=(4,2)-(1,2)=(3,0).\]</div>
        </div>
      </details>
    </div>
  `),
  initialize({ host }: EnrichmentMountContext) {
    const form = host.querySelector("form");
    const a = form?.querySelector<HTMLInputElement>('[name="a"]');
    const b = form?.querySelector<HTMLInputElement>('[name="b"]');
    const feedback = form?.querySelector<HTMLElement>("[data-practice-feedback]");
    if (!form || !a || !b || !feedback) return;

    const verify = (event: Event) => {
      event.preventDefault();
      const x = 2 * a.valueAsNumber + b.valueAsNumber;
      const y = a.valueAsNumber + 2 * b.valueAsNumber;
      const correct = x === 3 && y === 0;
      feedback.dataset.result = correct ? "correct" : "incorrect";
      if (correct) {
        feedback.textContent = "Certo. A combinação chega a (3, 0), com duas cópias de u e uma de −v.";
      } else if (y !== 0) {
        feedback.textContent = "A segunda coordenada precisa ser zero. Ajuste os coeficientes para que a + 2b = 0.";
      } else {
        feedback.textContent = "A segunda coordenada já está correta. Agora ajuste a primeira para que 2a + b = 3.";
      }
    };
    const clear = () => {
      feedback.textContent = "";
      delete feedback.dataset.result;
    };
    form.addEventListener("submit", verify);
    form.addEventListener("input", clear);
    form.addEventListener("reset", clear);
    return () => {
      form.removeEventListener("submit", verify);
      form.removeEventListener("input", clear);
      form.removeEventListener("reset", clear);
    };
  },
});
