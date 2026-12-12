"use client";

import { useEffect, useRef, useState } from "react";
import { profile } from "@/lib/data";
import { gsap, motionAllowed } from "@/lib/gsap";
import "@/app/effects/wax-seal.css";

const HOLD = 0.9;
const RING = 2 * Math.PI * 70;
const mailto = `mailto:${profile.email}?subject=${encodeURIComponent("An offer for Abhay")}`;

export default function WaxSeal() {
  const button = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const press = useRef<gsap.core.Timeline | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => () => void press.current?.kill(), []);

  const open = () => {
    const d = dialog.current;
    if (!d || d.open) return;
    d.showModal();
    window.__lenis?.stop();
    window.dispatchEvent(new CustomEvent("sfx", { detail: "thud" }));
    if (!motionAllowed()) return;
    gsap
      .timeline()
      .fromTo(
        d.querySelector(".letter-sheet"),
        {
          rotateX: -88,
          transformPerspective: 1400,
          transformOrigin: "50% 0%",
          autoAlpha: 0,
        },
        { rotateX: 0, autoAlpha: 1, duration: 0.9, ease: "expo.out" },
      )
      .fromTo(
        d.querySelectorAll(".letter-line"),
        { y: 16, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.09, ease: "expo.out" },
        0.35,
      );
  };

  const hold = () => {
    const b = button.current;
    if (!b || !motionAllowed()) return;
    press.current?.kill();
    press.current = gsap
      .timeline({ onComplete: open })
      .fromTo(
        b.querySelector(".seal-ring"),
        { strokeDashoffset: RING },
        { strokeDashoffset: 0, duration: HOLD, ease: "none" },
        0,
      )
      .to(
        b.querySelector(".seal-wax"),
        { scale: 0.9, duration: HOLD, ease: "power2.in" },
        0,
      );
  };
  const rest = () => {
    press.current?.kill();
    press.current = null;
    const b = button.current;
    if (!b) return;
    gsap.set(b.querySelector(".seal-ring"), { strokeDashoffset: RING });
    gsap.to(b.querySelector(".seal-wax"), {
      scale: 1,
      duration: 0.6,
      ease: "elastic.out(1,0.5)",
    });
  };
  // a quick tap or a key press opens it too: the hold is only a flourish
  const onClick = () => {
    const tl = press.current;
    if (tl?.isActive()) tl.timeScale(5);
    else open();
  };
  const close = () => dialog.current?.close();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <div className="seal">
        <button
          ref={button}
          type="button"
          className="seal-btn"
          onPointerDown={hold}
          onPointerCancel={rest}
          onPointerLeave={() => press.current && rest()}
          onContextMenu={(e) => e.preventDefault()}
          onClick={onClick}
        >
          <svg viewBox="0 0 160 160" aria-hidden="true">
            <defs>
              <radialGradient id="wax" cx="36%" cy="30%" r="78%">
                <stop offset="0" stopColor="#d24a41" />
                <stop offset="0.5" stopColor="#a11f1c" />
                <stop offset="1" stopColor="#5d0f0e" />
              </radialGradient>
            </defs>
            <circle className="seal-track" cx="80" cy="80" r="70" />
            <circle
              className="seal-ring"
              cx="80"
              cy="80"
              r="70"
              strokeDasharray={RING}
              strokeDashoffset={RING}
            />
            <g className="seal-wax">
              <path
                fill="url(#wax)"
                d="M80 20c12-3 22 4 33 9s21 13 24 25 5 21 3 33-7 23-17 31-19 16-32 18-25 1-36-5-21-14-27-25-9-23-7-36 8-23 17-32 17-11 24-15 12-2 18-3z"
              />
              <circle className="seal-rim" cx="80" cy="79" r="41" />
              <text className="seal-mono" x="80" y="93" textAnchor="middle">
                AS
              </text>
            </g>
          </svg>
          <span className="cond">Press the seal, read the letter</span>
        </button>
      </div>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click is a mouse shortcut; Esc and the Close button cover keyboards */}
      <dialog
        ref={dialog}
        className="letter"
        aria-labelledby="letter-title"
        onClose={() => {
          window.__lenis?.start();
          rest();
          setCopied(false);
          button.current?.focus({ preventScroll: true });
        }}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <div className="letter-sheet">
          <button
            type="button"
            className="nav-btn letter-close cond"
            onClick={close}
          >
            Close
          </button>
          <h2 id="letter-title" className="letter-title letter-line">
            To whoever is hiring,
          </h2>
          <p className="tw letter-line">
            I&rsquo;m looking for an ML engineering role where model quality
            carries real consequences.
          </p>
          <p className="tw letter-line">
            If that&rsquo;s the work you do, write to me. Tell me what the model
            has to get right.
          </p>
          <p className="letter-sign letter-line">{profile.name}</p>
          <div className="letter-actions letter-line">
            <a className="letter-send cond" href={mailto}>
              Write back
            </a>
            <button type="button" className="letter-copy cond" onClick={copy}>
              <span aria-live="polite">
                {copied ? "Address copied" : "Copy email address"}
              </span>
            </button>
          </div>
          <p className="letter-address tw letter-line">{profile.email}</p>
        </div>
      </dialog>
    </>
  );
}
