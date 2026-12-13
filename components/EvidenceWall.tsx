"use client";

import { Fragment, useRef } from "react";
import { projects } from "@/lib/data";
import { useGSAP } from "@/lib/gsap";
import { clamp01, landingY, playStage, smooth, span } from "@/lib/stage";
import { wallPhysics } from "@/lib/wallPhysics";
import "@/app/effects/evidence-wall.css";

export default function EvidenceWall() {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    const run = root.current;
    const world = run?.querySelector<HTMLElement>(".wall-world");
    const svg = run?.querySelector<SVGSVGElement>(".wall-string");
    const path = svg?.querySelector("path");
    if (!run || !world || !svg || !path) return;
    const cards = Array.from(world.querySelectorAll<HTMLElement>(".wall-card"));
    let closeUp = 2.3;
    let w = 0;
    let h = 0;
    let length = 0;
    let reach: number[] = [];
    let base = "";
    let last = 0;
    let greeted = false;

    const physics = wallPhysics(cards, (d) => {
      // a stretched thread is longer than its dash, so it is drawn solid until it settles
      path.style.strokeDasharray = d ? "none" : `${length}`;
      path.setAttribute("d", d ?? base);
    });

    const measure = () => {
      w = world.offsetWidth;
      h = world.offsetHeight;
      // a whole card must still fit on a phone
      closeUp = w < 700 ? 1.7 : 2.3;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      let d = "";
      reach = cards.map((c, i) => {
        // cards are centred on their left/top with translate, and the pin sits on the top edge
        const x = c.offsetLeft;
        const y = c.offsetTop - c.offsetHeight / 2;
        if (!i) {
          d = `M ${x} ${y}`;
          return 0;
        }
        const px = cards[i - 1].offsetLeft;
        const py = cards[i - 1].offsetTop - cards[i - 1].offsetHeight / 2;
        const sag = Math.abs(x - px) * 0.18;
        d += ` Q ${(px + x) / 2} ${(py + y) / 2 + sag} ${x} ${y}`;
        path.setAttribute("d", d);
        return path.getTotalLength();
      });
      length = reach[reach.length - 1] ?? 0;
      base = d;
      physics.place(
        cards.map((c) => ({
          x: c.offsetLeft,
          y: c.offsetTop - c.offsetHeight / 2,
        })),
      );
    };

    const render = (p: number) => {
      last = p;
      if (!length) return;
      // the camera rides the end of the thread and backs away as it goes
      const drawn = span(p, 0.04, 0.8) * length;
      const tip = path.getPointAtLength(drawn);
      const back = smooth(span(p, 0.1, 0.88));
      const s = closeUp + (1 - closeUp) * back;
      const x = tip.x + (w / 2 - tip.x) * back;
      const y = tip.y + (h / 2 - tip.y) * back;
      world.style.transform = `translate(${w / 2 - x * s}px, ${h / 2 - y * s}px) scale(${s})`;
      path.style.strokeDashoffset = `${length - drawn}`;
      cards.forEach((c, i) => {
        c.style.setProperty(
          "--in",
          String(clamp01((drawn - reach[i]) / 70 + 1)),
        );
      });
      run.style.setProperty("--wall", String(span(p, 0.8, 0.95)));
      const settled = p >= 0.95;
      run.toggleAttribute("data-loose", settled);
      // the thread is still being drawn below this, and needs its own path back
      if (p < 0.82) {
        if (greeted) physics.reset();
        greeted = false;
      } else if (settled && !greeted) {
        greeted = true;
        physics.nudge();
      }
    };

    playStage(run, render, () => {
      const fit = () => {
        measure();
        render(last);
      };
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(world);
      for (const c of cards) ro.observe(c);
      // a file reached by keyboard must be on screen, so finish the pull-back
      const onFocus = () => {
        if (last < 0.95)
          window.__lenis?.scrollTo(landingY(run), {
            immediate: true,
            force: true,
          });
      };
      run.addEventListener("focusin", onFocus);

      let grab: { id: number; i: number; x: number; y: number } | null = null;
      let pulled = false;
      const onDown = (e: PointerEvent) => {
        const card = (e.target as Element).closest<HTMLElement>(".wall-card");
        if (!card || grab || e.button || !run.hasAttribute("data-loose"))
          return;
        pulled = false;
        grab = {
          id: e.pointerId,
          i: cards.indexOf(card),
          x: e.clientX,
          y: e.clientY,
        };
      };
      const onMove = (e: PointerEvent) => {
        if (!grab || e.pointerId !== grab.id) return;
        const x = e.clientX - grab.x;
        const y = e.clientY - grab.y;
        if (!pulled) {
          // a press that barely moves is still a click on Open
          if (Math.hypot(x, y) < 6) return;
          pulled = true;
          world.setPointerCapture(e.pointerId);
          cards[grab.i].dataset.held = "";
          physics.hold(grab.i);
        }
        physics.drag(x, y);
      };
      const onUp = (e: PointerEvent) => {
        if (!grab || e.pointerId !== grab.id) return;
        delete cards[grab.i].dataset.held;
        if (pulled) physics.drop();
        grab = null;
      };
      const onClick = (e: MouseEvent) => {
        if (pulled) e.stopPropagation();
        pulled = false;
      };
      world.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
      world.addEventListener("click", onClick, true);
      return () => {
        physics.reset();
        world.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        world.removeEventListener("click", onClick, true);
        run.removeAttribute("data-loose");
        ro.disconnect();
        run.removeEventListener("focusin", onFocus);
        world.style.transform = "";
        path.removeAttribute("style");
        path.removeAttribute("d");
        run.style.removeProperty("--wall");
        for (const c of cards) c.style.removeProperty("--in");
      };
    });
  });

  return (
    <section
      ref={root}
      className="wall-run"
      aria-label="The evidence wall: all seven case files"
      data-scene
      data-land
      data-part-of="operations"
    >
      <div className="wall-stage">
        <p className="wall-title">
          Seven cases. <span>One wall.</span>
        </p>
        <p className="wall-hint cond" aria-hidden="true">
          Pull a card
        </p>
        <div className="wall-world">
          {projects.map((p, i) => (
            <article key={p.id} className="wall-card">
              <span className="pin" aria-hidden="true" />
              <p className="wall-num cond">Case file 0{i + 1}</p>
              <h3 className="wall-name">
                {p.title
                  .split(" — ")[0]
                  .split("·")
                  .map((part, n) => (
                    <Fragment key={part}>
                      {n > 0 && (
                        <>
                          ·<wbr />
                        </>
                      )}
                      {part}
                    </Fragment>
                  ))}
              </h3>
              <button
                type="button"
                className="case-open cond"
                data-case-id={p.id}
              >
                Open <span className="sr-only">the file: {p.title}</span>
                <span aria-hidden="true">→</span>
              </button>
            </article>
          ))}
          <svg className="wall-string" aria-hidden="true">
            <path />
          </svg>
        </div>
      </div>
    </section>
  );
}
