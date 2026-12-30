/** Ties the scroll to the desk, and lets a visitor leave the story to look around. */
const root = document.documentElement, $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const story = $<HTMLElement>(".story"), canvas = $<HTMLCanvasElement>(".stage canvas"), stage = $<HTMLElement>(".stage"), spread = $<HTMLElement>("#spread");
const beats = [...document.querySelectorAll<HTMLElement>("[data-beat]")];
/** Story time: each beat's top reaches the top of the window at a whole number. */
let tops: number[] = [];
const measure = () => { const y = story.getBoundingClientRect().top + scrollY; tops = beats.map((b) => b.getBoundingClientRect().top + scrollY); tops.push(y + story.offsetHeight - innerHeight); tops[0] = y; };
const time = () => { const y = Math.max(0, scrollY); let i = 0; while (i < tops.length - 2 && y >= tops[i + 1]) i++; return Math.min(tops.length - 1, i + (y - tops[i]) / (tops[i + 1] - tops[i])); };
/** A card holds still while its scene plays, then fades where it stands instead of travelling across it. */
const cards = [...document.querySelectorAll<HTMLElement>(".card")];
const fade = () => cards.forEach((c, i) => {
  if (!root.classList.contains("staged") || i === cards.length - 1) return void (c.style.opacity = c.style.pointerEvents = "");
  const pin = c.parentElement!, gone = (parseFloat(getComputedStyle(pin).top) - pin.getBoundingClientRect().top) / (innerHeight * 0.14);
  c.style.opacity = String(Math.min(1, Math.max(0, 1 - gone)));
  c.style.pointerEvents = gone >= 1 ? "none" : "";
});
addEventListener("scroll", fade, { passive: true });
const plain = () => { leave(); root.classList.remove("staged", "alive"); document.querySelectorAll<HTMLElement>(".wander").forEach((b) => (b.hidden = true)); fade(); };

type Desk = Awaited<ReturnType<typeof import("./scene").mount>>;
let desk: Desk | null = null;

// ---- roaming ----
const roam = $<HTMLElement>(".roam"), spots = [...roam.querySelectorAll<HTMLElement>(".spot")];
/** Where each object stands on the desk: x, height, depth. */
const PLACE: Record<string, [number, number, number]> = { book: [0.9, 0.2, 1.5], lamp: [-3.55, 3.3, -4.35], purse: [12, 1.5, -1.55], kitchen: [21.6, 2.3, -1.5], sea: [29, 2.6, -1.4], mine: [36.4, 2.1, -1.3], letter: [41.9, 0.4, -0.5] };
let roaming = false, from: HTMLElement | null = null, frame = 0;
const shut = () => spots.forEach((s) => { s.classList.remove("on"); s.querySelector("button")!.setAttribute("aria-expanded", "false"); s.querySelector<HTMLElement>(".tag")!.hidden = true; });
const follow = () => {
  if (!roaming || !desk) return;
  for (const s of spots) {
    const [x, y] = desk.at(...PLACE[s.dataset.spot!]), w = stage.clientWidth, h = stage.clientHeight, near = x > -40 && x < w + 40 && y > 0 && y < h;
    s.querySelector<HTMLElement>("button")!.style.transform = `translate(${Math.round(Math.min(w - 90, Math.max(90, x)))}px,${Math.round(Math.min(h - 90, Math.max(112, y)))}px) translate(-50%,-100%)`;
    s.classList.toggle("far", !near);
  }
  frame = requestAnimationFrame(follow);
};
function enter(by: HTMLElement) {
  if (!desk || roaming) return;
  roaming = true;
  from = by;
  root.classList.add("roaming");
  roam.hidden = false;
  desk.explore(true);
  follow();
  roam.querySelector<HTMLElement>(".leave")!.focus({ preventScroll: true });
}
function leave() {
  if (!roaming) return;
  roaming = false;
  cancelAnimationFrame(frame);
  shut();
  root.classList.remove("roaming");
  roam.hidden = true;
  desk?.explore(false);
  if (roam.contains(document.activeElement) || document.activeElement === document.body) from?.focus({ preventScroll: true });
}
document.querySelectorAll<HTMLElement>(".wander").forEach((b) => b.addEventListener("click", () => enter(b)));
roam.querySelector(".leave")!.addEventListener("click", leave);
addEventListener("hashchange", leave);
roam.addEventListener("click", (e) => { if ((e.target as Element).closest("a")) leave(); });
for (const s of spots) {
  const b = s.querySelector("button")!, key = s.dataset.spot!, [x, , z] = PLACE[key];
  const visit = () => desk?.go(x, z + 0.9);
  b.addEventListener("focus", () => { if (b.matches(":focus-visible")) visit(); });
  b.addEventListener("click", () => {
    const open = b.getAttribute("aria-expanded") === "true";
    shut();
    if (open) return;
    s.classList.add("on");
    b.setAttribute("aria-expanded", "true");
    s.querySelector<HTMLElement>(".tag")!.hidden = false;
    visit();
    if (key === "purse") desk?.poke();
  });
}
roam.querySelectorAll<HTMLElement>(".step").forEach((b) => b.addEventListener("click", () => {
  const x = desk?.where() ?? 0, on = spots.findIndex((s) => s.classList.contains("on")), near = spots.reduce((a, s, i) => (Math.abs(PLACE[s.dataset.spot!][0] - x) < Math.abs(PLACE[spots[a].dataset.spot!][0] - x) ? i : a), 0);
  const i = on < 0 ? near : (on + Number(b.dataset.by) + spots.length) % spots.length;
  if (i !== on) spots[i].querySelector("button")!.click();
}));
roam.querySelector('[data-act="book"]')!.addEventListener("click", () => { leave(); scrollTo({ top: 0, behavior: "instant" }); });
roam.querySelector('[data-act="lamp"]')!.addEventListener("click", () => $<HTMLButtonElement>("#lamp").click());
roam.querySelector('[data-act="purse"]')!.addEventListener("click", () => desk?.poke());
addEventListener("keydown", (e) => {
  if (!roaming) return;
  if (e.key === "Escape") { const open = roam.querySelector<HTMLElement>(".spot.on > button"); if (open) { shut(); open.focus({ preventScroll: true }); } else leave(); return; }
  const step = { ArrowLeft: [260, 0], ArrowRight: [-260, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key];
  if (step) { e.preventDefault(); desk?.move(step[0], step[1]); }
  if (["PageDown", "PageUp", "Home", "End"].includes(e.key) || (e.key === " " && !(e.target as Element).closest("button"))) e.preventDefault();
});
stage.addEventListener("wheel", (e) => { if (roaming && !e.ctrlKey) { e.preventDefault(); desk?.move(-(e.deltaX + e.deltaY), 0); } }, { passive: false });
let drag: [number, number] | null = null;
stage.addEventListener("pointerdown", (e) => { if (roaming && !(e.target as Element).closest(".tag, button")) { drag = [e.clientX, e.clientY]; stage.setPointerCapture(e.pointerId); shut(); } });
stage.addEventListener("pointermove", (e) => { if (drag) { desk?.move(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; } });
for (const end of ["pointerup", "pointercancel"] as const) stage.addEventListener(end, () => (drag = null));

// ---- the desk itself ----
if (root.classList.contains("staged")) {
  measure();
  new ResizeObserver(measure).observe(document.body);
  const still = new URLSearchParams(location.search).get("still");
  const start = async () => {
    try {
      if (!document.createElement("canvas").getContext("webgl2")) return plain();
      const { mount } = await import("./scene");
      desk = await mount({
        canvas, spread, words: JSON.parse(story.dataset.words!), base: "/desk/", still: still !== null,
        time: still !== null ? () => Number(still) : time, night: () => root.classList.contains("night"),
        onReady: () => { root.classList.add("alive"); measure(); }, onLost: plain,
        onAll: () => document.querySelectorAll<HTMLElement>(".wander").forEach((b) => (b.hidden = false)),
      });
      (window as unknown as { desk: Desk }).desk = desk;
      new IntersectionObserver(([e]) => { desk!.rest(!e.isIntersecting || document.hidden); if (!e.isIntersecting) leave(); }).observe(story);
      document.addEventListener("visibilitychange", () => desk!.rest(document.hidden || story.getBoundingClientRect().bottom < 0));
    } catch (e) { console.error(e); plain(); }
  };
  // Focus can reach the page's links from anywhere: bring the page back into view with them.
  spread.addEventListener("focusin", () => { if (time() > 0.2) scrollTo({ top: tops[0], behavior: "instant" }); });
  // after first paint, so the still is what counts and nothing competes with it
  requestAnimationFrame(() => setTimeout(start, 0));
}
