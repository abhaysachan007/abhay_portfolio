"use client";

import "@/app/effects/molten-gold.css";
import Lenis from "lenis";
import type { goldFilm as GoldFilm } from "@/lib/goldFilm";
import {
  GLYPHS,
  gsap,
  motionAllowed,
  ScrollTrigger,
  SplitText,
  useGSAP,
} from "@/lib/gsap";
import { sceneState } from "@/lib/sceneState";
import { landingY } from "@/lib/stage";

declare global {
  interface Window {
    __lenis?: Lenis;
    __preloaded?: boolean;
  }
}

type Cleanup = () => void;
type Root = Element | Document;

let heroPlayed = false;

// must match the globals.css gates for sticky/pinned lengths (both also require html.fx)
const TALL = {
  on: "(min-width: 1024px), (min-height: 740px)",
  off: "(max-width: 1023px) and (max-height: 739px)",
};
const WIDE = { on: "(min-width: 1024px)", off: "(max-width: 1023px)" };

const all = <T extends Element = HTMLElement>(
  s: string,
  root: Root = document,
) => Array.from(root.querySelectorAll<T>(s));
const one = <T extends Element = HTMLElement>(
  s: string,
  root: Root = document,
) => root.querySelector<T>(s);
const clamp01 = gsap.utils.clamp(0, 1);
const glyph = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
const num = (v: string | number) => Number(v) || 0;

// computed from scroll, not st.progress, so long jumps can never leave a stale value
const scrollProgress = (st: { start: number; end: number }) =>
  clamp01((window.scrollY - st.start) / Math.max(1, st.end - st.start));

// layout position, ignoring transforms (scrubbed cards are mid-flight when we measure)
function offsetOf(el: HTMLElement) {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

const baseRotation = (el: Element) => num(gsap.getProperty(el, "rotation"));

// scrambles text nodes in place, so child elements (rules, labels) and React's nodes survive
function scrambler(el: Element) {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode as Text;
    if (n.data.trim()) nodes.push(n);
  }
  const finals = nodes.map((n) => n.data);
  let tween: gsap.core.Tween | null = null;
  const restore = () => {
    nodes.forEach((n, i) => {
      n.data = finals[i];
    });
  };
  const play = (duration = 0.8, delay = 0) => {
    if (tween?.isActive()) return;
    const o = { p: 0 };
    tween = gsap.to(o, {
      p: 1,
      duration,
      delay,
      ease: "none",
      onUpdate: () => {
        nodes.forEach((n, i) => {
          const f = finals[i];
          const k = Math.floor(o.p * f.length);
          n.data = f.slice(0, k) + f.slice(k).replace(/\S/g, glyph);
        });
      },
      onComplete: restore,
    });
  };
  return {
    play,
    stop: () => {
      tween?.kill();
      restore();
    },
  };
}

const fmt = (n: number, dec: number) =>
  n.toLocaleString("en-US", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });

function counterTween(el: HTMLElement, vars: gsap.TweenVars = {}) {
  const end = Number(el.dataset.count);
  const dec = Number(el.dataset.decimals ?? 0);
  const obj = { v: 0 };
  el.textContent = fmt(0, dec);
  return gsap.to(obj, {
    v: end,
    ...vars,
    onUpdate: () => {
      el.textContent = fmt(obj.v, dec);
    },
  });
}

// rap-sheet rail: a vertical line at --tl-x from the first dot centre to the last
function timelineLine(box: HTMLElement) {
  const svg = one<SVGSVGElement>(".tl-line", box);
  const path = one<SVGPathElement>(".tl-line-path", box);
  const dots = all(".tl-dot", box);
  const ys: number[] = [];
  const build = () => {
    if (!svg || !path || !dots.length) return;
    const b = offsetOf(box);
    ys.length = 0;
    for (const d of dots) ys.push(offsetOf(d).y - b.y + d.offsetHeight / 2);
    const css = Number.parseFloat(
      getComputedStyle(box).getPropertyValue("--tl-x"),
    );
    const x = Number.isFinite(css)
      ? css
      : offsetOf(dots[0]).x - b.x + dots[0].offsetWidth / 2;
    const w = box.offsetWidth;
    const h = box.offsetHeight;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.setAttribute("width", `${w}`);
    svg.setAttribute("height", `${h}`);
    path.setAttribute("d", `M ${x} ${ys[0]} L ${x} ${ys[ys.length - 1]}`);
  };
  const unbuild = () => {
    if (svg)
      for (const a of ["viewBox", "width", "height"]) svg.removeAttribute(a);
    path?.removeAttribute("d");
  };
  // how far down the line (0–1) each dot sits
  const at = (i: number) => {
    const span = (ys[ys.length - 1] ?? 0) - (ys[0] ?? 0);
    return span > 0 ? (ys[i] - ys[0]) / span : 0;
  };
  return { build, unbuild, at, path };
}

function heroTargets() {
  return {
    name: one(".hero-name"),
    words: all(".hero-word"),
    caption: all("[data-hero-caption]"),
    // the strip's own opacity belongs to the scroll scrub; the intro animates its items
    fades: all("[data-hero-fade]").filter(
      (el) => !el.classList.contains("record-strip"),
    ),
    stats: all(".record-strip .rs-item"),
    rows: all(".lineup-row"),
  };
}

type Gold = {
  canvas: HTMLCanvasElement;
  film: NonNullable<ReturnType<typeof GoldFilm>>;
} | null;

// a canvas over the whole first screen, inside the name so it scales with it
function pourGold(goldFilm: typeof GoldFilm): Gold {
  const { name, words } = heroTargets();
  if (!name || words.length !== 2 || window.scrollY > 40) return null;
  const box = name.getBoundingClientRect();
  const canvas = document.createElement("canvas");
  canvas.className = "hero-pour";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    left: `${-box.left}px`,
    top: `${-box.top}px`,
    width: `${document.documentElement.clientWidth}px`,
    height: `${window.innerHeight}px`,
  });
  name.appendChild(canvas);
  const film = goldFilm(canvas, words);
  if (film) return { canvas, film };
  canvas.remove();
  return null;
}

// freeze-frame slam. Runs from the preloader's callback, inside its scoped gsap
// context, so every target is an element, never a selector string.
function heroIntro(gold: Gold = null) {
  const { name, words, caption, fades, stats, rows: lineup } = heroTargets();
  if (heroPlayed || !name) return;
  heroPlayed = true;
  const rows = all(".caption-card .caption-name, .caption-card .caption-row");
  const split = rows.length
    ? SplitText.create(rows, { type: "words,chars" })
    : null;
  const flash = document.createElement("div");
  flash.setAttribute("aria-hidden", "true");
  Object.assign(flash.style, {
    position: "fixed",
    inset: "0",
    zIndex: "140",
    pointerEvents: "none",
    background: "#E8E1D3",
    opacity: "0",
  });
  document.body.appendChild(flash);

  const tl = gsap.timeline({
    defaults: { ease: "expo.out" },
    onComplete: () => flash.remove(),
  });
  if (lineup.length)
    tl.fromTo(
      lineup,
      { scaleX: 0, transformOrigin: "0% 50%" },
      { scaleX: 1, duration: 1.1, stagger: 0.1, ease: "power3.inOut" },
      0,
    );
  if (gold) {
    const pour = { p: 0 };
    name.classList.add("is-cast");
    tl.to(
      pour,
      {
        p: 1,
        duration: 3.6,
        ease: "none",
        onUpdate: () => gold.film.draw(pour.p, gsap.ticker.time),
      },
      0,
    )
      .to(words, { autoAlpha: 1, duration: 0.5, ease: "none" }, 3.1)
      .to(gold.canvas, { opacity: 0, duration: 0.5, ease: "none" }, 3.4)
      .call(() => {
        gold.film.dispose();
        gold.canvas.remove();
      })
      // the rest of the page need not wait for the metal to cool
      .addLabel("set", 1.7);
  }
  (gold ? [] : words).forEach((w, i) => {
    const at = i * 0.3;
    tl.fromTo(
      w,
      { scale: 1.6, filter: "blur(14px)", autoAlpha: 0 },
      {
        scale: 1,
        filter: "blur(0px)",
        autoAlpha: 1,
        duration: 0.5,
        clearProps: "filter",
      },
      at,
    )
      // an exposure pop, not a white-out
      .fromTo(
        flash,
        { opacity: 0.3 },
        { opacity: 0, duration: 0.1, ease: "power2.out" },
        at + 0.12,
      )
      .to(
        name,
        {
          keyframes: { x: [0, -14, 11, -7, 4, 0], y: [0, 8, -6, 4, -2, 0] },
          duration: 0.25,
          ease: "none",
        },
        at + 0.12,
      );
  });
  // intro owns the caption's clip/rotation/scale; the scroll scrub owns its y/opacity
  tl.fromTo(
    caption,
    { clipPath: "inset(0% 100% 0% 0%)", rotation: -11, scale: 1.3 },
    {
      clipPath: "inset(0% 0% 0% 0%)",
      rotation: 0,
      scale: 1,
      duration: 0.32,
      ease: "power4.out",
    },
    gold ? "set" : ">-0.1",
  );
  if (split)
    tl.fromTo(
      split.chars,
      { autoAlpha: 0 },
      {
        autoAlpha: 1,
        duration: 0.01,
        stagger: { amount: 0.9 },
        ease: "none",
      },
      ">-0.05",
    );
  tl.fromTo(
    fades,
    { y: 24, autoAlpha: 0 },
    { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.08 },
    "<0.15",
  );
  if (stats.length) {
    tl.addLabel("stats", "<0.2").fromTo(
      stats,
      { y: 28, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.09 },
      "stats",
    );
    stats.forEach((item, i) => {
      for (const c of all("[data-count]", item))
        tl.add(
          counterTween(c, { duration: 1.6, ease: "expo.out" }),
          `stats+=${0.1 + i * 0.09}`,
        );
    });
  }
}

export default function MotionRoot() {
  useGSAP(() => {
    const onAnchor = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>(
        'a[href^="#"]',
      );
      if (!a) return;
      const id = a.getAttribute("href");
      if (!id || id === "#") return;
      const el = document.querySelector<HTMLElement>(id);
      if (!el) return;
      e.preventDefault();
      if (window.__lenis)
        window.__lenis.scrollTo(landingY(el), { duration: 1.4, force: true });
      else el.scrollIntoView();
      el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    };
    document.addEventListener("click", onAnchor);

    if (!motionAllowed()) {
      // the rail is sized by JS only, so it still needs building with motion off
      const box = one(".timeline");
      const line = box ? timelineLine(box) : null;
      const ro = new ResizeObserver(() => line?.build());
      if (box) ro.observe(box);
      return () => {
        document.removeEventListener("click", onAnchor);
        ro.disconnect();
        line?.unbuild();
      };
    }

    const fx = document.documentElement.classList.contains("fx");
    const cleanups: Cleanup[] = [];
    const mm = gsap.matchMedia();

    // ---------- lenis ----------
    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.1,
      // a stopped Lenis swallows every wheel and touch, even inside the window that stopped it
      prevent: (node) => node.matches("dialog, [role=dialog]"),
    });
    window.__lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    const gated = !window.__preloaded && !!document.querySelector(".preloader");
    if (gated) lenis.stop();

    // the bars open before preloader:done, so hide the slam targets now or the hero flashes in its final state
    if (gated && !heroPlayed) {
      const { words, caption, fades, stats, rows } = heroTargets();
      gsap.set(words, { autoAlpha: 0 });
      gsap.set(caption, { clipPath: "inset(0% 100% 0% 0%)" });
      gsap.set([...fades, ...stats], { autoAlpha: 0 });
      gsap.set(rows, { scaleX: 0, transformOrigin: "0% 50%" });
    }
    // fetched while the preloader is up, so the pour can start as the bars part
    const metal =
      fx && !heroPlayed
        ? Promise.race([
            Promise.all([import("@/lib/goldFilm"), document.fonts.ready]),
            new Promise<null>((r) => setTimeout(r, 6000, null)),
          ])
        : null;
    const startHero = () => {
      lenis.start();
      if (!metal) heroIntro();
      else {
        gsap.set(heroTargets().words, { autoAlpha: 0 });
        metal
          .then((m) => m && pourGold(m[0].goldFilm))
          .catch(() => null)
          .then(heroIntro);
      }
      const el = document.getElementById(window.location.hash.slice(1));
      if (el?.matches("[data-land]") || el?.querySelector("[data-land]"))
        lenis.scrollTo(landingY(el), { immediate: true, force: true });
    };
    if (window.__preloaded) startHero();
    else window.addEventListener("preloader:done", startHero, { once: true });

    // ---------- global chrome ----------
    gsap.fromTo(
      ".progress-bar",
      { scaleY: 0, transformOrigin: "50% 0%" },
      {
        scaleY: 1,
        ease: "none",
        scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
      },
    );

    const nav = one(".nav");
    if (nav) {
      let hidden = false;
      const setHidden = (h: boolean) => {
        if (h === hidden) return;
        hidden = h;
        gsap.to(nav, {
          yPercent: h ? -110 : 0,
          duration: h ? 0.35 : 0.6,
          ease: h ? "power3.in" : "expo.out",
          overwrite: true,
        });
      };
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) =>
          setHidden(
            self.direction === 1 && self.scroll() > window.innerHeight * 1.2,
          ),
      });
      const onFocus = () => setHidden(false);
      nav.addEventListener("focusin", onFocus);
      cleanups.push(() => nav.removeEventListener("focusin", onFocus));
    }
    for (const link of all("[data-scramble]")) {
      const s = scrambler(link);
      const onEnter = () => s.play(0.6);
      link.addEventListener("mouseenter", onEnter);
      cleanups.push(() => {
        link.removeEventListener("mouseenter", onEnter);
        s.stop();
      });
    }

    if (window.matchMedia("(pointer: fine)").matches) {
      // magnetic buttons: pull toward the pointer, spring home on leave
      for (const el of all(".btn, .social, .case-open")) {
        const qx = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" });
        const qy = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" });
        let spring: gsap.core.Tween | null = null;
        const pull = (d: number) => gsap.utils.clamp(-10, 10, d * 0.25);
        const onMove = (e: PointerEvent) => {
          spring?.kill();
          spring = null;
          const r = el.getBoundingClientRect();
          // measure from the untransformed centre, or the pull feeds back on itself
          const cx = r.left + r.width / 2 - num(gsap.getProperty(el, "x"));
          const cy = r.top + r.height / 2 - num(gsap.getProperty(el, "y"));
          qx(pull(e.clientX - cx));
          qy(pull(e.clientY - cy));
        };
        // overwriting a quickTo mid-flight breaks it, so pause it and let the spring run alone
        const onLeave = () => {
          qx.tween.pause();
          qy.tween.pause();
          spring = gsap.to(el, {
            x: 0,
            y: 0,
            duration: 0.9,
            ease: "elastic.out(1,0.4)",
          });
        };
        el.addEventListener("pointermove", onMove);
        el.addEventListener("pointerleave", onLeave);
        cleanups.push(() => {
          el.removeEventListener("pointermove", onMove);
          el.removeEventListener("pointerleave", onLeave);
          spring?.kill();
        });
      }

      // line-up chart drifts against the pointer, a layer behind the name
      const lineup = one(".lineup");
      if (lineup) {
        const lx = gsap.quickTo(lineup, "x", {
          duration: 0.9,
          ease: "power3.out",
        });
        const ly = gsap.quickTo(lineup, "y", {
          duration: 0.9,
          ease: "power3.out",
        });
        const onMove = (e: PointerEvent) => {
          if (window.scrollY > window.innerHeight * 2) return;
          lx((e.clientX / window.innerWidth - 0.5) * 24);
          ly((e.clientY / window.innerHeight - 0.5) * 16);
        };
        window.addEventListener("pointermove", onMove);
        cleanups.push(() => window.removeEventListener("pointermove", onMove));
      }
    }

    // light-leak cut: one-shot, going down only, at most once per 1.2s
    const leak = one(".leak");
    const leakTl = leak
      ? gsap
          .timeline({ paused: true })
          .fromTo(
            leak,
            { xPercent: -18 },
            { xPercent: 18, duration: 0.9, ease: "power1.inOut" },
            0,
          )
          .fromTo(
            leak,
            { opacity: 0 },
            { opacity: 0.55, duration: 0.3, ease: "power2.out" },
            0,
          )
          .to(leak, { opacity: 0, duration: 0.6, ease: "power2.in" }, 0.3)
      : null;
    let leakAt = Number.NEGATIVE_INFINITY;
    let refreshing = false;
    const onRefreshInit = () => {
      refreshing = true;
    };
    const onRefreshed = () => {
      refreshing = false;
    };
    ScrollTrigger.addEventListener("refreshInit", onRefreshInit);
    ScrollTrigger.addEventListener("refresh", onRefreshed);
    cleanups.push(() => {
      ScrollTrigger.removeEventListener("refreshInit", onRefreshInit);
      ScrollTrigger.removeEventListener("refresh", onRefreshed);
    });
    const playLeak = (self: ScrollTrigger) => {
      // refreshes and restored scroll positions fire onEnter for every card already passed
      if (!leakTl || !window.__preloaded || refreshing) return;
      if (self.direction !== 1) return;
      const now = performance.now();
      if (now - leakAt < 1200) return;
      leakAt = now;
      leakTl.restart();
    };

    // the swarm's shape is read from these, in DOM order
    sceneState.segments.length = 0;
    const pushSegment = (from: number, to: number, progress: () => number) =>
      sceneState.segments.push({ progress, from, to });
    const segment = (
      trigger: string,
      from: number,
      to: number,
      start: string,
      end: string,
    ) => {
      const st = ScrollTrigger.create({ trigger, start, end });
      pushSegment(from, to, () => scrollProgress(st));
    };

    const chapterCard = (card: HTMLElement) => {
      const rule = one(".chapter-rule", card);
      const numEl = one(".chapter-num", card);
      const title = one(".chapter-title", card);
      const sub = one(".chapter-sub", card);
      ScrollTrigger.create({
        trigger: card,
        start: "top 75%",
        onEnter: playLeak,
      });
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: card,
          start: "top 90%",
          end: "top 50%",
          scrub: 0.5,
        },
      });
      if (rule)
        tl.fromTo(
          rule,
          { scaleX: 0, transformOrigin: "0% 50%" },
          { scaleX: 1, duration: 0.4 },
          0,
        );
      if (title) {
        const split = SplitText.create(title, {
          type: "words,chars",
          mask: "chars",
        });
        tl.fromTo(
          split.chars,
          { yPercent: 115, rotation: 8 },
          {
            yPercent: 0,
            rotation: 0,
            duration: 0.5,
            stagger: 0.025,
            ease: "power3.out",
          },
          0.1,
        );
      }
      if (sub)
        tl.fromTo(
          sub,
          { y: 24, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.3 },
          0.45,
        );
      if (numEl) {
        const s = scrambler(numEl);
        ScrollTrigger.create({
          trigger: card,
          start: "top 90%",
          once: true,
          onEnter: () => s.play(0.9),
        });
        cleanups.push(s.stop);
      }
    };
    const cardsIn = (root: Element | null) => {
      if (!root) return;
      for (const c of all("[data-chapter]", root)) chapterCard(c);
    };

    // ---------- hero ----------
    if (fx) segment(".hero-wrap", 0, 1, "top top", "+=150%");
    mm.add(TALL, (ctx) => {
      if (!fx || !ctx.conditions?.on) {
        gsap.to(".hero-name", {
          yPercent: -18,
          ease: "none",
          scrollTrigger: {
            trigger: ".hero-wrap",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
        // slower than the name: the chart reads as further back
        gsap.to(".lineup", {
          yPercent: -10,
          ease: "none",
          scrollTrigger: {
            trigger: ".hero-wrap",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
        return;
      }
      const bars = all(".lb-top, .lb-bot");
      gsap.set(".lb-top", { transformOrigin: "50% 0%" });
      gsap.set(".lb-bot", { transformOrigin: "50% 100%" });
      // one timeline owns the bars: close to 2.39:1, hold, open as .rule reaches the top at the end
      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: ".hero-wrap",
            start: "top top",
            end: "+=150%",
            scrub: 0.6,
          },
        })
        .fromTo(
          bars,
          { scaleY: 0 },
          { scaleY: 1, duration: 0.35, ease: "power2.inOut" },
          0,
        )
        .fromTo(
          bars,
          { scaleY: 1 },
          {
            scaleY: 0,
            duration: 0.2,
            ease: "power2.inOut",
            immediateRender: false,
          },
          0.8,
        )
        .fromTo(".hero-name", { scale: 1 }, { scale: 1.25, duration: 1 }, 0)
        .to(".hero-word", { letterSpacing: "0.06em", duration: 1 }, 0)
        .fromTo(
          ".scroll-cue",
          { opacity: 1 },
          { opacity: 0, duration: 0.1, immediateRender: false },
          0,
        )
        .fromTo(
          ".hero-foot",
          { y: 0, opacity: 1 },
          { y: 80, opacity: 0, duration: 0.3, immediateRender: false },
          0.05,
        )
        .fromTo(
          ".record-strip",
          { y: 0, opacity: 1 },
          { y: 60, opacity: 0, duration: 0.3, immediateRender: false },
          0.05,
        )
        .fromTo(
          "[data-hero-caption]",
          { y: 0, opacity: 1 },
          { y: -90, opacity: 0, duration: 0.3, immediateRender: false },
          0.12,
        )
        // rack focus: the name falls out of focus while the caption stays sharp
        .fromTo(
          ".hero-name",
          { filter: "blur(0px)" },
          {
            filter: "blur(6px)",
            duration: 0.6,
            ease: "power1.in",
            immediateRender: false,
          },
          0.1,
        )
        .fromTo(
          ".lineup",
          { yPercent: 0, scale: 1 },
          { yPercent: -6, scale: 1.06, duration: 1 },
          0,
        );
    });

    // ---------- chapter I: the man ----------
    cardsIn(one(".rule"));
    const summary = one(".man-summary");
    if (summary)
      // lines change with width and font load; autoSplit re-splits and re-runs onSplit
      SplitText.create(summary, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.fromTo(
            self.lines,
            { yPercent: 105 },
            {
              yPercent: 0,
              ease: "power3.out",
              stagger: 0.12,
              scrollTrigger: {
                trigger: summary,
                start: "top 88%",
                end: "bottom 55%",
                scrub: 0.5,
              },
            },
          ),
      });
    const goal = one(".man-goal");
    if (goal) {
      const text = goal.textContent ?? "";
      let typing: gsap.core.Tween | null = null;
      ScrollTrigger.create({
        trigger: goal,
        start: "top 85%",
        once: true,
        onEnter: () => {
          goal.textContent = "";
          typing = gsap.to(goal, {
            duration: Math.min(2.6, 0.4 + text.length * 0.018),
            ease: "none",
            scrambleText: {
              text,
              chars: "lowerCase",
              speed: 0.8,
              tweenLength: true,
            },
          });
        },
      });
      cleanups.push(() => {
        typing?.kill();
        goal.textContent = text;
      });
    }
    const mwords = all(".mword");
    if (mwords.length)
      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: ".manifesto",
            start: "top 80%",
            end: "bottom 45%",
            scrub: 0.5,
          },
        })
        // a lamp passes: each word lights brass, then settles to bone
        .fromTo(
          mwords,
          {
            opacity: 0.12,
            color: "#9A9184",
            yPercent: 45,
            rotateX: -80,
            transformPerspective: 700,
            transformOrigin: "50% 100%",
          },
          {
            opacity: 1,
            color: "#B59A5B",
            yPercent: 0,
            rotateX: 0,
            duration: 0.3,
            stagger: 0.06,
          },
          0,
        )
        .fromTo(
          mwords,
          { color: "#B59A5B" },
          {
            color: "#E8E1D3",
            duration: 0.3,
            stagger: 0.06,
            immediateRender: false,
          },
          0.3,
        );
    gsap.fromTo(
      ".house-rule",
      { yPercent: 30, rotateX: -25, autoAlpha: 0, transformPerspective: 800 },
      {
        yPercent: 0,
        rotateX: 0,
        autoAlpha: 1,
        ease: "none",
        stagger: 0.2,
        scrollTrigger: {
          trigger: ".house-rules",
          start: "top 95%",
          end: "top 45%",
          scrub: 0.5,
        },
      },
    );

    // ---------- chapter II: the big job ----------
    const job = one(".job-wrap");
    cardsIn(job);
    const jobPin = one(".job-pin");
    const counters = all("[data-count]", job ?? document);
    if (fx && jobPin) segment(".job-pin", 1, 2, "top bottom", "top top");
    mm.add(WIDE, (ctx) => {
      if (fx && jobPin && ctx.conditions?.on) {
        const cover = one(".dossier-cover", jobPin);
        const page = one(".dossier-page", jobPin);
        const lines = all(".redact-line", jobPin);
        const stamp = one(".stamp-verified", jobPin);
        const rows = all(".ledger-row", jobPin);
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: jobPin,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.6,
          },
        });
        if (cover)
          tl.fromTo(
            cover,
            {
              rotateY: 0,
              transformPerspective: 1600,
              transformOrigin: "0% 50%",
            },
            { rotateY: -165, duration: 1, ease: "power2.inOut" },
            0,
          );
        if (page)
          tl.fromTo(
            page,
            { x: -40, y: 30, rotation: -3, scale: 0.96 },
            {
              x: 0,
              y: 0,
              rotation: 0,
              scale: 1,
              duration: 0.9,
              ease: "power3.out",
            },
            0.25,
          );
        lines.forEach((l, i) => {
          tl.fromTo(
            l,
            { "--redact": 1 },
            { "--redact": 0, duration: 0.4, ease: "power2.inOut" },
            1 + i * 0.3,
          );
        });
        let t = 1.2 + lines.length * 0.3;
        if (stamp) {
          tl.fromTo(
            stamp,
            { scale: 3, rotation: -22, autoAlpha: 0 },
            {
              scale: 1,
              rotation: 0,
              autoAlpha: 1,
              duration: 0.22,
              ease: "power4.in",
            },
            t,
          );
          if (page)
            tl.to(
              page,
              {
                keyframes: { x: [0, -7, 5, -3, 0], y: [0, 4, -3, 1, 0] },
                duration: 0.2,
              },
              t + 0.22,
            );
          t += 0.5;
        }
        tl.fromTo(
          rows,
          { x: 60, autoAlpha: 0 },
          {
            x: 0,
            autoAlpha: 1,
            stagger: 0.15,
            duration: 0.35,
            ease: "power2.out",
          },
          t,
        );
        for (const c of counters)
          tl.add(counterTween(c, { duration: 1, ease: "power1.out" }), t + 0.1);
        tl.to({}, { duration: 0.4 });
      } else {
        gsap.fromTo(
          all(".dossier > :not(.dossier-cover)"),
          { y: 50, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.9,
            stagger: 0.12,
            ease: "expo.out",
            scrollTrigger: {
              trigger: ".dossier",
              start: "top 85%",
              once: true,
            },
          },
        );
        // no pinned stage here, so the cover opens as the file climbs the screen
        const cover = fx ? one(".dossier-cover") : null;
        if (cover)
          gsap
            .timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: ".dossier",
                start: "top 50%",
                end: "top 15%",
                scrub: 0.5,
              },
            })
            .fromTo(
              cover,
              {
                rotateY: 0,
                transformPerspective: 1600,
                transformOrigin: "0% 50%",
              },
              { rotateY: -110, duration: 1, ease: "power1.inOut" },
            )
            .set(cover, { visibility: "hidden" });
        for (const c of counters)
          counterTween(c, {
            duration: 1.8,
            ease: "expo.out",
            scrollTrigger: { trigger: c, start: "top 90%", once: true },
          });
      }
    });
    for (const wide of all(".job-next .case-wide")) {
      const base = baseRotation(wide);
      gsap.fromTo(
        wide,
        { x: -140, rotation: base - 8, autoAlpha: 0 },
        {
          x: 0,
          rotation: base,
          autoAlpha: 1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: wide,
            start: "top 95%",
            end: "top 55%",
            scrub: 0.6,
          },
        },
      );
    }

    // ---------- chapter III: operations ----------
    const opsWrap = one(".ops-wrap");
    cardsIn(opsWrap);
    const board = one(".board");
    const track = one(".board-track");
    const svg = one<SVGSVGElement>(".board-string");
    const path = one<SVGPathElement>(".board-string-path");
    let opsPin: ScrollTrigger | null = null;
    if (opsWrap && board && track && svg && path) {
      const cases = all("[data-case]", track);
      let pts: number[][] = [];

      // red string through each pin, sagging between them like it's hanging
      const build = (horizontal: boolean) => {
        const b = offsetOf(board);
        pts = cases.map((c) => {
          const p = one(".pin", c) ?? c;
          const o = offsetOf(p);
          return [
            o.x - b.x + p.offsetWidth / 2,
            o.y - b.y + p.offsetHeight / 2,
          ];
        });
        if (!pts.length) return;
        let d = `M ${pts[0][0]} ${pts[0][1]}`;
        for (let i = 1; i < pts.length; i++) {
          const [px, py] = pts[i - 1];
          const [x, y] = pts[i];
          if (horizontal) {
            const sag = Math.min(160, Math.abs(x - px) * 0.22);
            d += ` Q ${(px + x) / 2} ${Math.max(py, y) + sag} ${x} ${y}`;
          } else {
            const bow =
              Math.min(120, Math.abs(y - py) * 0.25) * (i % 2 ? 1 : -1);
            d += ` Q ${(px + x) / 2 + bow} ${(py + y) / 2} ${x} ${y}`;
          }
        }
        const w = Math.max(
          board.offsetWidth,
          horizontal ? track.offsetLeft + track.scrollWidth : 0,
        );
        const h = board.offsetHeight + 200;
        svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
        svg.setAttribute("width", `${w}`);
        svg.setAttribute("height", `${h}`);
        path.setAttribute("d", d);
      };
      const unbuild = () => {
        for (const a of ["viewBox", "width", "height"]) svg.removeAttribute(a);
        path.removeAttribute("d");
      };

      mm.add(WIDE, (ctx) => {
        const horizontal = fx && !!ctx.conditions?.on;
        const rebuild = () => build(horizontal);
        rebuild();
        ScrollTrigger.addEventListener("refreshInit", rebuild);

        if (horizontal) {
          opsWrap.classList.add("is-pinned");
          const dist = () => Math.max(0, track.scrollWidth - board.clientWidth);
          // string reaches whichever pin is 70% across the screen right now
          const reach = (p: number) => {
            if (pts.length < 2) return 0;
            const x0 = pts[0][0];
            const span = pts[pts.length - 1][0] - x0;
            return (
              clamp01(
                (p * dist() + board.clientWidth * 0.7 - x0) / Math.max(1, span),
              ) * 100
            );
          };
          const draw = { p: 0 };
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: one(".ops", opsWrap) ?? opsWrap,
              pin: true,
              start: "top top",
              end: () => `+=${dist()}`,
              scrub: 1,
              invalidateOnRefresh: true,
              // pins must measure before everything below them, even after a breakpoint re-add
              refreshPriority: 1,
            },
          });
          tl.to([track, svg], { x: () => -dist(), duration: 1 }, 0).fromTo(
            draw,
            { p: 0 },
            {
              p: 1,
              duration: 1,
              onUpdate: () => {
                gsap.set(path, { drawSVG: `0% ${reach(draw.p)}%` });
              },
            },
            0,
          );
          opsPin = tl.scrollTrigger ?? null;
          cases.forEach((c, i) => {
            const base = baseRotation(c);
            gsap.fromTo(
              c,
              {
                yPercent: -60,
                rotation: base + (i % 2 ? 18 : -16),
                autoAlpha: 0,
              },
              {
                yPercent: 0,
                rotation: base,
                autoAlpha: 1,
                ease: "back.out(1.6)",
                scrollTrigger: {
                  trigger: c,
                  containerAnimation: tl,
                  start: "left 100%",
                  end: "left 70%",
                  scrub: true,
                },
              },
            );
          });
        } else {
          gsap.fromTo(
            path,
            { drawSVG: "0% 0%" },
            {
              drawSVG: "0% 100%",
              ease: "none",
              scrollTrigger: {
                trigger: board,
                start: "top 70%",
                end: "bottom 70%",
                scrub: 0.5,
                invalidateOnRefresh: true,
              },
            },
          );
          cases.forEach((c, i) => {
            const base = baseRotation(c);
            gsap.fromTo(
              c,
              { y: 90, rotation: base + (i % 2 ? 5 : -5), autoAlpha: 0 },
              {
                y: 0,
                rotation: base,
                autoAlpha: 1,
                ease: "power3.out",
                scrollTrigger: {
                  trigger: c,
                  start: "top 100%",
                  end: "top 65%",
                  scrub: 0.5,
                },
              },
            );
          });
        }

        return () => {
          ScrollTrigger.removeEventListener("refreshInit", rebuild);
          opsWrap.classList.remove("is-pinned");
          opsPin = null;
          unbuild();
        };
      });
    }
    if (fx && opsWrap) {
      const fallback = ScrollTrigger.create({
        trigger: opsWrap,
        start: "top top",
        end: "bottom bottom",
      });
      pushSegment(2, 4, () => scrollProgress(opsPin ?? fallback));
    }

    // ---------- chapter IV: the headlines ----------
    const headlines = one(".headlines-wrap");
    cardsIn(headlines);
    const papers = all(".paper");
    if (fx && headlines)
      segment(".headlines-wrap", 4, 5, "top top", "bottom bottom");
    mm.add(TALL, (ctx) => {
      if (fx && headlines && papers.length && ctx.conditions?.on) {
        gsap.set(papers, { filter: "brightness(1)" });
        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          scrollTrigger: {
            trigger: headlines,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.6,
          },
        });
        papers.forEach((p, i) => {
          const land = gsap.utils.random(-9, 9);
          const spin = (i % 2 ? -1 : 1) * gsap.utils.random(620, 780);
          tl.fromTo(
            p,
            {
              scale: 0.05,
              rotation: land + spin,
              xPercent: gsap.utils.random(-40, 40),
              yPercent: gsap.utils.random(-40, 40),
              autoAlpha: 0,
            },
            {
              scale: 1,
              rotation: land,
              xPercent: 0,
              yPercent: 0,
              autoAlpha: 1,
              duration: 1,
            },
            i + 0.25,
          );
          for (let j = 0; j < i; j++)
            tl.to(
              papers[j],
              {
                filter: `brightness(${Math.max(0.4, 1 - 0.15 * (i - j))})`,
                duration: 0.6,
                ease: "none",
              },
              i + 0.45,
            );
        });
        tl.to({}, { duration: 0.6 });
      } else {
        papers.forEach((p, i) => {
          gsap.fromTo(
            p,
            { y: 70, rotation: i % 2 ? 4 : -4, autoAlpha: 0 },
            {
              y: 0,
              rotation: 0,
              autoAlpha: 1,
              ease: "power3.out",
              scrollTrigger: {
                trigger: p,
                start: "top 100%",
                end: "top 65%",
                scrub: 0.5,
              },
            },
          );
        });
      }
    });

    // ---------- bands: velocity marquee ----------
    const tracks = all(".band-track");
    const bands = tracks.map((tr, i) => {
      const dir = i % 2 === 0 ? -1 : 1;
      gsap.set(tr, { xPercent: dir === -1 ? 0 : -50 });
      return gsap.to(tr, {
        xPercent: dir === -1 ? -50 : 0,
        duration: 28,
        ease: "none",
        repeat: -1,
      });
    });
    const skew = tracks.length
      ? gsap.quickSetter(tracks, "skewX", "deg")
      : null;
    const titles = fx ? all(".chapter-title") : [];
    const titleSkew = titles.length
      ? gsap.quickSetter(titles, "skewX", "deg")
      : null;
    let lastTitleSkew = 0;
    let vTarget = 0;
    lenis.on("scroll", ({ velocity }: { velocity: number }) => {
      vTarget = gsap.utils.clamp(-40, 40, velocity);
    });
    // lenis goes quiet when scrolling stops, so ease the velocity back to rest here
    const settle = () => {
      vTarget *= 0.9;
      const v = sceneState.velocity + (vTarget - sceneState.velocity) * 0.15;
      sceneState.velocity = Math.abs(v) < 0.01 ? 0 : v;
      for (const b of bands) b.timeScale(1 + Math.abs(sceneState.velocity) / 6);
      skew?.(gsap.utils.clamp(-10, 10, -sceneState.velocity / 3));
      if (titleSkew) {
        const k =
          Math.round(gsap.utils.clamp(-6, 6, -sceneState.velocity / 5) * 20) /
          20;
        if (k !== lastTitleSkew) {
          lastTitleSkew = k;
          titleSkew(k);
        }
      }
    };
    gsap.ticker.add(settle);

    // ---------- curtains: a chapter sinks back while the next opens over it ----------
    if (fx) {
      const acts = all(".arsenal, .fronts-wrap, .record-wrap");
      // GSAP redraws mid-refresh, and a chapter measured while sunk puts every trigger
      // inside it 10% off, so sinking waits until the refresh is over
      let measuring = false;
      const sinks: { els: HTMLElement[]; by: number }[] = [];
      const drawSink = () => {
        for (const { els, by } of sinks)
          for (const el of els) {
            const k = measuring ? 0 : by;
            el.style.transform = k ? `scale(${1 - 0.1 * k})` : "";
            el.style.opacity = k ? String(1 - 0.75 * k) : "";
          }
      };
      for (const act of acts) {
        gsap.fromTo(
          act,
          { clipPath: "inset(0% 7% 0% 7% round 36px 36px 0px 0px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 0px 0px 0px 0px)",
            ease: "none",
            scrollTrigger: {
              trigger: act,
              start: "top 100%",
              end: "top 25%",
              scrub: true,
            },
          },
        );
        // The Record ends on its film reel, so that has to sink too
        const inner = [one(".wrap", act), one(".reel-stage", act)].filter(
          (el) => !!el,
        );
        const state = { els: inner, by: 0 };
        sinks.push(state);
        for (const el of inner) el.style.transformOrigin = "50% 100%";
        gsap.to(state, {
          by: 1,
          ease: "power1.in",
          onUpdate: drawSink,
          scrollTrigger: {
            trigger: act,
            start: "bottom 75%",
            end: "bottom top",
            scrub: true,
          },
        });
      }
      const flatten = () => {
        measuring = true;
        drawSink();
      };
      const sink = () => {
        measuring = false;
        drawSink();
      };
      ScrollTrigger.addEventListener("refreshInit", flatten);
      ScrollTrigger.addEventListener("refresh", sink);
      cleanups.push(() => {
        ScrollTrigger.removeEventListener("refreshInit", flatten);
        ScrollTrigger.removeEventListener("refresh", sink);
        for (const { els } of sinks)
          for (const el of els) {
            el.style.transform = "";
            el.style.transformOrigin = "";
            el.style.opacity = "";
          }
      });
    }

    // ---------- chapter V: the arsenal ----------
    const arsenal = one(".arsenal");
    cardsIn(arsenal);
    const deck = one(".deck");
    const deckList = one(".deck-cards");
    const pcards = all(".pcard");
    if (deck && deckList && pcards.length) {
      if (fx) {
        // a closed pack opens into a turning ring, then every card lands in its place
        const run = one(".deck-run") ?? deck;
        const step = 360 / pcards.length;
        const turns = 400;
        let homes: { x: number; y: number }[] = [];
        let w = 0;
        let h = 0;
        const measure = () => {
          const l = offsetOf(deckList);
          const top = num(getComputedStyle(deck).top.replace("px", ""));
          w = pcards[0].offsetWidth;
          h = pcards[0].offsetHeight;
          const cx = deckList.offsetWidth / 2;
          const cy = window.innerHeight * 0.5 - top;
          deck.style.perspectiveOrigin = `50% ${cy}px`;
          homes = pcards.map((c) => {
            const o = offsetOf(c);
            return {
              x: cx - (o.x - l.x + w / 2),
              y: cy - (o.y - l.y + h / 2),
            };
          });
        };
        const state = { p: 0 };
        const smooth = (t: number) => t * t * (3 - 2 * t);
        const render = () => {
          const open = smooth(clamp01((state.p - 0.1) / 0.2));
          const spin = clamp01((state.p - 0.12) / 0.63);
          const size = window.innerWidth < 900 ? 1 : 0.82;
          pcards.forEach((c, i) => {
            const land = smooth(
              clamp01((state.p - 0.72 - i * 0.012) / (0.28 - 0.012 * 8)),
            );
            const deg = i * step + turns * spin;
            // shortest way back to facing the reader
            const rest = ((((deg + 180) % 360) + 360) % 360) - 180;
            const rad = (deg * Math.PI) / 180;
            const r = w * size * 1.5 * open;
            const depth = 1 - Math.cos(rad);
            const away = 1 - land;
            const x = (homes[i].x + Math.sin(rad) * r) * away;
            const y =
              (homes[i].y - depth * h * 0.14 * open - i * 2 * (1 - open)) *
              away;
            const z = (-depth * r - i * 3 * (1 - open)) * away;
            const turn = rest * open * away;
            const roll = (1 - open) * (i - 3.5) * 2.5;
            const s = size + (1 - size) * land;
            c.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${turn}deg) rotateZ(${roll}deg) scale(${s})`;
          });
        };
        const refit = () => {
          measure();
          render();
        };
        refit();
        ScrollTrigger.addEventListener("refresh", refit);
        gsap.to(state, {
          p: 1,
          ease: "none",
          onUpdate: render,
          scrollTrigger: {
            trigger: run,
            start: "top 80%",
            end: () =>
              `+=${window.innerHeight * 0.7 + run.offsetHeight - deck.offsetHeight}`,
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        });
        cleanups.push(() => {
          ScrollTrigger.removeEventListener("refresh", refit);
          for (const c of pcards) c.style.transform = "";
          deck.style.perspectiveOrigin = "";
        });
      } else {
        gsap.fromTo(
          pcards,
          { y: 40, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.8,
            stagger: 0.06,
            ease: "expo.out",
            scrollTrigger: { trigger: deck, start: "top 85%", once: true },
          },
        );
      }
    }

    // ---------- chapter VI: the fronts ----------
    cardsIn(one(".fronts-wrap"));
    const fronts = all(".front");
    // opening time: each shopfront's shutter rolls up as it climbs the screen
    fronts.forEach((f, i) => {
      gsap
        .timeline({
          scrollTrigger: {
            trigger: f,
            start: "top 100%",
            end: "top 48%",
            scrub: 0.5,
          },
        })
        .fromTo(
          f,
          { y: 70 + (i % 3) * 30 },
          { y: 0, duration: 0.6, ease: "power3.out" },
          0,
        )
        .fromTo(
          f,
          { "--shut": 1 },
          { "--shut": 0, duration: 0.6, ease: "power2.inOut" },
          0.4,
        );
    });

    // ---------- chapter VII: the record ----------
    cardsIn(one(".record-wrap"));
    const timelineEl = one(".timeline");
    // stamps start hidden, so only build them when the line exists to reveal them
    if (timelineEl && one(".tl-line-path", timelineEl)) {
      const line = timelineLine(timelineEl);
      line.build();
      ScrollTrigger.addEventListener("refreshInit", line.build);
      cleanups.push(() => {
        ScrollTrigger.removeEventListener("refreshInit", line.build);
        line.unbuild();
      });
      const stamps = all(".tl-item", timelineEl).map((item) => {
        const dot = one(".tl-dot", item);
        const when = one(".tl-when", item);
        const card = one(".tl-card", item);
        const t = gsap.timeline({ paused: true });
        if (dot)
          t.fromTo(
            dot,
            { scale: 0 },
            { scale: 1, duration: 0.5, ease: "back.out(2.6)" },
            0,
          );
        if (when)
          t.fromTo(when, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0);
        if (card)
          t.fromTo(
            card,
            { x: 24, autoAlpha: 0 },
            { x: 0, autoAlpha: 1, duration: 0.6, ease: "expo.out" },
            0.08,
          );
        const s = when ? scrambler(when) : null;
        if (s) cleanups.push(s.stop);
        return { t, s, on: false, scrambled: false };
      });
      // an entry stamps in once the drawn line has reached its dot
      const sync = (p: number) => {
        stamps.forEach((st, i) => {
          const on = p > 0 && p >= line.at(i) - 0.001;
          if (on === st.on) return;
          st.on = on;
          if (!on) {
            st.t.reverse();
            return;
          }
          st.t.play();
          if (!st.scrambled) {
            st.scrambled = true;
            st.s?.play(0.7);
          }
        });
      };
      let draw: gsap.core.Tween | null = null;
      if (line.path) {
        draw = gsap.fromTo(
          line.path,
          { drawSVG: "0% 0%" },
          {
            drawSVG: "0% 100%",
            ease: "none",
            // the scrubbed tween's progress, so stamps land with the visible line, not ahead of it
            onUpdate: () => {
              if (draw) sync(draw.progress());
            },
            scrollTrigger: {
              trigger: timelineEl,
              start: "top 75%",
              end: "bottom 60%",
              scrub: 0.5,
              invalidateOnRefresh: true,
              onRefresh: (self) => sync(scrollProgress(self)),
            },
          },
        );
      }
    }

    // ---------- finale: the offer ----------
    const finale = one(".finale-wrap");
    cardsIn(finale);
    if (finale) {
      if (fx) segment(".finale-wrap", 5, 8, "top bottom", "top top");
      const flare = one(".flare", finale);
      const line = one(".finale-line", finale);
      const lineSplit = line
        ? SplitText.create(line, { type: "words", mask: "words" })
        : null;
      const strike = (self: ScrollTrigger) => {
        sceneState.flare = scrollProgress(self);
      };
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: finale,
          start: "top 85%",
          end: fx ? "top top" : "top 30%",
          scrub: 0.5,
          onUpdate: strike,
          onRefresh: strike,
        },
      });
      // a match strike: catch, gutter, then the full flame
      if (flare)
        tl.fromTo(
          flare,
          { opacity: 0, scale: 0.3 },
          { opacity: 0.9, scale: 0.7, duration: 0.15 },
          0,
        )
          .to(flare, { opacity: 0.3, duration: 0.05 })
          .to(flare, { opacity: 1, scale: 1, duration: 0.5 });
      if (lineSplit)
        tl.fromTo(
          lineSplit.words,
          { yPercent: 110 },
          { yPercent: 0, stagger: 0.05, duration: 0.3, ease: "power3.out" },
          0.35,
        );
      tl.fromTo(
        all(".finale-email", finale),
        { y: 30, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.25 },
        0.55,
      ).fromTo(
        all(".social", finale),
        { y: 40, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, stagger: 0.06, duration: 0.25 },
        0.65,
      );
    }
    for (const email of all(".finale-email")) {
      const s = scrambler(email);
      const onEnter = () => s.play(0.8);
      email.addEventListener("mouseenter", onEnter);
      cleanups.push(() => {
        email.removeEventListener("mouseenter", onEnter);
        s.stop();
      });
    }

    // end credits roll
    const creditsEl = one(".credits");
    if (creditsEl) {
      gsap.fromTo(
        all(".credit", creditsEl),
        { y: 60, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          stagger: 0.25,
          ease: "power2.out",
          scrollTrigger: {
            trigger: creditsEl,
            start: "top 80%",
            end: "bottom bottom",
            scrub: 0.8,
          },
        },
      );
      const title = one(".credits-title", creditsEl);
      if (title && !fx) {
        const ls = getComputedStyle(title).letterSpacing;
        gsap.fromTo(
          title,
          { letterSpacing: "0.6em", opacity: 0.2 },
          {
            letterSpacing: ls === "normal" ? "0em" : ls,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: creditsEl,
              start: "top 95%",
              end: "top 35%",
              scrub: 0.5,
            },
          },
        );
      }
    }

    ScrollTrigger.refresh();
    let alive = true;
    document.fonts?.ready.then(() => {
      if (alive) ScrollTrigger.refresh();
    });

    return () => {
      alive = false;
      document.removeEventListener("click", onAnchor);
      window.removeEventListener("preloader:done", startHero);
      gsap.ticker.remove(raf);
      gsap.ticker.remove(settle);
      mm.revert();
      lenis.destroy();
      window.__lenis = undefined;
      sceneState.segments.length = 0;
      sceneState.velocity = 0;
      sceneState.flare = 0;
      for (const c of cleanups) c();
    };
  });

  return null;
}
