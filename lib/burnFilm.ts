import * as THREE from "three";
import type { Film } from "./film";
import { shaderFilm } from "./shaderFilm";
import { clamp01 } from "./stage";

const BURN = `
  uniform sampler2D uPage; uniform float uBurn;
  // how long until the fire gets here: below zero is already gone
  float fuse(vec2 p, float reach) {
    float n = fbm(p * 3.4 + 11.) * .62 + fbm(p * 11.) * .26 + n2(p * 46.) * .12;
    return length(p) / reach * .86 + n * .42 - uBurn * 1.5 + .16;
  }
  void main() {
    vec2 p = (vUv - vec2(.5, .52)) * vec2(uSize.x / uSize.y, 1.);
    float reach = length(vec2(uSize.x / uSize.y, 1.)) * .52;
    float lit = step(.001, uBurn);
    float left = fuse(p, reach);
    float flick = n2(p * 8. + vec2(0., -uTime * 1.9)) * .6 + n2(p * 19. + vec2(0., -uTime * 3.4)) * .4;
    vec2 curl = normalize(p + .0001) * .022 * smoothstep(.2, 0., left) * vec2(uSize.y / uSize.x, 1.);
    vec3 c = texture2D(uPage, vUv + curl).rgb * (1.08 - .4 * pow(length(p) / reach, 2.));
    // heat browns the paper, then chars it
    c = mix(c, c * vec3(.72, .47, .26), smoothstep(.34, .13, left) * lit);
    c = mix(c, vec3(.028, .02, .017), smoothstep(.135, .05, left) * lit);
    float ember = smoothstep(.062, .02, left) * smoothstep(-.012, .012, left);
    c += mix(vec3(1., .2, .03), vec3(1., .78, .32), smoothstep(.04, .0, left)) * ember * (1. + 2. * flick);
    c += vec3(1., .42, .1) * smoothstep(.3, .03, left) * .2 * (.6 + flick) * lit;
    float paper = smoothstep(-.004, .006, left);
    // flames stand on the burning edge and lean up into the hole
    float below = fuse(p - vec2(0., .085 * (.5 + flick)), reach);
    float flame = smoothstep(.0, .075, below) * smoothstep(.17, .06, below) * (1. - paper);
    flame *= smoothstep(.25, .75, n2(vec2(p.x * 13., p.y * 5. - uTime * 3.2)) + .18);
    c = c * paper + mix(vec3(1., .24, .03), vec3(1., .82, .4), flame) * flame * 1.15;
    c += vec3(1., .36, .08) * (1. - paper) * smoothstep(-.34, .0, left) * .3 * (.7 + .5 * flick);
    float busy = smoothstep(.02, .12, uBurn) * (1. - smoothstep(.86, 1., uBurn));
    if (busy > 0.) for (int k = 0; k < 22; k++) {
      float s = float(k);
      float life = fract(uTime * (.16 + .2 * h2(vec2(s, 1.))) + h2(vec2(s, 2.)));
      vec2 at = vec2((h2(vec2(s, 3.)) - .5) * 2. * reach * min(1., uBurn * 1.3 + .1), -.5 + life * 1.15);
      at.x += sin(uTime * 2. + s * 5. + life * 7.) * .05;
      float r = .0016 + .0028 * h2(vec2(s, 5.));
      float d = length(p - at);
      c += vec3(1., .52, .16) * (smoothstep(r, r * .3, d) * 1.3 + exp(-d * 120.) * .3) * busy * (1. - life);
    }
    float a = max(paper, clamp(flame * 1.2, 0., 1.));
    gl_FragColor = vec4(c, a) * (1. - smoothstep(.95, 1., uBurn));
  }`;

// the closed file on the first big job, shot close enough that the paper fills the frame
function page(w: number, h: number, ratio: number, css: CSSStyleDeclaration) {
  const c = document.createElement("canvas");
  c.width = Math.round(w * ratio);
  c.height = Math.round(h * ratio);
  const g = c.getContext("2d");
  if (!g) return c;
  g.scale(ratio, ratio);
  const serif = css.fontFamily;
  const type = css.getPropertyValue("--f-type") || "monospace";
  const cond = css.getPropertyValue("--f-cond") || "sans-serif";
  g.fillStyle = "#b89a66";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${i % 2 ? "255,238,200" : "70,44,16"},${0.02 + (i % 7) * 0.006})`;
    const x = (Math.sin(i * 12.99) * 43758.5) % 1;
    const y = (Math.sin(i * 78.2) * 12543.1) % 1;
    g.fillRect(Math.abs(x) * w, Math.abs(y) * h, 2 + (i % 26), 1);
  }
  const small = w < 700;
  const sw = small ? w * 0.9 : Math.min(w * 0.72, 1180);
  const x = (w - sw) / 2;
  const y = h * (small ? 0.13 : 0.1);
  const unit = small ? w * 0.04 : Math.min(h * 0.026, w * 0.018);
  g.translate(w / 2, h / 2);
  g.rotate(-0.018);
  g.translate(-w / 2, -h / 2);
  g.shadowColor = "rgba(40,20,0,0.55)";
  g.shadowBlur = 40;
  g.shadowOffsetY = 12;
  g.fillStyle = "#e9dfc6";
  g.fillRect(x, y, sw, h * 1.2);
  g.shadowColor = "transparent";
  const ix = x + sw * 0.07;
  const iw = sw * 0.86;
  g.fillStyle = "#241c13";
  g.font = `600 ${unit}px ${cond}`;
  g.fillText("SACHAN & CO.   /   SECRET", ix, y + unit * 2.6);
  g.fillRect(ix, y + unit * 3.4, iw, 2);
  g.font = `900 ${unit * (small ? 2.9 : 4.4)}px ${serif}`;
  g.fillText("The Big Job", ix, y + unit * (small ? 7 : 8.4));
  g.font = `${unit * 0.95}px ${type}`;
  const top = y + unit * (small ? 10 : 11.6);
  for (let i = 0; i < 16; i++) {
    const ly = top + i * unit * 1.95;
    const wide = iw * (0.62 + 0.38 * Math.abs(Math.sin(i * 2.3)));
    const cut = wide * (0.22 + 0.3 * Math.abs(Math.sin(i * 5.1)));
    g.fillStyle = "#17120c";
    g.fillRect(ix, ly, cut, unit * 0.95);
    g.fillStyle = "rgba(36,28,19,0.45)";
    g.fillRect(ix + cut + unit, ly + unit * 0.42, wide - cut - unit, 2);
  }
  g.translate(w / 2, h * 0.56);
  g.rotate(-0.17);
  g.strokeStyle = "#a8241c";
  g.fillStyle = "#a8241c";
  g.globalAlpha = 0.9;
  const big = small ? w * 0.125 : Math.min(w * 0.085, h * 0.15);
  g.font = `700 ${big}px ${cond}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const tw = g.measureText("CASE CLOSED").width;
  g.lineWidth = big * 0.07;
  g.strokeRect(-tw / 2 - big * 0.35, -big * 0.72, tw + big * 0.7, big * 1.44);
  g.fillText("CASE CLOSED", 0, big * 0.04);
  return c;
}

export function burnFilm(canvas: HTMLCanvasElement): Film {
  const uPage: THREE.IUniform<THREE.Texture | null> = { value: null };
  const uBurn = { value: 0 };
  const film = shaderFilm(canvas, BURN, { uPage, uBurn });
  let shape = "";
  return {
    resize(w, h, ratio) {
      film.resize(w, h, ratio * 0.8);
      if (shape === `${w}x${h}`) return;
      shape = `${w}x${h}`;
      uPage.value?.dispose();
      uPage.value = new THREE.CanvasTexture(
        page(w, h, Math.min(ratio, 1.5), getComputedStyle(canvas)),
      );
    },
    draw(p, time) {
      uBurn.value = clamp01((p - 0.14) / 0.72);
      film.draw(p, time);
    },
    dispose() {
      uPage.value?.dispose();
      film.dispose();
    },
  };
}
