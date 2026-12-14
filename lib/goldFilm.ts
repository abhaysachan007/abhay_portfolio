import * as THREE from "three";
import { shaderFilm } from "./shaderFilm";

const GOLD = `
  uniform sampler2D uText; uniform vec4 uLine[2];
  float ease(float x) { return x * x * (3. - 2. * x); }
  // when the stream passes over this spot
  float arrive(int i, float x) { return (i == 0 ? .05 : .31) + clamp(x, 0., 1.) * .27; }
  vec3 hot(float heat) {
    vec3 c = mix(vec3(.62, .2, .03), vec3(1., .5, .08), smoothstep(0., .45, heat));
    return mix(c, vec3(1., .93, .68), smoothstep(.4, 1., heat));
  }
  void main() {
    vec2 px = vec2(vUv.x, 1. - vUv.y) * uSize;
    vec2 e = 3. / uSize;
    vec4 tx = texture2D(uText, vUv);
    float ink = tx.r, soft = tx.g;
    vec2 slope = vec2(texture2D(uText, vUv + vec2(e.x, 0.)).g - texture2D(uText, vUv - vec2(e.x, 0.)).g,
                      texture2D(uText, vUv + vec2(0., e.y)).g - texture2D(uText, vUv - vec2(0., e.y)).g);
    vec3 c = vec3(0.); float a = 0.;
    for (int i = 0; i < 2; i++) {
      vec4 r = uLine[i];
      float tall = r.w - r.y;
      vec2 q = (px - r.xy) / (r.zw - r.xy);
      float t0 = arrive(i, q.x);
      float rise = ease(clamp((uP - t0) / .2, 0., 1.));
      float wave = (n2(vec2(px.x * .02, uTime * 3.)) - .5) * .16 * (1. - rise) * step(.001, rise);
      float level = rise * 1.12 + wave;
      float up = 1. - q.y;
      float inside = step(-.15, q.x) * step(q.x, 1.15) * step(-.12, q.y) * step(q.y, 1.12);
      float mould = ink * inside;
      // the empty mould: a dark cut that catches the glow of the metal near it
      float head = mix(r.x, r.z, clamp((uP - arrive(i, 0.)) / .27, 0., 1.));
      float on = smoothstep(0., .02, uP - arrive(i, 0.) + .03) * (1. - smoothstep(0., .03, uP - arrive(i, 1.)));
      float near = exp(-abs(px.x - head) / (tall * .9)) * on;
      vec3 empty = vec3(.05, .038, .028) + vec3(.9, .34, .07) * near * (.2 + 1.8 * clamp(-slope.y + .2, 0., 1.));
      c += empty * mould; a += mould * .85;
      // metal
      float full = smoothstep(0., .035, level - up) * mould * step(.001, rise);
      float age = clamp((uP - t0 - .2 * up) / .42, 0., 1.);
      float heat = pow(1. - age, 1.6);
      float flow = fbm(px * .011 + vec2(uTime * .25, -uTime * .6) * (1. - age));
      vec3 n = normalize(vec3(-slope * (3.2 + 2. * heat) + (flow - .5) * .7 * heat, .55));
      vec3 l = normalize(vec3(-.45, .75, .62));
      float sky = n.y * .5 + .5;
      vec3 gold = mix(vec3(.34, .2, .06), vec3(.86, .66, .3), smoothstep(.2, .75, sky));
      gold = mix(gold, vec3(1., .91, .64), smoothstep(.78, .98, sky));
      gold *= .78 + .3 * smoothstep(1.1, -.1, q.y);
      gold += vec3(1., .86, .55) * pow(max(dot(n, l), 0.), 26.) * .9;
      // one last glint runs across the set metal
      gold += vec3(1., .9, .66) * .7 * exp(-pow((q.x + q.y * .2 - (uP - .8) * 8.) * 7., 2.));
      vec3 metal = mix(gold, hot(heat * (.72 + .5 * flow)) * 1.15, smoothstep(0., .5, heat));
      metal += vec3(1., .8, .4) * smoothstep(.07, 0., abs(level - up)) * (1. - rise) * .8;
      c = mix(c, metal, full); a = max(a, full);
      c += vec3(1., .42, .08) * soft * (1. - ink) * heat * .55 * step(.001, rise) * inside;
      // the stream itself
      float bottom = r.w - clamp(level, 0., 1.) * tall * .7;
      float top = smoothstep(0., .035, uP - arrive(i, 0.) + .035) * (bottom + 20.);
      float sway = (n2(vec2(px.y * .006 - uTime * 5., 3. + float(i))) - .5) * tall * .07;
      float wide = tall * (.034 + .016 * n2(vec2(px.y * .012 - uTime * 7., 9.))) * mix(1.25, .8, clamp(px.y / bottom, 0., 1.));
      float d = (px.x - head - sway) / wide;
      float pour = smoothstep(1., .82, abs(d)) * step(px.y, min(bottom, top)) * on;
      float round = sqrt(max(0., 1. - d * d));
      vec3 liquid = hot(.55 + .45 * round) + vec3(1., .95, .8) * pow(max(0., 1. - abs(d + .35) * 3.), 2.) * .6;
      c = mix(c, liquid, pour); a = max(a, pour);
      c += vec3(1., .42, .1) * exp(-abs(d) * .34) * .34 * on * step(px.y, bottom + 30.) * step(px.y, top + 30.);
      c += vec3(1., .55, .18) * exp(-length(px - vec2(head, bottom)) / (tall * .3)) * .8 * on;
      for (int k = 0; k < 16; k++) {
        float s = float(k) + float(i) * 31.;
        float life = fract(uTime * (1.1 + h2(vec2(s, 1.))) + h2(vec2(s, 2.)));
        vec2 v = vec2(h2(vec2(s, 3.)) - .5, -.35 - h2(vec2(s, 4.)) * .75) * tall * vec2(2.6, 1.3);
        vec2 at = vec2(head, bottom) + v * life + vec2(0., tall * 1.5) * life * life;
        float bead = smoothstep(tall * .02 * (1. - life) + 1., 0., length(px - at));
        c += vec3(1., .72, .3) * bead * on; a = max(a, bead * on);
      }
    }
    gl_FragColor = vec4(c, clamp(a, 0., 1.));
  }`;

// pours the name into place over the real letters, which take over when it has set
export function goldFilm(canvas: HTMLCanvasElement, words: HTMLElement[]) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  const box = canvas.getBoundingClientRect();
  const text = document.createElement("canvas");
  text.width = Math.round(w * ratio);
  text.height = Math.round(h * ratio);
  const g = text.getContext("2d", { willReadFrequently: true });
  const lines: THREE.Vector4[] = [];
  if (!g) return null;
  const write = (colour: string, blur: number) => {
    g.save();
    g.scale(ratio, ratio);
    g.globalCompositeOperation = "lighter";
    g.fillStyle = colour;
    if (blur) g.filter = `blur(${blur * ratio}px)`;
    for (const word of words) {
      const css = getComputedStyle(word);
      const r = word.getBoundingClientRect();
      const label = (word.textContent ?? "").toUpperCase();
      g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      if ("letterSpacing" in g) g.letterSpacing = css.letterSpacing;
      const m = g.measureText(label);
      const up = m.fontBoundingBoxAscent;
      const base =
        r.top - box.top + (r.height - up - m.fontBoundingBoxDescent) / 2 + up;
      g.save();
      g.translate(r.left - box.left, base);
      g.scale(r.width / m.width, 1);
      g.fillText(label, 0, 0);
      g.restore();
      if (blur)
        lines.push(
          new THREE.Vector4(
            r.left - box.left,
            base - m.actualBoundingBoxAscent,
            r.right - box.left,
            base + m.actualBoundingBoxDescent,
          ),
        );
    }
    g.restore();
  };
  g.fillStyle = "#000";
  g.fillRect(0, 0, text.width, text.height);
  write("#f00", 0);
  write("#0f0", Math.max(3, w * 0.004));
  const uText = new THREE.CanvasTexture(text);
  const film = shaderFilm(canvas, GOLD, {
    uText: { value: uText },
    uLine: { value: lines },
  });
  film.resize(w, h, ratio);
  return {
    draw: film.draw,
    dispose() {
      uText.dispose();
      film.dispose();
    },
  };
}
