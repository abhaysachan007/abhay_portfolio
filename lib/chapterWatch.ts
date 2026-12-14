import { chapters } from "./data";

export const REEL = [{ id: "top", num: "", title: "Cold open" }, ...chapters];

// calls back with the index of the chapter crossing the middle of the screen
export function watchChapter(onChange: (i: number) => void) {
  let current = -1;
  const show = (el: HTMLElement) => {
    const id = el.dataset.partOf ?? el.id;
    const i = REEL.findIndex((c) => c.id === id);
    if (i === -1 || i === current) return;
    current = i;
    onChange(i);
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) show(e.target as HTMLElement);
      }
    },
    { rootMargin: "-50% 0px -50% 0px" },
  );
  const parts = [
    ...REEL.map((c) => document.getElementById(c.id)),
    ...document.querySelectorAll<HTMLElement>("[data-part-of]"),
  ].filter((el) => el !== null);
  for (const el of parts) io.observe(el);

  // Chrome sometimes drops the last crossing of a long jump, so look again once it stops
  let rest = 0;
  const settle = () => {
    const mid = innerHeight / 2;
    const here = parts.find((el) => {
      const r = el.getBoundingClientRect();
      return r.top <= mid && r.bottom > mid;
    });
    if (here) show(here);
  };
  const onScroll = () => {
    clearTimeout(rest);
    rest = window.setTimeout(settle, 160);
  };
  addEventListener("scroll", onScroll, { passive: true });
  return () => {
    clearTimeout(rest);
    removeEventListener("scroll", onScroll);
    io.disconnect();
  };
}
