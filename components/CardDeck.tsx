"use client";

import { useState } from "react";
import { skills } from "@/lib/data";

const RANKS = ["A", "K", "Q", "J", "10", "9", "8", "7"];
const SUITS = ["♠", "♥", "♦", "♣"];

export default function CardDeck() {
  const [flipped, setFlipped] = useState<number | null>(null);

  return (
    <div className="deck-run">
      <div className="deck">
        <ul className="deck-cards">
          {skills.map((s, i) => {
            const suit = SUITS[i % SUITS.length];
            const red = suit === "♥" || suit === "♦";
            const open = flipped === i;
            return (
              <li
                key={s.key}
                className="pcard"
                style={{ "--i": i } as React.CSSProperties}
              >
                <button
                  type="button"
                  className={`pcard-inner${open ? " is-flipped" : ""}${red ? " is-red" : ""}`}
                  aria-pressed={open}
                  onClick={() => setFlipped(open ? null : i)}
                >
                  <span className="pcard-face pcard-front">
                    <span className="pcard-corner" aria-hidden="true">
                      {RANKS[i]}
                      <br />
                      {suit}
                    </span>
                    <span className="pcard-suit" aria-hidden="true">
                      {suit}
                    </span>
                    <span className="pcard-name">{s.key}</span>
                    <span className="pcard-hint">
                      {s.items.length} in the loadout
                    </span>
                    <span
                      className="pcard-corner pcard-corner-b"
                      aria-hidden="true"
                    >
                      {RANKS[i]}
                      <br />
                      {suit}
                    </span>
                  </span>
                  <span className="pcard-face pcard-back">
                    <span className="pcard-back-title">{s.key}</span>
                    <span className="pcard-items">
                      {s.items.map((it) => (
                        <span key={it} className="pcard-item">
                          {it}
                        </span>
                      ))}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="deck-note cond">Tap a card to turn it over</p>
      </div>
    </div>
  );
}
