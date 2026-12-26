import { trustedHtml } from "../../../../framework/trusted-html";
import type { EnrichmentDefinition, EnrichmentMountContext } from "../../../../framework/types";

export const practice61Reflexao: EnrichmentDefinition = Object.freeze({
  id: "practice-6-1-reflexao",
  layer: "practice",
  anchor: "ex-6-1",
  title: "A reta horizontal e o terceiro ponto",
  kicker: "Prática",
  collapsible: true,
  content: trustedHtml(String.raw`
    <div class="practice-widget">
      <p class="practice-prompt">Na curva \(y^2=x^3-x+1\), marque os pontos \(P=(-1,1)\) e \(Q=(0,1)\). A reta que passa pelos dois é horizontal. Onde fica \(P\oplus Q\)?</p>
      <form data-interactive-only>
        <fieldset class="practice-options">
          <legend>Escolha o ponto que representa a soma.</legend>
          <label class="practice-option"><input type="radio" name="ponto" value="intersecao"><span>\((1,1)\)</span></label>
          <label class="practice-option"><input type="radio" name="ponto" value="soma"><span>\((1,-1)\)</span></label>
          <label class="practice-option"><input type="radio" name="ponto" value="reflexo"><span>\((-1,-1)\)</span></label>
        </fieldset>
        <div class="practice-actions">
          <button type="submit">Verificar</button>
          <button type="reset">Recomeçar</button>
        </div>
        <p class="practice-feedback" role="status" data-practice-feedback></p>
      </form>
      <details class="practice-hint">
        <summary>Ver uma pista</summary>
        <p>Substitua \(y=1\) na equação da curva e fatorize \(x^3-x\). Duas raízes são as abscissas de \(P\) e \(Q\).</p>
      </details>
      <details class="practice-solution">
        <summary>Ver resolução comentada</summary>
        <div>
          <p>A reta \(y=1\) encontra a curva onde \(1=x^3-x+1\). Portanto, \(x(x-1)(x+1)=0\).</p>
          <p>As raízes \(-1\) e \(0\) correspondem a \(P\) e \(Q\). A raiz \(1\) dá o terceiro ponto \(R=(1,1)\).</p>
          <p>Ao refletir \(R\) em relação ao eixo \(X\), conservamos a abscissa e trocamos o sinal da ordenada. Assim, \(P\oplus Q=(1,-1)\).</p>
        </div>
      </details>
    </div>
  `),
  initialize({ host }: EnrichmentMountContext) {
    const form = host.querySelector("form");
    const feedback = host.querySelector<HTMLElement>("[data-practice-feedback]");
    if (!form || !feedback) return;

    const messages = new Map([
      ["intersecao", "Você encontrou o terceiro ponto. Agora reflita esse ponto em relação ao eixo X."],
      ["soma", "Correto. O terceiro ponto de interseção é (1, 1). A reflexão troca o sinal da ordenada."],
      ["reflexo", "Esse é o reflexo de P. Procure primeiro o terceiro ponto da reta sobre a curva."],
    ]);
    const clear = () => {
      feedback.textContent = "";
      delete feedback.dataset.result;
    };
    const verify = (event: Event) => {
      event.preventDefault();
      const choice = form.querySelector<HTMLInputElement>("input:checked");
      if (!choice) {
        feedback.textContent = "Escolha um dos pontos antes de verificar.";
        return;
      }
      feedback.dataset.result = choice.value === "soma" ? "correct" : "incorrect";
      feedback.textContent = messages.get(choice.value) ?? "";
    };
    form.addEventListener("submit", verify);
    form.addEventListener("change", clear);
    form.addEventListener("reset", clear);
    return () => {
      form.removeEventListener("submit", verify);
      form.removeEventListener("change", clear);
      form.removeEventListener("reset", clear);
    };
  },
});
