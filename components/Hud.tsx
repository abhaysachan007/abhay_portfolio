"use client";

import { useEffect, useRef } from "react";
import { REEL, watchChapter } from "@/lib/chapterWatch";
import { chapters } from "@/lib/data";
import { GLYPHS, gsap, motionAllowed } from "@/lib/gsap";

export default function Hud() {
  const label = useRef<HTMLSpanElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const show = (i: number) => {
      const c = REEL[i];
      const text = c.num ? `Ch. ${c.num} · ${c.title}` : c.title;
      const reel = `${String(i).padStart(2, "0")}/${String(REEL.length - 1).padStart(2, "0")}`;
      if (count.current) count.current.textContent = reel;
      const el = label.current;
      if (!el) return;
      if (!motionAllowed()) {
        el.textContent = text;
        return;
      }
      gsap.to(el, {
        duration: 0.6,
        scrambleText: { text, chars: GLYPHS, speed: 0.6 },
      });
    };
    return watchChapter(show);
  }, []);

  return (
    <div className="hud cond" aria-hidden="true">
      <span className="hud-dot" />
      <span ref={label} className="hud-label">
        Cold open
      </span>
      <span ref={count} className="hud-count">
        00/{String(chapters.length).padStart(2, "0")}
      </span>
    </div>
  );
}
