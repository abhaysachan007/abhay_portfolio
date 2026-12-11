"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { sceneState } from "@/lib/sceneState";

const markReady = () => {
  sceneState.ready = true;
  window.dispatchEvent(new Event("scene:ready"));
};

export default function SceneCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !document.documentElement.classList.contains("fx")) {
      markReady();
      return;
    }
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      let scene: import("@/lib/scene").SmokeScene;
      try {
        const { SmokeScene } = await import("@/lib/scene");
        if (disposed) return;
        scene = new SmokeScene(canvas, window.innerWidth < 768 ? 1200 : 3000);
      } catch {
        // no WebGL: the page is fully readable without the canvas, so never block the preloader
        canvas.style.opacity = "0";
        markReady();
        return;
      }

      const frame = {
        chapter: sceneState.chapter(),
        time: 0,
        dt: 1 / 60,
        velocity: 0,
        flare: 0,
      };
      let shown = 0;
      const tick = (time: number, deltaMs: number) => {
        shown += ((sceneState.visible ? 1 : 0) - shown) * 0.12;
        canvas.style.opacity = String(shown);
        if (shown < 0.01) return;
        frame.chapter = sceneState.chapter();
        frame.time = time;
        frame.dt = Math.min(deltaMs / 1000, 0.1);
        frame.velocity = sceneState.velocity;
        frame.flare = sceneState.flare;
        scene.render(frame);
      };
      canvas.style.opacity = "0";
      scene.render(frame);
      gsap.ticker.add(tick);
      markReady();

      const onResize = () => scene.resize();
      const px = gsap.quickTo(scene.pointer, "x", {
        duration: 1.2,
        ease: "power3.out",
      });
      const py = gsap.quickTo(scene.pointer, "y", {
        duration: 1.2,
        ease: "power3.out",
      });
      const onMove = (e: PointerEvent) => {
        px((e.clientX / window.innerWidth) * 2 - 1);
        py((e.clientY / window.innerHeight) * 2 - 1);
      };
      const visibleSet = new Set<Element>();
      const io = new IntersectionObserver((entries) => {
        for (const en of entries) {
          if (en.isIntersecting) visibleSet.add(en.target);
          else visibleSet.delete(en.target);
        }
        sceneState.visible = visibleSet.size > 0;
      });
      for (const el of document.querySelectorAll("[data-scene]"))
        io.observe(el);
      window.addEventListener("resize", onResize);
      window.addEventListener("pointermove", onMove);

      cleanup = () => {
        gsap.ticker.remove(tick);
        io.disconnect();
        window.removeEventListener("resize", onResize);
        window.removeEventListener("pointermove", onMove);
        gsap.killTweensOf(scene.pointer);
        scene.dispose();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <canvas ref={ref} className="scene" aria-hidden="true" tabIndex={-1} />
  );
}
