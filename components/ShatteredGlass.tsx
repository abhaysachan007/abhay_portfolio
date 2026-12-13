"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { playStage, smooth, span } from "@/lib/stage";
import "@/app/effects/shattered-glass.css";

type Point = [number, number];
type Shard = {
  shape: Point[];
  box: [number, number, number, number];
  cx: number;
  cy: number;
  dx: number;
  dy: number;
  near: number;
  spin: number;
  flip: number;
};

const RINGS = [0, 0.07, 0.17, 0.32, 0.54, 1.1];
const SECTORS = 13;

// cuts a polygon down to the w x h pane (Sutherland-Hodgman)
function trim(shape: Point[], w: number, h: number) {
  const sides: [0 | 1, number, 1 | -1][] = [
    [0, 0, 1],
    [0, w, -1],
    [1, 0, 1],
    [1, h, -1],
  ];
  let out = shape;
  for (const [axis, at, dir] of sides) {
    const from = out;
    out = [];
    for (let i = 0; i < from.length; i++) {
      const a = from[i];
      const b = from[(i + 1) % from.length];
      const da = (a[axis] - at) * dir;
      const db = (b[axis] - at) * dir;
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
  }
  return out;
}

export default function ShatteredGlass() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const canvas = run?.querySelector("canvas");
    const ctx = canvas?.getContext("2d");
    if (!run || !canvas || !ctx) return;
    const pane = document.createElement("canvas");
    let w = 0;
    let h = 0;
    let dpr = 1;
    let last = 0;
    let shards: Shard[] = [];
    let hit: Point = [0, 0];

    const paint = () => {
      const g = pane.getContext("2d");
      if (!g) return;
      pane.width = w * dpr;
      pane.height = h * dpr;
      g.scale(dpr, dpr);
      const tint = g.createLinearGradient(0, 0, w, h);
      tint.addColorStop(0, "#2a2f30");
      tint.addColorStop(0.5, "#15181a");
      tint.addColorStop(1, "#232728");
      g.fillStyle = tint;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,0.045)";
      for (const [x, size] of [
        [0.1, 0.16],
        [0.3, 0.05],
        [0.68, 0.2],
      ]) {
        g.beginPath();
        g.moveTo(x * w + h * 0.35, 0);
        g.lineTo((x + size) * w + h * 0.35, 0);
        g.lineTo((x + size) * w - h * 0.35, h);
        g.lineTo(x * w - h * 0.35, h);
        g.fill();
      }
      const family = getComputedStyle(canvas).fontFamily;
      const lines = w < 700 ? ["THE", "HEADLINES"] : ["THE HEADLINES"];
      g.font = `900 100px ${family}`;
      const widest = Math.max(...lines.map((l) => g.measureText(l).width));
      const size = Math.min((w * 0.84 * 100) / widest, h * 0.3);
      g.font = `900 ${size}px ${family}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "#e8e1d3";
      lines.forEach((l, i) => {
        g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size);
      });
    };

    const cut = () => {
      const rand = gsap.utils.random;
      hit = [w * 0.56, h * 0.46];
      const far = Math.hypot(w, h);
      const turns = Array.from(
        { length: SECTORS },
        (_, i) => ((i + rand(-0.32, 0.32)) / SECTORS) * Math.PI * 2,
      );
      const knots = RINGS.map((r) =>
        turns.map((a): Point => {
          const d = r * far * (r ? rand(0.82, 1.18) : 0);
          return [hit[0] + Math.cos(a) * d, hit[1] + Math.sin(a) * d];
        }),
      );
      shards = [];
      for (let r = 0; r < RINGS.length - 1; r++)
        for (let s = 0; s < SECTORS; s++) {
          const n = (s + 1) % SECTORS;
          const shape = trim(
            [knots[r][s], knots[r + 1][s], knots[r + 1][n], knots[r][n]],
            w,
            h,
          );
          if (shape.length < 3) continue;
          const xs = shape.map((p) => p[0]);
          const ys = shape.map((p) => p[1]);
          const x = Math.min(...xs);
          const y = Math.min(...ys);
          const cx = xs.reduce((a, b) => a + b, 0) / xs.length;
          const cy = ys.reduce((a, b) => a + b, 0) / ys.length;
          const away = Math.atan2(cy - hit[1], cx - hit[0]);
          const push = far * rand(0.1, 0.34);
          shards.push({
            shape,
            box: [x, y, Math.max(...xs) - x, Math.max(...ys) - y],
            cx,
            cy,
            dx: Math.cos(away) * push,
            dy: Math.sin(away) * push,
            near: rand(-0.45, 0.9),
            spin: rand(-1.5, 1.5),
            flip: rand(0.6, 2.4),
          });
        }
      // nearer pieces are drawn over further ones
      shards.sort((a, b) => a.near - b.near);
    };

    const outline = (shape: Point[]) => {
      ctx.beginPath();
      for (const [x, y] of shape) ctx.lineTo(x, y);
      ctx.closePath();
    };

    const render = (p: number) => {
      last = p;
      if (!w) return;
      const crack = span(p, 0.12, 0.28);
      const out = 1 - (1 - span(p, 0.3, 0.56)) ** 3;
      const burst = out * (1 - smooth(span(p, 0.6, 0.88)));
      const scar = crack * (1 - span(p, 0.9, 1));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;

      if (burst < 0.0005) {
        ctx.drawImage(pane, 0, 0, w, h);
        if (!scar) return;
        ctx.save();
        ctx.beginPath();
        ctx.arc(hit[0], hit[1], crack ** 2 * Math.hypot(w, h), 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = `rgba(226,236,238,${0.6 * scar})`;
        for (const s of shards) {
          outline(s.shape);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      for (const s of shards) {
        const turn = Math.cos(s.flip * burst * 2);
        const size = 1 + s.near * burst;
        const [x, y, bw, bh] = s.box;
        ctx.save();
        ctx.translate(
          s.cx + s.dx * burst * (1 + s.near),
          s.cy + s.dy * burst * (1 + s.near) + burst * burst * h * 0.08,
        );
        ctx.rotate(s.spin * burst);
        ctx.scale(size * turn, size);
        ctx.translate(-s.cx, -s.cy);
        outline(s.shape);
        ctx.save();
        ctx.clip();
        ctx.drawImage(
          pane,
          x * dpr,
          y * dpr,
          Math.max(1, bw * dpr),
          Math.max(1, bh * dpr),
          x,
          y,
          bw,
          bh,
        );
        // each piece catches the light as it turns
        ctx.fillStyle = `rgba(220,232,236,${0.22 * (1 - Math.abs(turn))})`;
        ctx.fillRect(x, y, bw, bh);
        ctx.restore();
        ctx.strokeStyle = `rgba(226,236,238,${0.35 + 0.25 * scar})`;
        ctx.stroke();
        ctx.restore();
      }
    };

    playStage(run, render, () => {
      let alive = true;
      const fit = () => {
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        dpr = Math.min(window.devicePixelRatio || 1, w < 700 ? 2 : 1.5);
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        if (!w || !h) return;
        paint();
        cut();
        render(last);
      };
      const ro = new ResizeObserver(fit);
      document.fonts.ready.then(() => {
        if (alive) ro.observe(canvas);
      });
      return () => {
        alive = false;
        ro.disconnect();
        w = 0;
      };
    });
  });

  return (
    <div
      ref={root}
      className="glass-run"
      data-scene
      data-part-of="headlines"
      aria-hidden="true"
    >
      <div className="glass-stage">
        <canvas tabIndex={-1} />
      </div>
    </div>
  );
}
