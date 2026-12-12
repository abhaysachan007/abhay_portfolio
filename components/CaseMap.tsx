"use client";

import { useEffect, useRef, useState } from "react";
import { REEL, watchChapter } from "@/lib/chapterWatch";
import "@/app/effects/case-map.css";

const two = (n: number) => String(n).padStart(2, "0");

export default function CaseMap() {
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => watchChapter(setCurrent), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <nav
      ref={root}
      className={`cmap cond${open ? " is-open" : ""}`}
      aria-label="Case map"
    >
      <button
        ref={toggle}
        type="button"
        className="cmap-toggle cond"
        aria-expanded={open}
        aria-controls="cmap-list"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="cmap-pin" aria-hidden="true" />
        Map{" "}
        <span className="cmap-count">
          {two(current)}/{two(REEL.length - 1)}
        </span>
      </button>
      <ol id="cmap-list" className="cmap-list">
        {REEL.map((c, i) => (
          <li key={c.id}>
            <a
              href={`#${c.id}`}
              className="cmap-link"
              data-past={i < current || undefined}
              aria-current={i === current ? "location" : undefined}
              onClick={() => setOpen(false)}
            >
              <span className="cmap-pin" aria-hidden="true" />
              <span className="cmap-label">
                <span className="cmap-num" aria-hidden="true">
                  {two(i)}
                </span>{" "}
                {c.title}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
