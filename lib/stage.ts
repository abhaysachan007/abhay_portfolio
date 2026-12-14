import { gsap, motionAllowed } from "./gsap";

// must match the gate in app/effects/*.css (which also requires html.fx)
export const TALL = "(min-width: 1024px), (min-height: 740px)";

export const clamp01 = gsap.utils.clamp(0, 1);
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const span = (p: number, from: number, to: number) =>
  clamp01((p - from) / (to - from));

// a run holds one sticky stage as its first child; this is how far it stays pinned
const pinned = (run: HTMLElement) => {
  const stage = run.firstElementChild as HTMLElement | null;
  if (!stage || getComputedStyle(stage).position !== "sticky") return 0;
  return run.offsetHeight - stage.offsetHeight;
};

// scrubs render(0–1) across a run. setup() builds what render needs and returns its undo.
export function playStage(
  run: HTMLElement,
  render: (p: number) => void,
  setup?: () => (() => void) | undefined,
) {
  if (!motionAllowed() || !document.documentElement.classList.contains("fx"))
    return;
  gsap.matchMedia().add(TALL, () => {
    const undo = setup?.();
    const state = { p: 0 };
    render(0);
    gsap.to(state, {
      p: 1,
      ease: "none",
      onUpdate: () => render(state.p),
      scrollTrigger: {
        trigger: run,
        start: "top top",
        end: () => `+=${Math.max(1, pinned(run))}`,
        // no invalidateOnRefresh: a refresh mid-page would re-record p's start from wherever it is
        scrub: 0.5,
      },
    });
    return undo;
  });
}

// where a jump to this element should stop: past its intro, with the content showing.
// data-land can hold the share of the run that counts as the intro
export function landingY(el: HTMLElement) {
  const run = el.matches("[data-land]")
    ? el
    : el.querySelector<HTMLElement>("[data-land]");
  const target = run ?? el;
  const top = target.getBoundingClientRect().top + window.scrollY;
  const rest = run ? pinned(run) * (Number(run.dataset.land) || 1) : 0;
  return rest > 1 ? top + rest : top;
}
