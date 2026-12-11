# Launch kit

Drafts only. Nothing here has been posted. Replace `<your-domain>` once the site is deployed.

## 1. Awwwards / CSSDA / FWA submission

**Title:** Sachan & Co. — Abhay Sachan, AI / ML Engineer

**Category:** Portfolio · Personal

**Short description (≤ 300 chars):**
A crime-drama portfolio for a medical-AI engineer. Every chapter is a case file: a WebGL smoke-and-lamp scene, pinned dossiers, a red-string evidence board, newspaper headlines and an interrogation room that answers questions from the file.

**Long description:**
The site treats a CV as a season of television. A cold open slams the name into a mugshot line-up, then eight chapters run in order: The Man, The Big Job, The Operations, The Headlines, The Arsenal, The Fronts, The Record and The Offer. A single Three.js scene of fbm smoke, a swinging lamp beam and dust changes mood per chapter as you scroll. GSAP ScrollTrigger pins each dossier; SplitText and ScrambleText set the type; DrawSVG pulls a red string across the evidence board. Every case opens as a full file, and recruiters can skip the film for a one-page brief that prints to PDF.

**Tech:** Next.js 16 (App Router), React 19, Three.js, GSAP (ScrollTrigger, SplitText, ScrambleText, DrawSVG), Lenis, WebAudio.

**Accessibility notes:** reduced-motion and a Motion off switch remove WebGL and pins; automatic lite mode on Save-Data and low-memory devices; keyboard-operable dialogs; one-page brief at `/brief`.

## 2. LinkedIn post

I rebuilt my portfolio as a crime drama.

Eight chapters, one case per project. The main case is my neonatal lung ultrasound classifier: 98.46% test accuracy, 97.22% F1, and 100% recall on the critical class (LUS_3).

A few things I wanted to get right:
- Recruiters can skip the film. `/brief` is a one-page CV that saves as a PDF.
- Every project opens as a case file: the problem, the approach, the result.
- There's an interrogation room. Ask it anything about my work and it answers only from the file, with no made-up claims.
- Motion respects reduced-motion settings and drops to a lite mode on slow phones.

Built with Next.js, Three.js, GSAP and Lenis.

I'm looking for an ML engineering role where model quality carries real consequences. The file is open: <your-domain>

#MachineLearning #ComputerVision #MedicalAI #WebGL #Portfolio

## 3. dev.to / Medium outline: "Building a portfolio like a TV series"

1. Why a CV-shaped site wasn't working, and what a storyboard fixed
2. One WebGL scene, many moods: driving shader uniforms from scroll segments
3. Pinning in DOM order: the ScrollTrigger mistakes that broke the board
4. The red string: syncing DrawSVG to a horizontal pin instead of scroll
5. StrictMode and GSAP: why reading live values in `to` functions compounds
6. Escape hatches: a one-page brief, reduced motion, lite mode
7. The interrogation room: a grounded answerer with zero hallucination risk

## 4. Checklist before submitting

- [ ] Deploy and set `SITE_URL` to the final domain (fixes share images and sitemap)
- [ ] Check the share card in LinkedIn Post Inspector and the X card validator
- [ ] Lighthouse on mobile: target 90+ performance, 100 accessibility
- [ ] Record a 30–60 s screen capture for Awwwards and LinkedIn
