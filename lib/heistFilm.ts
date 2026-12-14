import * as THREE from "three";
import type { Film } from "./film";
import { shaderFilm } from "./shaderFilm";
import { clamp01, smooth, span } from "./stage";

const COUNT = 10;

// a vault corridor seen head-on: the far wall is where the real title hangs
const ROOM = `
  uniform vec2 uTorch; uniform vec3 uA[${COUNT}]; uniform vec3 uB[${COUNT}]; uniform float uOn[${COUNT}];
  uniform float uOpen; uniform float uWalk;
  float beam(vec3 ro, vec3 rd, vec3 a, vec3 b, float wall, out float t) {
    vec3 u = b - a, w = ro - a;
    float B = dot(rd, u), C = dot(u, u), D = dot(rd, w), E = dot(u, w);
    float s = clamp((E - B * D) / max(C - B * B, .0001), 0., 1.);
    t = dot(a + u * s - ro, rd);
    if (t < .05) return 9.;
    return length(ro + rd * t - (a + u * s)) + .35 * smoothstep(wall, wall + .7, t);
  }
  void main() {
    vec2 uv = (vUv * 2. - 1.) * vec2(uSize.x / uSize.y, 1.);
    float wide = max(1.35, uSize.x / uSize.y) * 1.12;
    vec3 ro = vec3(0., 0., uWalk);
    vec3 rd = normalize(vec3(uv, 1.55));
    vec3 box = vec3(wide * 1.3, 1.45, 9.);
    vec3 hit = vec3((rd.x > 0. ? box.x : -box.x) / rd.x, (rd.y > 0. ? box.y : -box.y) / rd.y, (box.z - ro.z) / rd.z);
    float t = min(hit.x, min(hit.y, hit.z));
    vec3 at = ro + rd * t;
    bool back = t == hit.z, side = !back && t == hit.x, ground = !back && !side && rd.y < 0.;
    vec3 n = back ? vec3(0., 0., -1.) : side ? vec3(-sign(rd.x), 0., 0.) : vec3(0., -sign(rd.y), 0.);
    // riveted steel plates
    vec2 g = back ? at.xy : side ? at.zy : at.xz;
    vec2 id = floor(g / 1.45), f = fract(g / 1.45);
    vec2 edge = min(f, 1. - f);
    float seam = smoothstep(.0, .018, min(edge.x, edge.y));
    float rivet = smoothstep(.026, .014, length(edge - .075));
    float steel = (.62 + .25 * h2(id) + .3 * fbm(g * vec2(1.5, 14.))) * (.35 + .65 * seam) + rivet * .5;
    // torch
    vec3 aim = normalize(vec3(uTorch, 1.55));
    float c = dot(rd, aim);
    float spot = smoothstep(.955, .988, c) * .75 + smoothstep(.985, .998, c) * .4;
    spot = (spot + smoothstep(.0035, 0., abs(c - .972)) * .16) * (.9 + .1 * n2(rd.xy * 30.));
    float lit = spot / (1. + t * t * .012);
    vec3 col = vec3(.5, .45, .37) * steel * lit * (back ? .24 : .7);
    col += vec3(.6, .46, .26) * steel * uOpen * (back ? .1 : .2) / (1. + t * .12);
    // dust hanging in the beam
    float haze = smoothstep(.93, 1., c);
    col += vec3(.9, .8, .6) * haze * haze * .05 * (.5 + n2(rd.xy * 9. + uTime * .15));
    float spill = 0.;
    for (int i = 0; i < ${COUNT}; i++) {
      if (uOn[i] <= 0.) continue;
      float tt;
      float d = beam(ro, rd, uA[i], uB[i], t, tt);
      float p = uOn[i] * (.9 + .1 * sin(uTime * 31. + float(i) * 4.));
      float thin = .0035 * tt;
      float mist = .4 + 1.1 * n2(vec2(dot(ro + rd * tt, vec3(2.1, 1.3, .7)) * 1.6 - uTime * .35, float(i)));
      col += vec3(1., .34, .26) * smoothstep(thin * 1.6, thin * .3, d) * p * 1.25;
      col += vec3(1., .05, .035) * p * mist * (.0016 * tt) / (d * d * 7. + .0014 * tt);
      // where it burns on the walls, and its mirror in the wet floor
      for (int k = 0; k < 2; k++) {
        float q = length(at - (k == 0 ? uA[i] : uB[i]));
        col += vec3(1., .16, .1) * p * (exp(-q * 26.) * 2.4 + exp(-q * 3.2) * .16);
      }
      if (ground) {
        vec3 r2 = reflect(rd, n); float t2;
        r2.x += (n2(at.xz * 11.) - .5) * .022;
        float d2 = beam(at, normalize(r2), uA[i], uB[i], 30., t2);
        col += vec3(1., .07, .05) * p * .0004 / (d2 * d2 + .0016);
      }
      spill += p;
    }
    col += vec3(.5, .02, .015) * steel * spill * .004;
    gl_FragColor = vec4(col, 1. - max(clamp(spot * 1.1, 0., 1.), uOpen));
  }`;

export function heistFilm(canvas: HTMLCanvasElement): Film {
  const a = Array.from({ length: COUNT }, () => new THREE.Vector3());
  const b = Array.from({ length: COUNT }, () => new THREE.Vector3());
  const on = new Array<number>(COUNT).fill(1);
  const torch = new THREE.Vector2(-1.2, 0.5);
  const uOpen = { value: 0 };
  const uWalk = { value: 0 };
  const film = shaderFilm(canvas, ROOM, {
    uTorch: { value: torch },
    uA: { value: a },
    uB: { value: b },
    uOn: { value: on },
    uOpen,
    uWalk,
  });
  let aspect = 1;
  let held = 0;
  let last = 0;
  const hand = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    hand.x = (((e.clientX - r.left) / r.width) * 2 - 1) * aspect;
    hand.y = 1 - ((e.clientY - r.top) / r.height) * 2;
    held = 1;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  return {
    resize(w, h, ratio) {
      aspect = w / h;
      film.resize(w, h, ratio * 0.75);
    },
    draw(p, time) {
      const dt = Math.min(0.1, time - last);
      last = time;
      // an idle torch searches on its own, and always ends up on the title
      held = Math.max(0, held - dt * 0.35);
      const roam = 1 - smooth(span(p, 0.5, 0.74));
      const tx = Math.sin(time * 0.7) * aspect * 0.62 * roam;
      const ty = Math.sin(time * 1.13 + 1) * 0.42 * roam;
      const k = clamp01(held * 2) * roam;
      const pull = 1 - Math.exp(-dt * 7);
      torch.x += (tx + (hand.x - tx) * k - torch.x) * pull;
      torch.y += (ty + (hand.y - ty) * k - torch.y) * pull;

      const wide = Math.max(1.35, aspect) * 1.12 * 1.3;
      const tall = 1.45;
      for (let i = 0; i < COUNT; i++) {
        const z = 2.6 + i * 0.62;
        const turn = Math.sin(time * (0.35 + (i % 3) * 0.12) + i * 2.4);
        if (i % 3 === 0) {
          a[i].set(-wide, turn * tall * 0.9, z);
          b[i].set(wide, Math.cos(time * 0.4 + i) * tall * 0.9, z + 0.5);
        } else {
          const x = Math.sin(i * 4.7) * wide * 0.7;
          a[i].set(x + turn * wide * 0.5, tall, z);
          b[i].set(x - turn * wide * 0.6, -tall, z + 0.3);
        }
        // they die one after another, each with a last flicker
        const at = 0.52 + (i / COUNT) * 0.24;
        const dying = p > at && p < at + 0.03;
        on[i] = p <= at ? 1 : dying ? Number(Math.sin(time * 60) > 0) : 0;
      }
      uWalk.value = smooth(span(p, 0, 0.8)) * 1.5;
      uOpen.value = smooth(span(p, 0.74, 0.95));
      film.draw(p, time);
    },
    dispose() {
      window.removeEventListener("pointermove", onMove);
      film.dispose();
    },
  };
}
