// Optional browser verification after test-progression-hardening-v1.mts --write-preview.
// Pass an installed Playwright module path; never part of the local-only test command.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const loadModule = createRequire(import.meta.url);
const { chromium } = loadModule(process.argv[2] || "playwright");
const routes = JSON.parse(readFileSync("/tmp/cpg-step21-preview/routes.json", "utf8"));

(async () => {
  const browser = await chromium.launch({ headless: true });
  for (const width of [390, 1440]) for (const theme of ["light", "dark"]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, deviceScaleFactor: 1 });
    await context.addInitScript((theme) => {
      document.addEventListener("DOMContentLoaded", () => document.documentElement.classList.toggle("dark", theme === "dark"));
    }, theme);
    await context.route("http://step21.local/**", async (route) => {
      const url = new URL(route.request().url());
      const file = routes[url.pathname + url.search];
      await route.fulfill(file ? { status: 200, contentType: "text/html; charset=utf-8", body: readFileSync(file, "utf8") } : { status: 404, body: "Unknown preview route" });
    });
    const page = await context.newPage();
    let minimumContrast = Infinity;
    for (const path of Object.keys(routes)) {
      await page.goto("http://step21.local" + path);
      await page.evaluate(() => document.fonts.ready);
      const report = await page.evaluate(() => {
        const controls = [...document.querySelectorAll("a, button, summary")];
        const touch = controls.filter((el) => el.getBoundingClientRect().height < 44).map((el) => el.textContent);
        const overflow = [...document.querySelectorAll("main, section, li, h1, h2, h3, dl, dt, dd")]
          .filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => ({ tag: el.tagName, text: el.textContent.slice(0, 60) }));
        const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const rgba = (color) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
        const blend = (fg, bg) => fg.slice(0, 3).map((n, i) => n * fg[3] / 255 + bg[i] * (1 - fg[3] / 255));
        const background = (el) => {
          const chain = []; for (let item = el; item; item = item.parentElement) chain.unshift(item);
          return chain.reduce((bg, item) => blend(rgba(getComputedStyle(item).backgroundColor), bg), [255, 255, 255]);
        };
        const luminance = (rgb) => rgb.map((n) => { const s = n / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; })
          .reduce((n, value, i) => n + value * [0.2126, 0.7152, 0.0722][i], 0);
        const contrast = [...document.querySelectorAll("h1,h2,h3,p,dt,dd,a,button,summary")].map((el) => {
          const style = getComputedStyle(el); const bg = background(el); const fg = blend(rgba(style.color), bg);
          const a = luminance(fg), b = luminance(bg);
          const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          const size = parseFloat(style.fontSize), weight = parseFloat(style.fontWeight);
          const threshold = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5;
          return { text: el.textContent.slice(0, 60), ratio, threshold };
        });
        const headings = [...document.querySelectorAll("h1,h2,h3")].map((el) => Number(el.tagName[1]));
        const headingGaps = headings.filter((level, i) => i > 0 && level > headings[i - 1] + 1);
        const svgLabels = [...document.querySelectorAll("svg[role=img]")].every((el) =>
          el.getAttribute("aria-labelledby")?.split(" ").every((id) => document.getElementById(id)));
        return { pageWidth: document.documentElement.scrollWidth, overflow, touch, headingGaps, svgLabels,
          minimumContrast: Math.min(...contrast.map((c) => c.ratio)), contrastFailures: contrast.filter((c) => c.ratio < c.threshold) };
      });
      assert.equal(report.pageWidth, width, path + JSON.stringify(report));
      assert.deepEqual(report.overflow, [], path + JSON.stringify(report));
      assert.deepEqual(report.touch, [], path + JSON.stringify(report));
      assert.deepEqual(report.headingGaps, [], path);
      assert.equal(report.svgLabels, true, path);
      assert.deepEqual(report.contrastFailures, [], path + JSON.stringify(report));
      minimumContrast = Math.min(minimumContrast, report.minimumContrast);
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => {
        const el = document.activeElement, style = getComputedStyle(el);
        return ["A", "BUTTON"].includes(el.tagName) && el.matches(":focus-visible") && (parseFloat(style.outlineWidth) > 0 || style.boxShadow !== "none");
      }), true, path + " visible keyboard focus");
      if (["/protected", "/protected/progression", "/protected/knowledge", "/protected/brain", "/protected/brain/politics-institutions"].includes(path)) {
        await page.screenshot({ path: `/tmp/cpg-step21-preview/${path.split("/").filter(Boolean).join("-")}-${width}-${theme}.png`, fullPage: true });
      }
    }
    await page.goto("http://step21.local/protected");
    await page.getByRole("link", { name: "Voir ma progression", exact: true }).click();
    await page.waitForURL("**/protected/progression");
    await page.getByRole("link", { name: "Retour à l’accueil", exact: true }).click();
    await page.getByRole("link", { name: "Voir ma connaissance", exact: true }).click();
    await page.getByRole("link", { name: "À revoir", exact: true }).click();
    assert.equal(await page.locator("main li").count(), 1);
    assert.equal(await page.getByRole("link", { name: /S’entraîner/ }).count(), 1);
    await page.getByRole("link", { name: "← Retour à l’accueil", exact: true }).click();
    await page.getByRole("link", { name: "Explorer mon cerveau", exact: true }).click();
    await page.getByRole("link", { name: "Politique & Institutions", exact: true }).click();
    await page.getByRole("link", { name: "← Mon cerveau", exact: true }).click();
    await page.getByRole("link", { name: "← Retour à l’accueil", exact: true }).click();
    assert.equal(new URL(page.url()).pathname, "/protected");
    console.log(JSON.stringify({ width, theme, pages: Object.keys(routes).length, overflow: 0, focus: "pass", touch: "44px+", navigation: "pass", minimumContrast: Number(minimumContrast.toFixed(2)) }));
    await context.close();
  }
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
