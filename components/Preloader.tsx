"use client";

import { useRef } from "react";
import { gsap, motionAllowed, SplitText, useGSAP } from "@/lib/gsap";
import { sceneState } from "@/lib/sceneState";

const SCENE_CAP = 2500;

export default function Preloader() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    (_ctx, contextSafe) => {
      const el = root.current;
      if (!el) return;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.__preloaded = true;
        window.dispatchEvent(new Event("preloader:done"));
        el.remove();
      };
      if (!motionAllowed() || !contextSafe) {
        finish();
        return;
      }
      el.style.animation = "none";
      const t0 = performance.now();
      const q = gsap.utils.selector(el);
      const leader = q(".leader");
      const numEls = q(".leader-num");
      const num = numEls[0] as HTMLElement | undefined;
      const sweep = q(".leader-sweep");
      const production = q(".production");
      const kickers = q(".production-kicker");
      const skip = q(".preloader-skip");
      const barTop = q(".preloader-bar-top");
      const barBot = q(".preloader-bar-bot");
      const title = q(".production-title")[0] as HTMLElement | undefined;
      const split = SplitText.create(title ?? [], { type: "chars" });
      // The title is color:transparent and shows only through its own background-clip:text.
      // Chrome doesn't paint that clip through transformed char wrappers, so the glyphs vanished.
      // Each char carries the gradient itself; padding (cancelled by margin) keeps italic overhang
      // and ascenders inside its painted box. Per-char masks would shear the italic overhang, so
      // the title's own clip-path hides the chars below the line instead.
      if (title) {
        gsap.set(title, { clipPath: "inset(-25% -12% -6% -12%)" });
        const bg = getComputedStyle(title).backgroundImage;
        for (const c of split.chars as HTMLElement[]) {
          Object.assign(c.style, {
            backgroundImage: bg,
            backgroundClip: "text",
            webkitBackgroundClip: "text",
            color: "transparent",
            padding: "0.08em 0.1em 0.2em",
            margin: "-0.08em -0.1em -0.2em",
          });
        }
        title.style.backgroundImage = "none";
      }

      let timer = 0;
      let exiting = false;
      let intro: gsap.core.Timeline | null = null;

      const onReady = () => exit();
      const exit = contextSafe(() => {
        if (exiting) return;
        exiting = true;
        intro?.kill();
        clearTimeout(timer);
        window.removeEventListener("scene:ready", onReady);
        // the loader stays mounted, so a lingering handler would swallow Enter/Space/Esc site-wide
        window.removeEventListener("keydown", onKey);
        // letterbox: bars close to black, the loader goes transparent behind them, then they part
        gsap
          .timeline({ onComplete: finish })
          .to([barTop, barBot], {
            height: "50.5%",
            duration: 0.32,
            ease: "power3.in",
          })
          .set(el, { backgroundColor: "transparent" })
          .set([leader, production, skip], { autoAlpha: 0 })
          .to(barTop, { yPercent: -100, duration: 0.6, ease: "expo.inOut" })
          .to(
            barBot,
            { yPercent: 100, duration: 0.6, ease: "expo.inOut" },
            "<",
          );
      });

      const wait = () => {
        if (sceneState.ready) return exit();
        window.addEventListener("scene:ready", onReady, { once: true });
        // the cap counts from mount, so a slow GPU never adds more than what's left of it
        timer = window.setTimeout(
          exit,
          Math.max(0, SCENE_CAP - (performance.now() - t0)),
        );
      };

      gsap.set(sweep, { rotation: -90, transformOrigin: "50% 50%" });
      gsap.set(production, { autoAlpha: 0 });
      gsap.set([barTop, barBot], { yPercent: 0 });

      const tl = gsap.timeline({ onComplete: wait });
      intro = tl;
      tl.fromTo(leader, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 });
      for (const n of [3, 2, 1]) {
        tl.call(() => {
          if (num) num.textContent = String(n);
        })
          .fromTo(
            sweep,
            { drawSVG: "0%" },
            { drawSVG: "100%", duration: 0.45, ease: "none" },
          )
          .fromTo(
            leader,
            { opacity: 0.45 },
            { opacity: 1, duration: 0.05, repeat: 3, ease: "steps(1)" },
            "<",
          )
          .fromTo(
            numEls,
            { scale: 1.2 },
            { scale: 1, duration: 0.3, ease: "expo.out" },
            "<",
          );
      }
      tl.to(leader, { autoAlpha: 0, duration: 0.08 })
        .set(production, { autoAlpha: 1 })
        .fromTo(
          kickers,
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.1 },
        )
        .fromTo(
          split.chars,
          { yPercent: 140 },
          { yPercent: 0, duration: 0.6, stagger: 0.035, ease: "expo.out" },
          "<",
        )
        .to({}, { duration: 0.2 });

      const onKey = (e: KeyboardEvent) => {
        if (e.key !== "Escape" && e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        exit();
      };
      el.addEventListener("click", exit);
      window.addEventListener("keydown", onKey);

      return () => {
        if (title) title.style.backgroundImage = "";
        clearTimeout(timer);
        el.removeEventListener("click", exit);
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("scene:ready", onReady);
      };
    },
    { scope: root },
  );

  return (
    <div ref={root} className="preloader" aria-hidden="true">
      <div className="leader">
        <svg className="leader-dial" viewBox="0 0 200 200" aria-hidden="true">
          <circle className="leader-ring" cx="100" cy="100" r="92" />
          <circle
            className="leader-ring leader-ring-in"
            cx="100"
            cy="100"
            r="78"
          />
          <line className="leader-cross" x1="100" y1="0" x2="100" y2="200" />
          <line className="leader-cross" x1="0" y1="100" x2="200" y2="100" />
          <circle className="leader-sweep" cx="100" cy="100" r="46" />
        </svg>
        <span className="leader-num">3</span>
      </div>
      <div className="production">
        <p className="production-kicker cond">A</p>
        <p className="production-title">Sachan</p>
        <p className="production-kicker cond">Production</p>
      </div>
      <p className="preloader-skip cond">Click to skip</p>
      <span className="preloader-bar preloader-bar-top" />
      <span className="preloader-bar preloader-bar-bot" />
    </div>
  );
}
