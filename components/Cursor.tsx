"use client";

import { useRef } from "react";
import { gsap, motionAllowed, useGSAP } from "@/lib/gsap";

const HOVER = "a, button, .pcard-inner";

export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!motionAllowed() || !window.matchMedia("(pointer: fine)").matches)
      return;
    const r = ring.current;
    const d = dot.current;
    if (!r || !d) return;
    const rx = gsap.quickTo(r, "x", { duration: 0.45, ease: "power3.out" });
    const ry = gsap.quickTo(r, "y", { duration: 0.45, ease: "power3.out" });
    const dx = gsap.quickTo(d, "x", { duration: 0.08 });
    const dy = gsap.quickTo(d, "y", { duration: 0.08 });
    const rot = gsap.quickTo(r, "rotation", {
      duration: 0.5,
      ease: "power3.out",
    });
    // quickTo cannot drive the compound "scale" shorthand, only its axes
    const sx = gsap.quickTo(r, "scaleX", { duration: 0.35, ease: "expo.out" });
    const sy = gsap.quickTo(r, "scaleY", { duration: 0.35, ease: "expo.out" });

    // the torch lags behind the pointer like a hand-held lamp
    const html = document.documentElement;
    const lamp = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const paint = () => {
      html.style.setProperty("--cx", `${lamp.x}px`);
      html.style.setProperty("--cy", `${lamp.y}px`);
    };
    const tx = gsap.quickTo(lamp, "x", {
      duration: 0.7,
      ease: "power3.out",
      onUpdate: paint,
    });
    const ty = gsap.quickTo(lamp, "y", {
      duration: 0.7,
      ease: "power3.out",
      onUpdate: paint,
    });
    paint();
    html.classList.add("has-torch");

    const move = (e: PointerEvent) => {
      rx(e.clientX);
      ry(e.clientY);
      dx(e.clientX);
      dy(e.clientY);
      tx(e.clientX);
      ty(e.clientY);
    };
    const over = (e: PointerEvent) => {
      const target = e.target as Element;
      const hit = target.closest(HOVER);
      const label = target.closest(".case-open")
        ? "Open"
        : target.closest(".pcard-inner")
          ? "Flip"
          : null;
      r.classList.toggle("is-hover", !!hit);
      if (label) r.dataset.label = label;
      else delete r.dataset.label;
      // a labelled ring stays upright so its text reads
      rot(hit && !label ? 45 : 0);
      sx(hit ? 1.6 : 1);
      sy(hit ? 1.6 : 1);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerover", over);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      html.classList.remove("has-torch");
      delete r.dataset.label;
      html.style.removeProperty("--cx");
      html.style.removeProperty("--cy");
    };
  });

  return (
    <>
      <div className="torch" aria-hidden="true" />
      <div ref={ring} className="cursor" aria-hidden="true" />
      <div ref={dot} className="cursor-dot" aria-hidden="true" />
    </>
  );
}
