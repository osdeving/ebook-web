import { trustedHtml } from "../../../../framework/trusted-html";
import type { EnrichmentDefinition, EnrichmentMountContext } from "../../../../framework/types";

function draw(canvas: HTMLCanvasElement, shift: number, height: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const colors = getComputedStyle(canvas);
  const ink = colors.getPropertyValue("--ink");
  const unit = 60;
  const x = (value: number) => 240 + value * unit;
  const y = (value: number) => 310 - value * unit;

  ctx.fillStyle = colors.getPropertyValue("--surface-raised");
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = colors.getPropertyValue("--line-strong");
  for (let col = -3; col <= 7; col++) {
    for (let row = 0; row <= 4; row++) {
      ctx.beginPath();
      ctx.arc(x(col), y(row), 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.beginPath();
  ctx.moveTo(x(0), y(0));
  ctx.lineTo(x(4), y(0));
  ctx.lineTo(x(4 + shift), y(height));
  ctx.lineTo(x(shift), y(height));
  ctx.closePath();
  ctx.fillStyle = colors.getPropertyValue("--layer-lab-soft");
  ctx.fill();
  ctx.strokeStyle = colors.getPropertyValue("--layer-lab");
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 6]);
  ctx.beginPath();
  ctx.moveTo(x(shift), y(height));
  ctx.lineTo(x(shift), y(0));
  ctx.lineTo(x(0), y(0));
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = ink;
  ctx.font = "bold 26px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("u = (4, 0)", x(2), y(0) + 38);
  ctx.fillText(`v = (${shift}, ${height})`, x(shift), y(height) - 16);
  ctx.textAlign = shift < -1 ? "left" : "right";
  const labelX = x(shift) + (shift < -1 ? 14 : -14);
  ctx.fillText(`h = ${height}`, labelX, y(height / 2) + 8);
}

export const lab74Paralelogramo: EnrichmentDefinition = Object.freeze({
  id: "lab-7-4-paralelogramo",
  layer: "lab",
  anchor: "sec-7-4",
  title: "O que muda quando o lado desliza?",
  kicker: "Laboratório",
  collapsible: true,
  content: trustedHtml(String.raw`
    <p class="lab-intro">A base mede quatro unidades. Deslize o lado de cima e acompanhe a linha tracejada que marca a altura. Depois mude a altura e compare as áreas.</p>
    <div class="lab-controls" data-interactive-only>
      <label class="lab-range-label">Deslocamento horizontal
        <input type="range" min="-3" max="3" step="1" value="1" data-shift>
      </label>
      <label class="lab-range-label">Altura
        <input type="range" min="1" max="4" step="1" value="3" data-height>
      </label>
    </div>
    <div data-lab-visual>
      <canvas width="720" height="370" role="img" aria-label="Paralelogramo com base horizontal e altura tracejada."></canvas>
    </div>
    <p class="lab-result" role="status" aria-live="polite" data-lab-result></p>
    <div class="lab-actions" data-interactive-only>
      <button type="button" data-reset>Restaurar a figura</button>
    </div>
    <p>Com \(\mathbf u=(4,0)\) e \(\mathbf v=(s,h)\), a área é \(|4h-0\cdot s|=4h\). O deslocamento \(s\) muda o ângulo entre os lados, mas deixa a área intacta.</p>
    <p>Quando \(s=0\), os vetores são perpendiculares. Nesse caso a área também é o produto dos comprimentos dos dois lados, como na igualdade da Proposição 7.19.</p>
  `),
  initialize({ host }: EnrichmentMountContext) {
    const shift = host.querySelector<HTMLInputElement>("[data-shift]");
    const height = host.querySelector<HTMLInputElement>("[data-height]");
    const output = host.querySelector<HTMLElement>("[data-lab-result]");
    const canvas = host.querySelector("canvas");
    const reset = host.querySelector<HTMLButtonElement>("[data-reset]");
    if (!shift || !height || !output || !canvas || !reset) return;

    const redraw = () => draw(canvas, shift.valueAsNumber, height.valueAsNumber);
    const render = () => {
      redraw();
      output.textContent = `v = (${shift.value}, ${height.value}). Área = 4 × ${height.value} = ${4 * height.valueAsNumber} unidades quadradas.`;
    };
    const restore = () => {
      shift.value = shift.defaultValue;
      height.value = height.defaultValue;
      render();
    };
    const theme = new MutationObserver(redraw);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    shift.addEventListener("input", render);
    height.addEventListener("input", render);
    reset.addEventListener("click", restore);
    render();

    return () => {
      theme.disconnect();
      shift.removeEventListener("input", render);
      height.removeEventListener("input", render);
      reset.removeEventListener("click", restore);
    };
  },
});
