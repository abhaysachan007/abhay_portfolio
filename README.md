# Sachan & Co. — Abhay Sachan, AI / ML Engineer

A crime-drama portfolio. Every project is a case file; the CV plays out as eight chapters over one WebGL scene.

- **The film** (`/`): cold open, eight scroll-pinned chapters, a red-string evidence board, newspaper headlines, an interrogation room.
- **The brief** (`/brief`): a one-page CV for recruiters. Saves as a PDF.
- **Case files** (`/case/[id]`): one shareable page per project, each with its own share image.

## Stack

Next.js 16 (App Router) · React 19 · Three.js · GSAP (ScrollTrigger, SplitText, ScrambleText, DrawSVG) · Lenis · WebAudio · Biome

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
| Interrogation room | `components/Interrogation.tsx`, `lib/interrogate.ts` |
| Launch drafts | `docs/LAUNCH.md` |

## Accessibility and performance

- `prefers-reduced-motion` and the in-page Motion switch remove WebGL, pins and scrubs.
- Lite mode skips WebGL on Save-Data, low-memory or dual-core devices.
- Dialogs are native `<dialog>`, keyboard operable, and return focus.

## Environment

| Variable | Purpose |
|---|---|
| `SITE_URL` | Canonical domain for share images and the sitemap (Vercel sets a fallback) |
