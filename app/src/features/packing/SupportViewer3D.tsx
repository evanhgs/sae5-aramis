"use client";
import { useEffect, useRef } from "react";
import type { LigneSupportDTO } from "@/types/ligne-suppport";
import { packColis } from "./binPack";

const CONTENANTS = {
  PALETTE: { largeurCm: 80, longueurCm: 120 },
  COMBI: { largeurCm: 71.5, longueurCm: 76 },
};

// 1 cm = SCALE Three.js units
const SCALE = 0.05;

const COLOR_TERMINE = 0xd4b896; // beige
const COLOR_MANQUANT = 0xef4444; // red
const COLOR_CURRENT = 0xf97316; // orange
const COLOR_PALETTE_BASE = 0x8b7355; // wood brown

type Props = {
  lignes: LigneSupportDTO[];
  typeContenant: "PALETTE" | "COMBI";
  currentLigneId?: number | null;
};

/**
 * 3D visualisation of a support (palette/combi) with placed boxes.
 * Uses vanilla Three.js loaded dynamically to avoid SSR issues.
 * - TERMINE boxes: beige
 * - MANQUANT boxes: red semi-transparent
 * - current box (currentLigneId): orange
 */
export function SupportViewer3D({
  lignes,
  typeContenant,
  currentLigneId,
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let animId: number;
    let mounted = true;
    let rendererDom: HTMLCanvasElement | null = null;

    async function init() {
      const THREE = await import("three");
      if (!mounted) return;

      const { OrbitControls } = await import(
        "three/examples/jsm/controls/OrbitControls.js"
      );
      if (!mounted || !mountRef.current) return;
      const container = mountRef.current;

      const contenant = CONTENANTS[typeContenant];

      // Prepare boxes for packing: placed (TERMINE) + current colis being picked
      const colisData = lignes
        .filter((l) => l.statut === "TERMINE" || l.id === currentLigneId)
        .map((l) => ({
          id: l.id,
          designation: l.designation,
          largeurCm: Math.max(parseFloat(l.largeurCm ?? "10") || 10, 1),
          longueurCm: Math.max(parseFloat(l.longueurCm ?? "10") || 10, 1),
          hauteurCm: Math.max(parseFloat(l.hauteurCm ?? "10") || 10, 1),
          // For the current (not yet placed) colis use quantitePrevue; for placed use quantitePreparee
          quantite: l.id === currentLigneId
            ? (l.quantitePrevue > 0 ? l.quantitePrevue : 1)
            : (l.quantitePreparee > 0 ? l.quantitePreparee : 1),
          statut: "TERMINE" as const,
        }));

      const packed = packColis(colisData, contenant, { preserveOrder: true });

      const w = container.clientWidth || 400;
      const h = container.clientHeight || 400;

      // Scene
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xf0f0f0);

      // Camera
      const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 1000);
      const cx = (contenant.largeurCm / 2) * SCALE;
      const cz = (contenant.longueurCm / 2) * SCALE;
      camera.position.set(cx + 8, 10, cz + 10);
      camera.lookAt(cx, 2, cz);

      // Renderer
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      rendererDom = renderer.domElement;
      container.appendChild(rendererDom);

      // Lights
      const ambient = new THREE.AmbientLight(0xffffff, 0.6);
      scene.add(ambient);

      const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
      dirLight.position.set(10, 20, 10);
      dirLight.castShadow = true;
      scene.add(dirLight);

      // Palette/combi base
      const baseGeo = new THREE.BoxGeometry(
        contenant.largeurCm * SCALE,
        2 * SCALE,
        contenant.longueurCm * SCALE,
      );
      const baseMat = new THREE.MeshStandardMaterial({
        color: COLOR_PALETTE_BASE,
      });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.set(cx, -SCALE, cz);
      baseMesh.receiveShadow = true;
      scene.add(baseMesh);

      // Wireframe outline of the contenant
      const outlineGeo = new THREE.BoxGeometry(
        contenant.largeurCm * SCALE,
        30 * SCALE,
        contenant.longueurCm * SCALE,
      );
      const outlineEdges = new THREE.EdgesGeometry(outlineGeo);
      const outlineMat = new THREE.LineBasicMaterial({
        color: 0x444444,
        opacity: 0.3,
        transparent: true,
      });
      const outline = new THREE.LineSegments(outlineEdges, outlineMat);
      outline.position.set(cx, 15 * SCALE, cz);
      scene.add(outline);

      // Place boxes
      for (const c of packed) {
        const isCurrent = c.id === currentLigneId;
        const isManquant = c.statut === "MANQUANT";

        const color = isCurrent
          ? COLOR_CURRENT
          : isManquant
            ? COLOR_MANQUANT
            : COLOR_TERMINE;

        const geo = new THREE.BoxGeometry(
          c.largeurCm * SCALE,
          c.hauteurCm * SCALE,
          c.longueurCm * SCALE,
        );
        const mat = new THREE.MeshStandardMaterial({
          color,
          opacity: isManquant ? 0.4 : 1,
          transparent: isManquant,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(
          (c.x + c.largeurCm / 2) * SCALE,
          (c.y + c.hauteurCm / 2) * SCALE,
          (c.z + c.longueurCm / 2) * SCALE,
        );
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);

        // Edges for each box
        const edges = new THREE.EdgesGeometry(geo);
        const edgeMat = new THREE.LineBasicMaterial({
          color: 0x333333,
          opacity: 0.5,
          transparent: true,
        });
        const edgeMesh = new THREE.LineSegments(edges, edgeMat);
        edgeMesh.position.copy(mesh.position);
        scene.add(edgeMesh);
      }

      // OrbitControls
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(cx, 2, cz);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.update();

      // Resize observer
      const resizeObserver = new ResizeObserver(() => {
        if (!mounted) return;
        const newW = container.clientWidth;
        const newH = container.clientHeight;
        camera.aspect = newW / newH;
        camera.updateProjectionMatrix();
        renderer.setSize(newW, newH);
      });
      resizeObserver.observe(container);

      // Animation loop
      function animate() {
        if (!mounted) return;
        animId = requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      }
      animate();

      // Store cleanup
      (init as unknown as { cleanup: () => void }).cleanup = () => {
        resizeObserver.disconnect();
        controls.dispose();
        renderer.dispose();
        if (rendererDom && container.contains(rendererDom)) {
          container.removeChild(rendererDom);
        }
      };
    }

    init()
      .then(() => {})
      .catch(console.error);

    return () => {
      mounted = false;
      cancelAnimationFrame(animId);
      const cleanup = (init as unknown as { cleanup?: () => void }).cleanup;
      cleanup?.();
    };
  }, [lignes, typeContenant, currentLigneId]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full"
      style={{ minHeight: "300px" }}
    />
  );
}
