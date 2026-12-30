/** The things to try, further down the page. Every one of them is already right in the HTML; this makes them move. */
import { A, B, COLS, NEED, city, count, curve, hour, instalments, money, odds, percent, search } from "./sums";
const lang = document.documentElement.lang, calm = matchMedia("(prefers-reduced-motion: reduce)");
const lab = (name: string) => document.querySelector<HTMLElement>(`[data-lab="${name}"]`)!;
const pick = <T extends Element = HTMLElement>(at: ParentNode, s: string) => at.querySelector<T>(s)!;
const all = <T extends Element = HTMLElement>(at: ParentNode, s: string) => [...at.querySelectorAll<T>(s)];
const SOFT = "cubic-bezier(.3,.8,.3,1)";

// Meranto: tear a price into payments and hang each one under its month
{
  const form = lab("meranto") as HTMLFormElement, months = all(form, ".months li"), out = pick(form, "output"), word = out.textContent!.match(/ ([a-zñ ]+) \$[^+]*$/i)![1];
  const read = (n: string) => (form.elements.namedItem(n) as HTMLInputElement).value;
  const show = () => {
    const typed = read("price").replace(/[^\d.,]/g, "").replace(",", "."), cents = Math.round(parseFloat(typed) * 100);
    if (!(cents > 0)) return;
    const parts = instalments(cents, Math.min(+read("parts"), cents)), first = +read("when");
    months.forEach((li, i) => {
      const v = parts[i - first], text = v === undefined ? "" : money(v, lang), slip = pick(li, "span");
      if (slip.textContent === text) return;
      slip.textContent = text;
      li.classList.toggle("due", v !== undefined);
      if (text && !calm.matches) slip.animate([{ transform: "translateY(-26px) rotate(-5deg)", opacity: 0 }, { transform: "translateY(3px) rotate(1.5deg)", opacity: 1, offset: 0.7 }, { transform: "none" }], { duration: 420, delay: (i - first) * 55, easing: SOFT, fill: "backwards" });
    });
    out.textContent = `${parts.map((v) => money(v, lang)).join(" + ")} ${word} ${money(cents, lang)}`;
  };
  form.addEventListener("input", show);
  form.addEventListener("submit", (e) => e.preventDefault());
}

// Angel's Kitchen: follow one order from the kiosk to the cook
{
  const el = lab("angels"), ui = JSON.parse(el.dataset.ui!) as { steps: [string, string, string][]; lost: string; found: string; next: string; again: string; drop: string; back: string; ready: string; fresh: string };
  const order = pick<SVGGElement>(el, ".order"), items = all(el, "li"), say = pick(el, ".say"), go = pick<HTMLButtonElement>(el, ".go"), cut = pick<HTMLButtonElement>(el, ".cut");
  const node = (k: string) => { const g = pick<SVGGElement>(el, `[data-node="${k}"]`); return [+g.dataset.x!, +g.dataset.y!] as const; };
  let step = 0, off = false, waiting = false, moving: Animation | null = null;
  const at = ([x, y]: readonly [number, number], dy = -40) => `translate(${x}px,${y + dy}px)`;
  const move = (stops: string[]) => {
    const keys = stops.map((k) => ({ transform: at(node(k)) }));
    moving?.cancel();
    order.style.transform = keys[keys.length - 1].transform;
    if (!calm.matches && keys.length > 1) moving = order.animate(keys, { duration: 520 * (keys.length - 1), easing: "ease-in-out" });
  };
  const show = (stops: string[]) => {
    const blocked = off && stops.includes("kds"), route = blocked ? stops.slice(0, stops.indexOf("kds") || 1) : stops;
    waiting = blocked && stops[0] !== "kds";
    move(route);
    items.forEach((li, i) => { li.classList.toggle("now", i === step - 1); li.classList.toggle("past", i < step - 1); if (i === step - 1) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
    const seen = step > 3 && !waiting;
    pick(el, '[data-node="kds"]').classList.toggle("lit", seen);
    all(el, "[data-node]").forEach((n) => { if (n.dataset.node !== "kds") n.classList.toggle("lit", stops.includes(n.dataset.node!)); });
    go.textContent = step === ui.steps.length ? ui.again : ui.next;
  };
  const from: string[] = ["kiosk"];
  pick(el, ".acts").hidden = false;
  el.classList.add("live");
  go.addEventListener("click", () => {
    if (off && step === 4) { say.textContent = ui.lost; return; }            // nothing to mark ready on a dead screen
    step = step === ui.steps.length ? 0 : step + 1;
    const stops = step ? ui.steps[step - 1][0].split(" ") : from;
    show(stops);
    say.textContent = waiting ? ui.lost : step ? `${ui.steps[step - 1][1]}. ${ui.steps[step - 1][2]}` : "";
  });
  cut.addEventListener("click", () => {
    off = !off;
    cut.setAttribute("aria-pressed", String(off));
    cut.textContent = off ? ui.back : ui.drop;
    pick(el, '[data-road="kds"]').classList.toggle("cut", off);
    pick(el, '[data-node="kds"]').classList.toggle("dead", off);
    if (off) say.textContent = ui.lost;
    else if (step >= 4) { show(["db", "api", "kds"]); say.textContent = ui.found; }
    else say.textContent = "";
    if (off && step < 3) say.textContent = "";
  });
  show(from);
}

// Último Crucero: three hours, one choice each
{
  const el = lab("crucero"), ui = JSON.parse(el.dataset.ui!) as Record<string, string>, is = (k: string) => pick(el, `[data-is="${k}"]`), say = pick(el, ".say");
  const [slow, fast, again] = all<HTMLButtonElement>(el, ".go"), diver = pick<SVGGElement>(el, ".diver"), done = pick<SVGGElement>(el, ".done"), ship = pick<SVGGElement>(el, ".hull"), [you, them] = all<SVGGElement>(el, ".noise");
  const NOISE = [[2, 4, 2], [4, 2, 2], [2, 2, 4]];
  let game = 0, at = 0, work = 0, lives = 3;
  const waves = (g: SVGGElement, x: number, n: number) => { g.innerHTML = Array.from({ length: n }, (_, i) => `<path d="M${x - 12 - i * 9} ${134 - i * 8}Q${x} ${122 - i * 11} ${x + 12 + i * 9} ${134 - i * 8}"/>`).join(""); if (!calm.matches) all<SVGPathElement>(g, "path").forEach((p, i) => p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: i * 90, fill: "backwards" })); };
  const show = () => {
    const others = NOISE[game % 3][at];
    is("hour").textContent = `${Math.min(3, at + 1)}/3`;
    is("work").textContent = `${work}/${NEED}`;
    is("lives").textContent = String(lives);
    is("others").textContent = others === undefined ? "–" : String(others);
    if (others !== undefined) waves(them, 429, others);
    done.style.clipPath = `inset(0 ${100 - Math.min(1, work / NEED) * 100}% 0 0)`;
    ship.style.transform = `translateY(${at * 13}px) rotate(${at * 1.3}deg)`;
    const over = at === 3;
    slow.hidden = fast.hidden = over;
    again.hidden = !over;
  };
  const choose = (quick: boolean) => {
    const r = hour(quick, NOISE[game % 3][at]);
    waves(you, 211, r.noise);
    work += r.work;
    lives -= +r.caught;
    at++;
    diver.style.transform = `translate(${r.caught ? 211 : 429}px,236px)`;
    let text = r.caught ? ui.came : ui.away;
    if (at === 3) text += " " + (work < NEED ? ui.lose : lives < 3 ? ui.hurt : ui.win);
    say.textContent = text;
    show();
    if (at === 3) again.focus({ preventScroll: true });
  };
  slow.addEventListener("click", () => choose(false));
  fast.addEventListener("click", () => choose(true));
  again.addEventListener("click", () => { game++; at = work = 0; lives = 3; say.textContent = ""; you.innerHTML = ""; diver.style.transform = ""; show(); slow.focus({ preventScroll: true }); });
  pick(el, ".acts").hidden = false;
  show();
}

// Prospecting Calculator
{
  const form = lab("calc") as HTMLFormElement, val = (n: string) => +(form.elements.namedItem(n) as HTMLInputElement).value, is = (k: string) => pick(form, `[data-is="${k}"]`);
  form.addEventListener("input", () => {
    const raw = 10 ** val("odds"), unit = 10 ** Math.max(0, Math.floor(Math.log10(raw)) - 1), one = Math.round(raw / unit) * unit, r = odds(one, val("luck"), val("cap"));
    pick(form, "[name=oneIn]").textContent = count(one, lang);
    pick(form, "[name=l]").textContent = String(val("luck"));
    pick(form, "[name=c]").textContent = count(val("cap"), lang);
    is("pan").textContent = percent(r.pan, lang);
    is("avg").textContent = count(r.average, lang);
    is("half").textContent = count(r.half, lang);
    pick(form, ".line").setAttribute("d", curve(r.pan, 42, 300, 100));
  });
}

// Two ways across the same streets
{
  const el = lab("maps"), figs = all(el, "figure");
  let walls = city(11), seed = 11, run = 0;
  const cell = (i: number) => `M${i % COLS} ${Math.floor(i / COLS)}h1v1h-1Z`, mid = (i: number) => `${(i % COLS) + 0.5} ${Math.floor(i / COLS) + 0.5}`;
  const play = () => {
    const me = ++run, found = [search(walls, false), search(walls, true)], begun = performance.now();
    figs.forEach((f, k) => {
      const r = found[k];
      pick(f, ".walls").setAttribute("d", walls.map((w, i) => (w ? cell(i) : "")).join(""));
      pick(f, "[data-is=cost]").textContent = String(r.path.length - 1);
      pick(f, "svg").setAttribute("aria-label", pick(f, "figcaption").textContent!.replace(/\d+/, String(r.seen.length)).trim());
    });
    const tick = (now: number) => {
      if (me !== run) return;
      let busy = false;
      figs.forEach((f, k) => {
        const r = found[k], n = calm.matches ? 1e9 : Math.floor((now - begun) / 14), over = n - r.seen.length;
        pick(f, ".seen").setAttribute("d", r.seen.slice(0, n).map(cell).join(""));
        pick(f, "[data-is=seen]").textContent = String(Math.min(Math.max(0, n), r.seen.length));
        const p = r.path.slice(0, Math.max(0, over));
        pick(f, ".path").setAttribute("d", p.length ? "M" + p.map(mid).join("L") : "");
        busy ||= over < r.path.length;
      });
      if (busy) requestAnimationFrame(tick);
    };
    tick(performance.now());
  };
  void [A, B];
  pick(el, ".acts").hidden = false;
  pick(el, "[data-run]").addEventListener("click", play);
  pick(el, "[data-new]").addEventListener("click", () => { walls = city((seed += 7)); play(); });
  const once = new IntersectionObserver(([e]) => { if (e.isIntersecting) { once.disconnect(); if (!calm.matches) play(); } }, { threshold: 0.6 });
  once.observe(el);
}

// The letter: it only folds and flies once it has really been sent
{
  const form = pick<HTMLFormElement>(document, ".letter"), say = pick(form.parentElement!, ".say"), send = pick<HTMLButtonElement>(form, "button"), label = send.textContent!, [sending, sent, fail] = JSON.parse(form.dataset.say!) as string[];
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    send.disabled = true;
    send.textContent = sending;
    say.textContent = "";
    try {
      const answer = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      if (!answer.ok) throw new Error(String(answer.status));
      say.textContent = sent;
      await fly(form);
      form.reset();
    } catch {
      say.innerHTML = "";
      const mail = document.createElement("a");
      mail.href = "mailto:facurossi33@gmail.com";
      mail.textContent = "facurossi33@gmail.com";
      say.append(fail + " ", mail, ".");
    }
    send.disabled = false;
    send.textContent = label;
  });
  async function fly(paper: HTMLElement) {
    if (calm.matches) return;
    const w = paper.offsetWidth, h = paper.offsetHeight, plane = document.createElement("div");
    plane.className = "dart";
    plane.setAttribute("aria-hidden", "true");
    plane.innerHTML = '<svg viewBox="0 0 120 80" width="120" height="80"><path d="M4 40 116 4 52 48Z" fill="#fffdf6"/><path d="M116 4 52 48l2 28Z" fill="#cfcab9"/><path d="M116 4 54 76l14-22 30 12Z" fill="#f1ede0"/></svg>';
    // in thirds, then the two top corners to the middle
    const shape = (c: number, b: number) => `polygon(${c}% 0,${100 - c}% 0,100% ${c}%,100% ${b}%,0 ${b}%,0 ${c}%)`;
    await paper.animate([{ clipPath: shape(0, 100), transform: "none" }, { clipPath: shape(0, 52), transform: "rotate(-1deg)", offset: 0.45 }, { clipPath: shape(50, 52), transform: "scale(.42) rotate(8deg)" }], { duration: 900, easing: "cubic-bezier(.6,0,.3,1)", fill: "forwards" }).finished;
    paper.style.visibility = "hidden";
    paper.parentElement!.append(plane);
    plane.style.left = `${w / 2 - 60}px`;
    plane.style.top = `${h * 0.25}px`;
    await plane.animate([{ transform: "rotate(14deg) scale(1.1)" }, { transform: "translate(-34px,16px) rotate(4deg)", offset: 0.22 }, { transform: `translate(${innerWidth * 0.6}px,-420px) rotate(-14deg) scale(.55)` }], { duration: 1500, easing: "cubic-bezier(.5,0,.6,1)", fill: "forwards" }).finished;
    plane.remove();
    paper.getAnimations().forEach((a) => a.cancel());
    paper.style.visibility = "";
    paper.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: SOFT });
  }
}
