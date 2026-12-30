import { CanvasTexture, NoColorSpace } from "three";

/** The spread is laid out in CSS pixels: two pages of 740 × 1020, ruled every 34. */
export const SPREAD = { w: 1480, h: 1020, page: 740, rule: 34 };
export const HAND = "'Playwrite AR Variable', cursive";
export const PRINT = "'Schibsted Grotesk Variable', sans-serif";
export const SLAB = "'Besley Variable', serif";
export const INK = "#182766";
const LEAD = "#34363d";

type Pen = CanvasRenderingContext2D;
export function sheet(w: number, h: number, scale: number, aniso: number, draw: (p: Pen) => void) {
  const c = document.createElement("canvas");
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const pen = c.getContext("2d")!;
  const t = new CanvasTexture(c);
  t.colorSpace = NoColorSpace;
  t.anisotropy = aniso;
  const paint = () => {
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, c.width, c.height);
    pen.scale(scale, scale);
    draw(pen);
    t.needsUpdate = true;
  };
  paint();
  return Object.assign(t, { paint });
}
const line = (p: Pen, x0: number, y0: number, x1: number, y1: number) => {
  p.beginPath();
  p.moveTo(x0, y0);
  p.lineTo(x1, y1);
  p.stroke();
};
/** The blank page of an account book. */
export function ruled(p: Pen) {
  const { page, h, rule } = SPREAD;
  p.fillStyle = "#f7f3e8";
  p.fillRect(0, 0, page, h);
  p.strokeStyle = "#b5c4de";
  p.lineWidth = 1.1;
  for (let y = rule * 3; y < h - 10; y += rule) line(p, 0, y, page, y);
  p.strokeStyle = "#d98f86";
  line(p, 0, rule * 2, page, rule * 2);
  line(p, 0, rule * 2 + 4, page, rule * 2 + 4);
}

/** Copies the text of a laid-out element onto a canvas, glyph for glyph where the browser put it. */
export function transcribe(p: Pen, root: HTMLElement, left: number) {
  const box = root.getBoundingClientRect();
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  p.textBaseline = "alphabetic";
  for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
    const el = n.parentElement!;
    if (el.closest("[data-unprinted]") || !n.data.trim()) continue;
    const s = getComputedStyle(el);
    if (s.display === "none") continue;
    p.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    p.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing;
    p.fillStyle = s.getPropertyValue("--ink") || INK;
    for (const word of n.data.matchAll(/\S+/g)) {
      range.setStart(n, word.index);
      range.setEnd(n, word.index + word[0].length);
      const r = range.getBoundingClientRect();
      if (!r.width) continue;
      const m = p.measureText(word[0]);
      const up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
      p.fillText(word[0], r.left - box.left - left, r.top - box.top + (r.height - up - down) / 2 + up);
    }
  }
}

/** Example entries, written the way the shop would: in Spanish. */
const LEFT = [["Tornillos 8 × 40", "240"], ["Tarugos Nº 8", "310"], ["Arandelas 1/4", "185"], ["Bisagras 3”", "42"], ["Cinta aisladora", "36"], ["Lija 120", "75"], ["Clavos 2”", "12 kg"], ["Llaves de paso", "9"], ["Mechas 6 mm", "28"], ["Silicona", "17"]];
const RIGHT = [["Foco LED 9 W", "54"], ["Candado 40 mm", "11"], ["Soga 8 mm", "60 m"], ["Pincel Nº 10", "23"]];
export const ROWS = 10;
export const STOCK = [...LEFT, ...RIGHT];
function rows(p: Pen, list: string[][], title: string, unit: string) {
  const { rule } = SPREAD;
  p.textBaseline = "alphabetic";
  p.fillStyle = INK;
  p.font = `400 31px ${HAND}`;
  p.fillText(title, 74, rule * 2 - 14);
  p.textAlign = "right";
  p.fillText(unit, 676, rule * 2 - 14);
  list.forEach(([name, n], i) => {
    const y = rule * (4 + i * 2) - 7 + rule;
    p.fillStyle = LEAD;
    p.textAlign = "left";
    p.font = `400 30px ${HAND}`;
    p.strokeStyle = LEAD;
    p.lineWidth = 0.9;
    p.fillText(name, 74, y);
    p.strokeText(name, 74, y);
    p.textAlign = "right";
    p.fillText(n, 676, y);
    p.strokeText(n, 676, y);
  });
  p.textAlign = "left";
}
export const stockLeft = (p: Pen) => rows(p, LEFT, "Stock", "Cant.");
export const stockRight = (p: Pen) => rows(p, RIGHT, "Stock", "Cant.");

/** The note that leaves the page: a rectangle of the right page, in its pixels. */
export const NOTE = { x: 306, y: 516, w: 378, h: 456 };
export function note(p: Pen) {
  const { x, y, w } = NOTE;
  p.textBaseline = "alphabetic";
  p.fillStyle = INK;
  p.textAlign = "center";
  p.font = `400 40px ${HAND}`;
  p.fillText("Campera", x + w / 2, y + 108);
  p.font = `400 66px ${HAND}`;
  p.fillText("$ 60", x + w / 2, y + 246);
  p.font = `400 34px ${HAND}`;
  p.fillText("3 cuotas", x + w / 2, y + 354);
  p.textAlign = "left";
}
export interface Words { store: string; item: string; total: string; one: string; months: string[]; sample: string; due: string; stock: string; kiosk: string; web: string; beef: string; ready: string; fresh: string; order: string; pay: string; sum: string[] }
/** The same purchase, printed. Each third is one instalment. */
export function receipt(p: Pen, t: Words) {
  const { w, h } = NOTE, third = h / 3;
  p.fillStyle = "#fbf9f3";
  p.fillRect(0, 0, w, h);
  p.textBaseline = "alphabetic";
  for (let i = 0; i < 3; i++) {
    const y = third * i;
    p.fillStyle = "#26272c";
    p.textAlign = "left";
    p.font = `600 23px ${PRINT}`;
    p.fillText(i ? t.item : t.store, 32, y + 50);
    p.textAlign = "right";
    p.fillStyle = "#2549a8";
    p.font = `700 23px ${PRINT}`;
    p.fillText(`${i + 1}/3`, w - 32, y + 50);
    p.fillStyle = "#26272c";
    p.textAlign = "left";
    p.font = `800 60px ${SLAB}`;
    p.fillText("$20", 30, y + 116);
    let x = w - 150, k = 7 + i * 5;
    while (x < w - 36) { k = (k * 73 + 41) % 97; const b = 2 + (k % 3) * 2; p.fillRect(x, y + 74, b, 42); x += b + 3 + (k % 3) * 2; }
    if (i) { p.strokeStyle = "#a9a698"; p.lineWidth = 2; p.setLineDash([7, 8]); line(p, 0, y, w, y); p.setLineDash([]); }
  }
  p.textAlign = "left";
}
export const CAL = { w: 1152, h: 512 };
export function calendar(p: Pen, t: Words) {
  const { w, h } = CAL, cell = w / 3;
  p.fillStyle = "#faf7ee";
  p.fillRect(0, 0, w, h);
  p.textBaseline = "alphabetic";
  t.months.forEach((m, i) => {
    const x = i * cell;
    p.fillStyle = INK;
    p.font = `800 40px ${SLAB}`;
    p.fillText(m, x + 34, 66);
    p.font = `500 17px ${PRINT}`;
    p.textAlign = "center";
    for (let d = 0; d < 30; d++) {
      const cx = x + 52 + (d % 7) * 46, cy = 112 + Math.floor(d / 7) * 34;
      if (d === 9) { p.fillStyle = "#c8402f"; p.beginPath(); p.arc(cx, cy - 6, 15, 0, 7); p.fill(); }
      p.fillStyle = d === 9 ? "#fff" : "#6a6c74";
      p.fillText(String(d + 1), cx, cy);
    }
    p.textAlign = "left";
    p.strokeStyle = "#c9cfdd";
    p.lineWidth = 2;
    p.strokeRect(x + 26, 300, cell - 52, 170);
    p.fillStyle = "#8b8d96";
    p.font = `500 19px ${PRINT}`;
    p.fillText(t.due, x + 42, 334);
    if (i) line(p, x, 0, x, h);
  });
}
/** The laptop keeps the same list as the page, as data. */
export function table(p: Pen, t: Words) {
  p.fillStyle = "#f4f6f9";
  p.fillRect(0, 0, 1040, 640);
  p.fillStyle = INK;
  p.fillRect(0, 0, 1040, 64);
  p.fillStyle = "#fff";
  p.textBaseline = "alphabetic";
  p.font = `700 27px ${PRINT}`;
  p.fillText(t.stock, 36, 42);
  p.textAlign = "right";
  p.font = `500 20px ${PRINT}`;
  p.fillText(t.sample, 1004, 41);
}
export function tableRows(p: Pen) {
  p.textBaseline = "alphabetic";
  STOCK.slice(0, ROWS).forEach(([a, n], i) => {
    const y = 64 + 57.6 * i;
    p.fillStyle = i % 2 ? "#eaeef5" : "#fff";
    p.fillRect(0, y, 1040, 57.6);
    p.textAlign = "left";
    p.fillStyle = "#25282f";
    p.font = `500 25px ${PRINT}`;
    p.fillText(a, 36, y + 38);
    p.textAlign = "right";
    p.font = `700 25px ${PRINT}`;
    p.fillText(n, 640, y + 38);
    p.fillStyle = "#3e62c2";
    p.fillRect(700, y + 20, Math.min(300, 14 + (parseFloat(n) || 0)), 18);
  });
}

/** The sheet that travels: 560 × 792, an A6 slip. */
export const SLIP = { w: 560, h: 792 };
export function slip(p: Pen, t: Words, number: number) {
  const { w, h } = SLIP, ours = number === 24;
  p.fillStyle = "#f8f5ea";
  p.fillRect(0, 0, w, h);
  p.textBaseline = "alphabetic";
  p.fillStyle = "#26272c";
  p.font = `900 118px ${SLAB}`;
  p.letterSpacing = "-4px";
  p.fillText(`#0${number}`, 38, 142);
  p.letterSpacing = "0px";
  p.font = `650 34px ${PRINT}`;
  p.fillText(ours ? t.kiosk : t.web, 42, 200);
  p.strokeStyle = "#26272c";
  p.lineWidth = 4;
  line(p, 40, 232, w - 40, 232);
  (ours ? [["4", t.beef], ["2", "Caprese"]] : number === 22 ? [["6", t.beef]] : [["3", "Caprese"], ["3", t.beef]]).forEach(([n, a], i) => {
    p.font = `800 62px ${SLAB}`;
    p.fillText(n, 42, 322 + i * 92);
    p.font = `600 50px ${PRINT}`;
    p.fillText(a, 118, 320 + i * 92);
  });
  p.lineWidth = 2;
  p.setLineDash([9, 9]);
  line(p, 40, 470, w - 40, 470);
  p.setLineDash([]);
  if (ours) {
    p.save();
    p.translate(w * .62, h * .83);
    p.rotate(-.21);
    p.fillStyle = "#c9c3b2";
    p.textAlign = "center";
    p.font = `800 58px ${SLAB}`;
    p.fillText(t.ready, 0, 21);
    p.restore();
  }
}
/** The sum behind one pan, with the calculator's own formula. Ink on nothing: the paper is the sheet's. */
export function sum(p: Pen, t: Words) {
  p.textBaseline = "alphabetic";
  p.fillStyle = INK;
  p.strokeStyle = INK;
  const rows: [string, number][] = [[t.sum[0], 40], [t.sum[1], 40], [t.sum[2], 40], ["√100 = 10", 40], ["1 − (1 − 1/5000)^500", 34], [t.sum[3], 60], [t.sum[4], 36]];
  rows.forEach(([a, size], i) => {
    p.font = `400 ${size}px ${HAND}`;
    p.lineWidth = 1;
    p.fillText(a, 44, 80 + i * 107);
    p.strokeText(a, 44, 80 + i * 107);
  });
  p.lineWidth = 3;
  line(p, 40, 80 + 3.36 * 107, 516, 80 + 3.36 * 107);
}
export const DISPLAY = { w: 460, h: 320 };
export function orders(p: Pen, t: Words) {
  p.fillStyle = "#eef1f6";
  p.fillRect(0, 0, 460, 320);
  p.textBaseline = "alphabetic";
  [["#023", t.ready, "#2f7a4d"], ["#024", t.fresh, "#2549a8"], ["#025", t.fresh, "#2549a8"]].forEach(([n, s, c], i) => {
    const x = 14 + i * 148;
    p.fillStyle = "#fff";
    p.fillRect(x, 14, 136, 292);
    p.fillStyle = c;
    p.fillRect(x, 14, 136, 62);
    p.fillStyle = "#fff";
    p.font = `800 34px ${SLAB}`;
    p.fillText(n, x + 12, 57);
    p.fillStyle = "#30333b";
    for (let k = 0; k < 3; k++) p.fillRect(x + 12, 104 + k * 34, 60 + ((k * 37 + i * 23) % 50), 12);
    p.fillStyle = c;
    p.font = `700 24px ${PRINT}`;
    p.fillText(s, x + 12, 282);
  });
}
export function kiosk(p: Pen, t: Words) {
  const w = 460, h = 667;
  p.fillStyle = "#fbf8ef";
  p.fillRect(0, 0, w, h);
  p.fillStyle = "#c8402f";
  p.fillRect(0, 0, w, 110);
  p.fillStyle = "#fff";
  p.textBaseline = "alphabetic";
  p.font = `800 46px ${SLAB}`;
  p.fillText(t.order, 30, 74);
  for (let i = 0; i < 6; i++) {
    const x = 30 + (i % 2) * 208, y = 140 + Math.floor(i / 2) * 138;
    p.fillStyle = "#fff";
    p.fillRect(x, y, 192, 122);
    p.fillStyle = "#d9a35a";
    p.beginPath();
    p.arc(x + 96, y + 78, 46, Math.PI, 0);
    p.fill();
  }
  p.fillStyle = "#2f7a4d";
  p.fillRect(30, 570, 400, 72);
  p.fillStyle = "#fff";
  p.font = `700 34px ${PRINT}`;
  p.textAlign = "center";
  p.fillText(t.pay, w / 2, 618);
  p.textAlign = "left";
}
