"use client";

import { useRef } from "react";
import { figures } from "@/lib/data";
import { gsap, motionAllowed, useGSAP } from "@/lib/gsap";

// must match the globals.css gate for .corridor (which also requires html.fx)
const TALL = "(min-width: 1024px), (min-height: 740px)";
// wide enough that one number has gone dark before the next is readable
const GAP = 2200;
const FRAMES = Array.from({ length: 11 }, (_, i) => i);
const clamp01 = gsap.utils.clamp(0, 1);

export default function Corridor() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el || !motionAllowed()) return;
      if (!document.documentElement.classList.contains("fx")) return;

      gsap.matchMedia().add(TALL, () => {
        const items = gsap.utils.toArray<HTMLElement>(".corridor-item", el);
        const frames = gsap.utils.toArray<HTMLElement>(".corridor-frame", el);
        const last = items.length - 1;
        const span = FRAMES.length * 700;
        const shift = window.innerWidth < 768 ? 5 : 14;
        const state = { p: 0 };

        const render = () => {
          const camera = -2600 + state.p * (last * GAP + 2600);
          items.forEach((item, i) => {
            const z = camera - i * GAP;
            // in from the dark, then gone before it reaches the lens
            const near = i === last ? 1 : 1 - clamp01((z - 250) / 450);
            const alpha = clamp01((z + 2000) / 1300) * near;
            const side = i === last ? 0 : i % 2 ? 1 : -1;
            item.style.visibility = alpha > 0.01 ? "visible" : "hidden";
            item.style.opacity = String(alpha);
            item.style.transform = `translate(-50%, -50%) translate3d(${side * shift}vw, ${side * -7}vh, ${z}px) rotateY(${side * -9}deg)`;
          });
          frames.forEach((f, i) => {
            const z =
              ((((camera - i * 700) % span) + span) % span) - span + 900;
            f.style.opacity = String(
              clamp01((z + span - 900) / 2600) * (1 - clamp01((z - 300) / 500)),
            );
            f.style.transform = `translate(-50%, -50%) translateZ(${z}px) rotate(${(camera + z) * 0.004}deg)`;
          });
        };
        render();
        gsap.to(state, {
          p: 1,
          ease: "none",
          onUpdate: render,
          scrollTrigger: {
            trigger: el,
            start: "top 60%",
            end: "bottom bottom",
            scrub: 0.6,
          },
        });
        return () => {
          for (const n of [...items, ...frames]) n.removeAttribute("style");
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="corridor" aria-labelledby="corridor-h">
      <h3 id="corridor-h" className="sr-only">
        The numbers
      </h3>
      <div className="corridor-stage">
        {FRAMES.map((i) => (
          <span key={i} className="corridor-frame" aria-hidden="true" />
        ))}
        <dl className="corridor-list">
          {figures.map((f) => (
            <div key={f.label} className="corridor-item">
              <dt className="corridor-label cond">{f.label}</dt>
              <dd className="corridor-value">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
