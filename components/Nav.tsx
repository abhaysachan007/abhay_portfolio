"use client";

import { useEffect, useRef, useState } from "react";
import { chapters } from "@/lib/data";
import { gsap, motionAllowed } from "@/lib/gsap";
import Score from "./Score";

const NAV_IDS = ["job", "operations", "headlines", "arsenal", "contact"];
const links = NAV_IDS.map((id) => {
  const c = chapters.find((x) => x.id === id);
  return {
    href: `#${id}`,
    label: c?.title.replace(/^The /, "") ?? id,
    num: c?.num ?? "",
  };
});

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [motionOn, setMotionOn] = useState(true);
  const menu = useRef<HTMLDivElement>(null);
  const toggleBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMotionOn(document.documentElement.dataset.motion !== "off");
  }, []);

  useEffect(() => {
    const m = menu.current;
    if (!m) return;
    if (open) {
      window.__lenis?.stop();
      m.classList.add("is-open");
      m.querySelector<HTMLElement>(".menu-item")?.focus();
      if (motionAllowed()) {
        gsap.fromTo(
          m.querySelector(".menu-bg"),
          { clipPath: "inset(50% 0 50% 0)" },
          { clipPath: "inset(0% 0 0% 0)", duration: 0.7, ease: "expo.inOut" },
        );
        gsap.fromTo(
          m.querySelectorAll(".menu-item"),
          { yPercent: 110, autoAlpha: 0 },
          {
            yPercent: 0,
            autoAlpha: 1,
            duration: 0.7,
            stagger: 0.06,
            ease: "expo.out",
            delay: 0.25,
          },
        );
      }
      const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
    m.classList.remove("is-open");
    window.__lenis?.start();
  }, [open]);

  const toggleMotion = () => {
    try {
      localStorage.setItem("motion", motionOn ? "off" : "on");
    } catch {}
    window.location.reload();
  };

  return (
    <>
      <header className="nav">
        <div className="wrap nav-row">
          <a
            href="#top"
            className="nav-logo"
            aria-label="Abhay Sachan, back to top"
          >
            <span className="nav-mono">AS</span>
            <span className="nav-logo-text">Sachan &amp; Co.</span>
          </a>
          <nav className="nav-links cond" aria-label="Sections">
            {links.map((l) => (
              <a key={l.href} href={l.href} className="link-draw" data-scramble>
                {l.label}
              </a>
            ))}
          </nav>
          <div className="nav-actions">
            <a href="/brief" className="nav-btn nav-brief cond">
              <span className="long">Skip the film</span>
              <span className="short">Brief</span>
            </a>
            <Score />
            <button
              type="button"
              className="nav-btn cond"
              onClick={toggleMotion}
              aria-label={`Motion ${motionOn ? "on" : "off"}`}
            >
              <span className="long">Motion</span>
              <span className="short">FX</span> {motionOn ? "on" : "off"}
            </button>
            <button
              ref={toggleBtn}
              type="button"
              className="nav-btn nav-menu-btn cond"
              aria-expanded={open}
              aria-controls="menu"
              onClick={() => setOpen(true)}
            >
              Menu
            </button>
          </div>
        </div>
      </header>

      <div
        id="menu"
        ref={menu}
        className="menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        hidden={!open}
      >
        <div className="menu-bg" />
        <button
          type="button"
          className="nav-btn menu-close cond"
          onClick={() => {
            setOpen(false);
            toggleBtn.current?.focus();
          }}
        >
          Close
        </button>
        <nav className="wrap menu-list" aria-label="Menu sections">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="menu-item"
              onClick={() => setOpen(false)}
            >
              <span className="menu-num cond">Chapter {l.num}</span>
              <span className="menu-label">{l.label}</span>
            </a>
          ))}
          <button
            type="button"
            className="menu-search cond"
            onClick={() => {
              setOpen(false);
              window.dispatchEvent(new Event("palette:open"));
            }}
          >
            Search the whole file <kbd>Ctrl K</kbd>
          </button>
        </nav>
      </div>
    </>
  );
}
