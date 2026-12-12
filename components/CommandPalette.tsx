"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { chapters, profile, projects } from "@/lib/data";
import { landingY } from "@/lib/stage";

type Cmd = { label: string; group: string; hint?: string; run: () => void };

const go = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  if (window.__lenis) window.__lenis.scrollTo(landingY(el), { duration: 1.6 });
  else el.scrollIntoView();
};

function commands(): Cmd[] {
  return [
    ...chapters.map((c) => ({
      group: "Chapters",
      label: `${c.num}. ${c.title}`,
      hint: c.sub,
      run: () => go(c.id),
    })),
    ...projects.map((p, i) => ({
      group: "Case files",
      label: p.title,
      hint: `Case ${String(i + 1).padStart(2, "0")} · ${p.status}`,
      run: () => {
        window.location.href = `/case/${p.id}`;
      },
    })),
    {
      group: "Actions",
      label: "Question the file",
      hint: "Open the interrogation room",
      run: () => window.dispatchEvent(new Event("interrogate:open")),
    },
    {
      group: "Actions",
      label: "Read the one-page brief",
      hint: "Skip the film, save as PDF",
      run: () => {
        window.location.href = "/brief";
      },
    },
    {
      group: "Actions",
      label: "Email Abhay",
      hint: profile.email,
      run: () => {
        window.location.href = `mailto:${profile.email}`;
      },
    },
    ...profile.links.map((l) => ({
      group: "Elsewhere",
      label: l.label,
      hint: l.handle,
      run: () => window.open(l.href, "_blank", "noopener"),
    })),
  ];
}

export default function CommandPalette() {
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const all = useMemo(commands, []);
  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((c) => {
      const hay = `${c.label} ${c.hint ?? ""} ${c.group}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [all, q]);

  const open = () => {
    const d = ref.current;
    if (!d || d.open) return;
    setQ("");
    setSel(0);
    d.showModal();
    window.__lenis?.stop();
    input.current?.focus();
  };
  const close = () => {
    ref.current?.close();
    window.__lenis?.start();
  };
  const run = (c: Cmd | undefined) => {
    if (!c) return;
    close();
    c.run();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t?.closest("input, textarea, [contenteditable]");
      if (
        (e.key === "k" && (e.ctrlKey || e.metaKey)) ||
        (e.key === "/" && !typing)
      ) {
        e.preventDefault();
        open();
      }
    };
    const onOpen = () => open();
    window.addEventListener("keydown", onKey);
    window.addEventListener("palette:open", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("palette:open", onOpen);
    };
  });

  useEffect(() => {
    ref.current
      ?.querySelector(`[data-i="${sel}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  let lastGroup = "";
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click is a mouse shortcut; Esc closes for keyboards
    <dialog
      ref={ref}
      className="cmdk"
      aria-label="Jump to"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="cmdk-panel">
        <input
          ref={input}
          className="cmdk-input"
          role="combobox"
          aria-expanded="true"
          aria-controls="cmdk-list"
          aria-activedescendant={list[sel] ? `cmdk-${sel}` : undefined}
          aria-label="Search chapters, cases and actions"
          placeholder="Jump to a chapter, case or action…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSel((s) => Math.min(s + 1, list.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setSel((s) => Math.max(s - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              run(list[sel]);
            }
          }}
        />
        <div id="cmdk-list" role="listbox" className="cmdk-list">
          {list.length === 0 && (
            <p className="cmdk-empty">
              Nothing on file. Try "valiron" or "brief".
            </p>
          )}
          {list.map((c, i) => {
            const head = c.group !== lastGroup;
            lastGroup = c.group;
            return (
              <div key={`${c.group}-${c.label}`}>
                {head && <p className="cmdk-group cond">{c.group}</p>}
                <div
                  id={`cmdk-${i}`}
                  data-i={i}
                  role="option"
                  tabIndex={-1}
                  aria-selected={i === sel}
                  className="cmdk-item"
                  onMouseMove={() => setSel(i)}
                  onClick={() => run(c)}
                  onKeyDown={(e) => e.key === "Enter" && run(c)}
                >
                  <span className="cmdk-label">{c.label}</span>
                  {c.hint && <span className="cmdk-hint">{c.hint}</span>}
                </div>
              </div>
            );
          })}
        </div>
        <p className="cmdk-foot cond">
          <kbd>↑</kbd>
          <kbd>↓</kbd> move · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close
        </p>
      </div>
    </dialog>
  );
}
