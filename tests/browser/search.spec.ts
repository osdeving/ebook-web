import { expect, test } from "@playwright/test";

test("a busca global restaura o filtro e navega por teclado", async ({ page }) => {
  await page.goto("/search/?q=ex.+1.25&tipo=exercise&capitulo=ch01");
  const input = page.locator("[data-global-search-query]");
  const first = page.locator(".global-search-result a").first();
  await expect(first).toHaveAttribute("href", /\/chapters\/ch01\/#exercicio-1-25$/);
  await expect(page.locator("[data-global-search-kind]")).toHaveValue("exercise");
  await expect(page.locator("[data-global-search-chapter]")).toHaveValue("ch01");
  await expect(first.locator("mark").first()).toHaveText("Exercício");
  await input.press("ArrowDown");
  await expect(first).toBeFocused();
  await first.press("Escape");
  await expect(input).toBeFocused();
});

test("a busca móvel fecha o painel e leva ao exercício escolhido", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/chapters/ch01/");
  await expect(page.locator("html")).toHaveAttribute("data-reader-ready", "true", { timeout: 45_000 });
  await page.locator("[data-reader-drawer-open]").click();
  const search = page.locator("[data-reader-search]");
  await search.fill("ex. 1.25");
  await expect(page.locator("[data-reader-search-results] a").first()).toHaveAttribute("href", "#exercicio-1-25");
  await search.press("Enter");
  await expect(page).toHaveURL(/#exercicio-1-25$/);
  await expect(page.locator("[data-reader-drawer-open]")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#exercicio-1-25")).toBeInViewport();
});
