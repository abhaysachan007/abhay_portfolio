"use client";

import { type ReactNode, useRef } from "react";
import { playFilm } from "@/lib/film";
import { useGSAP } from "@/lib/gsap";
import "@/app/effects/burning-file.css";

export default function BurningFile({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const canvas = run?.querySelector("canvas");
    if (!run || !canvas) return;
    playFilm(run, canvas, async () => {
      const { burnFilm } = await import("@/lib/burnFilm");
      return burnFilm(canvas);
    });
  });

  return (
    <div ref={root} className="burn-run" data-land>
      <div className="burn-stage">
        <div className="burn-title">{children}</div>
        <canvas aria-hidden="true" tabIndex={-1} />
      </div>
    </div>
  );
}
