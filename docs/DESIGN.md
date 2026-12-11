# DESIGN.md — "The Firm" (v4, British crime-drama, season two)

Original design evoking British crime-family TV (Guy Ritchie / gangster title sequences).
Never use any show's name, logo, characters, key art or copy. No Japanese/Asian script anywhere.
Previous versions: `_snapshot_v1` (manga), `_snapshot_v2` (manga + particles).

## Tokens
| Token | Hex | Role | Contrast on soot |
|---|---|---|---|
| --soot | #0B0B0A | page background | — |
| --gunmetal | #17161A | surface | — |
| --oxblood | #24211D | raised surface | — |
| --bone | #E8E1D3 | text | 15.6:1 |
| --ash | #9A9184 | muted text | 6.4:1 |
| --amber | #C8892B | accent, links, numbers | 6.4:1 |
| --brass | #B59A5B → #7A6234 | metallic gradient (heading sheen, rules) | 7.2:1 (#B59A5B) |
| --claret | #8E1B1B | stamps, danger (large/graphic only) | 2.6:1 — never small text |
| --blood | #C4302B | red string, stamp ink on paper | — |
| --manila | #D8C8A2 | dossier/paper surfaces | — |
| --ink | #1A1712 | text on manila/newsprint | 13:1 on manila |
| --newsprint | #E9E3D3 | newspaper pages | — |

## Type (next/font)
| Role | Font | Use |
|---|---|---|
| Display | Playfair Display 900, caps | names, chapter titles, headlines |
| Condensed | Oswald 500–700, caps, tracking 0.18em | labels, nav, chapter numbers, buttons |
| Typewriter | Special Elite | dossier body, redactions, credits |
| Body | Inter Tight 400/500 | paragraphs |

Scale (px): 12 / 14 / 16 / 20 / 24 / 32 / 48 / 72 / mega clamp(64px, 12vw, 220px).
Line-height: display 0.9, body 1.6. Spacing base 8px. Radius 0 (paper 2px).
Paper shadow `0 30px 60px rgba(0,0,0,.55)`. No neon; the only glow is the amber lamp.

## Global layer
- Film grain (animated noise, steps(), overlay) + vignette on every screen.
- Letterbox bars (2.39:1) close at chapter transitions, open into the chapter.
- Cursor: small brass ring; on fine pointers a soft torch (radial mask) over the page.
- Fixed WebGL smoke (fbm, half-res) + dust motes in a lamp beam; mood keyed to chapter.

## Motion
| Element | Duration | Ease |
|---|---|---|
| Freeze-frame name slam | 0.5s + 0.25s shake | expo.out |
| Chapter card cut | scrubbed | none |
| Redaction wipe | scrubbed | power2.inOut |
| Odometer digits | scrubbed | none |
| Red string draw | scrubbed | none |
| Card fan / newspaper spin | scrubbed | power3.out |
| Hover lift | 0.35s | expo.out |
All scroll effects are scrubbed and reversible. Reduced motion / Motion off / no WebGL: no canvas,
no pins, no sticky lengths, everything readable (layout gated on `html.fx`).

## Storyboard v4 (what a hiring reader needs first: who → strongest number → contact → work → proof)
| # | id / class | Chapter | DOM effect | Scene index |
|---|---|---|---|---|
| 0 | `.preloader` | Preloader | leader 3-2-1 → "A Sachan Production" → bars part | – |
| 1 | `#top .hero-wrap` | Cold open "The Firm" | name slam + caption card + **record strip** (4 odometers) + mugshot height chart behind the name; scroll: letterbox closes, rack-focus blur | 0→1 |
| 2 | `#man .rule` | Ch. I — The Man | curtain rises over hero; profile summary + manifesto lit by beam + three house rules | opaque |
| 3 | `#job .job-wrap` | Ch. II — The Big Job | dossier opens (pinned ≥1024), redactions wipe, stamp, ledger; NeoScan case below | 1→2 |
| 4 | `#operations .ops-wrap` | Ch. III — The Operations | pinned horizontal evidence board + red string; **each case has "Open the file" → case dialog** | 2→4 |
| 5 | `#headlines .headlines-wrap` | Ch. IV — The Headlines | newspapers spin onto a pile (proof right after the work) | 4→5 |
| 6 | `#arsenal .arsenal` | Ch. V — The Arsenal | deck deals out; tap flips to loadout | opaque |
| 7 | `#fronts .fronts-wrap` | Ch. VI — The Fronts | side ventures as calling cards (no links) | opaque |
| 8 | `#record .record-wrap` | Ch. VII — The Record | rap-sheet timeline: a ruled line draws down, dated entries stamp in (education, ACM chair, certs) | opaque |
| 9 | `#contact .finale-wrap` | Finale — The Offer | match-strike flare → contact; end credits | 5→8 |

Chapter numbers, titles and subs live in `data.ts` `chapters` — page, Nav and the HUD read them; never hardcode a numeral.

## v4 additions (no new scroll length; total height ≈ v3)
- **Chapter HUD** `.hud`: fixed bottom-left, "CH. III · THE OPERATIONS" + reel counter `03/09`; scrambles on chapter change (IntersectionObserver on `[data-hud]`). Hidden <640px except the counter.
- **Case dialog** `CaseDialog.tsx`: native `<dialog class="case-dialog">`, opened by `.case-open` buttons (`data-case-id`). Sections Problem / Approach / Result / Role / Stack. Esc + close button, focus returns to the opener, `__lenis.stop()` while open. Motion: sheet slides up from the card with a 0.6s expo.out clip reveal, lines type on; reduced motion: instant.
- **Record strip** `.record-strip` in hero: 4 odometers count up after the slam.
- **Height chart** `.lineup` behind hero name: horizontal ruled lines with foot marks (CSS), pointer parallax ±12px (fine pointer).
- **Magnetic buttons** `.btn`, `.social`, `.case-open` (fine pointer, ±10px, quickTo).
- **Light-leak cut** `.leak`: fixed amber gradient sweep, played once (not scrubbed) when a `[data-chapter]` enters going down; never under reduced motion.
- **Timeline** `.timeline` with `.tl-line` (SVG path, DrawSVG scrubbed) and `.tl-item` stamps.

## Ownership contract (CSS vs JS) — read before touching either file
| Element | Size / layout | Initial hidden state | Animated by JS |
|---|---|---|---|
| `.board`, `.board-track` | CSS (`.fx .board{min-width:0;width:100%}`) | none | track `x`, string draw |
| `.board-string` svg | **JS only** (width/height/viewBox attrs); CSS must not set width/height | none | `x` with track |
| `.tl-line` svg | **JS only**, same rule | none | drawSVG |
| `.stamp-verified`, `.flare` | CSS | `opacity:0` under `.fx` | yes |
| `.case-dialog` | CSS | native `[open]` | open/close tween only |
| `.leak` | CSS fixed full-screen | `opacity:0` | yes |
| `.hud` | CSS fixed | visible | text scramble only |
| Card/stamp tilts | CSS `rotate` property | – | GSAP animates `transform` deltas ending at 0 |
| Cursor | CSS `translate:-50% -50%` | – | x/y/rotation/**scaleX+scaleY** (never quickTo "scale") |
| Pins (exact queries) | hero + headlines: `.fx` and `(min-width:1024px), (min-height:740px)`; job + ops board: `.fx` and `(min-width:1024px)` | | |
| SplitText masks | CSS gives `[style*="overflow: clip"]` 0.08em/0.2em block padding | | |
