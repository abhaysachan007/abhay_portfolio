import * as THREE from "three";

type Vec2 = [number, number];
type Vec3 = [number, number, number];

export type Mood = {
  density: number;
  tint: Vec3;
  // beam origin in viewport uv (0..1, y up); may sit off-screen
  origin: Vec2;
  // beam direction in degrees, 0 = right, -90 = straight down
  angle: number;
  spread: number;
  beam: Vec3;
  intensity: number;
  dust: number;
  exposure: number;
  flicker: number;
};

// Indexed by sceneState.chapter():
// 0 hero start · 1 hero end · 2 the job · 3–4 operations · 5 headlines · 6–7 approach · 8 the offer
export const MOODS: Mood[] = [
  {
    density: 0.55,
    tint: [0.3, 0.42, 0.44],
    origin: [0.96, 1.14],
    angle: -122,
    spread: 0.3,
    beam: [0.78, 0.9, 0.92],
    intensity: 0.95,
    dust: 0.85,
    exposure: 1,
    flicker: 0,
  },
  {
    density: 0.85,
    tint: [0.32, 0.4, 0.42],
    origin: [0.78, 1.16],
    angle: -104,
    spread: 0.26,
    beam: [0.86, 0.88, 0.84],
    intensity: 0.85,
    dust: 0.7,
    exposure: 0.92,
    flicker: 0,
  },
  {
    density: 0.62,
    tint: [0.48, 0.34, 0.2],
    origin: [0.32, 0.86],
    angle: -84,
    spread: 0.42,
    beam: [1, 0.64, 0.26],
    intensity: 1,
    dust: 0.9,
    exposure: 0.95,
    flicker: 0,
  },
  {
    density: 0.58,
    tint: [0.22, 0.3, 0.46],
    origin: [-0.08, 1.04],
    angle: -32,
    spread: 0.24,
    beam: [0.66, 0.8, 1],
    intensity: 0.8,
    dust: 0.6,
    exposure: 0.9,
    flicker: 0,
  },
  {
    density: 0.6,
    tint: [0.24, 0.3, 0.44],
    origin: [0.18, 1.14],
    angle: -66,
    spread: 0.26,
    beam: [0.7, 0.8, 0.98],
    intensity: 0.75,
    dust: 0.6,
    exposure: 0.88,
    flicker: 0,
  },
  {
    density: 0.6,
    tint: [0.38, 0.35, 0.3],
    origin: [0.5, 1.16],
    angle: -90,
    spread: 0.2,
    beam: [0.95, 0.86, 0.68],
    intensity: 0.95,
    dust: 0.75,
    exposure: 0.95,
    flicker: 1,
  },
  {
    density: 0.48,
    tint: [0.3, 0.3, 0.3],
    origin: [0.88, 1.12],
    angle: -112,
    spread: 0.24,
    beam: [0.88, 0.8, 0.66],
    intensity: 0.5,
    dust: 0.45,
    exposure: 0.75,
    flicker: 0,
  },
  {
    density: 0.5,
    tint: [0.36, 0.3, 0.24],
    origin: [0.7, 1.14],
    angle: -100,
    spread: 0.26,
    beam: [0.95, 0.74, 0.46],
    intensity: 0.48,
    dust: 0.45,
    exposure: 0.72,
    flicker: 0,
  },
  {
    density: 0.7,
    tint: [0.56, 0.38, 0.18],
    origin: [0.12, 1.12],
    angle: -62,
    spread: 0.36,
    beam: [1, 0.66, 0.28],
    intensity: 1.05,
    dust: 1,
    exposure: 1.05,
    flicker: 0,
  },
];

const BEAM_GLSL = /* glsl */ `
  uniform float uAspect;
  uniform vec2 uBeamO;
  uniform vec2 uBeamD;
  uniform float uBeamW;
  // x: cone mask with falloff, y: axis core
  vec2 beam(vec2 p) {
    vec2 o = (uBeamO - 0.5) * vec2(uAspect, 1.0);
    vec2 v = p - o;
    float t = dot(v, uBeamD);
    float perp = length(v - uBeamD * t);
    float w = 0.025 + max(t, 0.0) * uBeamW;
    float cone = smoothstep(w, w * 0.2, perp) * smoothstep(0.0, 0.12, t);
    float atten = 1.0 / (1.0 + t * t * 0.9);
    float core = smoothstep(w * 0.3, 0.0, perp) * cone;
    return vec2(cone, core) * atten;
  }
`;

const quadVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const smokeFragment = /* glsl */ `
  ${BEAM_GLSL}
  uniform float uTime;
  uniform float uDensity;
  uniform vec3 uTint;
  uniform vec3 uBeamCol;
  uniform float uBeamI;
  uniform float uExposure;
  uniform float uFlare;
  uniform float uStretch;
  uniform float uScroll;
  uniform vec2 uPointer;
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  const mat2 ROT = mat2(0.8, 0.6, -0.6, 0.8);
  float fbm(vec2 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      s += a * noise(p);
      p = ROT * p * 2.03 + 17.1;
      a *= 0.5;
    }
    return s;
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float t = uTime;

    vec2 m = (uPointer - 0.5) * vec2(uAspect, 1.0);
    vec2 d = p - m;
    float near = exp(-dot(d, d) * 16.0);
    float ang = near * (1.1 + 0.25 * sin(t * 0.6));
    float c = cos(ang);
    float s = sin(ang);
    vec2 sp = m + mat2(c, s, -s, c) * d;

    sp *= 1.7;
    sp.y = sp.y * (1.0 - uStretch * 0.55) - uScroll;
    sp += vec2(t * 0.012, -t * 0.028);

    vec2 q = vec2(fbm(sp + vec2(0.0, t * 0.04)), fbm(sp + vec2(5.2, 1.3) - t * 0.035));
    float n = fbm(sp + 2.4 * q + vec2(1.7, 9.2));

    float smoke = smoothstep(0.62 - uDensity * 0.42, 1.05, n);
    smoke = smoke * (1.0 - near * 0.5) + uDensity * 0.06;

    vec2 b = beam(p);

    vec2 fp = vec2(0.0, -0.36);
    vec2 fd = p - fp;
    float glow = exp(-dot(fd, fd) * 5.0) * uFlare;
    vec3 amber = vec3(1.0, 0.58, 0.2);
    vec3 tint = mix(uTint, amber, uFlare * 0.55);

    vec3 light = tint * smoke * 0.2;
    light += uBeamCol * uBeamI * (b.x * (0.07 + smoke * 0.55) + b.y * 0.12);
    light += amber * glow * (0.12 + smoke * 0.9);
    light *= uExposure;

    vec3 col = 1.0 - exp(-light * 1.1);
    col = max(col - 0.006, 0.0) * 1.006;

    float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col *= mix(vec3(0.9, 1.0, 1.07), vec3(1.07, 1.0, 0.9), smoothstep(0.02, 0.28, lum));

    vec2 vq = (vUv - 0.5) * vec2(1.0 + (uAspect - 1.0) * 0.4, 1.0);
    float vig = smoothstep(0.85, 0.2, length(vq));
    col = (vec3(0.043, 0.043, 0.039) + col) * mix(0.45, 1.0, vig);

    col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const blitFragment = /* glsl */ `
  uniform sampler2D uTex;
  varying vec2 vUv;
  void main() {
    gl_FragColor = texture2D(uTex, vUv);
  }
`;

const dustVertex = /* glsl */ `
  ${BEAM_GLSL}
  attribute float aRand;
  uniform float uTime;
  uniform float uSize;
  uniform float uScroll;
  uniform float uBeamI;
  uniform float uDust;
  varying float vAlpha;
  void main() {
    float t = uTime;
    float r = aRand * 6.2832;
    vec2 uv = position.xy;
    uv += vec2(
      sin(t * 0.11 + r) * 0.018 + sin(t * 0.37 + r * 3.0) * 0.006,
      cos(t * 0.09 + r * 2.0) * 0.016 + t * 0.003 * (0.3 + aRand)
    );
    uv.y += uScroll * 0.05 * (0.4 + position.z);
    uv = fract(uv);
    vec2 b = beam((uv - 0.5) * vec2(uAspect, 1.0));
    float twinkle = 0.6 + 0.4 * sin(t * (1.0 + aRand * 2.0) + r * 5.0);
    vAlpha = (b.x * 0.9 + 0.03) * uBeamI * uDust * (0.35 + 0.65 * position.z) * twinkle;
    gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
    gl_PointSize = vAlpha < 0.004 ? 0.0 : uSize * (0.5 + position.z * 1.3);
  }
`;

const dustFragment = /* glsl */ `
  uniform vec3 uBeamCol;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(mix(uBeamCol, vec3(1.0), 0.35) * a * a * vAlpha, 1.0);
  }
`;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hash1 = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

export type Frame = {
  chapter: number;
  time: number;
  dt: number;
  velocity: number;
  flare: number;
};

export class SmokeScene {
  private renderer: THREE.WebGLRenderer;
  private camera = new THREE.Camera();
  private smokeScene = new THREE.Scene();
  private screenScene = new THREE.Scene();
  private quad = new THREE.PlaneGeometry(2, 2);
  private target: THREE.WebGLRenderTarget;
  private smokeMat: THREE.ShaderMaterial;
  private blitMat: THREE.ShaderMaterial;
  private dustGeo = new THREE.BufferGeometry();
  private dustMat: THREE.ShaderMaterial;
  private beamO = new THREE.Vector2();
  private beamD = new THREE.Vector2();
  private tint = new THREE.Color();
  private beamCol = new THREE.Color();
  private vel = 0;
  private scroll = 0;
  pointer = { x: 0, y: 0 };

  constructor(canvas: HTMLCanvasElement, dustCount: number) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      depth: false,
      antialias: false,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x0b0b0a, 1);
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      depthBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });

    const beamUniforms = {
      uAspect: { value: 1 },
      uBeamO: { value: this.beamO },
      uBeamD: { value: this.beamD },
      uBeamW: { value: 0.3 },
    };
    const shared = {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uBeamI: { value: 1 },
      uBeamCol: { value: this.beamCol },
    };

    this.smokeMat = new THREE.ShaderMaterial({
      vertexShader: quadVertex,
      fragmentShader: smokeFragment,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        ...beamUniforms,
        ...shared,
        uDensity: { value: 0.5 },
        uTint: { value: this.tint },
        uExposure: { value: 1 },
        uFlare: { value: 0 },
        uStretch: { value: 0 },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      },
    });
    this.blitMat = new THREE.ShaderMaterial({
      vertexShader: quadVertex,
      fragmentShader: blitFragment,
      depthTest: false,
      depthWrite: false,
      uniforms: { uTex: { value: this.target.texture } },
    });

    const pos = new Float32Array(dustCount * 3);
    const rand = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      pos[i * 3] = Math.random();
      pos[i * 3 + 1] = Math.random();
      pos[i * 3 + 2] = Math.random() ** 2;
      rand[i] = Math.random();
    }
    this.dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.dustGeo.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
    // uniforms objects are shared by reference so one write per frame reaches both passes
    this.dustMat = new THREE.ShaderMaterial({
      vertexShader: dustVertex,
      fragmentShader: dustFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uAspect: this.smokeMat.uniforms.uAspect,
        uBeamO: this.smokeMat.uniforms.uBeamO,
        uBeamD: this.smokeMat.uniforms.uBeamD,
        uBeamW: this.smokeMat.uniforms.uBeamW,
        uTime: this.smokeMat.uniforms.uTime,
        uScroll: this.smokeMat.uniforms.uScroll,
        uBeamI: this.smokeMat.uniforms.uBeamI,
        uBeamCol: this.smokeMat.uniforms.uBeamCol,
        uSize: { value: 3 },
        uDust: { value: 1 },
      },
    });

    const smokeMesh = new THREE.Mesh(this.quad, this.smokeMat);
    const blitMesh = new THREE.Mesh(this.quad, this.blitMat);
    const dust = new THREE.Points(this.dustGeo, this.dustMat);
    for (const o of [smokeMesh, blitMesh, dust]) o.frustumCulled = false;
    dust.renderOrder = 1;
    this.smokeScene.add(smokeMesh);
    this.screenScene.add(blitMesh, dust);
    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const phone = w < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.25 : 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.target.setSize(
      Math.max(1, Math.floor(w * dpr * 0.5)),
      Math.max(1, Math.floor(h * dpr * 0.5)),
    );
    this.smokeMat.uniforms.uAspect.value = w / h;
    this.dustMat.uniforms.uSize.value = (phone ? 3.2 : 3.6) * dpr;
  }

  render({ chapter, time, dt, velocity, flare }: Frame) {
    const c = Math.min(Math.max(chapter, 0), MOODS.length - 1);
    const i = Math.min(Math.floor(c), MOODS.length - 2);
    const f = c - i;
    const e = f * f * (3 - 2 * f);
    const A = MOODS[i];
    const B = MOODS[i + 1];
    const k = (key: keyof Mood) => lerp(A[key] as number, B[key] as number, e);

    const flicker = k("flicker");
    const slot = Math.floor(time * 12);
    const dip = hash1(slot) > 0.84 ? 0.45 + 0.3 * hash1(slot + 0.5) : 0;
    const hum = 0.06 * (0.5 + 0.5 * Math.sin(time * 17) * Math.sin(time * 5.3));
    const lamp = 1 - flicker * (dip + hum);

    const ease = Math.min(1, dt * 5);
    this.vel += (velocity - this.vel) * ease;
    this.scroll += this.vel * dt * 0.004;

    const u = this.smokeMat.uniforms;
    u.uTime.value = time;
    u.uDensity.value = k("density");
    u.uBeamW.value = k("spread");
    u.uBeamI.value = k("intensity") * lamp * (1 + flare * 0.3);
    u.uExposure.value = k("exposure") * (1 + flare * 0.25);
    u.uFlare.value = flare;
    u.uStretch.value = Math.min(Math.abs(this.vel) / 40, 1);
    u.uScroll.value = this.scroll;
    (u.uPointer.value as THREE.Vector2).set(
      this.pointer.x * 0.5 + 0.5,
      0.5 - this.pointer.y * 0.5,
    );
    this.beamO.set(
      lerp(A.origin[0], B.origin[0], e),
      lerp(A.origin[1], B.origin[1], e),
    );
    const ang = (k("angle") * Math.PI) / 180;
    this.beamD.set(Math.cos(ang), Math.sin(ang));
    this.tint.setRGB(
      lerp(A.tint[0], B.tint[0], e),
      lerp(A.tint[1], B.tint[1], e),
      lerp(A.tint[2], B.tint[2], e),
    );
    this.beamCol.setRGB(
      lerp(A.beam[0], B.beam[0], e),
      lerp(A.beam[1], B.beam[1], e),
      lerp(A.beam[2], B.beam[2], e),
    );
    this.dustMat.uniforms.uDust.value = k("dust");

    this.renderer.setRenderTarget(this.target);
    this.renderer.render(this.smokeScene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.screenScene, this.camera);
  }

  dispose() {
    this.quad.dispose();
    this.dustGeo.dispose();
    this.smokeMat.dispose();
    this.blitMat.dispose();
    this.dustMat.dispose();
    this.target.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
