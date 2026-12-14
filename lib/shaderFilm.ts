import * as THREE from "three";
import { clearOut, rawRenderer } from "./city";

export const NOISE = `
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y);
  }
  float fbm(vec2 p) { return n2(p) * .5 + n2(p * 2.1 + 7.) * .28 + n2(p * 4.3 + 3.) * .15 + n2(p * 9.1) * .07; }`;

// one fragment shader over the whole canvas. Its alpha hides the page, its colour adds light
export function shaderFilm(
  canvas: HTMLCanvasElement,
  fragment: string,
  extra: Record<string, THREE.IUniform> = {},
) {
  const renderer = rawRenderer(canvas, true);
  const uniforms = {
    uSize: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uP: { value: 0 },
    ...extra,
  };
  const scene = new THREE.Scene();
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader:
        "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `varying vec2 vUv; uniform vec2 uSize; uniform float uTime; uniform float uP;${NOISE}${fragment}`,
      transparent: true,
      depthTest: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.ZeroFactor,
    }),
  );
  mesh.frustumCulled = false;
  scene.add(mesh);
  const camera = new THREE.Camera();
  return {
    uniforms,
    resize(w: number, h: number, ratio: number) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      uniforms.uSize.value.set(w, h);
    },
    draw(p: number, time: number) {
      uniforms.uP.value = p;
      uniforms.uTime.value = time;
      renderer.render(scene, camera);
    },
    dispose: () => clearOut(renderer, scene),
  };
}
