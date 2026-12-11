"use client";

import { useEffect, useRef, useState } from "react";
import { projects } from "@/lib/data";
import { gsap, motionAllowed } from "@/lib/gsap";

export default function CaseDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [id, setId] = useState<string | null>(null);
  const p = projects.find((x) => x.id === id);
  const num = p ? projects.indexOf(p) + 1 : 0;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as Element).closest<HTMLElement>(".case-open");
      if (!btn?.dataset.caseId) return;
      opener.current = btn;
      setId(btn.dataset.caseId);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d || !id) return;
    if (!d.open) d.showModal();
    d.querySelector<HTMLElement>(".cd-close")?.focus();
    window.__lenis?.stop();
    if (!motionAllowed()) return;
    const sheet = d.querySelector(".cd-sheet");
    const tl = gsap.timeline();
    tl.fromTo(
      d,
      { backgroundColor: "rgba(11,11,10,0)" },
      { backgroundColor: "rgba(11,11,10,0.82)", duration: 0.4 },
    )
      .fromTo(
        sheet,
        { yPercent: 18, rotation: -3, clipPath: "inset(0 0 100% 0)" },
        {
          yPercent: 0,
          rotation: 0,
          clipPath: "inset(0 0 0% 0)",
          duration: 0.7,
          ease: "expo.out",
        },
        0.05,
      )
      .fromTo(
        d.querySelectorAll(".cd-block"),
        { y: 18, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.06, ease: "expo.out" },
        0.3,
      )
      .fromTo(
        d.querySelector(".cd-stamp"),
        { scale: 2.6, autoAlpha: 0 },
        { scale: 1, autoAlpha: 1, duration: 0.35, ease: "power4.in" },
        0.55,
      );
    return () => {
      tl.kill();
    };
  }, [id]);

  const close = () => {
    const d = ref.current;
    if (!d) return;
    const done = () => {
      d.close();
      setId(null);
      window.__lenis?.start();
      opener.current?.focus();
    };
    if (!motionAllowed()) return done();
    gsap.to(d.querySelector(".cd-sheet"), {
      yPercent: 12,
      autoAlpha: 0,
      duration: 0.3,
      ease: "power2.in",
      onComplete: () => {
        gsap.set(d.querySelector(".cd-sheet"), {
          clearProps: "opacity,visibility",
        });
        done();
      },
    });
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click is a mouse shortcut; Esc (onCancel) and the Close button cover keyboards
    <dialog
      ref={ref}
      className="case-dialog"
      aria-labelledby="cd-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      {p && (
        <article className="cd-sheet">
          <header className="cd-head cd-block">
            <span className="cond">
              Case file {String(num).padStart(2, "0")}
            </span>
            <span className="cond">{p.kicker}</span>
            <button
              type="button"
              className="nav-btn cd-close cond"
              onClick={close}
            >
              Close file
            </button>
          </header>
          <h2 id="cd-title" className="cd-title cd-block">
            {p.title}
          </h2>
          <p className="cd-summary cd-block">{p.summary}</p>
          <div className="cd-grid">
            <section className="cd-block">
              <h3 className="cd-label cond">The problem</h3>
              <p className="tw">{p.problem}</p>
            </section>
            <section className="cd-block">
              <h3 className="cd-label cond">The approach</h3>
              <ul className="cd-list tw">
                {p.approach.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </section>
            <section className="cd-block cd-result">
              <h3 className="cd-label cond">The result</h3>
              <ul className="cd-list">
                {p.result.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </section>
            <section className="cd-block">
              <h3 className="cd-label cond">Role</h3>
              <p className="tw">{p.role}</p>
              <h3 className="cd-label cond">Kit</h3>
              <div className="chips">
                {p.stack.map((s) => (
                  <span key={s} className="chip">
                    {s}
                  </span>
                ))}
              </div>
              <a className="case-link link-draw" href={`/case/${p.id}`}>
                Full case page →
              </a>
              {p.link && (
                <a
                  className="case-link link-draw"
                  href={p.link.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {p.link.label} ↗
                </a>
              )}
            </section>
          </div>
          <span className="stamp cd-stamp" aria-hidden="true">
            {p.status}
          </span>
        </article>
      )}
    </dialog>
  );
}
