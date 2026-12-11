"use client";

import { useEffect } from "react";
import { gsap, motionAllowed } from "@/lib/gsap";

const KONAMI =
  "ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a";

function reveal() {
  const el = document.createElement("div");
  el.className = "vault";
  el.setAttribute("role", "status");
  el.innerHTML =
    '<p class="vault-stamp">Clearance granted</p><p class="vault-note tw">You found the vault. The full file is at /brief, and the man himself is one email away.</p>';
  document.body.appendChild(el);
  window.dispatchEvent(new CustomEvent("sfx", { detail: "thud" }));
  const stamp = el.querySelector(".vault-stamp");
  const tl = gsap.timeline({ onComplete: () => el.remove() });
  if (motionAllowed())
    tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 })
      .fromTo(
        stamp,
        { scale: 3, autoAlpha: 0 },
        { scale: 1, autoAlpha: 1, duration: 0.3, ease: "power4.in" },
      )
      .to(el, { autoAlpha: 0, duration: 0.4 }, "+=3");
  else
    tl.set(el, { autoAlpha: 1 }).to(
      el,
      { autoAlpha: 0, duration: 0.2 },
      "+=3.5",
    );
}

export default function EasterEgg() {
  useEffect(() => {
    console.log(
      "%cSachan & Co.%c\nReading the source? Good instinct.\nThe models are on Hugging Face (Erudite3010), the code on GitHub (abhaysachan007).\nPsst: type the alias on the page, or try the Konami code.",
      "font:900 22px Georgia,serif;color:#c8892b",
      "font:13px monospace;color:#9a9184",
    );
    const typed: string[] = [];
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        t?.closest("input, textarea, [contenteditable]") ||
        e.metaKey ||
        e.ctrlKey
      )
        return;
      typed.push(e.key);
      if (typed.length > 10) typed.shift();
      const keys = typed.join(" ");
      const word = typed.join("").toLowerCase();
      if (keys.endsWith(KONAMI) || word.endsWith("erudite")) {
        typed.length = 0;
        reveal();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}
