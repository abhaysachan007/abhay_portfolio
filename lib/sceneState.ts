type Segment = { progress: () => number; from: number; to: number };

// Shared between MotionRoot (writes) and the WebGL scene (reads).
// chapter(): 0 hero start · 1 hero end · 2 the job · 3–4 operations · 5 headlines · 6–7 approach · 8 the offer
export const sceneState = {
  segments: [] as Segment[],
  visible: true,
  ready: false,
  velocity: 0,
  flare: 0,
  chapter() {
    let s = this.segments[0]?.from ?? 0;
    for (const seg of this.segments) {
      const p = seg.progress();
      if (p > 0) s = seg.from + (seg.to - seg.from) * p;
    }
    return s;
  },
};
