"use client";

import { useRef } from "react";
import { playFilm } from "@/lib/film";
import { useGSAP } from "@/lib/gsap";
import { span } from "@/lib/stage";
import "@/app/effects/money-storm.css";

export default function MoneyStorm() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const canvas = run?.querySelector("canvas");
    const line = run?.querySelector<HTMLElement>("p");
    if (!run || !canvas || !line) return;
    playFilm(
      run,
      canvas,
      async () => {
        const { moneyFilm } = await import("@/lib/moneyFilm");
        return moneyFilm(canvas, "OFFER");
      },
      (p) => {
        line.style.opacity = String(span(p, 0.6, 0.8));
      },
    );
  });

  return (
    <div ref={root} className="money-run" aria-hidden="true">
      <div className="money-stage">
        <p>Make me an</p>
        <canvas tabIndex={-1} />
      </div>
    </div>
  );
}
