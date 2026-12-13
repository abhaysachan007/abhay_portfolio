import { gsap } from "./gsap";

type Pin = { x: number; y: number };
type Body = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  vt: number;
};
type Knot = { x: number; y: number; vx: number; vy: number };

const still = (): Body => ({ x: 0, y: 0, vx: 0, vy: 0, turn: 0, vt: 0 });

// cards hang from their pins on springs, and the thread between them has a weight of its own.
// onMove gets the thread's path while anything moves, and null once it is all at rest.
export function wallPhysics(
  cards: HTMLElement[],
  onMove: (d: string | null) => void,
) {
  let pins: Pin[] = [];
  let bodies = cards.map(still);
  let knots: Knot[] = [];
  let live = false;
  let held = -1;

  // where the middle of each length of thread wants to hang
  const slack = (i: number) => {
    const ax = pins[i].x + bodies[i].x;
    const ay = pins[i].y + bodies[i].y;
    const bx = pins[i + 1].x + bodies[i + 1].x;
    const by = pins[i + 1].y + bodies[i + 1].y;
    const rest = Math.hypot(
      pins[i + 1].x - pins[i].x,
      pins[i + 1].y - pins[i].y,
    );
    const sag = Math.abs(pins[i + 1].x - pins[i].x) * 0.18;
    const pull = Math.hypot(bx - ax, by - ay) - rest;
    return {
      x: (ax + bx) / 2,
      y: (ay + by) / 2 + gsap.utils.clamp(0, rest * 0.6, sag - pull * 0.6),
    };
  };

  const show = () => {
    cards.forEach((c, i) => {
      const b = bodies[i];
      c.style.setProperty("--dx", `${b.x.toFixed(2)}px`);
      c.style.setProperty("--dy", `${b.y.toFixed(2)}px`);
      c.style.setProperty("--sway", `${b.turn.toFixed(2)}deg`);
    });
    let d = "";
    pins.forEach((p, i) => {
      const x = p.x + bodies[i].x;
      const y = p.y + bodies[i].y;
      d += i
        ? ` Q ${knots[i - 1].x} ${knots[i - 1].y} ${x} ${y}`
        : `M ${x} ${y}`;
    });
    onMove(d);
  };

  const reset = () => {
    if (live) gsap.ticker.remove(tick);
    live = false;
    held = -1;
    bodies = cards.map(still);
    for (const c of cards)
      for (const v of ["--dx", "--dy", "--sway"]) c.style.removeProperty(v);
    onMove(null);
  };

  const step = (dt: number) => {
    let energy = 0;
    bodies.forEach((b, i) => {
      if (i !== held) {
        // the thread tugs whoever is pinned next to the card being pulled
        const near =
          held >= 0 && Math.abs(i - held) === 1 ? bodies[held] : null;
        const before = b.vx;
        b.vx += ((near ? near.x * 0.14 : 0) - b.x) * 130 * dt - b.vx * 9 * dt;
        b.vy += ((near ? near.y * 0.14 : 0) - b.y) * 130 * dt - b.vy * 9 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vt -= (b.vx - before) * 0.5;
      }
      b.vt += -b.turn * 70 * dt - b.vt * 3.2 * dt;
      b.turn = gsap.utils.clamp(-38, 38, b.turn + b.vt * dt);
      energy +=
        Math.abs(b.x) +
        Math.abs(b.y) +
        Math.abs(b.turn) +
        (Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vt)) * 0.1;
    });
    knots.forEach((k, i) => {
      const to = slack(i);
      k.vx += (to.x - k.x) * 160 * dt - k.vx * 4.5 * dt;
      k.vy += (to.y - k.y) * 160 * dt - k.vy * 4.5 * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      energy +=
        Math.abs(to.x - k.x) +
        Math.abs(to.y - k.y) +
        (Math.abs(k.vx) + Math.abs(k.vy)) * 0.1;
    });
    return energy;
  };

  const tick = (_time: number, delta: number) => {
    // springs blow up on a long frame, so a slow one is taken in short steps
    const total = Math.min(delta, 64) / 1000;
    const steps = Math.ceil(total / 0.008);
    let energy = 0;
    for (let s = 0; s < steps; s++) energy = step(total / steps);
    if (held < 0 && energy < 0.5) reset();
    else show();
  };

  const wake = () => {
    if (live || pins.length < 2) return;
    live = true;
    knots = pins.slice(1).map((_, i) => ({ ...slack(i), vx: 0, vy: 0 }));
    gsap.ticker.add(tick);
  };

  return {
    reset,
    place(next: Pin[]) {
      reset();
      pins = next;
    },
    nudge() {
      wake();
      bodies.forEach((b, i) => {
        b.vt += i % 2 ? -42 : 42;
      });
      for (const k of knots) k.vy += 160;
    },
    hold(i: number) {
      wake();
      held = i;
    },
    drag(x: number, y: number) {
      const b = bodies[held];
      if (!b) return;
      b.vt -= (x - b.x) * 5;
      b.x = x;
      b.y = y;
      b.vx = 0;
      b.vy = 0;
    },
    drop() {
      held = -1;
    },
  };
}
