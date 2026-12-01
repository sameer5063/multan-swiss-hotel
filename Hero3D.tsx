"use client";
import { useEffect, useRef } from "react";

/**
 * One subtle 3D element: a slowly turning brass lantern / tile medallion.
 * - Low-end Android: renders fewer segments + lower pixel ratio, or static SVG fallback
 * - prefers-reduced-motion: static frame only
 */
export default function Hero3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const fallbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const weak =
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory !== undefined &&
      ((navigator as Navigator & { deviceMemory?: number }).deviceMemory as number) <= 3;
    const smallScreen = Math.min(window.innerWidth, window.innerHeight) < 380;

    if (reduced) {
      // static fallback only
      mount.style.display = "none";
      if (fallbackRef.current) fallbackRef.current.style.display = "block";
      return;
    }

    let cancelled = false;
    let renderer: import("three").WebGLRenderer | null = null;
    let raf = 0;

    (async () => {
      try {
        const THREE = await import("three");
        if (cancelled || !mount) return;
        const w = mount.clientWidth || 320;
        const h = mount.clientHeight || 320;
        renderer = new THREE.WebGLRenderer({ antialias: !weak, alpha: true, powerPreference: "low-power" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, weak ? 1 : 1.75));
        renderer.setSize(w, h);
        mount.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 100);
        camera.position.set(0, 0.6, 5.2);

        const group = new THREE.Group();
        scene.add(group);

        const brass = new THREE.MeshStandardMaterial({ color: 0xb08d4a, metalness: 0.75, roughness: 0.32 });
        const green = new THREE.MeshStandardMaterial({ color: 0x1c3a2e, metalness: 0.15, roughness: 0.7 });
        const blue = new THREE.MeshStandardMaterial({ color: 0x1f5b8b, metalness: 0.3, roughness: 0.5 });

        const seg = weak || smallScreen ? 24 : 64;
        // outer ring (tile medallion)
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.09, 12, seg), brass);
        group.add(ring);
        // inner lantern body
        const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), green);
        group.add(body);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.55, weak ? 6 : 8), brass);
        cap.position.y = 1.05;
        group.add(cap);
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), blue);
        drop.position.y = -1.05;
        group.add(drop);
        // orbiting dots (Multan tile dots)
        for (let i = 0; i < (weak ? 6 : 12); i++) {
          const a = (i / (weak ? 6 : 12)) * Math.PI * 2;
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), i % 2 ? blue : brass);
          dot.position.set(Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0);
          group.add(dot);
        }

        scene.add(new THREE.AmbientLight(0xfff6e3, 1.1));
        const key = new THREE.DirectionalLight(0xffffff, 1.6);
        key.position.set(3, 4, 5);
        scene.add(key);

        group.rotation.x = 0.35;
        let t = 0;
        const tick = () => {
          t += weak ? 0.004 : 0.007;
          group.rotation.y = t;
          group.rotation.z = Math.sin(t * 0.6) * 0.08;
          renderer?.render(scene, camera);
          raf = requestAnimationFrame(tick);
        };
        tick();

        const onResize = () => {
          const nw = mount.clientWidth || 320;
          const nh = mount.clientHeight || 320;
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer?.setSize(nw, nh);
        };
        window.addEventListener("resize", onResize);
        (mount as HTMLElement & { __cleanup?: () => void }).__cleanup = () => window.removeEventListener("resize", onResize);
      } catch {
        mount.style.display = "none";
        if (fallbackRef.current) fallbackRef.current.style.display = "block";
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      const el = mount as HTMLElement & { __cleanup?: () => void };
      el.__cleanup?.();
      renderer?.dispose();
      mount.innerHTML = "";
    };
  }, []);

  return (
    <div className="relative">
      <div ref={mountRef} className="h-[280px] w-full sm:h-[340px]" role="img" aria-label="Slowly turning brass medallion inspired by Multan blue tiles" />
      <div ref={fallbackRef} style={{ display: "none" }} className="grid h-[280px] place-items-center sm:h-[340px]" aria-hidden="true">
        <svg width="200" height="200" viewBox="0 0 200 200" fill="none">
          <circle cx="100" cy="100" r="70" stroke="#b08d4a" strokeWidth="6" />
          <circle cx="100" cy="100" r="46" stroke="#1c3a2e" strokeWidth="4" />
          <path d="M100 30l14 22h-28z" fill="#b08d4a" />
          <circle cx="100" cy="100" r="10" fill="#1f5b8b" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <circle key={i} cx={100 + Math.cos(a) * 70} cy={100 + Math.sin(a) * 70} r="5" fill={i % 2 ? "#1f5b8b" : "#b08d4a"} />;
          })}
        </svg>
      </div>
    </div>
  );
}
