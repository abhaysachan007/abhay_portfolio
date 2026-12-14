"use client";

import { useRef } from "react";
import { projects } from "@/lib/data";
import { playFilm } from "@/lib/film";
import { useGSAP } from "@/lib/gsap";
import { span } from "@/lib/stage";
import "@/app/effects/night-flight.css";

// the part of each title that fits on a rooftop sign
const SIGNS = projects.map((p) =>
  p.id === "lus"
    ? "Lung Ultrasound"
    : p.title.split("—")[0].replace("2.0", "").trim(),
);

export default function NightFlight() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const canvas = run?.querySelector("canvas");
    const line = run?.querySelector<HTMLElement>(".flight-line");
    const dark = run?.querySelector<HTMLElement>(".flight-dark");
    if (!run || !canvas || !line || !dark) return;
    playFilm(
      run,
      canvas,
      async () => {
        const { flightFilm } = await import("@/lib/flightFilm");
        return flightFilm(canvas, SIGNS, getComputedStyle(canvas).fontFamily);
      },
      (p) => {
        line.style.opacity = String(1 - span(p, 0.05, 0.12));
        dark.style.opacity = String(span(p, 0.93, 1));
      },
    );
  });

  return (
    <div
      ref={root}
      className="flight-run"
      data-part-of="operations"
      aria-hidden="true"
    >
      <div className="flight-stage">
        <canvas tabIndex={-1} />
        <p className="flight-line">Seven cases. One city.</p>
        <div className="flight-dark" />
      </div>
    </div>
  );
}
