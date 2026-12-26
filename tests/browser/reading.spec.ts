import { expect, test } from "@playwright/test";

test("a biblioteca encontra uma seção sem acentos e retoma a leitura", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  await page.locator(".library-filters input").fill("curvas elipticas");
  await expect(page.locator(".chapter-card")).toHaveCount(1);
  await page.locator(".chapter-card h3 a").click();
  await expect(page.locator("html")).toHaveAttribute("data-reader-ready", "true");
  await expect(page.locator(".book-figure")).toHaveCount(4);
  await expect(page.locator("#tab-6-1 tbody td")).toHaveCount(81);
  await page.locator("#sec-6-2").evaluate((section) => section.scrollIntoView({ behavior: "instant" }));
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(localStorage.getItem("ebook-web.ch06.reader.v1") ?? "{}").value?.lastSection,
  )).toBe("sec-6-2");
  await page.goto("/");
  const resume = page.getByRole("link", { name: "Continuar leitura" });
  await expect(resume).toHaveAttribute("href", "/chapters/ch06/#sec-6-2");
  await resume.click();
  await expect(page.locator("#sec-6-2 h2")).toBeInViewport();
});

test("o paralelogramo responde à altura e mantém a área quando o lado desliza", async ({ page }) => {
  await page.goto("/chapters/ch07/#lab-7-4-paralelogramo");
  const lab = page.locator("#lab-7-4-paralelogramo");
  const area = lab.locator("[data-lab-result]");
  await expect(area).toContainText("4 × 3 = 12");
  await lab.locator("[data-shift]").press("ArrowRight");
  await expect(area).toContainText("(2, 3). Área = 4 × 3 = 12");
  await lab.locator("[data-height]").press("ArrowUp");
  await expect(area).toContainText("4 × 4 = 16");
  await lab.getByRole("button", { name: "Restaurar a figura" }).click();
  await expect(area).toContainText("4 × 3 = 12");
});
