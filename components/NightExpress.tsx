"use client";

import { type ReactNode, useRef } from "react";
import { playFilm } from "@/lib/film";
import { useGSAP } from "@/lib/gsap";
import "@/app/effects/night-express.css";

export default function NightExpress({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const canvas = run?.querySelector("canvas");
    if (!run || !canvas) return;
    playFilm(run, canvas, async () => {
      const { trainFilm } = await import("@/lib/trainFilm");
      return trainFilm(canvas, ["2021", "2023", "2024", "2025", "2026"]);
    });
  });

  return (
    <div ref={root} className="train-run" data-land>
      <div className="train-stage">
        <div className="train-title">{children}</div>
        <canvas aria-hidden="true" tabIndex={-1} />
      </div>
    </div>
  );
}
