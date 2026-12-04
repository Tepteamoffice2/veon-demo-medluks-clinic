// Browser checks of the homepage (Playwright from ~/.veon/tools, Chrome from ~/.veon/env.json).
// Usage: node tests/home-check.mjs [url]   (default http://localhost:4321/)
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";

const tools = process.env.VEON_TOOLS || path.join(os.homedir(), ".veon", "tools");
const require = createRequire(path.join(tools, "package.json"));
const { chromium } = require("playwright");
let executablePath;
try { executablePath = JSON.parse(fs.readFileSync(path.join(os.homedir(), ".veon", "env.json"), "utf8")).chrome_path; } catch { /* bundled */ }

const url = process.argv[2] || "http://localhost:4321/";
const results = [];
const ok = (name, pass, info = "") => { results.push({ name, pass, info }); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${info ? "  " + info : ""}`); };

const browser = await chromium.launch({ executablePath });
try {
  // 1. No horizontal scroll, key elements inside the viewport, CLS.
  for (const w of [320, 375, 390, 768, 1024, 1280, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 700 : 900 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      window.__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(600);
    const m = await page.evaluate(() => {
      const de = document.documentElement;
      const inView = (sel) => { const el = document.querySelector(sel); if (!el) return "missing"; const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= de.clientWidth + 0.5 ? "ok" : `x ${Math.round(r.left)}..${Math.round(r.right)}`; };
      const wide = [...document.querySelectorAll("body *")].filter((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || el.closest(".chips, .visually-hidden, .future-link__note, .menu__panel")) return false;
        return r.right > de.clientWidth + 1 || r.left < -1;
      }).map((el) => el.className || el.tagName).slice(0, 5);
      return { sw: de.scrollWidth, cw: de.clientWidth, h1: inView("h1"), call: inView(".hero__call"), logo: inView(".logo"), wide, cls: window.__cls };
    });
    ok(`${w}px no horizontal scroll`, m.sw <= m.cw, `scrollWidth ${m.sw} / ${m.cw}`);
    ok(`${w}px header, H1 and call inside screen`, m.h1 === "ok" && m.call === "ok" && m.logo === "ok", JSON.stringify({ h1: m.h1, call: m.call, logo: m.logo }));
    ok(`${w}px no element outside the screen`, m.wide.length === 0, m.wide.join(", "));
    ok(`${w}px CLS 0`, m.cls < 0.01, `CLS ${m.cls.toFixed(4)}`);
    if (w === 390) {
      const call = await page.locator(".hero__call").boundingBox();
      ok("390px call button above the fold (700 px)", call && call.y + call.height <= 700, `bottom ${call && Math.round(call.y + call.height)}`);
    }
    await ctx.close();
  }

  // 2. Interactions at 1440.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  ok("one H1 with the concept text", (await page.locator("h1").count()) === 1 && (await page.locator("h1").innerText()).trim() === "Медична практика і стоматологія в Івано-Франківську");
  const ids = await page.evaluate(() => [...document.querySelectorAll("main section[id]")].map((s) => s.id).join(","));
  ok("sections in concept order", ids === "hero,napriamky,zhinoche,tsiny,stomatolohiia,laboratoriia,komanda,filii", ids);
  const hrefs = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")));
  const bad = hrefs.filter((h) => !(h.startsWith("#") || h.startsWith("tel:") || /^https:\/\/(www\.)?(instagram\.com|facebook\.com|tiktok\.com|google\.com\/maps)/.test(h)));
  ok("links: only anchors, tel:, socials, map", bad.length === 0, bad.join(" "));
  ok("no link to the current client site", !hrefs.some((h) => /medluks\.clinic\//.test(h.replace("tiktok.com/@medluks.clinic.official", ""))));
  const anchorsOk = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].every((a) => document.getElementById(a.getAttribute("href").slice(1))));
  ok("all anchors resolve", anchorsOk);
  const status = await page.locator("#hero .status__text").first().innerText();
  ok("branch status computed", /відчинено|Відчинимося/.test(status), status);

  await page.click('[data-chip="women"]');
  await page.waitForTimeout(500);
  const marked = await page.$$eval(".dir.is-marked", (els) => els.map((e) => e.dataset.name));
  ok("chip marks its group", marked.join(",") === "гінекологія,мамологія,онкогінекологія", marked.join(","));
  ok("chip pressed state", (await page.getAttribute('[data-chip="women"]', "aria-pressed")) === "true");
  await page.fill("#dir-search", "кард");
  await page.waitForTimeout(200);
  const found = await page.$$eval(".dir.is-marked", (els) => els.map((e) => e.dataset.name));
  ok("search marks matches", found.join(",") === "кардіологія", found.join(","));
  await page.fill("#dir-search", "алерголог");
  await page.waitForTimeout(200);
  ok("search empty state with tel:", await page.locator("[data-dir-empty]").isVisible() && (await page.locator("[data-dir-empty] a[href^='tel:']").count()) === 1);
  await page.fill("#dir-search", "");

  const fl = page.locator(".future-link").first();
  await fl.focus();
  await page.waitForTimeout(300);
  const note = await fl.locator(".future-link__note").evaluate((n) => getComputedStyle(n).opacity);
  ok("FutureLink note visible on focus", Number(note) > 0.9, `opacity ${note}`);
  ok("FutureLink is aria-disabled, no href", (await fl.getAttribute("aria-disabled")) === "true" && (await fl.getAttribute("href")) === null);

  await page.click('.site-nav a[href="#filii"]');
  await page.waitForTimeout(1200);
  const top = await page.evaluate(() => document.getElementById("filii").getBoundingClientRect().top);
  const hh = await page.evaluate(() => document.querySelector(".site-header").getBoundingClientRect().height);
  ok("anchor scroll lands below the sticky header", top >= hh - 2 && top < hh + 40, `top ${Math.round(top)}, header ${Math.round(hh)}`);
  await ctx.close();

  // 3. Mobile: menu, call bar, price groups.
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const mp = await m.newPage();
  await mp.goto(url, { waitUntil: "networkidle" });
  ok("390 header phone is tel:", (await mp.getAttribute(".header-phone", "href")) === "tel:+380800331393");
  ok("390 call bar hidden on first screen", !(await mp.locator("[data-mbar]").evaluate((b) => b.classList.contains("is-shown"))));
  await mp.click(".menu__toggle");
  ok("390 menu opens", await mp.locator(".menu__panel").isVisible());
  await mp.click('.menu__link[href="#tsiny"]');
  await mp.waitForTimeout(1200);
  ok("390 menu closes after anchor", !(await mp.locator(".menu").evaluate((d) => d.open)));
  ok("390 call bar shown after first screen", await mp.locator("[data-mbar]").evaluate((b) => b.classList.contains("is-shown")));
  const open = await mp.$$eval("[data-pgroup]", (ds) => ds.map((d) => d.open));
  ok("390 price groups collapsed except first", JSON.stringify(open) === "[true,false,false]", JSON.stringify(open));
  await m.close();

  // 4. Reduced motion and no scripting: content visible.
  const rm = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const rp = await rm.newPage();
  await rp.goto(url, { waitUntil: "networkidle" });
  await rp.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await rp.waitForTimeout(200);
  const hidden = await rp.$$eval("[data-reveal]", (els) => els.filter((e) => getComputedStyle(e).opacity !== "1").length);
  ok("reduced motion: all headings visible", hidden === 0, `hidden ${hidden}`);
  await rm.close();
  const nj = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const np = await nj.newPage();
  await np.goto(url, { waitUntil: "load" });
  const invisible = await np.$$eval("h1, h2, .board__hours, .price", (els) => els.filter((e) => getComputedStyle(e).opacity !== "1" || getComputedStyle(e).visibility === "hidden").length);
  ok("no JS: headings, hours and prices visible", invisible === 0, `invisible ${invisible}`);
  await nj.close();
} finally {
  await browser.close();
}
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
