"use client";

import { useRef } from "react";
import { lusClasses, pipeline } from "@/lib/data";
import { gsap, motionAllowed, useGSAP } from "@/lib/gsap";

export default function EvidenceLab() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (!motionAllowed()) return;
      const steps = gsap.utils.toArray<HTMLElement>(".lab-step");
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top 75%", once: true },
      });
      tl.fromTo(
        ".lab-head > *",
        { y: 24, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.08, ease: "expo.out" },
      );
      for (const s of steps) {
        tl.fromTo(
          s,
          { y: 36, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.5, ease: "expo.out" },
          "-=0.28",
        ).fromTo(
          s.querySelector(".lab-wire"),
          { "--wire": 0 },
          { "--wire": 1, duration: 0.35, ease: "power2.inOut" },
          "-=0.2",
        );
      }
      tl.fromTo(
        ".lab-class",
        { scale: 0.6, autoAlpha: 0 },
        {
          scale: 1,
          autoAlpha: 1,
          duration: 0.4,
          stagger: 0.08,
          ease: "back.out(2)",
        },
      ).fromTo(
        ".lab-verdict",
        { scale: 2.2, autoAlpha: 0 },
        { scale: 1, autoAlpha: 1, duration: 0.35, ease: "power4.in" },
      );
    },
    { scope: root },
  );

  return (
    <section ref={root} className="wrap lab" aria-labelledby="lab-h">
      <div className="lab-head">
        <p className="lab-kicker cond">Evidence lab · case file 01</p>
        <h3 id="lab-h" className="lab-title">
          How the classifier reads a scan
        </h3>
      </div>
      <ol className="lab-flow">
        {pipeline.map((p) => (
          <li key={p.step} className="lab-step">
            <span className="lab-num cond">{p.step}</span>
            <p className="lab-step-title">{p.title}</p>
            {p.split && (
              <div className="lab-split">
                {p.split.map((s) => (
                  <span key={s} className="chip">
                    {s}
                  </span>
                ))}
              </div>
            )}
            <p className="lab-detail">{p.detail}</p>
            <span className="lab-wire" aria-hidden="true" />
          </li>
        ))}
        <li className="lab-step lab-out">
          <span className="lab-num cond">06</span>
          <p className="lab-step-title">Four surfactant grades</p>
          <div className="lab-classes">
            {lusClasses.map((c) => (
              <span
                key={c}
                className={`lab-class cond${c === "LUS_3" ? " is-critical" : ""}`}
              >
                {c}
              </span>
            ))}
          </div>
          <p className="lab-detail">98.46% test accuracy · 97.22% F1</p>
          <span className="stamp lab-verdict">100% recall on LUS_3</span>
        </li>
      </ol>
    </section>
  );
}
