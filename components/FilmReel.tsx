"use client";

import { useRef } from "react";
import { timeline } from "@/lib/data";
import { useGSAP } from "@/lib/gsap";
import { clamp01, playStage } from "@/lib/stage";
import "@/app/effects/film-reel.css";

export default function FilmReel() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const strip = run?.querySelector<HTMLElement>(".reel-strip");
    if (!run || !strip) return;
    const frames = Array.from(run.querySelectorAll<HTMLElement>(".reel-frame"));
    let centres: number[] = [];
    let half = 0;
    let last = 0;

    const render = (p: number) => {
      last = p;
      const first = centres[0] ?? 0;
      const end = centres[centres.length - 1] ?? 0;
      // each frame settles in the gate for a beat, like film pulled by a claw
      const beat = p * (frames.length - 1);
      const i = Math.floor(beat);
      const t = clamp01((beat - i - 0.22) / 0.56);
      const at = (i + t * t * (3 - 2 * t)) / Math.max(1, frames.length - 1);
      const x = half - (first + (end - first) * at);
      strip.style.transform = `translate3d(${x}px, 0, 0)`;
      frames.forEach((f, n) => {
        const off = Math.abs(centres[n] + x - half) / (f.offsetWidth || 1);
        f.style.setProperty("--lit", String(1 - clamp01(off)));
      });
    };

    playStage(run, render, () => {
      const fit = () => {
        half = run.offsetWidth / 2;
        centres = frames.map((f) => f.offsetLeft + f.offsetWidth / 2);
        render(last);
      };
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(run);
      ro.observe(strip);
      return () => {
        ro.disconnect();
        strip.style.transform = "";
        for (const f of frames) f.style.removeProperty("--lit");
      };
    });
  });

  return (
    <div ref={root} className="reel-run">
      <div className="reel-stage">
        <ol className="reel-strip">
          {timeline.map((t, i) => (
            <li key={t.title} className="reel-frame">
              <span className="reel-no cond" aria-hidden="true">
                Frame {String(i + 1).padStart(2, "0")}
              </span>
              <p className="reel-when tw">{t.when}</p>
              <h3 className="reel-title">{t.title}</h3>
              <p className="reel-place">{t.place}</p>
              {t.note && <p className="reel-note">{t.note}</p>}
            </li>
          ))}
        </ol>
        <span className="reel-gate" aria-hidden="true" />
      </div>
    </div>
  );
}
