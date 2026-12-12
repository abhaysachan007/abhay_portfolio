"use client";

import { type ReactNode, useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { playStage, span } from "@/lib/stage";
import "@/app/effects/rain-glass.css";

type Drop = { x: number; y: number; r: number; v: number; wait: number };

function layer(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return { c, g: c.getContext("2d") as CanvasRenderingContext2D };
}

// a wet street at night: lit shopfronts, lamps, and their smear on the road
function paintStreet(g: CanvasRenderingContext2D, w: number, h: number) {
  const road = h * 0.78;
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#090908");
  sky.addColorStop(0.6, "#17130f");
  sky.addColorStop(0.78, "#201912");
  sky.addColorStop(1, "#0a0908");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const widths = w < 700 ? [1.3, 0.8, 1.1] : [1, 1.5, 0.8, 1.3, 0.9, 1.6, 1];
  const total = widths.reduce((t, n) => t + n, 0);
  const lights = ["255,178,92", "222,120,60", "255,206,140", "190,52,40"];
  let x = 0;
  widths.forEach((n, i) => {
    const sw = (n / total) * w;
    const rgb = lights[(i * 3) % lights.length];
    const top = h * (0.12 + 0.13 * Math.abs(Math.sin(i * 2.1 + 0.6)));
    g.fillStyle = i % 2 ? "#0e0c0a" : "#120f0c";
    g.fillRect(x, top, sw - 2, road - top);

    // rooms upstairs, a few with someone still in
    const cols = Math.max(2, Math.round(sw / 62));
    for (let row = 0; row < 3; row++)
      for (let c = 0; c < cols; c++) {
        const lit = (i * 7 + row * 5 + c * 3) % 6 === 0;
        g.fillStyle = lit ? `rgba(${rgb},0.4)` : "rgba(255,255,255,0.025)";
        const cw = sw / cols;
        g.fillRect(
          x + c * cw + cw * 0.3,
          top + h * 0.035 + row * h * 0.085,
          cw * 0.4,
          h * 0.05,
        );
      }

    // the shop window, brightest at the sill, under a striped awning
    const wx = x + sw * 0.1;
    const ww = sw * 0.8;
    const wy = road - h * 0.155;
    const wh = h * 0.14;
    const inside = g.createLinearGradient(0, wy, 0, wy + wh);
    inside.addColorStop(0, `rgba(${rgb},0.16)`);
    inside.addColorStop(1, `rgba(${rgb},0.62)`);
    g.fillStyle = inside;
    g.fillRect(wx, wy, ww, wh);
    g.fillStyle = "#0c0a08";
    const panes = Math.max(2, Math.round(ww / 70));
    for (let k = 1; k < panes; k++)
      g.fillRect(wx + (ww * k) / panes - 1.5, wy, 3, wh);
    const stripes = panes * 4;
    for (let k = 0; k < stripes; k++) {
      g.fillStyle = k % 2 ? "#5c1714" : "#8b7a58";
      g.globalAlpha = 0.55;
      g.beginPath();
      g.moveTo(wx + (ww * k) / stripes, wy - h * 0.028);
      g.lineTo(wx + (ww * (k + 1)) / stripes, wy - h * 0.028);
      g.lineTo(wx - 6 + ((ww + 12) * (k + 1)) / stripes, wy + h * 0.008);
      g.lineTo(wx - 6 + ((ww + 12) * k) / stripes, wy + h * 0.008);
      g.fill();
    }
    g.globalAlpha = 1;

    // the same light, dragged down the wet road
    const smear = g.createLinearGradient(0, road, 0, h);
    smear.addColorStop(0, `rgba(${rgb},0.34)`);
    smear.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = smear;
    for (let k = 0; k < 14; k++) {
      const sx = wx + ww * ((k * 0.37) % 1);
      g.fillRect(
        sx,
        road,
        3 + ((k * 7) % 16),
        (h - road) * (0.4 + (k % 5) / 8),
      );
    }

    const lx = x + sw;
    const ly = road - h * 0.3;
    const lamp = g.createRadialGradient(lx, ly, 0, lx, ly, h * 0.16);
    lamp.addColorStop(0, "rgba(255,236,200,0.95)");
    lamp.addColorStop(0.05, "rgba(255,190,110,0.55)");
    lamp.addColorStop(1, "rgba(255,170,80,0)");
    g.fillStyle = "#060605";
    g.fillRect(lx - 2, ly, 4, road - ly);
    g.fillStyle = lamp;
    g.fillRect(lx - h * 0.16, ly - h * 0.16, h * 0.32, h * 0.32);
    x += sw;
  });
}

export default function RainGlass({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const stage = run?.querySelector<HTMLElement>(".rain-stage");
    const street = run?.querySelector<HTMLCanvasElement>(".rain-street");
    const glass = run?.querySelector<HTMLCanvasElement>(".rain-glass");
    const ctx = glass?.getContext("2d");
    const sctx = street?.getContext("2d");
    if (!run || !stage || !street || !glass || !ctx || !sctx) return;

    let w = 0;
    let h = 0;
    let wiped = 0;
    let fog: HTMLCanvasElement | null = null;
    let lens: HTMLCanvasElement | null = null;
    let beads: HTMLCanvasElement | null = null;
    let drops: Drop[] = [];

    const bead = (
      g: CanvasRenderingContext2D,
      x: number,
      y: number,
      r: number,
    ) => {
      if (!lens) return;
      g.save();
      g.beginPath();
      g.ellipse(x, y, r, r * 1.2, 0, 0, Math.PI * 2);
      g.clip();
      // water bends the street upside down, so each drop samples the flipped picture
      const k = lens.width / w;
      const reach = r * 9;
      const lx = Math.max(0, Math.min(w - reach * 2, x - reach));
      const ly = Math.max(0, Math.min(h - reach * 2, h - y - reach));
      g.drawImage(
        lens,
        lx * k,
        ly * k,
        reach * 2 * k,
        reach * 2 * k,
        x - r,
        y - r * 1.2,
        r * 2,
        r * 2.4,
      );
      g.restore();
      // a bright lower rim and a top glint make it read as water, not a speck
      g.strokeStyle = "rgba(255,236,205,0.34)";
      g.lineWidth = Math.max(0.5, r * 0.13);
      g.beginPath();
      g.ellipse(x, y, r * 0.86, r * 1.05, 0, 0.35, Math.PI - 0.35);
      g.stroke();
      g.fillStyle = "rgba(255,246,228,0.75)";
      g.beginPath();
      g.arc(x - r * 0.3, y - r * 0.55, Math.max(0.5, r * 0.13), 0, 7);
      g.fill();
    };

    const draw = () => {
      if (!fog || !beads) return;
      ctx.clearRect(0, 0, w, h);
      if (wiped >= 1) return;
      const px = w / 2;
      const py = h * 1.08;
      const arm = Math.hypot(w, h) * 1.2;
      // from one bottom corner of the window to the other
      const low = Math.atan2(h * 0.08, w / 2) - 0.04;
      const to = Math.PI * 2 - low;
      const at = Math.PI + low + (Math.PI - 2 * low) * wiped;
      ctx.save();
      if (wiped > 0) {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.arc(px, py, arm, at, to + 0.4);
        ctx.closePath();
        ctx.clip();
      }
      ctx.drawImage(fog, 0, 0, w, h);
      ctx.drawImage(beads, 0, 0, w, h);
      for (const d of drops) bead(ctx, d.x, d.y, d.r);
      ctx.restore();
      if (wiped > 0) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(at);
        ctx.fillStyle = "#060605";
        ctx.fillRect(0, -4, arm, 8);
        ctx.fillStyle = "rgba(232,225,211,0.28)";
        ctx.fillRect(0, 4, arm, 1.5);
        ctx.restore();
      }
    };

    const tick = (_t: number, dt: number) => {
      const step = Math.min(dt, 50) / 16.7;
      for (const d of drops) {
        // drops cling, then let go and run
        d.wait -= step;
        if (d.wait > 0) continue;
        d.y += d.v * step;
        if (Math.random() < 0.012 * step) d.wait = 20 + Math.random() * 80;
        if (d.y - d.r * 2 > h) {
          d.y = -d.r * 2;
          d.x = Math.random() * w;
        }
      }
      draw();
    };

    const build = () => {
      w = stage.clientWidth;
      h = stage.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      for (const [c, g] of [
        [street, sctx],
        [glass, ctx],
      ] as const) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      paintStreet(sctx, w, h);

      // the same street with the title on it, shrunk until it blurs
      const scene = layer(w, h);
      scene.g.drawImage(street, 0, 0, w, h);
      const title = stage.querySelector<HTMLElement>(".chapter-title");
      if (title) {
        const cs = getComputedStyle(title);
        const box = stage.getBoundingClientRect();
        const r = title.getBoundingClientRect();
        scene.g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        scene.g.fillStyle = cs.color;
        scene.g.textBaseline = "middle";
        const text = title.textContent ?? "";
        scene.g.fillText(
          cs.textTransform === "uppercase" ? text.toUpperCase() : text,
          r.left - box.left,
          r.top - box.top + r.height / 2,
        );
      }
      const tiny = layer(w / 22, h / 22);
      tiny.g.imageSmoothingQuality = "high";
      tiny.g.drawImage(scene.c, 0, 0, tiny.c.width, tiny.c.height);
      const soft = layer(w / 4, h / 4);
      soft.g.imageSmoothingQuality = "high";
      soft.g.drawImage(tiny.c, 0, 0, soft.c.width, soft.c.height);
      soft.g.fillStyle = "rgba(154,145,132,0.1)";
      soft.g.fillRect(0, 0, soft.c.width, soft.c.height);
      fog = soft.c;

      const flip = layer(w / 12, h / 12);
      flip.g.translate(flip.c.width, flip.c.height);
      flip.g.rotate(Math.PI);
      flip.g.drawImage(street, 0, 0, flip.c.width, flip.c.height);
      // drops gather light, so they are brighter than what is behind them
      flip.g.globalCompositeOperation = "lighter";
      flip.g.drawImage(street, 0, 0, flip.c.width, flip.c.height);
      lens = flip.c;

      const still = layer(w * dpr, h * dpr);
      still.g.scale(dpr, dpr);
      const count = Math.round((w * h) / 1500);
      for (let i = 0; i < count; i++)
        bead(
          still.g,
          Math.random() * w,
          Math.random() * h,
          1.2 + Math.random() ** 4 * 8,
        );
      beads = still.c;
      drops = Array.from({ length: w < 700 ? 22 : 60 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 5 + Math.random() * 8,
        v: 0.8 + Math.random() * 3.2,
        wait: Math.random() * 90,
      }));
      draw();
    };

    const render = (p: number) => {
      wiped = span(p, 0.25, 0.85);
      draw();
    };

    playStage(run, render, () => {
      let alive = true;
      let raining = false;
      const rain = (on: boolean) => {
        if (on === raining) return;
        raining = on;
        if (on) gsap.ticker.add(tick);
        else gsap.ticker.remove(tick);
      };
      const ro = new ResizeObserver(build);
      const io = new IntersectionObserver(([e]) => rain(e.isIntersecting));
      document.fonts.ready.then(() => {
        if (!alive) return;
        ro.observe(stage);
        io.observe(stage);
      });
      return () => {
        alive = false;
        ro.disconnect();
        io.disconnect();
        rain(false);
        fog = null;
        ctx.clearRect(0, 0, w, h);
      };
    });
  });

  return (
    <div ref={root} className="rain-run" data-land>
      <div className="rain-stage">
        <canvas className="rain-street" aria-hidden="true" tabIndex={-1} />
        <div className="rain-title">{children}</div>
        <canvas className="rain-glass" aria-hidden="true" tabIndex={-1} />
      </div>
    </div>
  );
}
