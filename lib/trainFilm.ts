import * as THREE from "three";
import { clearOut, rawRenderer } from "./city";
import type { Film } from "./film";
import { smooth, span } from "./stage";

const CAR = 17;
const PITCH = CAR + 0.7;
const TALL = 3.5;
const DECK = 1.05;
// where the first coach starts behind the nose of the engine
const FIRST = 15.2;

const seed = (n: number) => {
  const x = Math.sin(n * 91.7) * 43758.5;
  return x - Math.floor(x);
};

function paint(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (g) draw(g);
  return new THREE.CanvasTexture(c);
}

// one side of a coach: deep red, gold lined, every window lit
function coach(labels: string[], serif: string, cond: string) {
  const W = 2048;
  const H = 422;
  const map = paint(W, H, (g) => {
    const body = g.createLinearGradient(0, 0, 0, H);
    body.addColorStop(0, "#1a0f0c");
    body.addColorStop(0.1, "#3c1712");
    body.addColorStop(0.5, "#4a1a14");
    body.addColorStop(1, "#1d0b09");
    g.fillStyle = body;
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#b08a4a";
    for (const y of [34, 40, 296, 302, 396]) g.fillRect(0, y, W, 2.5);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `600 30px ${cond}`;
    g.fillStyle = "#d9b673";
    g.fillText("S A C H A N   &   C O .", W / 2, 350);
    const step = (W - 120) / labels.length;
    labels.forEach((label, i) => {
      const x = 60 + i * step + step * 0.07;
      const w = step * 0.86;
      const y = 66;
      const h = 206;
      g.fillStyle = "#130908";
      g.beginPath();
      g.roundRect(x - 9, y - 9, w + 18, h + 18, 22);
      g.fill();
      const glow = g.createLinearGradient(0, y, 0, y + h);
      glow.addColorStop(0, "#ffd890");
      glow.addColorStop(0.55, "#f2ae55");
      glow.addColorStop(1, "#a8642a");
      g.save();
      g.fillStyle = glow;
      g.beginPath();
      g.roundRect(x, y, w, h, 15);
      g.fill();
      g.clip();
      g.fillStyle = "rgba(70,24,12,0.85)";
      for (const side of [x - 4, x + w - 24]) g.fillRect(side, y, 28, h);
      if (label) {
        g.fillStyle = "#2a100a";
        g.font = `900 ${w * 0.34}px ${serif}`;
        g.fillText(label, x + w / 2, y + h * 0.52);
      } else {
        // passengers in flat caps
        for (let k = 0; k < 2; k++) {
          if (seed(i * 3 + k + 5) < 0.35) continue;
          const px = x + w * (0.3 + k * 0.38);
          g.fillStyle = "#24100a";
          g.beginPath();
          g.ellipse(px, y + h + 12, w * 0.15, 76, 0, 0, 7);
          g.fill();
          g.beginPath();
          g.arc(px, y + h - 84, 25, 0, 7);
          g.fill();
          g.beginPath();
          g.ellipse(px + 4, y + h - 104, 34, 13, -0.08, 0, 7);
          g.fill();
        }
      }
      g.restore();
      g.fillStyle = "rgba(255,244,214,0.35)";
      g.fillRect(x + 8, y + 4, w - 16, 3);
    });
  });
  map.anisotropy = 8;
  return map;
}

const steelCap = () =>
  paint(128, 128, (g) => {
    const l = g.createLinearGradient(0, 0, 0, 128);
    l.addColorStop(0, "#8c7a5e");
    l.addColorStop(0.16, "#3b342b");
    l.addColorStop(0.45, "#12100e");
    l.addColorStop(0.75, "#090808");
    l.addColorStop(1, "#33261a");
    g.fillStyle = l;
    g.fillRect(0, 0, 128, 128);
  });

const puff = () =>
  paint(128, 128, (g) => {
    for (let i = 0; i < 46; i++) {
      const a = seed(i) * 6.28;
      const r = seed(i + 50) * 34;
      const s = 10 + seed(i + 99) * 20;
      const x = 64 + Math.cos(a) * r;
      const y = 64 + Math.sin(a) * r;
      const d = g.createRadialGradient(x, y, 0, x, y, s);
      d.addColorStop(0, "rgba(255,255,255,0.1)");
      d.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = d;
      g.fillRect(0, 0, 128, 128);
    }
  });

const halo = () =>
  paint(256, 256, (g) => {
    const d = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    d.addColorStop(0, "rgba(255,250,232,1)");
    d.addColorStop(0.08, "rgba(255,232,180,0.9)");
    d.addColorStop(0.25, "rgba(255,190,100,0.26)");
    d.addColorStop(1, "rgba(255,170,80,0)");
    g.fillStyle = d;
    g.fillRect(0, 0, 256, 256);
  });

const flat = (r: number, g: number, b: number) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });

export function trainFilm(canvas: HTMLCanvasElement, years: string[]): Film {
  const css = getComputedStyle(canvas);
  const cond = css.getPropertyValue("--f-cond") || "sans-serif";
  const renderer = rawRenderer(canvas, true);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(new THREE.Color(0.05, 0.042, 0.036), 16, 120);
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 300);

  const cap = steelCap();
  const steel = new THREE.MeshMatcapMaterial({ matcap: cap });
  const brass = flat(0.62, 0.45, 0.2);
  const ink = flat(0.04, 0.032, 0.028);
  const red = flat(0.34, 0.07, 0.05);
  const embers = flat(1, 0.56, 0.18);

  // the nose of the engine is at x = 0 and the train trails away along +x
  const train = new THREE.Group();
  const wheels: THREE.Group[] = [];
  const add = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z = 0,
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    train.add(m);
    return m;
  };
  const box = (w: number, h: number, d: number) =>
    new THREE.BoxGeometry(w, h, d);
  const tube = (r: number, len: number) =>
    new THREE.CylinderGeometry(r, r, len, 40).rotateZ(Math.PI / 2);
  const wheel = (x: number, r: number) => {
    const w = new THREE.Group();
    w.add(
      new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, r * 0.1, 10, 36), steel),
    );
    for (let i = 0; i < 6; i++) {
      const spoke = new THREE.Mesh(box(r * 1.7, r * 0.08, 0.06), red);
      spoke.rotation.z = (i / 6) * Math.PI;
      w.add(spoke);
    }
    w.position.set(x, r, 1.16);
    w.userData.r = r;
    train.add(w);
    wheels.push(w);
  };
  add(tube(1.08, 7.6), steel, 4.2, 2.45);
  add(tube(1.14, 1.2), ink, 0.9, 2.45);
  add(tube(0.92, 0.14), steel, 0.26, 2.45);
  for (const x of [2.6, 4.3, 6, 7.6]) add(tube(1.1, 0.07), brass, x, 2.45);
  add(new THREE.CylinderGeometry(0.42, 0.3, 1, 24), steel, 1.1, 3.95);
  add(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24), brass, 1.1, 4.45);
  add(new THREE.SphereGeometry(0.42, 24, 16), brass, 4.2, 3.5);
  add(box(2.5, 2.7, 2.5), ink, 9.2, 2.75);
  add(box(2.9, 0.14, 2.8), steel, 9.2, 4.15);
  add(new THREE.PlaneGeometry(1, 0.85), embers, 9.3, 3.2, 1.27);
  add(box(10.6, 0.22, 2.5), steel, 5.4, 1.28);
  add(box(0.25, 0.5, 2.8), red, 0.05, 1.2);
  for (const z of [-0.85, 0.85]) add(tube(0.24, 0.4), steel, -0.25, 1.2, z);
  for (const x of [3.5, 5.6, 7.7]) wheel(x, 0.92);
  for (const x of [1.3, 2.1]) wheel(x, 0.45);
  const rod = add(box(4.6, 0.13, 0.1), brass, 5.6, 0.9, 1.34);
  add(box(3.6, 1.9, 2.4), ink, 12.7, 2.2);
  for (const x of [11.7, 13.7]) wheel(x, 0.6);

  const plain = coach(["", "", "", "", "", ""], css.fontFamily, cond);
  const marked = coach(years, css.fontFamily, cond);
  const roof = new THREE.CylinderGeometry(1.5, 1.5, CAR + 0.2, 32)
    .rotateZ(Math.PI / 2)
    .scale(1, 0.36, 0.92);
  for (let i = 0; i < 3; i++) {
    const x = FIRST + i * PITCH + CAR / 2;
    add(
      new THREE.PlaneGeometry(CAR, TALL),
      new THREE.MeshBasicMaterial({ map: i === 1 ? marked : plain }),
      x,
      DECK + TALL / 2,
      1.3,
    );
    add(box(CAR, TALL, 2.5), ink, x, DECK + TALL / 2);
    add(roof, steel, x, DECK + TALL);
    add(box(CAR, 0.3, 2.2), steel, x, DECK - 0.1);
    for (const dx of [-6.6, -5, 5, 6.6]) wheel(x + dx, 0.5);
  }
  scene.add(train);

  // the platform in front of the rails, wet enough to hold the window light
  const uX = { value: 0 };
  const uEye = { value: new THREE.Vector3() };
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 60).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { uX, uEye },
      vertexShader:
        "varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `
        varying vec3 vW; uniform float uX; uniform vec3 uEye;
        float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(h2(i), h2(i + vec2(1,0)), f.x), mix(h2(i + vec2(0,1)), h2(i + 1.), f.x), f.y); }
        void main() {
          vec2 slab = vW.xz / vec2(1.8, 1.1);
          vec2 tile = fract(slab);
          float seam = step(.02, tile.x) * step(.03, tile.y);
          float stone = .05 + .025 * h2(floor(slab));
          vec3 c = vec3(stone, stone * .9, stone * .8) * (.5 + .5 * seam);
          c = mix(c, vec3(.5, .42, .28), smoothstep(.22, .18, abs(vW.z - 2.75)) * .6);
          // the lit coaches laid down on the stone
          vec3 ray = vW - uEye;
          float k = (1.3 - vW.z) / ray.z;
          float along = vW.x + ray.x * k - uX - ${FIRST.toFixed(1)} + (n2(vW.xz * vec2(5., 2.)) - .5) * .5;
          float up = -ray.y * k;
          float coach = step(0., along) * step(along, ${(3 * PITCH).toFixed(1)});
          float f = fract(fract(along / ${PITCH.toFixed(1)}) * 5.);
          float win = smoothstep(.04, .14, f) * smoothstep(.96, .86, f);
          float high = smoothstep(1., 1.6, up) * smoothstep(4.2, 3., up);
          float wet = .35 + .65 * n2(vW.xz * 1.3);
          c += vec3(1., .62, .24) * win * coach * (high * .34 + .05) * wet * exp(-abs(vW.z - 2.6) * .1);
          c = mix(c, vec3(.05, .042, .036), smoothstep(16., 100., distance(vW, uEye)));
          gl_FragColor = vec4(c, 1.);
        }`,
    }),
  );
  ground.position.set(0, 0.62, 32.5);
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 5).rotateX(-Math.PI / 2),
    flat(0.02, 0.018, 0.016),
  );
  bed.position.y = -0.02;
  scene.add(ground, bed);

  const round = halo();
  const glow = (size: number, opacity: number) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: round,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity,
        fog: false,
      }),
    );
    s.scale.setScalar(size);
    scene.add(s);
    return s;
  };
  const head = glow(9, 1);
  for (let i = 0; i < 9; i++) {
    const x = -24 + i * 13;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.09, 5.6, 10),
      ink,
    );
    post.position.set(x, 2.8, -3.2);
    scene.add(post);
    glow(3.4, 0.75).position.set(x, 5.7, -3.2);
  }

  const cloud = puff();
  const steam = Array.from({ length: 70 }, (_, i) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cloud,
        transparent: true,
        depthWrite: false,
        fog: false,
        rotation: seed(i) * 6,
        color: new THREE.Color(0.62, 0.53, 0.43),
      }),
    );
    scene.add(s);
    return s;
  });

  const eye = uEye.value;
  const look = new THREE.Vector3();
  const mid = FIRST + PITCH + CAR / 2;
  let narrow = false;

  return {
    resize(w, h, ratio) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      narrow = w / h < 1;
      camera.updateProjectionMatrix();
    },
    draw(p, time) {
      const run = span(p, 0, 0.82);
      // all speed at first, then the brakes
      const left = (1 - run) ** 2.6;
      // a phone cannot hold the whole coach, so it rolls past a window at a time
      const roll = narrow ? 6.2 - smooth(span(p, 0.5, 0.97)) * 12.4 : 0;
      const x = left * 170 - mid + roll;
      train.position.x = x;
      for (const w of wheels) w.rotation.z = x / w.userData.r;
      const turn = x / 0.92;
      rod.position.x = 5.6 + Math.cos(turn) * 0.45;
      rod.position.y = 0.92 + Math.sin(turn) * 0.45;
      embers.color.setRGB(1, 0.5 + 0.1 * Math.sin(time * 13), 0.16);

      // looking up the line for the light, then square on as it draws level
      const face = smooth(span(p, 0.2, 0.62));
      const back = narrow ? 13.5 : Math.max(13.5, 23.5 / camera.aspect);
      eye.set(-4 * (1 - face), 2.35 + face * 0.5, 6.2 + (back - 6.2) * face);
      look.set(
        24 * (1 - face),
        2.6 + face * (narrow ? 1.7 : 2.2),
        -2 * (1 - face),
      );
      const rumble =
        Math.exp(-Math.abs(x + 4) / 14) * (1 - run) * 0.14 + left * 0.01;
      eye.y += Math.sin(time * 47) * rumble;
      look.y += Math.sin(time * 39 + 1) * rumble;
      camera.position.copy(eye);
      camera.lookAt(look);
      uX.value = x;

      head.position.set(x - 0.5, 3.75, 0);
      // it has gone past the camera by then
      head.material.opacity = span(x, -1, 9);
      head.scale.setScalar(7 + 13 * Math.exp(-Math.abs(x - 8) / 22));

      steam.forEach((s, i) => {
        const brake = i % 3 === 0;
        const life = (time * (brake ? 0.22 : 0.3) + seed(i + 7)) % 1;
        if (brake) {
          // brakes let go along the whole train as it stands
          s.position.set(
            x + 2 + seed(i + 3) * 62,
            0.5 + life * 1.5,
            1.9 + life * 2.2,
          );
          s.scale.setScalar(1.4 + life * 4.4);
          s.material.opacity =
            (1 - life) * life * 1.9 * smooth(span(p, 0.5, 0.78));
        } else {
          s.position.set(
            x + 1.1 + life * (4 + left * 60),
            4.6 + life * 4.6,
            Math.sin(i * 9) * life * 1.6,
          );
          s.scale.setScalar(1.2 + life * 7);
          s.material.opacity = (1 - life) * Math.min(1, life * 8) * 0.8;
        }
      });
      renderer.render(scene, camera);
    },
    dispose() {
      for (const t of [round, cloud, plain, marked, cap]) t.dispose();
      clearOut(renderer, scene);
    },
  };
}
