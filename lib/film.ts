import { gsap } from "./gsap";
import { playStage } from "./stage";

export type Film = {
  resize: (w: number, h: number, ratio: number) => void;
  draw: (p: number, time: number) => void;
  dispose: () => void;
};

// a heavy scene: loaded one screen before it is needed, drawn only while it is on screen
export function playFilm(
  run: HTMLElement,
  canvas: HTMLCanvasElement,
  load: () => Promise<Film>,
  onProgress?: (p: number) => void,
) {
  let at = 0;
  const render = (p: number) => {
    at = p;
    onProgress?.(p);
  };
  playStage(run, render, () => {
    let alive = true;
    let film: Film | null = null;
    let loading = false;
    let playing = false;
    let ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    let pace = 16;

    const fit = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (film && w && h) film.resize(w, h, ratio);
    };
    const tick = (time: number, delta: number) => {
      if (!film) return;
      // a slow graphics chip gets fewer pixels, not fewer frames
      pace += (Math.min(delta, 100) - pace) * 0.06;
      if (pace > 24 && ratio > 0.65) {
        ratio *= 0.82;
        pace = 14;
        fit();
      }
      film.draw(at, time);
    };
    const play = (on: boolean) => {
      if (on === playing) return;
      playing = on;
      if (on) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    };
    const start = async () => {
      if (loading) return;
      loading = true;
      await document.fonts.ready;
      const made = await load().catch(() => null);
      if (!made) return;
      if (!alive) {
        made.dispose();
        return;
      }
      film = made;
      fit();
      film.draw(at, gsap.ticker.time);
    };

    const near = new IntersectionObserver(
      ([e]) => e.isIntersecting && start(),
      { rootMargin: "120% 0px" },
    );
    const seen = new IntersectionObserver(([e]) => play(e.isIntersecting));
    const ro = new ResizeObserver(fit);
    near.observe(run);
    seen.observe(run);
    ro.observe(canvas);
    return () => {
      alive = false;
      near.disconnect();
      seen.disconnect();
      ro.disconnect();
      play(false);
      film?.dispose();
      film = null;
    };
  });
}
