"use client";

import { type ReactNode, useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { playStage, smooth, span } from "@/lib/stage";
import "@/app/effects/interrogation-lamp.css";

export default function InterrogationLamp({
  children,
}: {
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const room = run?.querySelector<HTMLElement>(".lamp-stage");
    if (!run || !room) return;
    let p = 0;

    const draw = () => {
      // pushed hard at first, then left to settle
      const reach = 30 - 25 * smooth(span(p, 0.1, 0.85));
      room.style.setProperty(
        "--swing",
        `${Math.sin(gsap.ticker.time * 1.7) * reach}deg`,
      );
    };
    const render = (at: number) => {
      p = at;
      room.style.setProperty("--open", String(smooth(span(p, 0.5, 0.9))));
      draw();
    };

    playStage(run, render, () => {
      let on = false;
      const swing = (next: boolean) => {
        if (next === on) return;
        on = next;
        if (on) gsap.ticker.add(draw);
        else gsap.ticker.remove(draw);
      };
      const io = new IntersectionObserver(([e]) => swing(e.isIntersecting));
      io.observe(room);
      return () => {
        io.disconnect();
        swing(false);
        room.removeAttribute("style");
      };
    });
  });

  return (
    <div ref={root} className="lamp-run" data-land>
      <div className="lamp-stage">
        <div className="lamp-title">{children}</div>
        <div className="lamp-dark" aria-hidden="true" />
        <div className="lamp-arm" aria-hidden="true">
          <svg viewBox="0 0 200 92" aria-hidden="true">
            <path d="M88 0h24v14H88z" fill="#7a6234" />
            <path d="M84 14h32l66 58H18z" fill="#1d1a16" stroke="#7a6234" />
            <path d="M18 72h164v6H18z" fill="#b59a5b" />
            <path d="M80 78a20 14 0 0 0 40 0z" fill="#fff0cf" />
          </svg>
        </div>
      </div>
    </div>
  );
}
