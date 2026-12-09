"use client";
import { useEffect, useRef, useState } from "react";
import { Buta, BUTA } from "@/components/brand/Buta";

/**
 * Interactive 3D buta: the ornament outline extruded into a glossy coral relief, with the embroidered
 * line work raised on its face, floating "beads" around it, mouse/touch parallax and a slow idle drift.
 * Lazy-loads three.js, pauses off-screen, renders one still frame for prefers-reduced-motion,
 * and falls back to the 2D ornament when WebGL is unavailable.
 */
export function Buta3D({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      const { SVGLoader } = await import("three/examples/jsm/loaders/SVGLoader.js");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (disposed) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        setFallback(true);
        return;
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const lowPower = (navigator.hardwareConcurrency ?? 8) <= 4;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1.25 : 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.9;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.cssText = "width:100%;height:100%;display:block";

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

      const camera = new THREE.PerspectiveCamera(32, 1, 1, 2000);
      camera.position.set(0, 0, 720);

      const group = new THREE.Group();
      scene.add(group);

      // Body: extruded outline
      const svgPath = (d: string) => new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths[0];
      const outer = svgPath(BUTA.ring1);
      const shapes = SVGLoader.createShapes(outer);
      const bodyGeo = new THREE.ExtrudeGeometry(shapes, { depth: 26, bevelEnabled: true, bevelThickness: 8, bevelSize: 6, bevelSegments: 6, curveSegments: 48 });
      bodyGeo.center();
      const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xf0244f, roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new THREE.Color(0xffc2cf) });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.scale.set(1, -1, 1); // SVG y-down → three y-up
      group.add(body);

      // Embroidered line work raised on the front face
      const bb = new THREE.Box3().setFromObject(body);
      const center = new THREE.Vector3();
      const flat = new THREE.ShapeGeometry(shapes);
      flat.computeBoundingBox();
      flat.boundingBox!.getCenter(center);
      flat.dispose();
      const threadMat = new THREE.MeshStandardMaterial({ color: 0xfff4e8, roughness: 0.45, metalness: 0.1, emissive: 0x331018, emissiveIntensity: 0.15 });
      const strokeStyle = SVGLoader.getStrokeStyle(2.4, "#fff", "round", "round");
      const lines = [BUTA.ring2, BUTA.zigzag, BUTA.ring3, BUTA.tail, BUTA.inner1, BUTA.inner2, ...BUTA.spirals, ...BUTA.fan, ...BUTA.trefoil];
      const front = bb.max.z + 0.5;
      for (const d of lines) {
        for (const sub of svgPath(d).subPaths) {
          const pts = sub.getPoints(120);
          const g = SVGLoader.pointsToStroke(pts, strokeStyle);
          if (!g) continue;
          const m = new THREE.Mesh(g, threadMat);
          m.position.set(-center.x, center.y, front);
          m.scale.set(1, -1, 1);
          group.add(m);
        }
      }

      // Floating beads
      const beadGeo = new THREE.SphereGeometry(1, 24, 24);
      const beadMats = [
        new THREE.MeshPhysicalMaterial({ color: 0xffd27a, metalness: 0.9, roughness: 0.18 }),
        new THREE.MeshPhysicalMaterial({ color: 0xff385c, roughness: 0.2, clearcoat: 1 }),
        new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transmission: 0.6, thickness: 4 }),
      ];
      const beads: { m: import("three").Mesh; base: import("three").Vector3; s: number; p: number }[] = [];
      const count = lowPower ? 14 : 26;
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(beadGeo, beadMats[i % 3]);
        const r = 6 + Math.random() * 12;
        m.scale.setScalar(r);
        const a = Math.random() * Math.PI * 2;
        const rad = 190 + Math.random() * 120;
        const base = new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad * 0.9, -80 + Math.random() * 160);
        m.position.copy(base);
        scene.add(m);
        beads.push({ m, base, s: 0.4 + Math.random() * 0.8, p: Math.random() * 10 });
      }

      scene.add(new THREE.AmbientLight(0xffffff, 0.35));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(300, 400, 600);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xffb3c1, 1.4);
      rim.position.set(-400, -200, -300);
      scene.add(rim);

      group.scale.setScalar(1.05);
      group.rotation.z = 0.12;

      const resize = () => {
        const w = el.clientWidth, h = el.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.position.z = w < 640 ? 980 : 760;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(el);

      const target = { x: 0, y: 0 };
      const onMove = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
        target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      let visible = true;
      const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting));
      io.observe(el);

      const clock = new THREE.Clock();
      let raf = 0;
      const tick = () => {
        raf = requestAnimationFrame(tick);
        if (!visible || document.hidden) return;
        const t = clock.getElapsedTime();
        group.rotation.y += ((target.x * 0.45 + Math.sin(t * 0.35) * 0.25) - group.rotation.y) * 0.05;
        group.rotation.x += ((target.y * 0.3 + Math.cos(t * 0.3) * 0.08) - group.rotation.x) * 0.05;
        group.position.y = Math.sin(t * 0.8) * 8;
        for (const b of beads) {
          b.m.position.set(b.base.x + Math.sin(t * b.s + b.p) * 14, b.base.y + Math.cos(t * b.s * 0.8 + b.p) * 18, b.base.z);
        }
        renderer.render(scene, camera);
      };
      if (reduce) renderer.render(scene, camera);
      else tick();

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", onMove);
        scene.traverse((o) => {
          const m = o as import("three").Mesh;
          m.geometry?.dispose?.();
        });
        [bodyMat, threadMat, ...beadMats].forEach((m) => m.dispose());
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch(() => setFallback(true));

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div ref={host} className={className} aria-hidden>
      {fallback && <Buta className="h-full w-full text-brand" />}
    </div>
  );
}
