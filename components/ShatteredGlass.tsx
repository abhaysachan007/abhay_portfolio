"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { HIT, paintPane } from "@/lib/pane";
import { playStage, span } from "@/lib/stage";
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

const RINGS = [0, 0.03, 0.07, 0.13, 0.21, 0.32, 0.47, 0.7, 1.1];
const SECTORS = 19;
// the share of the run spent cracking: --crack over the pinned 160svh in shattered-glass.css
const BREAK = 0.25;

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

    const cut = () => {
      const rand = gsap.utils.random;
      hit = [w * HIT.x, h * HIT.y];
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
          const push = far * rand(0.75, 1.35);
          shards.push({
            shape,
            box: [x, y, Math.max(...xs) - x, Math.max(...ys) - y],
            cx,
            cy,
            dx: Math.cos(away) * push,
            dy: Math.sin(away) * push,
            near: rand(-0.3, 1.5),
            spin: rand(-2.6, 2.6),
            flip: rand(0.8, 4),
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

    // what the bullet leaves: a dark hole in crushed white glass
    const hole = () => {
      const r = Math.max(7, Math.min(w, h) * 0.013);
      const dust = ctx.createRadialGradient(...hit, r * 0.6, ...hit, r * 5);
      dust.addColorStop(0, "rgba(236,242,243,0.95)");
      dust.addColorStop(0.3, "rgba(226,236,238,0.4)");
      dust.addColorStop(1, "rgba(226,236,238,0)");
      ctx.fillStyle = dust;
      ctx.fillRect(hit[0] - r * 5, hit[1] - r * 5, r * 10, r * 10);
      ctx.fillStyle = "#050505";
      ctx.beginPath();
      ctx.arc(hit[0], hit[1], r, 0, Math.PI * 2);
      ctx.fill();
    };

    const render = (p: number) => {
      last = p;
      if (!w) return;
      const crack = 1 - (1 - span(p, 0.005, BREAK * 0.7)) ** 3;
      const burst = 1 - (1 - span(p, BREAK, 1)) ** 1.6;
      const fade = 1 - span(burst, 0.72, 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;

      if (burst < 0.0005) {
        ctx.drawImage(pane, 0, 0, w, h);
        if (!crack) return;
        ctx.save();
        ctx.beginPath();
        ctx.arc(hit[0], hit[1], crack * Math.hypot(w, h), 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = `rgba(226,236,238,${0.35 + 0.35 * crack})`;
        for (const s of shards) {
          outline(s.shape);
          ctx.stroke();
        }
        ctx.restore();
        hole();
        return;
      }

      if (!fade) return;
      for (const s of shards) {
        const turn = Math.cos(s.flip * burst * 2);
        const size = 1 + s.near * burst;
        const [x, y, bw, bh] = s.box;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(
          s.cx + s.dx * burst * (1 + s.near),
          s.cy + s.dy * burst * (1 + s.near) + burst * burst * h * 0.3,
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
        ctx.strokeStyle = `rgba(226,236,238,0.6)`;
        ctx.stroke();
        ctx.restore();
      }
    };

    playStage(run, render, () => {
      let alive = true;
      // read from the real scroll position: render runs half a second behind it
      const live = ScrollTrigger.create({
        trigger: run,
        start: "top top",
        end: "max",
        onToggle: (self) => run.toggleAttribute("data-live", self.isActive),
        onRefresh: (self) =>
          run.toggleAttribute("data-live", self.progress > 0),
      });
      const fit = () => {
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        dpr = Math.min(window.devicePixelRatio || 1, w < 700 ? 2 : 1.5);
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        if (!w || !h) return;
        paintPane(pane, w, h, dpr, getComputedStyle(canvas).fontFamily);
        cut();
        render(last);
      };
      const ro = new ResizeObserver(fit);
      document.fonts.ready.then(() => {
        if (alive) ro.observe(canvas);
      });
      return () => {
        alive = false;
        live.kill();
        run.removeAttribute("data-live");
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
