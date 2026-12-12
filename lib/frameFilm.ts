import { lusClasses } from "@/lib/data";

// one dot per frame in the dataset
const COUNT = 6910;
const TILES = 96;
const COLORS = ["#6f685e", "#c8892b", "#e8e1d3", "#d8453c"];
const [ASH, AMBER, BONE, RED] = [0, 1, 2, 3];
export const FILM_STAGES = 6;

type Formation = { x: Float32Array; y: Float32Array; c: Uint8Array };
type Label = { stage: number; text: string; x: number; y: number };

const COLUMNS = [-0.96, -0.32, 0.32, 0.96];
const FLOOR = 0.92;

const LABELS: Label[] = [
  { stage: 1, text: "TRAIN", x: -0.36, y: 1.1 },
  { stage: 1, text: "TEST", x: 1, y: 1.1 },
  { stage: 3, text: "DENSENET121", x: -0.62, y: 1.12 },
  { stage: 3, text: "EFFICIENTNET-B3", x: 0.62, y: 1.12 },
  ...lusClasses.map((text, i) => ({ stage: 5, text, x: COLUMNS[i], y: 1.08 })),
];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (t: number) => t * t * (3 - 2 * t);

// seeded, so every visit and every resize draws the same film
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isRare = (i: number) => i % 10 === 0;

function formations(): Formation[] {
  const rnd = random(7);
  const make = (
    at: (i: number) => [x: number, y: number, color: number],
  ): Formation => {
    const f = {
      x: new Float32Array(COUNT),
      y: new Float32Array(COUNT),
      c: new Uint8Array(COUNT),
    };
    for (let i = 0; i < COUNT; i++) [f.x[i], f.y[i], f.c[i]] = at(i);
    return f;
  };

  const inTile = (i: number) => {
    const k = Math.floor(i / TILES);
    return [((k % 9) - 4) / 9, (Math.floor(k / 9) - 3.5) / 8];
  };
  const tiles = Array.from({ length: TILES }, () => ({
    angle: (rnd() - 0.5) * 1.5,
    zoom: 0.75 + rnd() * 0.6,
  }));

  const scan = make(() => {
    const r = Math.sqrt(0.14 + rnd() * 2.1);
    const a = (rnd() - 0.5) * 1.25;
    const band = Math.sin(r * 17 + Math.sin(a * 9) * 0.7);
    const color = band > 0.72 ? BONE : band > 0.1 ? AMBER : ASH;
    return [Math.sin(a) * r * 1.15, Math.cos(a) * r - 0.98, color];
  });

  const split = make((i) => {
    const tile = i % TILES;
    const test = tile >= 80;
    const [u, v] = inTile(i);
    const col = test ? (tile - 80) % 2 : tile % 10;
    const row = Math.floor(test ? (tile - 80) / 2 : tile / 10);
    return [
      (test ? 0.9 : -1.2) + col * 0.19 + u * 0.14,
      -0.85 + row * 0.24 + v * 0.18,
      test ? AMBER : BONE,
    ];
  });

  const augment = make((i) => {
    const tile = i % TILES;
    const { angle, zoom } = tiles[tile];
    const [u, v] = inTile(i);
    const cut = u > 0 && v > 0 && tile % 3 === 0;
    const mixed = rnd() < 0.25;
    const host = cut ? (tile + 13) % TILES : tile;
    const w = u * 0.17 * zoom;
    const h = v * 0.2 * zoom;
    return [
      -1.14 + (host % 12) * 0.207 + w * Math.cos(angle) - h * Math.sin(angle),
      -0.86 +
        Math.floor(host / 12) * 0.245 +
        w * Math.sin(angle) +
        h * Math.cos(angle),
      cut ? AMBER : mixed ? ASH : BONE,
    ];
  });

  const backbones = make((i) => {
    const right = i % 2;
    const layers = right ? 7 : 11;
    const layer = Math.floor(i / 2) % layers;
    const depth = layer / (layers - 1);
    const width = right ? 0.92 - depth * 0.62 : 0.5 + (layer % 3) * 0.16;
    const u = rnd() - 0.5;
    const v = rnd() - 0.5;
    return [
      (right ? 0.62 : -0.62) + u * width + v * 0.16,
      -0.88 + depth * 1.74 + v * 0.11,
      right ? AMBER : BONE,
    ];
  });

  const focal = make((i) => {
    const a = rnd() * Math.PI * 2;
    if (isRare(i)) {
      const r = Math.sqrt(rnd()) * 0.3;
      return [Math.cos(a) * r, Math.sin(a) * r, RED];
    }
    const r = 0.66 + rnd() ** 1.6 * 0.5;
    return [Math.cos(a) * r * 1.12, Math.sin(a) * r * 0.92, ASH];
  });

  const filled = [0, 0, 0, 0];
  const grades = make((i) => {
    const column = isRare(i) ? 3 : i % 3;
    const n = filled[column]++;
    const across = 26;
    return [
      COLUMNS[column] + ((n % across) / across - 0.5) * 0.46,
      FLOOR - Math.floor(n / across) * 0.0215,
      isRare(i) ? RED : column === 1 ? AMBER : BONE,
    ];
  });

  return [scan, split, augment, backbones, focal, grades];
}

export class FrameFilm {
  private ctx: CanvasRenderingContext2D;
  private forms = formations();
  private delay = new Float32Array(COUNT);
  private drift = new Float32Array(COUNT);
  private w = 0;
  private h = 0;
  private font: string;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2d canvas unavailable");
    this.ctx = ctx;
    this.font = getComputedStyle(canvas).fontFamily;
    const rnd = random(21);
    for (let i = 0; i < COUNT; i++) {
      this.delay[i] = rnd();
      this.drift[i] = (rnd() - 0.5) * 2;
    }
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.5 : 2);
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** position: 0 to 5 moves between formations; zoom: 0 to 1 flies into LUS_3 */
  draw(position: number, zoom: number) {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    const forms = this.forms;
    const delay = this.delay;
    const drift = this.drift;
    const wide = w >= 1024;
    const unit = wide
      ? Math.min(w * 0.215, h * 0.37)
      : Math.min(w * 0.37, h * 0.19);
    const ox = wide ? w * 0.69 : w * 0.5;
    const oy = wide ? h * 0.5 : h * 0.44;

    const from = Math.min(Math.floor(position), forms.length - 1);
    const a = forms[from];
    const b = forms[Math.min(from + 1, forms.length - 1)];
    const t = position - from;

    const k = smooth(zoom);
    const scale = 22 ** k;
    const tx = COLUMNS[3];
    const ty = FLOOR - 0.28;
    // the target slides to mid-screen while it grows
    const cx = ox + tx * unit + (w / 2 - ox - tx * unit) * k;
    const cy = oy + ty * unit + (h / 2 - oy - ty * unit) * k;
    // up close the dots become tiles sized from the column gap, so they never merge
    const base = wide ? 2.1 : 1.5;
    const size = base + (0.0145 * unit * scale - base) * k;

    ctx.clearRect(0, 0, w, h);
    for (let color = 0; color < COLORS.length; color++) {
      ctx.fillStyle = COLORS[color];
      for (let i = 0; i < COUNT; i++) {
        const local = clamp01(t * 1.6 - delay[i] * 0.6);
        if ((local < 0.5 ? a.c[i] : b.c[i]) !== color) continue;
        const e = smooth(local);
        const arc = Math.sin(local * Math.PI) * drift[i] * 0.22;
        const x = a.x[i] + (b.x[i] - a.x[i]) * e + arc;
        const y = a.y[i] + (b.y[i] - a.y[i]) * e - arc * 0.7;
        const px = cx + (x - tx) * unit * scale;
        const py = cy + (y - ty) * unit * scale;
        if (px < -size || py < -size || px > w || py > h) continue;
        ctx.fillRect(px, py, size, size);
      }
    }

    ctx.font = `600 ${wide ? 14 : 11}px ${this.font}`;
    ctx.textAlign = "center";
    ctx.fillStyle = COLORS[BONE];
    for (const l of LABELS) {
      const alpha =
        clamp01(1 - Math.abs(position - l.stage) * 4) * clamp01(1 - zoom * 5);
      if (!alpha) continue;
      ctx.globalAlpha = alpha;
      ctx.fillText(l.text, ox + l.x * unit, oy + l.y * unit);
    }
    ctx.globalAlpha = 1;
  }
}
