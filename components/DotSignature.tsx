"use client";

import { useRef } from "react";
import { gsap, motionAllowed, useGSAP } from "@/lib/gsap";

const COLORS = ["#b59a5b", "#dcc58e", "#e8e1d3"];
const TAU = Math.PI * 2;
const clamp01 = gsap.utils.clamp(0, 1);

type Dot = {
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  delay: number;
};

// samples the rendered word, so the dots always match the page's own typeface
function sample(text: string, font: string, w: number, h: number, max: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  let size = h * 0.62;
  ctx.font = `italic 900 ${size}px ${font}`;
  size *= Math.min(1, (w * 0.9) / ctx.measureText(text).width);
  ctx.font = `italic 900 ${size}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2);
  const { data } = ctx.getImageData(0, 0, w, h);
  let ink = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) ink++;
  const step = Math.max(2, Math.sqrt(ink / max));
  const points: [number, number][] = [];
  for (let y = 0; y < h; y += step)
    for (let x = 0; x < w; x += step)
      if (data[((y | 0) * w + (x | 0)) * 4 + 3] > 128) points.push([x, y]);
  return points;
}

export default function DotSignature({ text }: { text: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useGSAP(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || !motionAllowed()) return;
    if (!document.documentElement.classList.contains("fx")) return;

    let groups: Dot[][] = [];
    let w = 0;
    let h = 0;
    let alive = true;
    let ticking = false;
    const state = { p: 0 };
    const mouse = { x: 0, y: 0, force: 0 };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const size = w < 700 ? 1.5 : 2.2;
      const reach = w < 700 ? 55 : 110;
      groups.forEach((dots, g) => {
        ctx.fillStyle = COLORS[g];
        for (const d of dots) {
          const t = clamp01(state.p * 1.7 - d.delay * 0.7);
          if (t === 0) continue;
          const e = 1 - (1 - t) ** 3;
          const swirl = Math.sin(e * Math.PI) * 60 * (d.delay - 0.5);
          let x = d.fromX + (d.x - d.fromX) * e + swirl;
          let y = d.fromY + (d.y - d.fromY) * e;
          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (mouse.force > 0.01 && dist < reach) {
            const push =
              ((1 - dist / reach) ** 2 * reach * mouse.force) / (dist || 1);
            x += dx * push;
            y += dy * push;
          }
          ctx.globalAlpha = Math.min(1, t * 2);
          ctx.fillRect(x, y, size, size);
        }
      });
      ctx.globalAlpha = 1;
    };

    const build = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      if (!alive || !w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      groups = COLORS.map(() => []);
      const font = getComputedStyle(el).fontFamily;
      for (const [x, y] of sample(text, font, w, h, w < 700 ? 2200 : 5200)) {
        const a = Math.random() * TAU;
        groups[(Math.random() * COLORS.length) | 0].push({
          x,
          y,
          fromX: w / 2 + Math.cos(a) * w * (0.3 + Math.random() * 0.5),
          fromY: h / 2 + Math.sin(a) * h * (0.6 + Math.random()),
          delay: (x / w) * 0.7 + Math.random() * 0.3,
        });
      }
      draw();
    };

    gsap.to(state, {
      p: 1,
      ease: "none",
      onUpdate: draw,
      scrollTrigger: {
        trigger: el,
        start: "top 90%",
        end: "center 50%",
        scrub: 0.6,
      },
    });

    const setForce = (force: number) => {
      if (force && !ticking) {
        ticking = true;
        gsap.ticker.add(draw);
      }
      gsap.to(mouse, {
        force,
        duration: 0.6,
        ease: "power3.out",
        overwrite: "auto",
        onComplete: () => {
          if (force) return;
          gsap.ticker.remove(draw);
          ticking = false;
        },
      });
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      if (!ticking || mouse.force < 0.5) setForce(1);
    };
    const onLeave = () => setForce(0);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointercancel", onLeave);

    const ro = new ResizeObserver(build);
    document.fonts.ready.then(() => {
      if (alive) ro.observe(el);
    });

    return () => {
      alive = false;
      ro.disconnect();
      gsap.ticker.remove(draw);
      gsap.killTweensOf(mouse);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointercancel", onLeave);
    };
  });

  return (
    <canvas
      ref={canvas}
      className="dot-sign"
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}
