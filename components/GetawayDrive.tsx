"use client";

import { type ReactNode, useRef } from "react";
import { useGSAP } from "@/lib/gsap";
import { playStage, span } from "@/lib/stage";
import "@/app/effects/getaway-drive.css";

// left edge, width, height of each block on a 1600 x 400 street
const BLOCKS = [
  [0, 120, 210],
  [112, 90, 300],
  [196, 150, 170],
  [340, 80, 340],
  [414, 130, 240],
  [540, 110, 150],
  [644, 96, 290],
  [734, 160, 200],
  [888, 84, 370],
  [966, 140, 230],
  [1100, 100, 310],
  [1194, 150, 180],
  [1338, 90, 280],
  [1422, 180, 220],
] as const;

const SPOKES = [0, 45, 90, 135];

function Wheel({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 142)`}>
      <circle r="30" fill="#050505" stroke="#3a342b" strokeWidth="2" />
      <g className="drive-wheel">
        <circle r="18" fill="#17140f" stroke="#b59a5b" strokeWidth="3" />
        {SPOKES.map((a) => (
          <path
            key={a}
            d="M-17 0H17"
            stroke="#b59a5b"
            strokeWidth="2"
            transform={`rotate(${a})`}
          />
        ))}
      </g>
    </g>
  );
}

export default function GetawayDrive({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const run = root.current;
    const stage = run?.querySelector<HTMLElement>(".drive-stage");
    const rig = run?.querySelector<HTMLElement>(".drive-rig");
    const car = run?.querySelector<SVGSVGElement>(".drive-car");
    const city = run?.querySelector<SVGSVGElement>(".drive-city");
    if (!run || !stage || !rig || !car || !city) return;
    const wheels = run.querySelectorAll<SVGGElement>(".drive-wheel");

    const render = (p: number) => {
      const w = stage.clientWidth;
      const size = car.clientWidth;
      const x = span(p, 0.06, 0.94) * (w + size * 1.1);
      rig.style.transform = `translate3d(${x}px, 0, 0)`;
      city.style.transform = `translate3d(${-4 * p}%, 0, 0)`;
      // the wheel is 30 units of the car's 560
      const turn = (x / ((size * 30) / 560)) * (180 / Math.PI);
      for (const wheel of wheels)
        wheel.setAttribute("transform", `rotate(${turn})`);
    };

    playStage(run, render, () => () => {
      for (const el of [rig, city]) el.removeAttribute("style");
    });
  });

  return (
    <div ref={root} className="drive-run" data-land>
      <div className="drive-stage">
        <svg
          className="drive-city"
          viewBox="0 0 1600 400"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
        >
          {BLOCKS.map(([x, w, h], b) => (
            <g key={x}>
              <rect
                x={x}
                y={400 - h}
                width={w}
                height={h}
                fill={b % 2 ? "#1b1814" : "#15130f"}
              />
              {Array.from({ length: Math.floor(h / 34) }, (_, r) => r)
                // none lit where the title sits
                .filter(
                  (r) =>
                    (b * 5 + r * 3) % 4 === 0 &&
                    (x > 1000 || 416 - h + r * 34 > 300),
                )
                .map((r) => (
                  <rect
                    key={r}
                    x={x + 14 + ((b * 23 + r * 31) % (w - 34))}
                    y={400 - h + 16 + r * 34}
                    width="9"
                    height="13"
                    fill="#8a6228"
                  />
                ))}
            </g>
          ))}
        </svg>
        <div className="drive-road" aria-hidden="true" />
        <div className="drive-title">{children}</div>
        <div className="drive-rig" aria-hidden="true">
          <div className="drive-dark" />
          <svg
            className="drive-car"
            viewBox="0 0 560 172"
            role="presentation"
            aria-hidden="true"
          >
            <path
              d="M8 138V98q2-14 22-17l88-9 62-46q12-9 30-9h118q20 0 34 12l54 45 104 10q30 4 36 26l4 30z"
              fill="#0c0b0a"
              stroke="#5c5244"
              strokeWidth="2"
            />
            <path
              d="M138 72l54-39q7-5 18-5h48v44zM272 28h54q14 0 23 8l42 36H272z"
              fill="#2a2d2c"
              stroke="#7a6234"
            />
            <path d="M20 104H548" stroke="#7a6234" strokeWidth="2" />
            <path d="M264 76v60M400 80l-8 56M150 78v58" stroke="#2c2721" />
            <path d="M282 92h22M166 92h22" stroke="#b59a5b" strokeWidth="3" />
            <rect x="4" y="90" width="9" height="20" rx="2" fill="#e2382e" />
            <rect x="544" y="94" width="13" height="18" rx="5" fill="#fff0cf" />
            <path d="M2 134h60M500 134h60" stroke="#b59a5b" strokeWidth="5" />
            <Wheel x={112} />
            <Wheel x={452} />
          </svg>
        </div>
      </div>
    </div>
  );
}
