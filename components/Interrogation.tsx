"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { gsap, motionAllowed } from "@/lib/gsap";
import { type Answer, interrogate, SUGGESTIONS } from "@/lib/interrogate";

type Line = { who: "you" | "file"; text: string; link?: Answer["link"] };

const OPENER: Line = {
  who: "file",
  text: "Sit down. Ask about the cases, the honours, the kit or how to reach him. Every answer comes straight from the file.",
};

export default function Interrogation() {
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLOListElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const [lines, setLines] = useState<Line[]>([OPENER]);
  const [typing, setTyping] = useState(false);
  const [q, setQ] = useState("");

  const open = () => {
    const d = ref.current;
    if (!d || d.open) return;
    d.showModal();
    window.__lenis?.stop();
    input.current?.focus();
    if (motionAllowed())
      gsap.fromTo(
        d.querySelector(".ir-panel"),
        { yPercent: 8, autoAlpha: 0 },
        { yPercent: 0, autoAlpha: 1, duration: 0.45, ease: "expo.out" },
      );
  };
  const close = () => {
    ref.current?.close();
    window.__lenis?.start();
    launcher.current?.focus();
  };

  useEffect(() => {
    const onOpen = () => open();
    window.addEventListener("interrogate:open", onOpen);
    return () => window.removeEventListener("interrogate:open", onOpen);
  });

  useEffect(() => {
    const l = log.current;
    if (l && lines.length) l.scrollTop = l.scrollHeight;
  }, [lines]);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || typing) return;
    setQ("");
    setTyping(true);
    const history = lines
      .slice(1)
      .map((l) => ({
        role: l.who === "you" ? "user" : "assistant",
        content: l.text,
      }))
      .slice(-6);
    setLines((ls) => [
      ...ls,
      { who: "you", text },
      { who: "file", text: "Checking the file…" },
    ]);
    const local = interrogate(text);
    let a: Answer = local;
    try {
      const res = await fetch("/api/interrogate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: text, history }),
        signal: AbortSignal.timeout(20_000),
      });
      // 501 means no model key on this deployment; the local answerer covers it
      if (res.ok) {
        const data: { text?: string } = await res.json();
        if (data.text) a = { text: data.text, link: local.link };
      }
    } catch {}
    setLines((ls) => [...ls.slice(0, -1), { who: "file", text: "" }]);
    if (!motionAllowed()) {
      setTyping(false);
      setLines((ls) => [...ls.slice(0, -1), { who: "file", ...a }]);
      return;
    }
    setTyping(true);
    const state = { n: 0 };
    gsap.to(state, {
      n: a.text.length,
      duration: Math.min(2.2, 0.4 + a.text.length * 0.012),
      ease: "none",
      onUpdate: () => {
        const shown = a.text.slice(0, Math.round(state.n));
        setLines((ls) => [...ls.slice(0, -1), { who: "file", text: shown }]);
        window.dispatchEvent(new CustomEvent("sfx", { detail: "key" }));
      },
      onComplete: () => {
        setLines((ls) => [...ls.slice(0, -1), { who: "file", ...a }]);
        setTyping(false);
      },
    });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(q);
  };

  return (
    <>
      <button
        ref={launcher}
        type="button"
        className="ir-launch cond"
        onClick={open}
        aria-haspopup="dialog"
      >
        <span className="ir-lamp" aria-hidden="true" />
        Interrogate
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click is a mouse shortcut; Esc and the Leave button cover keyboards */}
      <dialog
        ref={ref}
        className="ir"
        aria-labelledby="ir-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === ref.current) close();
        }}
      >
        <div className="ir-panel">
          <header className="ir-head">
            <div>
              <p className="ir-kicker cond">Interview room 3 · on the record</p>
              <h2 id="ir-title" className="ir-title">
                The interrogation
              </h2>
            </div>
            <button type="button" className="nav-btn cond" onClick={close}>
              Leave
            </button>
          </header>
          <ol ref={log} className="ir-log" aria-live="polite">
            {lines.map((l, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: append-only transcript
              <li key={i} className={`ir-line ir-${l.who}`}>
                <span className="ir-who cond">
                  {l.who === "you" ? "You" : "The file"}
                </span>
                <p className="tw">
                  {l.text}
                  {l.link && (
                    <>
                      {" "}
                      <a
                        className="ir-link"
                        href={l.link.href}
                        onClick={() => l.link?.href.startsWith("/#") && close()}
                      >
                        {l.link.label} →
                      </a>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ol>
          <div className="ir-sugs">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                className="chip ir-sug"
                onClick={() => ask(s)}
                disabled={typing}
              >
                {s}
              </button>
            ))}
          </div>
          <form className="ir-form" onSubmit={onSubmit}>
            <label htmlFor="ir-q" className="sr-only">
              Your question
            </label>
            <input
              id="ir-q"
              ref={input}
              className="ir-input tw"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Where did he study?"
              autoComplete="off"
              maxLength={200}
            />
            <button type="submit" className="btn" disabled={typing}>
              Ask
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}
