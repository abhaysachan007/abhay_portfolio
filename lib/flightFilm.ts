import * as THREE from "three";
import { buildCity, clearOut, plan, rawRenderer } from "./city";
import type { Film } from "./film";
import { clamp01, smooth, span } from "./stage";

const HALF = 9;
const GAP = 34;
const FIRST = 18;

function sign(num: string, name: string, family: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 384;
  const g = c.getContext("2d");
  if (g) {
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "rgba(255,170,70,0.9)";
    g.shadowBlur = 34;
    g.fillStyle = "#e9b162";
    g.font = `600 56px ${getComputedStyle(document.documentElement).getPropertyValue("--font-oswald") || "sans-serif"}`;
    g.fillText(num.toUpperCase(), 512, 92);
    g.fillStyle = "#fff1d4";
    g.font = `900 150px ${family}`;
    const size = Math.min(150, (940 * 150) / g.measureText(name).width);
    g.font = `900 ${size}px ${family}`;
    g.fillText(name, 512, 220);
    g.fillText(name, 512, 220);
  }
  const map = new THREE.CanvasTexture(c);
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 4.5),
    new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  return mesh;
}

export function flightFilm(
  canvas: HTMLCanvasElement,
  names: string[],
  family: string,
): Film {
  const small = window.innerWidth < 700;
  const renderer = rawRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.3, 700);
  const last = FIRST - GAP * (names.length - 1);

  const homes = names.map((_, i) => ({
    x: (i % 2 ? 1 : -1) * (HALF + 5),
    z: FIRST - i * GAP,
    h: 13 + ((i * 5) % 7),
  }));
  const blocks = plan(HALF, 78, last - 150, small ? 60 : 95).filter(
    (b) =>
      !homes.some(
        (t) => Math.abs(b.z - t.z) < 12 && Math.abs(b.x - t.x) < b.w / 2 + 6.5,
      ),
  );
  // nothing on the kerb may stand in front of a sign
  for (const b of blocks)
    if (Math.abs(b.x) < HALF + 8) b.h = Math.min(b.h, 12.5);
  for (const t of homes)
    blocks.push({ x: t.x, z: t.z, w: 9, h: t.h, d: 9, lit: 1 });

  const city = buildCity({
    blocks,
    half: HALF,
    from: 90,
    to: last - 150,
    fog: 0.0092,
    small,
    moon: new THREE.Vector3(0.42, 0.36, -1),
  });
  scene.add(city.group);

  const signs = homes.map((t, i) => {
    const s = sign(`Case 0${i + 1}`, names[i], family);
    s.position.set(t.x, t.h + 2.9, t.z + 2);
    s.rotation.y = t.x < 0 ? 0.26 : -0.26;
    scene.add(s);
    return s;
  });

  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  const aim = new THREE.Vector3();
  let narrow = 0;

  return {
    resize(w, h, ratio) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      narrow = clamp01((1.5 - w / h) / 0.9);
      camera.fov = 50 + narrow * 14;
      camera.updateProjectionMatrix();
      city.resize(h, ratio);
    },
    draw(p, time) {
      city.update(time);
      const t = p * 0.88 + smooth(p) * 0.12;
      const z = 74 + (last + 20 - 74) * t;
      const rise = smooth(span(p, 0.88, 1));
      const dive = 1 - smooth(span(p, 0, 0.14));
      eye.set(
        Math.sin(t * 9) * 2.6,
        17.5 + Math.sin(t * 13 + 1) * 1.6 + dive * 26 + rise * 30,
        z,
      );

      // the camera turns its head to each lit building as it passes
      look.set(eye.x * 0.4, 13 - dive * 8 - rise * 4, z - 40);
      let weight = 0;
      aim.set(0, 0, 0);
      for (const s of signs) {
        const ahead = z - s.position.z;
        const k = Math.max(0, 1 - Math.abs(ahead - 19 - narrow * 9) / 17);
        aim.addScaledVector(s.position, k);
        weight += k;
      }
      if (weight > 0) {
        aim.divideScalar(weight);
        look.lerp(
          aim,
          smooth(clamp01(weight * (1 + narrow * 1.6))) *
            (0.3 + narrow * 0.7) *
            (1 - rise),
        );
      }
      signs.forEach((s) => {
        const ahead = z - s.position.z;
        (s.material as THREE.MeshBasicMaterial).opacity =
          smooth(clamp01((ahead - 3) / 7)) * smooth(clamp01((95 - ahead) / 50));
      });
      camera.position.copy(eye);
      camera.up.set(Math.cos(t * 9) * 0.1, 1, 0);
      camera.lookAt(look);
      renderer.render(scene, camera);
    },
    dispose: () => clearOut(renderer, scene),
  };
}
