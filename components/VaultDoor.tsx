"use client";

import { type ReactNode, useRef } from "react";
import { useGSAP } from "@/lib/gsap";
import { landingY, playStage, smooth, span } from "@/lib/stage";
import "@/app/effects/vault-door.css";

const BOLTS = Array.from({ length: 12 }, (_, i) => i * 30);
const SPOKES = [0, 60, 120];

export default function VaultDoor({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const door = run?.querySelector<HTMLElement>(".bank");
    const world = run?.querySelector<HTMLElement>(".bank-world");
    const leaf = run?.querySelector<HTMLElement>(".bank-leaf");
    const wheel = run?.querySelector<SVGGElement>(".bank-wheel");
    const bolts = run?.querySelector<SVGGElement>(".bank-bolts");
    if (!run || !door || !world || !leaf || !wheel || !bolts) return;
    let last = 0;

    const render = (p: number) => {
      last = p;
      const turn = smooth(span(p, 0.04, 0.42));
      const bolt = smooth(span(p, 0.36, 0.46));
      const swing = smooth(span(p, 0.46, 0.76));
      const walk = span(p, 0.64, 0.97);
      wheel.setAttribute("transform", `rotate(${turn * 420} 300 300)`);
      bolts.style.setProperty("--bolt", String(bolt));
      leaf.style.transform = `rotateY(${swing * -104}deg)`;
      leaf.style.opacity = String(1 - span(swing, 0.9, 1));
      world.style.transform = `scale(${1 + walk ** 3 * 7})`;
      door.style.opacity = String(1 - span(p, 0.88, 0.97));
      door.style.visibility = p >= 0.97 ? "hidden" : "visible";
    };

    playStage(run, render, () => {
      // nothing behind the door may take focus unseen, so focus opens it
      const onFocus = () => {
        if (last < 0.97)
          window.__lenis?.scrollTo(landingY(run), {
            immediate: true,
            force: true,
          });
      };
      run.dataset.armed = "";
      run.addEventListener("focusin", onFocus);
      return () => {
        delete run.dataset.armed;
        run.removeEventListener("focusin", onFocus);
        for (const el of [door, world, leaf]) el.removeAttribute("style");
        wheel.removeAttribute("transform");
      };
    });
  });

  return (
    <div ref={root} className="bank-run" data-land>
      <div className="stage finale">
        {children}
        <div className="bank" aria-hidden="true">
          <div className="bank-world">
            <div className="bank-wall" />
            <div className="bank-leaf">
              <svg viewBox="0 0 600 600" aria-hidden="true">
                <defs>
                  <radialGradient id="bank-steel" cx="38%" cy="30%" r="80%">
                    <stop offset="0" stopColor="#6f675a" />
                    <stop offset="0.45" stopColor="#3a352e" />
                    <stop offset="1" stopColor="#16130f" />
                  </radialGradient>
                  <linearGradient id="bank-brass" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#dcc58e" />
                    <stop offset="0.5" stopColor="#b59a5b" />
                    <stop offset="1" stopColor="#6b5529" />
                  </linearGradient>
                </defs>
                <g className="bank-bolts">
                  {BOLTS.map((a) => (
                    <g key={a} transform={`rotate(${a} 300 300)`}>
                      <rect x="286" y="2" width="28" height="60" rx="5" />
                    </g>
                  ))}
                </g>
                <circle cx="300" cy="300" r="272" fill="url(#bank-steel)" />
                <circle className="bank-ring" cx="300" cy="300" r="256" />
                <circle className="bank-ring" cx="300" cy="300" r="196" />
                {BOLTS.map((a) => (
                  <circle
                    key={a}
                    cx="300"
                    cy="74"
                    r="9"
                    fill="url(#bank-brass)"
                    transform={`rotate(${a + 15} 300 300)`}
                  />
                ))}
                <g className="bank-wheel">
                  {SPOKES.map((a) => (
                    <g key={a} transform={`rotate(${a} 300 300)`}>
                      <rect
                        x="291"
                        y="140"
                        width="18"
                        height="320"
                        rx="9"
                        fill="url(#bank-brass)"
                      />
                      <circle cx="300" cy="140" r="17" fill="#dcc58e" />
                      <circle cx="300" cy="460" r="17" fill="#9a7f45" />
                    </g>
                  ))}
                  <circle
                    cx="300"
                    cy="300"
                    r="112"
                    fill="none"
                    stroke="url(#bank-brass)"
                    strokeWidth="18"
                  />
                </g>
                <circle cx="300" cy="300" r="56" fill="url(#bank-brass)" />
                <circle cx="300" cy="300" r="46" fill="#1a1712" />
                <text className="bank-mono" x="300" y="315" textAnchor="middle">
                  AS
                </text>
              </svg>
            </div>
          </div>
          <p className="bank-name">Sachan &amp; Co.</p>
        </div>
      </div>
    </div>
  );
}
