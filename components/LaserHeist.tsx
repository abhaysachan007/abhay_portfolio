"use client";

import { type ReactNode, useRef } from "react";
import { playFilm } from "@/lib/film";
import { useGSAP } from "@/lib/gsap";
import "@/app/effects/laser-heist.css";

export default function LaserHeist({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const canvas = run?.querySelector("canvas");
    if (!run || !canvas) return;
    playFilm(run, canvas, async () => {
      const { heistFilm } = await import("@/lib/heistFilm");
      return heistFilm(canvas);
    });
  });

  return (
    <div ref={root} className="heist-run" data-land>
      <div className="heist-stage">
        <div className="heist-title">{children}</div>
        <canvas aria-hidden="true" tabIndex={-1} />
      </div>
    </div>
  );
}
