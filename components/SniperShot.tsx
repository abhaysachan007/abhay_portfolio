"use client";

import { useRef } from "react";
import { playFilm } from "@/lib/film";
import { useGSAP } from "@/lib/gsap";
import { smooth, span } from "@/lib/stage";
import "@/app/effects/sniper-shot.css";

const COAT =
  "M30 342C70 322 120 318 168 304C226 286 262 268 306 250C340 224 372 206 412 204C440 203 462 214 470 232C476 252 462 272 446 284C408 300 372 306 336 316C300 330 250 340 196 344Z";

function Gunman() {
  return (
    <svg className="sniper-man" viewBox="0 0 1000 420" aria-hidden="true">
      <g fill="#070706" stroke="#070706" strokeLinecap="round">
        {/* legs and boots */}
        <path d="M196 318L70 336" strokeWidth="40" />
        <path d="M210 300L96 296" strokeWidth="36" />
        <path d="M52 316l-26 2q-12 2-10 16l4 22h36z" strokeWidth="4" />
        <path d="M84 276l-24 0q-12 2-11 14l3 24h36z" strokeWidth="4" />
        <path d={COAT} strokeWidth="6" />
        {/* collar, neck and head, cheek on the stock */}
        <path d="M410 214L452 176L486 198L462 244Z" strokeWidth="8" />
        <path d="M450 152q6-26 34-28q30 0 34 26l4 14q8 8 2 12l-5 3q3 18-15 20l-24 2q-30-6-30-49z" />
        {/* flat cap */}
        <path d="M438 150q-6-34 34-44q44-8 58 24q16 4 26 14q2 6-8 6q-60-12-110 0z" />
        {/* arms and elbows */}
        <path d="M428 236L478 330" strokeWidth="38" />
        <path d="M478 330L546 246" strokeWidth="27" />
        <path d="M452 224L586 322" strokeWidth="30" />
        <path d="M586 322L664 236" strokeWidth="24" />
        {/* rifle */}
        <path d="M448 200l78-8h74v26l-60 4-20 12-62 10z" strokeWidth="3" />
        <path d="M540 214l-12 44 18 4 16-46z" />
        <path d="M590 196h150v22H590z" />
        <path d="M612 216l6 34h24l-4-34z" />
        <path d="M736 207H962" strokeWidth="9" />
        <path d="M948 207h34" strokeWidth="17" />
        {/* scope */}
        <path d="M548 172h136" strokeWidth="15" />
        <path
          d="M536 172h26M670 172h30"
          strokeWidth="25"
          strokeLinecap="butt"
        />
        <path d="M580 178v18M650 178v18" strokeWidth="9" />
        <path d="M614 160v-8" strokeWidth="14" />
        {/* bipod */}
        <path d="M744 214L718 290M748 214L776 290" strokeWidth="6" />
      </g>
      {/* moonlight along the top edges */}
      <g
        className="sniper-rim"
        fill="none"
        stroke="#dcc58e"
        strokeWidth="2.6"
        strokeLinecap="round"
      >
        <path d="M440 146q-4-30 32-39q44-8 57 24q16 4 26 13" />
        <path d="M168 301C226 283 262 265 306 247C340 221 372 203 412 201" />
        <path d="M76 277L196 282M30 317L120 310" />
        <path d="M536 159h26M564 164h106M670 159h30M590 194h150M742 202h206M948 198h34" />
      </g>
      {/* the ledge */}
      <path d="M690 290H1400V420H690z" fill="#0b0a09" />
      <path d="M682 286H1400" stroke="#8d7a50" strokeWidth="3" />
      <path d="M-400 352H1400V560H-400z" fill="#0b0a09" />
      <path d="M-400 352H690" stroke="#4b4337" strokeWidth="2" />
    </svg>
  );
}

const ticks = [1, 2, 3, 4].flatMap((n) => [n * 34, -n * 34]);

export default function SniperShot() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const canvas = run?.querySelector("canvas");
    const man = run?.querySelector<HTMLElement>(".sniper-roof");
    const scope = run?.querySelector<HTMLElement>(".sniper-scope");
    const flash = run?.querySelector<HTMLElement>(".sniper-flash");
    if (!run || !canvas || !man || !scope || !flash) return;
    playFilm(
      run,
      canvas,
      async () => {
        const { sniperFilm } = await import("@/lib/sniperFilm");
        return sniperFilm(canvas, getComputedStyle(canvas).fontFamily);
      },
      (p) => {
        // the camera pushes into the rifle's scope, and the scope opens on the far window
        const push = span(p, 0.14, 0.24) ** 2;
        man.style.transform = `translate3d(${-span(p, 0, 0.2) * 2}%,0,0) scale(${1 + push * 7})`;
        man.style.opacity = String(p < 0.24 ? 1 : 0);
        const iris = smooth(span(p, 0.2, 0.3));
        const fired = p >= 0.5;
        scope.style.visibility = p > 0.2 && !fired ? "visible" : "hidden";
        scope.style.setProperty("--iris", String(p < 0.24 ? 0 : iris));
        scope.style.opacity = String(span(p, 0.2, 0.235));
        const blast = fired ? 1 - span(p, 0.502, 0.53) : span(p, 0.494, 0.5);
        flash.style.opacity = String(blast);
      },
    );
  });

  return (
    <div
      ref={root}
      className="sniper-run"
      data-part-of="headlines"
      aria-hidden="true"
    >
      <div className="sniper-stage">
        <canvas tabIndex={-1} />
        <div className="sniper-roof">
          <Gunman />
        </div>
        <div className="sniper-scope">
          <svg viewBox="-200 -200 400 400" aria-hidden="true">
            <g stroke="#050505" strokeWidth="1.1">
              <path d="M-200 0H200M0-200V200" />
              <path
                d="M-200 0H-92M92 0H200M0 92V200M0-200V-92"
                strokeWidth="5"
              />
              {ticks.map((t) => (
                <path
                  key={t}
                  d={`M${t / 1.5}-5V5M-5 ${t / 1.5}H5`}
                  strokeWidth="1.4"
                />
              ))}
            </g>
            <circle r="2.2" fill="#c4302b" />
          </svg>
        </div>
        <div className="sniper-flash" />
      </div>
    </div>
  );
}
