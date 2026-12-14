import * as THREE from "three";
import { buildCity, clearOut, plan, rawRenderer } from "./city";
import type { Film } from "./film";
import { HIT, paintPane } from "./pane";
import { smooth, span } from "./stage";

const HALF = 12;
const PANE_H = 9;
const PANE = new THREE.Vector3(0, 21, -150);
const MUZZLE = new THREE.Vector3(2.4, 26, 62);
const FOV = 40;

// the run in beats, shared with the overlays in SniperShot.tsx
export const BEATS = { scope: 0.24, shot: 0.5, out: 0.86 };

// a painted ball of copper: the light on the bullet comes from this
function copper() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  if (g) {
    const base = g.createLinearGradient(0, 0, 0, 256);
    base.addColorStop(0, "#ffe9c4");
    base.addColorStop(0.2, "#f0b274");
    base.addColorStop(0.42, "#a85f2c");
    base.addColorStop(0.56, "#4a2410");
    base.addColorStop(0.74, "#2a140a");
    base.addColorStop(0.88, "#a4622f");
    base.addColorStop(1, "#5a2f16");
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    g.filter = "blur(9px)";
    g.fillStyle = "rgba(255,250,235,0.95)";
    g.beginPath();
    g.ellipse(104, 52, 62, 13, -0.2, 0, 7);
    g.fill();
    g.fillStyle = "rgba(150,180,205,0.5)";
    g.beginPath();
    g.ellipse(190, 150, 14, 60, 0.3, 0, 7);
    g.fill();
  }
  return new THREE.CanvasTexture(c);
}

// rifling cuts a slow spiral into the jacket, which is what shows the spin
function grooves() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 512, 256);
    g.lineWidth = 15;
    for (let i = -1; i < 7; i++) {
      g.strokeStyle = "rgba(60,28,12,0.85)";
      g.beginPath();
      g.moveTo(i * 85, 256 * 0.86);
      g.lineTo(i * 85 + 46, 256 * 0.4);
      g.stroke();
    }
    g.fillStyle = "rgba(50,24,10,0.9)";
    g.fillRect(0, 256 * (1 - 0.3), 512, 5);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function makeBullet() {
  const line: THREE.Vector2[] = [];
  for (let i = 0; i <= 64; i++) {
    const y = i / 64;
    let r = 0.135;
    if (y < 0.14) r = 0.108 + (0.027 * y) / 0.14;
    else if (y > 0.5) r = 0.135 * Math.sqrt(1 - ((y - 0.5) / 0.5) ** 2.15);
    if (Math.abs(y - 0.3) < 0.012) r -= 0.006;
    line.push(new THREE.Vector2(Math.max(0.0001, r), y - 0.5));
  }
  line.unshift(new THREE.Vector2(0.0001, -0.5));
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(line, 48),
    new THREE.MeshMatcapMaterial({ matcap: copper(), map: grooves() }),
  );
  // the nose leads along +z
  body.geometry.rotateX(Math.PI / 2);
  return body;
}

// air folding round the bullet: a pale cone and a trail that tears apart behind it
function makeWake() {
  const len = 9;
  const geo = new THREE.CylinderGeometry(0.13, 0.34, len, 40, 60, true);
  geo.rotateX(Math.PI / 2).translate(0, 0, -len / 2 + 0.1);
  return new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPower: { value: 1 } },
      vertexShader: `
        varying vec3 vP; varying float vRim;
        void main() {
          vP = position;
          vec4 v = modelViewMatrix * vec4(position, 1.);
          vec3 n = normalize(normalMatrix * normal);
          vRim = 1. - abs(dot(n, normalize(-v.xyz)));
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `
        uniform float uTime; uniform float uPower; varying vec3 vP; varying float vRim;
        float h3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float n3(vec3 x) {
          vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
          return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
        }
        void main() {
          float back = clamp(-vP.z / 9., 0., 1.);
          float n = n3(vec3(normalize(vP.xy + .0001) * 2.2, vP.z * 1.6 + uTime * 5.));
          float rings = pow(.5 + .5 * sin(vP.z * 9. + uTime * 12.), 6.) * smoothstep(.45, 0., back);
          float a = pow(vRim, 1.8) * (.05 + 1.5 * n * n) * smoothstep(1., .1, back) * smoothstep(0., .04, back);
          a += rings * .22 * vRim;
          gl_FragColor = vec4(vec3(.78, .8, .84) * a * .34 * uPower, 1.);
        }`,
    }),
  );
}

// burnt powder hanging where the shot was fired
function makeSmoke() {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uAge: { value: 0 }, uTime: { value: 0 } },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `
        uniform float uAge; uniform float uTime; varying vec2 vUv;
        float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(h2(i), h2(i + vec2(1,0)), f.x), mix(h2(i + vec2(0,1)), h2(i + 1.), f.x), f.y); }
        void main() {
          vec2 q = vUv - .5; float d = length(q) * 2.;
          vec2 u = q * 5.;
          float n = n2(u + n2(u * 2. + uTime * .3) * 1.6) * .6 + n2(u * 2.7 - uTime * .2) * .4;
          float a = smoothstep(1., .1, d + (n - .5) * .9) * (.35 + n);
          vec3 hot = mix(vec3(1., .52, .16) * 1.5, vec3(1., .9, .66) * 2., smoothstep(.4, 0., d));
          vec3 c = mix(hot, vec3(.2, .17, .145), smoothstep(0., .45, uAge));
          gl_FragColor = vec4(c * a * (1. - smoothstep(.5, 1., uAge)), 1.);
        }`,
    }),
  );
}

export function sniperFilm(canvas: HTMLCanvasElement, family: string): Film {
  const small = window.innerWidth < 700;
  const renderer = rawRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 900);

  const blocks = plan(HALF, 90, -190, small ? 70 : 110).filter(
    (b) => Math.abs(b.z - PANE.z) > 16 || Math.abs(b.x) > 26,
  );
  // the line of fire stays clear
  for (const b of blocks)
    if (Math.abs(b.x) < HALF + 9 && b.z < 66 && b.z > 20)
      b.h = Math.min(b.h, 17);
  // the window's own tower closes the street
  blocks.push({ x: 0, z: PANE.z - 8, w: 40, h: 34, d: 14 });

  const city = buildCity({
    blocks,
    half: HALF,
    from: 90,
    to: -138,
    fog: 0.0062,
    small,
    moon: new THREE.Vector3(0.8, 0.3, -0.72),
  });
  scene.add(city.group);

  const picture = document.createElement("canvas");
  let map = new THREE.CanvasTexture(picture);
  const window3d = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map }),
  );
  window3d.position.copy(PANE);
  const frame = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.36, 0.17) }),
  );
  frame.position.copy(PANE).add(new THREE.Vector3(0, 0, -0.2));
  const spill = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          vec2 q = max(abs(vUv - .5) - .25, 0.) / .25;
          gl_FragColor = vec4(vec3(1., .66, .3) * pow(max(0., 1. - length(q)), 2.4) * .34, 1.);
        }`,
    }),
  );
  spill.position.copy(PANE).add(new THREE.Vector3(0, 0, -0.3));
  scene.add(window3d, frame, spill);

  const bullet = makeBullet();
  bullet.scale.setScalar(0.34);
  const shell = new THREE.Group();
  const wake = makeWake();
  wake.scale.setScalar(0.3);
  shell.add(bullet, wake);
  const smoke = makeSmoke();
  scene.add(shell, smoke);

  const hit = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  const square = new THREE.Vector3();
  let aspect = 1;

  return {
    resize(w, h, ratio) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      aspect = w / h;
      camera.aspect = aspect;
      city.resize(h, ratio);
      // painted like the glass that takes over from it, so the cut between them cannot be seen
      paintPane(picture, w, h, ratio, family);
      map.dispose();
      map = new THREE.CanvasTexture(picture);
      map.anisotropy = 8;
      window3d.material.map = map;
      window3d.material.needsUpdate = true;
      window3d.scale.set(PANE_H * aspect, PANE_H, 1);
      frame.scale.set(PANE_H * aspect + 0.5, PANE_H + 0.5, 1);
      spill.scale.set(PANE_H * aspect * 2, PANE_H * 2, 1);
      hit.set(
        PANE.x + (HIT.x - 0.5) * PANE_H * aspect,
        PANE.y + (0.5 - HIT.y) * PANE_H,
        PANE.z,
      );
      dir.copy(hit).sub(MUZZLE).normalize();
      right.crossVectors(dir, up).normalize();
    },
    draw(p, time) {
      city.update(time);
      const fired = p >= BEATS.shot;
      city.rain.visible = true;
      shell.visible = fired;
      smoke.visible = fired;
      camera.up.set(0, 1, 0);
      camera.near = 0.05;

      if (p < BEATS.scope) {
        // the rooftop: skyline and moon behind the man with the rifle
        const k = smooth(p / BEATS.scope);
        camera.fov = 38 - k * 5;
        eye.set(-13 + k * 3, 27.5, 58 - k * 2);
        look.set(eye.x + 70, 33.5 - k * 1.5, eye.z - 68);
      } else if (!fired) {
        // through the scope: the sway dies as the breath is held
        const k = span(p, BEATS.scope, BEATS.shot);
        const far = MUZZLE.distanceTo(PANE);
        const need = Math.max(
          (PANE_H * aspect) / (Math.min(aspect, 1) * 0.6),
          PANE_H / 0.6,
        );
        const close = (Math.atan(need / 2 / far) * 360) / Math.PI;
        camera.fov = close * (2.7 - 1.7 * smooth(span(k, 0.06, 0.62)));
        const sway = (1 - smooth(span(k, 0.35, 0.85))) * 2.6 + 0.12;
        eye.copy(MUZZLE);
        look
          .copy(hit)
          .lerp(PANE, 1 - smooth(span(k, 0.45, 0.85)))
          .add(
            at.set(
              Math.sin(time * 0.9) * sway,
              Math.sin(time * 1.35 + 1) * sway * 0.6,
              0,
            ),
          );
        camera.near = 1;
      } else {
        const t = span(p, BEATS.shot, 1);
        const gone =
          0.016 +
          0.02 * smooth(span(t, 0, 0.3)) +
          0.964 * smooth(span(t, 0.2, 0.97));
        at.copy(MUZZLE).lerp(hit, gone);
        shell.position.copy(at);
        shell.lookAt(look.copy(at).add(dir));
        bullet.rotation.z = time * 9 + t * 60;
        wake.material.uniforms.uTime.value = time;
        wake.material.uniforms.uPower.value = 1 - span(t, 0.86, 0.96);

        const age = span(t, 0, 0.36);
        smoke.position.copy(MUZZLE).addScaledVector(dir, 0.5 + age);
        smoke.scale.setScalar(2.4 + age * 4);
        smoke.material.uniforms.uAge.value = age;
        smoke.material.uniforms.uTime.value = time;

        // side-on at first, then the camera swings in behind and rides along
        const turn = 1.42 - 1.3 * smooth(span(t, 0.08, 0.44));
        const gap = 1.55 + 0.5 * smooth(span(t, 0.2, 0.5));
        const rush = smooth(span(t, 0.25, 0.45)) * (1 - span(t, 0.7, 0.9));
        eye
          .copy(at)
          .addScaledVector(dir, -Math.cos(turn) * gap)
          .addScaledVector(right, Math.sin(turn) * gap)
          .addScaledVector(up, 0.16 + 0.2 * smooth(span(t, 0.1, 0.5)));
        look
          .copy(at)
          .addScaledVector(dir, 0.06 + 9 * smooth(span(t, 0.3, 0.6)) ** 2);
        const shake = rush * 0.012;
        eye.x += Math.sin(time * 41) * shake;
        eye.y += Math.sin(time * 53) * shake;

        // the camera stops square to the glass and lets the bullet go on alone
        const settle = smooth(span(t, 0.66, 1));
        square
          .copy(PANE)
          .add(
            smoke.up.set(0, 0, PANE_H / 2 / Math.tan((FOV * Math.PI) / 360)),
          );
        const ride = settle * settle;
        eye.lerp(square, ride);
        look.lerp(smoke.up.set(square.x, square.y, PANE.z), settle);
        camera.fov = FOV + rush * 20;
        // no rain on the last frames: the glass that takes over has none
        city.rain.visible = t < 0.9;
        smoke.up.set(0, 1, 0);
        smoke.quaternion.copy(camera.quaternion);
      }
      camera.position.copy(eye);
      camera.lookAt(look);
      camera.updateProjectionMatrix();
      if (fired) smoke.quaternion.copy(camera.quaternion);
      renderer.render(scene, camera);
    },
    dispose: () => clearOut(renderer, scene),
  };
}
