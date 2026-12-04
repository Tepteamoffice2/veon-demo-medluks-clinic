// Homepage behaviour: branch status, directions filter/search, mobile call bar, menu, price groups.
// Every feature is an enhancement: without scripting all content and links stay usable.

type Hours = { days: number[]; open: string; close: string };

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = window.matchMedia("(max-width: 767.98px)");

/* ---------- 1. Branch status by published hours (Europe/Kyiv) ---------- */
const DAY_INDEX: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
const DAY_ACC: Record<number, string> = { 1: "у понеділок", 2: "у вівторок", 3: "у середу", 4: "у четвер", 5: "у пʼятницю", 6: "у суботу", 7: "у неділю" };
const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

function kyivNow(): { day: number; min: number } {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Kyiv", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { day: DAY_INDEX[get("weekday")] ?? 1, min: Number(get("hour")) * 60 + Number(get("minute")) };
}

function statusText(hours: Hours[]): string {
  const { day, min } = kyivNow();
  const forDay = (d: number) => hours.find((h) => h.days.includes(d));
  const today = forDay(day);
  if (today && min >= toMin(today.open) && min < toMin(today.close)) return `За графіком відчинено до ${today.close}`;
  if (today && min < toMin(today.open)) return `Відчинимося сьогодні о ${today.open}`;
  for (let i = 1; i <= 7; i++) {
    const d = ((day - 1 + i) % 7) + 1;
    const h = forDay(d);
    if (h) return i === 1 ? `Відчинимося завтра о ${h.open}` : `Відчинимося ${DAY_ACC[d]} о ${h.open}`;
  }
  return "";
}

function renderStatus() {
  document.querySelectorAll<HTMLElement>("[data-status]").forEach((el) => {
    try {
      const hours = JSON.parse(el.dataset.status || "[]") as Hours[];
      const text = el.querySelector(".status__text");
      if (text) text.textContent = statusText(hours);
      el.classList.add("is-ready");
    } catch { /* keep the published hours only */ }
  });
}
renderStatus();
window.setInterval(renderStatus, 60_000);

/* ---------- 2. Directions: group chips + search, sand marker ---------- */
const dirRoot = document.querySelector<HTMLElement>("[data-directions]");
if (dirRoot) {
  const chips = Array.from(dirRoot.querySelectorAll<HTMLButtonElement>("[data-chip]"));
  const items = Array.from(dirRoot.querySelectorAll<HTMLElement>("[data-dir]"));
  const input = dirRoot.querySelector<HTMLInputElement>("[data-dir-search]");
  const empty = dirRoot.querySelector<HTMLElement>("[data-dir-empty]");
  const live = dirRoot.querySelector<HTMLElement>("[data-dir-live]");
  const norm = (s: string) => s.toLowerCase().replace(/[’'ʼ`]/g, "").replace(/\s+/g, " ").trim();

  const mark = (match: (el: HTMLElement) => boolean) => {
    let n = 0;
    items.forEach((el) => {
      const on = match(el);
      if (on) { el.style.setProperty("--i", String(reduceMotion || mobile.matches ? 0 : Math.min(n, 10))); n++; }
      el.classList.toggle("is-marked", on);
    });
    return n;
  };
  const say = (n: number, any: boolean) => {
    if (live) live.textContent = any ? (n ? `Позначено напрямків: ${n}` : "Нічого не знайдено") : "";
  };

  chips.forEach((chip) => chip.addEventListener("click", () => {
    const wasOn = chip.getAttribute("aria-pressed") === "true";
    chips.forEach((c) => c.setAttribute("aria-pressed", "false"));
    if (input) input.value = "";
    if (empty) empty.hidden = true;
    if (wasOn) { mark(() => false); say(0, false); return; }
    chip.setAttribute("aria-pressed", "true");
    const g = chip.dataset.chip;
    say(mark((el) => el.dataset.group === g), true);
  }));

  input?.addEventListener("input", () => {
    chips.forEach((c) => c.setAttribute("aria-pressed", "false"));
    const q = norm(input.value);
    if (!q) { mark(() => false); if (empty) empty.hidden = true; say(0, false); return; }
    const n = mark((el) => norm(el.dataset.name || "").includes(q));
    if (empty) empty.hidden = n > 0;
    say(n, true);
  });
}

/* ---------- 3. Mobile call bar: shown after the first screen ---------- */
const bar = document.querySelector<HTMLElement>("[data-mbar]");
const hero = document.getElementById("hero");
if (bar && hero && "IntersectionObserver" in window) {
  const setShown = (shown: boolean) => { bar.classList.toggle("is-shown", shown); bar.inert = !shown; };
  setShown(false);
  new IntersectionObserver(([e]) => setShown(!e.isIntersecting), { threshold: 0 }).observe(hero);
}

/* ---------- 4. Menu: close after choosing a section or on Escape ---------- */
const menu = document.querySelector<HTMLDetailsElement>("[data-menu]");
if (menu) {
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => { menu.open = false; }));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary")?.focus(); }
  });
}

/* ---------- 5. Price groups: collapsed on phones except the first ---------- */
const groupsEl = Array.from(document.querySelectorAll<HTMLDetailsElement>("[data-pgroup]"));
const syncGroups = () => groupsEl.forEach((d, i) => { d.open = !mobile.matches || i === 0; });
syncGroups();
mobile.addEventListener("change", syncGroups);
