"use client";

import { useRef } from "react";
import { lusClasses, pipeline } from "@/lib/data";
import { FILM_STAGES, FrameFilm } from "@/lib/frameFilm";
import { gsap, motionAllowed, useGSAP } from "@/lib/gsap";

// must match the globals.css gate for the pinned film (which also requires html.fx)
const TALL = "(min-width: 1024px), (min-height: 740px)";
const clamp01 = gsap.utils.clamp(0, 1);

function playFilm(root: HTMLElement, canvas: HTMLCanvasElement) {
  const film = new FrameFilm(canvas);
  const steps = gsap.utils.toArray<HTMLElement>(".lab-step", root);
  const state = { p: 0 };
  let active = -1;

  const render = () => {
    // each stage holds still long enough to read before the dots move on
    const beat = state.p * (FILM_STAGES + 0.9);
    const stage = Math.min(Math.floor(beat), FILM_STAGES - 1);
    const position =
      stage === FILM_STAGES - 1
        ? stage
        : stage + clamp01((beat - stage - 0.45) / 0.55);
    const zoom = clamp01((beat - FILM_STAGES + 0.35) / 0.95);
    film.draw(position, zoom);
    root.style.setProperty("--film", String(state.p));
    root.style.setProperty("--fly", String(zoom));
    const next = Math.round(position);
    if (next === active) return;
    active = next;
    steps.forEach((s, i) => {
      s.classList.toggle("is-on", i === next);
    });
  };
  const resize = () => {
    film.resize();
    render();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  gsap.to(state, {
    p: 1,
    ease: "none",
    onUpdate: render,
    scrollTrigger: {
      trigger: root,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.5,
    },
  });
  return () => {
    ro.disconnect();
    for (const s of steps) s.classList.remove("is-on");
    root.style.removeProperty("--film");
    root.style.removeProperty("--fly");
  };
}

function playCards(root: HTMLElement) {
  const q = gsap.utils.selector(root);
  const tl = gsap.timeline({
    scrollTrigger: { trigger: root, start: "top 75%", once: true },
  });
  tl.fromTo(
    q(".lab-head > *"),
    { y: 24, autoAlpha: 0 },
    { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.08, ease: "expo.out" },
  );
  for (const s of q(".lab-step")) {
    tl.fromTo(
      s,
      { y: 36, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.5, ease: "expo.out" },
      "-=0.28",
    );
    const wire = s.querySelector(".lab-wire");
    if (wire)
      tl.fromTo(
        wire,
        { "--wire": 0 },
        { "--wire": 1, duration: 0.35, ease: "power2.inOut" },
        "-=0.2",
      );
  }
  tl.fromTo(
    q(".lab-class"),
    { scale: 0.6, autoAlpha: 0 },
    {
      scale: 1,
      autoAlpha: 1,
      duration: 0.4,
      stagger: 0.08,
      ease: "back.out(2)",
    },
  ).fromTo(
    q(".lab-verdict"),
    { scale: 2.2, autoAlpha: 0 },
    { scale: 1, autoAlpha: 1, duration: 0.35, ease: "power4.in" },
  );
}

export default function EvidenceLab() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      const cv = canvas.current;
      if (!motionAllowed() || !el || !cv) return;
      if (!document.documentElement.classList.contains("fx")) {
        playCards(el);
        return;
      }
      gsap.matchMedia().add({ tall: TALL, all: "all" }, (ctx) => {
        if (ctx.conditions?.tall) return playFilm(el, cv);
        playCards(el);
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="lab" aria-labelledby="lab-h">
      <div className="lab-stage">
        <canvas
          ref={canvas}
          className="lab-canvas"
          aria-hidden="true"
          tabIndex={-1}
        />
        <div className="wrap lab-inner">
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
          <p className="lab-note">
            One dot per frame. An illustration: group sizes are not to scale.
          </p>
          <span className="lab-rail" aria-hidden="true" />
        </div>
        <p className="lab-fly" aria-hidden="true">
          <strong>100%</strong>
          <span className="cond">recall on LUS_3, the critical class</span>
        </p>
      </div>
    </section>
  );
}
