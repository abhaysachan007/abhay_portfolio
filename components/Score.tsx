"use client";

import { useEffect, useRef, useState } from "react";

type Rig = { ctx: AudioContext; master: GainNode; stop: () => void };

// synthesised in WebAudio, so the score ships with zero audio files
function build(): Rig {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 240;
  filter.Q.value = 6;
  filter.connect(master);

  const oscs = [55, 55.4, 82.4].map((f, i) => {
    const o = ctx.createOscillator();
    o.type = i === 2 ? "triangle" : "sawtooth";
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = i === 2 ? 0.25 : 0.5;
    o.connect(g).connect(filter);
    o.start();
    return o;
  });

  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const depth = ctx.createGain();
  depth.gain.value = 90;
  lfo.connect(depth).connect(filter.frequency);
  lfo.start();

  master.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 2.5);
  return {
    ctx,
    master,
    stop: () => {
      for (const o of [...oscs, lfo]) o.stop();
      ctx.close();
    },
  };
}

function blip(r: Rig, kind: string) {
  const { ctx } = r;
  const t = ctx.currentTime;
  const g = ctx.createGain();
  g.connect(ctx.destination);
  if (kind === "thud") {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.35);
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.42);
    return;
  }
  const len = Math.floor(ctx.sampleRate * 0.03);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++)
    ch[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2400 + Math.random() * 900;
  g.gain.value = 0.06;
  src.connect(bp).connect(g);
  src.start(t);
}

export default function Score() {
  const [on, setOn] = useState(false);
  const rig = useRef<Rig | null>(null);

  useEffect(() => {
    if (!on) return;
    const r = build();
    rig.current = r;
    let last = 0;
    const onSfx = (e: Event) => {
      const kind = (e as CustomEvent<string>).detail;
      const now = performance.now();
      if (kind === "key" && now - last < 45) return;
      last = now;
      blip(r, kind);
    };
    window.addEventListener("sfx", onSfx);
    return () => {
      window.removeEventListener("sfx", onSfx);
      r.stop();
      rig.current = null;
    };
  }, [on]);

  return (
    <button
      type="button"
      className="nav-btn cond"
      aria-pressed={on}
      onClick={() => setOn((v) => !v)}
    >
      <span className="long">Score</span>
      <span className="short">Snd</span> {on ? "on" : "off"}
    </button>
  );
}
