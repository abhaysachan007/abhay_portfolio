"use client";

import { useRef } from "react";
import { useGSAP } from "@/lib/gsap";
import { clamp01, playStage, span } from "@/lib/stage";
import "@/app/effects/domino-fall.css";

const COUNT = 16;
const PHONE_COUNT = 11;
// of a tile's height
const PITCH = 0.27;
const THICK = 0.1;
const FLAT = Math.PI / 2;
// a tile meets its neighbour at TOUCH, which is when the neighbour starts to go
const TOUCH = Math.asin(PITCH - THICK);
const STEP = Math.sqrt(TOUCH / FLAT);

const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [0, 2],
    [2, 0],
    [2, 2],
  ],
};
const pips = (n: number, top: number) =>
  PIPS[n].map(([row, col]) => (
    <circle
      key={`${row}${col}`}
      cx={5 + col * 5}
      cy={top + row * 9}
      r="1.9"
      fill="#1a1712"
    />
  ));

export default function DominoFall() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const stage = run?.querySelector<HTMLElement>(".domino-stage");
    const row = run?.querySelector<HTMLElement>(".domino-row");
    const title = run?.querySelector<HTMLElement>(".domino-title");
    if (!run || !stage || !row || !title) return;
    const tiles = Array.from(row.querySelectorAll<HTMLElement>(".domino"));
    let last = 0;
    let n = COUNT;
    let size = 0;
    let left = 0;
    let from = 0;
    let wide = 1;

    const measure = () => {
      const w = stage.clientWidth;
      n = w < 700 ? PHONE_COUNT : COUNT;
      const span = (n - 1) * PITCH + THICK + 1;
      size = Math.min((w * 0.9) / span, stage.clientHeight * 0.36);
      left = (w - span * size) / 2;
      wide = title.offsetWidth;
      // centred with translate, which offsetLeft leaves out
      from = title.offsetLeft - wide / 2;
      stage.style.setProperty("--tile", `${size}px`);
      tiles.forEach((t, i) => {
        t.style.left = `${left + i * PITCH * size}px`;
        t.style.display = i < n ? "" : "none";
      });
    };

    const render = (p: number) => {
      last = p;
      const clock = span(p, 0.12, 0.86) * ((n - 1) * STEP + 1);
      let front = 0;
      let next = 0;
      // from the far end back: a tile can only lean as far as the one ahead lets it
      for (let i = n - 1; i >= 0; i--) {
        const free = FLAT * clamp01(clock - i * STEP) ** 2;
        const lean =
          i === n - 1
            ? free
            : Math.min(free, next + Math.asin(PITCH * Math.cos(next) - THICK));
        tiles[i].style.transform = `rotate(${lean}rad)`;
        if (lean > 0.01)
          front = Math.max(
            front,
            left + (i * PITCH + THICK + Math.sin(lean)) * size,
          );
        next = lean;
      }
      const shown = Math.max(
        clamp01((front - from) / wide),
        span(p, 0.84, 0.9),
      );
      title.style.clipPath = `inset(-10% ${(1 - shown) * 100}% -10% 0)`;
    };

    playStage(run, render, () => {
      const fit = () => {
        measure();
        render(last);
      };
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(stage);
      ro.observe(title);
      return () => {
        ro.disconnect();
        for (const el of [stage, title, ...tiles]) el.removeAttribute("style");
      };
    });
  });

  return (
    <div
      ref={root}
      className="domino-run"
      data-part-of="contact"
      aria-hidden="true"
    >
      <div className="domino-stage">
        <p className="domino-title">The Offer</p>
        <div className="domino-row">
          {Array.from({ length: COUNT }, (_, i) => `tile-${i}`).map((id, i) => (
            <div key={id} className="domino">
              <svg
                viewBox="0 0 20 200"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <rect width="20" height="200" rx="3" fill="#e4d9bd" />
                <rect x="15" width="5" height="200" rx="2" fill="#b9a878" />
                <path d="M3 100H17" stroke="#8a7748" strokeWidth="2" />
                {pips((i % 4) + 1, 40)}
                {pips(((i * 3 + 1) % 4) + 1, 142)}
              </svg>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
