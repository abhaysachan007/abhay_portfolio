import * as THREE from "three";

// colours here are written straight to the screen, so nothing is colour-managed twice
export const HAZE = new THREE.Color(0.15, 0.11, 0.078);

export type Block = {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  // 1 = every light in the building is on
  lit?: number;
};

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// rows of blocks either side of one long avenue
export function plan(half: number, from: number, to: number, wide: number) {
  const blocks: Block[] = [];
  let seed = 1;
  for (let z = from; z > to; z -= 13) {
    for (const side of [-1, 1]) {
      let x = half;
      while (x < wide) {
        seed++;
        const w = 7 + hash(seed) * 6;
        const tall = hash(seed * 3.1) ** 2.4 * 24;
        blocks.push({
          x: side * (x + w / 2),
          z: z - hash(seed * 1.7) * 2,
          w,
          h: 7 + hash(seed * 2.3) * 6 + tall,
          d: 10,
        });
        x += w + (hash(seed * 5.3) > 0.6 ? 3 : 0.4);
      }
    }
  }
  return blocks;
}

const FOG = `
  vec3 haze(vec3 c, vec3 world) {
    float far = length(world - cameraPosition);
    float f = 1. - exp(-pow(far * uFog, 1.35));
    float low = exp(-max(world.y, 0.) * .05);
    return mix(c, uHaze * (.55 + .75 * low), clamp(f, 0., 1.));
  }`;

const shared = (fog: number) => ({
  uHaze: { value: HAZE },
  uFog: { value: fog },
  uTime: { value: 0 },
});

function buildings(blocks: Block[], fog: number) {
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: shared(fog),
    vertexShader: `
      attribute vec3 aSize; attribute vec2 aSeed;
      varying vec3 vAt; varying vec3 vNorm; varying vec3 vWorld; varying vec2 vSeed; varying vec3 vSize;
      void main() {
        vAt = position * aSize; vNorm = normal; vSeed = aSeed; vSize = aSize;
        vec4 w = instanceMatrix * vec4(position, 1.);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform vec3 uHaze; uniform float uFog; uniform float uTime;
      varying vec3 vAt; varying vec3 vNorm; varying vec3 vWorld; varying vec2 vSeed; varying vec3 vSize;
      ${FOG}
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        float lit = vSeed.y;
        vec3 c;
        if (abs(vNorm.y) > .5) {
          vec2 e = abs(vAt.xz) / (vSize.xz * .5);
          float rim = smoothstep(.9, .94, max(e.x, e.y));
          c = mix(vec3(.03, .028, .027), vec3(.085, .072, .058), rim);
          c += lit * vec3(.42, .25, .08) * (.25 + rim);
        } else {
          bool side = abs(vNorm.x) > .5;
          vec2 q = vec2(side ? vAt.z : vAt.x, vAt.y);
          vec2 cell = vec2(1.15, 1.55);
          vec2 id = floor(q / cell);
          vec2 f = fract(q / cell);
          // far away a window is smaller than a pixel, so it fades to the wall's average
          float px = max(fwidth(q.x) / cell.x, fwidth(q.y) / cell.y);
          float sharp = 1. - smoothstep(.28, .75, px);
          vec2 w = smoothstep(vec2(.2, .18), vec2(.24, .22), f) * smoothstep(vec2(.8, .84), vec2(.76, .8), f);
          float win = w.x * w.y;
          float bar = smoothstep(.04, .02, abs(f.x - .5)) * .7;
          float r = h2(id + vSeed.x * 91. + (side ? 37. : 0.));
          float on = step(mix(.8, .12, lit), r);
          float flick = step(.985, r) * step(.5, fract(uTime * 1.3 + r * 40.)) * .7;
          vec3 warm = mix(vec3(.95, .58, .22), vec3(1., .8, .5), h2(id + 3.1));
          warm = mix(warm, vec3(.62, .72, .8), step(.93, h2(id + 8.7)) * (1. - lit));
          vec3 wall = mix(vec3(.05, .043, .038), vec3(.072, .05, .04), step(.5, vSeed.x));
          wall *= .75 + .25 * h2(floor(q * vec2(2.2, 5.)));
          wall += vec3(.16, .095, .04) * exp(-vAt.y * .38);
          wall += lit * vec3(.36, .2, .06) * (.45 + .4 * vAt.y / vSize.y);
          wall *= side ? .72 : 1.;
          float blind = smoothstep(.35, .4, f.y + h2(id + 5.) * .5);
          vec3 glow = warm * (.62 + .45 * h2(id + 1.7)) * (1. - bar) * mix(.6, 1., blind) * (1. - flick);
          vec3 pane = mix(vec3(.028, .032, .036), glow, on);
          c = mix(mix(wall, warm, .3 * .18 + lit * .25), mix(wall, pane, win), sharp);
        }
        c = haze(c, vWorld);
        c += lit * vec3(.1, .06, .02);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, blocks.length);
  const size = new Float32Array(blocks.length * 3);
  const seed = new Float32Array(blocks.length * 2);
  const m = new THREE.Matrix4();
  blocks.forEach((b, i) => {
    m.makeScale(b.w, b.h, b.d).setPosition(b.x, 0, b.z);
    mesh.setMatrixAt(i, m);
    size.set([b.w, b.h, b.d], i * 3);
    seed.set([hash(i * 7.7 + 2), b.lit ?? 0], i * 2);
  });
  geo.setAttribute("aSize", new THREE.InstancedBufferAttribute(size, 3));
  geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 2));
  mesh.frustumCulled = false;
  return mesh;
}

function rooftops(blocks: Block[], fog: number) {
  const bits: THREE.Matrix4[] = [];
  blocks.forEach((b, i) => {
    if (b.lit) return;
    for (let k = 0; k < 3; k++) {
      const s = i * 11 + k * 3.7;
      const w = 0.7 + hash(s) * 1.9;
      const h = 0.5 + hash(s + 1) * 1.4;
      bits.push(
        new THREE.Matrix4()
          .makeScale(w, h, 0.8 + hash(s + 2) * 1.6)
          .setPosition(
            b.x + (hash(s + 3) - 0.5) * (b.w - w),
            b.h,
            b.z + (hash(s + 4) - 0.5) * (b.d - 2.4),
          ),
      );
    }
    if (hash(i * 3.3) > 0.7)
      bits.push(
        new THREE.Matrix4()
          .makeScale(0.09, 4 + hash(i) * 3, 0.09)
          .setPosition(b.x + b.w * 0.3, b.h, b.z),
      );
  });
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      uniforms: shared(fog),
      vertexShader: `
        varying vec3 vWorld; varying vec3 vNorm;
        void main() {
          vec4 w = instanceMatrix * vec4(position, 1.);
          vWorld = w.xyz; vNorm = normal;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `
        uniform vec3 uHaze; uniform float uFog;
        varying vec3 vWorld; varying vec3 vNorm;
        ${FOG}
        void main() {
          vec3 c = vNorm.y > .5 ? vec3(.07, .06, .052) : vec3(.026, .024, .023);
          gl_FragColor = vec4(haze(c, vWorld), 1.);
        }`,
    }),
    bits.length,
  );
  bits.forEach((m, i) => {
    mesh.setMatrixAt(i, m);
  });
  mesh.frustumCulled = false;
  return mesh;
}

function road(half: number, fog: number) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 800).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { ...shared(fog), uHalf: { value: half } },
      vertexShader: `
        varying vec3 vWorld;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.);
          vWorld = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `
        uniform vec3 uHaze; uniform float uFog; uniform float uHalf;
        varying vec3 vWorld;
        ${FOG}
        float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
        void main() {
          vec3 c = vec3(.035, .031, .029);
          float x = vWorld.x, z = vWorld.z;
          float kerb = smoothstep(uHalf - 1.6, uHalf - 1.4, abs(x));
          c = mix(c, vec3(.06, .052, .045), kerb);
          float dash = step(abs(x), .12) * step(.5, fract(z / 6.));
          c += dash * vec3(.2, .16, .1);
          // shop light smeared down the wet tarmac
          float col = floor(z / 2.6);
          float wet = pow(1. - clamp(abs(abs(x) - uHalf) / uHalf, 0., 1.), 2.);
          c += wet * vec3(.5, .29, .1) * step(.45, h1(col)) * (.25 + .5 * h1(col + 7.));
          gl_FragColor = vec4(haze(c, vWorld), 1.);
        }`,
    }),
  );
  mesh.position.z = -100;
  return mesh;
}

const GLOW = `
  varying vec4 vTint;
  void main() {
    float d = length(gl_PointCoord - .5) * 2.;
    float a = pow(max(0., 1. - d), 2.2) + smoothstep(.22, .1, d) * .8;
    gl_FragColor = vec4(vTint.rgb * a * vTint.a, 1.);
  }`;

// street lamps that stay put and headlights that do not
function lights(half: number, from: number, to: number, cars: number) {
  const at: number[] = [];
  const tint: number[] = [];
  const move: number[] = [];
  for (let z = from; z > to; z -= 13)
    for (const side of [-1, 1]) {
      at.push(side * (half - 1.5), 4.6, z - 5);
      tint.push(1, 0.7, 0.36);
      move.push(0, 2.6);
    }
  for (let i = 0; i < cars; i++) {
    const side = i % 2 ? 1 : -1;
    const z = from + (to - from) * hash(i * 9.1);
    const x = side * (1.8 + hash(i * 4.3) * (half - 5));
    const speed = side * (7 + hash(i * 2.9) * 8);
    for (const dx of [-0.55, 0.55]) {
      at.push(x + dx, 0.75, z);
      if (side < 0) tint.push(1, 0.86, 0.66);
      else tint.push(0.95, 0.14, 0.08);
      move.push(-speed, 1.1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute("aTint", new THREE.Float32BufferAttribute(tint, 3));
  geo.setAttribute("aMove", new THREE.Float32BufferAttribute(move, 2));
  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: 1 },
        uSpan: { value: new THREE.Vector2(to, from) },
      },
      vertexShader: `
        attribute vec3 aTint; attribute vec2 aMove;
        uniform float uTime; uniform float uScale; uniform vec2 uSpan;
        varying vec4 vTint;
        void main() {
          vec3 p = position;
          float len = uSpan.y - uSpan.x;
          if (aMove.x != 0.) p.z = uSpan.x + mod(p.z - uSpan.x + aMove.x * uTime, len);
          vec4 v = viewMatrix * vec4(p, 1.);
          vTint = vec4(aTint, exp(-pow(-v.z * .0085, 1.3)));
          gl_PointSize = clamp(aMove.y * uScale / -v.z, 1., uScale * .3);
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: GLOW,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  points.frustumCulled = false;
  return points;
}

function sky(moon: THREE.Vector3) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(500, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uMoon: { value: moon.clone().normalize() } },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.);
        }`,
      fragmentShader: `
        uniform vec3 uMoon; varying vec3 vDir;
        float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y);
        }
        void main() {
          vec3 d = normalize(vDir);
          float up = max(d.y, 0.);
          vec3 c = mix(vec3(.15, .108, .074), vec3(.022, .024, .03), smoothstep(0., .42, up));
          vec2 q = d.xz / (up + .22) * 2.2;
          float cloud = n2(q) * .55 + n2(q * 2.1 + 4.) * .3 + n2(q * 4.3) * .15;
          float m = distance(d, uMoon);
          c += vec3(.1, .085, .065) * smoothstep(.42, .8, cloud) * smoothstep(0., .2, up) * (.35 + 1.6 * exp(-m * 3.));
          float disc = smoothstep(.092, .088, m);
          float mare = n2(d.xy * 26.) * .6 + n2(d.xy * 60.) * .4;
          c = mix(c, vec3(.93, .86, .7) * (.78 + .3 * mare), disc * (1. - .35 * smoothstep(.5, .8, cloud)));
          c += vec3(.5, .4, .26) * exp(-m * 7.) * .55;
          gl_FragColor = vec4(c, 1.);
        }`,
    }),
  );
}

function rain(count: number) {
  const at = new Float32Array(count * 6);
  const end = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const p = [hash(i) * 40, hash(i * 1.3 + 9) * 30, hash(i * 1.9 + 4) * 40];
    at.set([...p, ...p], i * 6);
    end[i * 2 + 1] = 1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(at, 3));
  geo.setAttribute("aEnd", new THREE.BufferAttribute(end, 1));
  const lines = new THREE.LineSegments(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uFall: { value: 26 } },
      vertexShader: `
        attribute float aEnd; uniform float uTime; uniform float uFall; varying float vA;
        void main() {
          vec3 box = vec3(40., 30., 40.);
          vec3 p = position; p.y -= uTime * uFall;
          p = mod(p - cameraPosition + box * .5, box) - box * .5 + cameraPosition;
          p.y += aEnd * uFall * .028;
          vec4 v = viewMatrix * vec4(p, 1.);
          vA = smoothstep(22., 4., -v.z) * smoothstep(.6, 2., -v.z) * .2;
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `
        varying float vA;
        void main() { gl_FragColor = vec4(vec3(.74, .78, .82) * vA, 1.); }`,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  lines.frustumCulled = false;
  return lines;
}

export function buildCity(opts: {
  blocks: Block[];
  half: number;
  from: number;
  to: number;
  fog: number;
  small: boolean;
  moon: THREE.Vector3;
}) {
  const { blocks, half, from, to, fog, small, moon } = opts;
  const group = new THREE.Group();
  const towers = buildings(blocks, fog);
  const lamps = lights(half, from, to, small ? 24 : 56);
  const drops = rain(small ? 700 : 1800);
  group.add(
    sky(moon),
    road(half, fog),
    towers,
    rooftops(blocks, fog),
    lamps,
    drops,
  );
  return {
    group,
    rain: drops,
    resize(h: number, ratio: number) {
      lamps.material.uniforms.uScale.value = h * ratio;
    },
    update(time: number) {
      towers.material.uniforms.uTime.value = time;
      lamps.material.uniforms.uTime.value = time;
      drops.material.uniforms.uTime.value = time;
    },
  };
}

export function rawRenderer(canvas: HTMLCanvasElement, alpha = false) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  return renderer;
}

export function clearOut(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    mesh.geometry?.dispose();
    for (const m of [mesh.material ?? []].flat()) {
      (m as THREE.MeshBasicMaterial).map?.dispose();
      m.dispose();
    }
  });
  renderer.dispose();
}
