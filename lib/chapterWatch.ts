import { chapters } from "./data";

export const REEL = [{ id: "top", num: "", title: "Cold open" }, ...chapters];

// calls back with the index of the chapter crossing the middle of the screen
export function watchChapter(onChange: (i: number) => void) {
  let current = -1;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        const id = el.dataset.partOf ?? el.id;
        const i = REEL.findIndex((c) => c.id === id);
        if (i === -1 || i === current) continue;
        current = i;
        onChange(i);
      }
    },
    { rootMargin: "-50% 0px -50% 0px" },
  );
  for (const c of REEL) {
    const el = document.getElementById(c.id);
    if (el) io.observe(el);
  }
  for (const el of document.querySelectorAll("[data-part-of]")) io.observe(el);
  return () => io.disconnect();
}
