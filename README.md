# Sachan & Co. — Abhay Sachan, AI / ML Engineer

[![CI](https://github.com/abhaysachan007/abhay_portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/abhaysachan007/abhay_portfolio/actions/workflows/ci.yml)

A crime-drama portfolio. Every project is a case file; the CV plays out as eight chapters over one WebGL scene.

- **The film** (`/`): cold open, eight scroll-pinned chapters, a red-string evidence board, newspaper headlines, an interrogation room.
- **The brief** (`/brief`): a one-page CV for recruiters. Saves as a PDF.
- **Case files** (`/case/[id]`): one shareable page per project, each with its own share image.
- **Interrogation room**: ask anything about the work. Answers come from Claude (Opus 5.5) grounded only on `lib/data.ts`, or from a local keyword answerer when no API key is set.
- **Evidence lab**: Chapter II animates the classifier pipeline step by step, from the 6,910 frames to the four surfactant grades.
- **The wire**: a live GitHub panel in Chapter VI (public repos, top languages, latest pushes), fetched at build and refreshed hourly with `use cache`.
- **Page cuts**: cross-document view transitions between the film, the brief and the case files.
- **Command palette**: `Ctrl K` or `/` jumps to any chapter, case or action.

## Stack

Next.js 16 (App Router) · React 19 · Three.js · GSAP (ScrollTrigger, SplitText, ScrambleText, DrawSVG) · Lenis · WebAudio · Biome

## Tests

```bash
npm run test:install   # one-time: fetch the headless browser
npm test               # Playwright smoke tests (home, interrogation, palette, case/brief)
```

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
npm run lint
```

## Where things live

| What | File |
|---|---|
| All content (single source of truth) | `lib/data.ts` |
| Design system and storyboard | `docs/DESIGN.md` |
| Scroll motion | `components/MotionRoot.tsx` |
| WebGL scene | `lib/scene.ts`, `components/SceneCanvas.tsx` |
| Interrogation room | `components/Interrogation.tsx`, `lib/interrogate.ts`, `app/api/interrogate/route.ts` |
| Command palette | `components/CommandPalette.tsx` |
| Launch drafts | `docs/LAUNCH.md` |

## Accessibility and performance

- `prefers-reduced-motion` and the in-page Motion switch remove WebGL, pins and scrubs.
- Lite mode skips WebGL on Save-Data, low-memory or dual-core devices.
- Dialogs are native `<dialog>`, keyboard operable, and return focus.

## Environment

| Variable | Purpose |
|---|---|
| `SITE_URL` | Canonical domain for share images and the sitemap (Vercel sets a fallback) |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | Optional. Your domain to turn on cookieless Plausible analytics; unset means no tracking at all |
| `ANTHROPIC_API_KEY` | Optional. Turns on Claude answers in the interrogation room (rate-limited to 20 questions per 10 minutes per visitor) |
