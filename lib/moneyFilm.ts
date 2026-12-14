import * as THREE from "three";
import { clearOut, rawRenderer } from "./city";
import type { Film } from "./film";
import { smooth, span } from "./stage";

// the firm's own paper money, so no real note is copied
function note(serif: string, cond: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 232;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#d9cfa9";
    g.fillRect(0, 0, 512, 232);
    g.strokeStyle = "#4e5c3c";
    g.lineWidth = 7;
    g.strokeRect(13, 13, 486, 206);
    g.lineWidth = 2;
    g.strokeRect(24, 24, 464, 184);
    g.strokeStyle = "rgba(78,92,60,0.28)";
    g.lineWidth = 1;
    for (let i = 0; i < 30; i++) {
      g.beginPath();
      g.ellipse(256, 116, 92, 72 - i * 0.6, (i / 30) * Math.PI, 0, 7);
      g.stroke();
    }
    g.fillStyle = "#3b4a2c";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `900 84px ${serif}`;
    g.fillText("S", 256, 122);
    g.font = `700 40px ${cond}`;
    for (const x of [66, 446])
      for (const y of [56, 178]) g.fillText("100", x, y);
    g.font = `600 17px ${cond}`;
    g.fillText("S A C H A N  &  C O .", 256, 44);
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

// where the notes land: evenly spread points inside the letters
function letters(word: string, serif: string, want: number) {
  const at: number[][] = [];
  const c = document.createElement("canvas");
  c.width = 1000;
  c.height = 300;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return { at, step: 0.02 };
  g.font = `900 260px ${serif}`;
  const size = Math.min(260, (960 * 260) / g.measureText(word).width);
  g.font = `900 ${size}px ${serif}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(word, 500, 150);
  const px = g.getImageData(0, 0, 1000, 300).data;
  let ink = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] > 128) ink++;
  const step = Math.max(2, Math.sqrt(ink / want));
  let row = 0;
  for (let y = step / 2; y < 300; y += step, row++)
    for (let x = (row % 2 ? 0.75 : 0.25) * step; x < 1000; x += step)
      if (px[(Math.floor(y) * 1000 + Math.floor(x)) * 4 + 3] > 128)
        at.push([(x - 500) / 1000, (150 - y) / 1000]);
  return { at, step: step / 1000 };
}

export function moneyFilm(canvas: HTMLCanvasElement, word: string): Film {
  const css = getComputedStyle(canvas);
  const cond = css.getPropertyValue("--f-cond") || "sans-serif";
  const small = window.innerWidth < 700;
  const renderer = rawRenderer(canvas, true);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  const spots = letters(word, css.fontFamily, small ? 1100 : 2600);
  // some notes never land: they keep drifting round the word
  const total = spots.at.length + (small ? 90 : 220);

  const geo = new THREE.InstancedBufferGeometry();
  const sheet = new THREE.PlaneGeometry(1, 0.453, 8, 2);
  geo.index = sheet.index;
  geo.attributes.position = sheet.attributes.position;
  geo.attributes.uv = sheet.attributes.uv;
  geo.instanceCount = total;
  const home = new Float32Array(total * 3);
  const rnd = Float32Array.from({ length: total * 4 }, Math.random);
  spots.at.forEach(([x, y], i) => {
    home.set([x, y, 1], i * 3);
  });
  geo.setAttribute("aHome", new THREE.InstancedBufferAttribute(home, 3));
  geo.setAttribute("aRnd", new THREE.InstancedBufferAttribute(rnd, 4));

  const map = note(css.fontFamily, cond);
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: map },
      uTime: { value: 0 },
      uIn: { value: 0 },
      uSnap: { value: 0 },
      uWide: { value: 10 },
      uNote: { value: 0.5 },
    },
    vertexShader: `
      attribute vec3 aHome; attribute vec4 aRnd;
      uniform float uTime; uniform float uIn; uniform float uSnap; uniform float uWide; uniform float uNote;
      varying vec2 vUv; varying vec3 vN; varying float vSet; varying float vFar;
      mat3 rot(vec3 a) {
        vec3 s = sin(a), c = cos(a);
        return mat3(c.y*c.z, c.y*s.z, -s.y, s.x*s.y*c.z - c.x*s.z, s.x*s.y*s.z + c.x*c.z, s.x*c.y, c.x*s.y*c.z + s.x*s.z, c.x*s.y*s.z - s.x*c.z, c.x*c.y);
      }
      void main() {
        vUv = uv;
        // the word fills from left to right, each note in its own moment
        float due = (aHome.x + .5) * .5 + aRnd.x * .3;
        float s = aHome.z * smoothstep(due, due + .2, uSnap);
        vSet = s;
        float up = fract(aRnd.y + uTime * (.035 + aRnd.z * .03));
        float r = (1.2 + up * 6.5) * (.55 + aRnd.w * .75);
        float spin = aRnd.x * 6.283 + uTime * (1.7 - up * .9) + up * 5.;
        vec3 storm = vec3(cos(spin) * r * 1.35 + sin(uTime * .5 + up * 4.) * .8, (up - .5) * 17., sin(spin) * r);
        storm = mix(vec3(storm.x * 1.6, -16. - aRnd.w * 10., storm.z), storm, smoothstep(aRnd.z * .55, aRnd.z * .55 + .45, uIn));
        // loose notes clear the middle once the word is there to be read
        storm.z -= (1. - aHome.z) * smoothstep(.5, 1., uSnap) * 9.;
        vec3 c = mix(storm, vec3(aHome.xy * uWide, (aRnd.w - .5) * .3), s);
        c.z += sin(s * 3.1416) * 2.6;
        vec3 tumble = mod(vec3(uTime * (1. + aRnd.x * 2.4), uTime * (.7 + aRnd.y * 2.), aRnd.z * 6.283), 6.283);
        mat3 m = rot(mix(tumble, vec3(aRnd.x - .5, aRnd.y - .5, (aRnd.z - .5) * 3.) * vec3(.3, .4, .5), s));
        vec3 q = position;
        float bend = mix(.34, .06, s) * sin(uTime * 5. + aRnd.w * 20.);
        q.z += (q.x * q.x * 4. - .3) * bend;
        vN = normalize(m * vec3(-8. * q.x * bend, 0., 1.));
        vec4 v = viewMatrix * vec4(c + m * q * mix(.62, uNote, s), 1.);
        vFar = -v.z;
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `
      uniform sampler2D uMap; varying vec2 vUv; varying vec3 vN; varying float vSet; varying float vFar;
      void main() {
        vec3 c = texture2D(uMap, vUv).rgb;
        float l = abs(dot(normalize(vN), normalize(vec3(-.35, .6, .75))));
        c *= mix(.16 + .95 * l, .5 + .62 * l, vSet) * vec3(1.06, .95, .73);
        c *= mix((.4 + .6 * smoothstep(31., 9., vFar)), 1., vSet);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const notes = new THREE.Mesh(geo, mat);
  notes.frustumCulled = false;
  scene.add(notes);

  return {
    resize(w, h, ratio) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const seen = 2 * 17 * Math.tan((45 * Math.PI) / 360);
      const wide = Math.min(seen * camera.aspect * 0.88, seen * 1.45);
      mat.uniforms.uWide.value = wide;
      mat.uniforms.uNote.value = wide * spots.step * 1.75;
    },
    draw(p, time) {
      mat.uniforms.uTime.value = time;
      mat.uniforms.uIn.value = span(p, 0, 0.26);
      mat.uniforms.uSnap.value = span(p, 0.36, 0.84);
      const wild = 1 - smooth(span(p, 0.4, 0.85));
      camera.position.set(
        Math.sin(time * 0.25) * 2.4 * wild + Math.sin(time * 0.4) * 0.3,
        wild * -2.4,
        17 - wild * 2.5,
      );
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    },
    dispose() {
      map.dispose();
      clearOut(renderer, scene);
    },
  };
}
