import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import iphoneStartUrl from '../assets/iphone-18-start.jpg';
import iphoneExplodedRefUrl from '../assets/iphone-exploded-ref.jpg';

export type StageMode = 'auto' | 'duo' | 'macbook' | 'iphone';

interface ThreeProductStageProps {
  scrollProgress: number;
  mode: StageMode;
  pointer: { x: number; y: number };
  reducedMotion: boolean;
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/**
 * Slices a rectangular region from a loaded image and applies smooth luminance-based
 * alpha keying so pure-black studio background becomes transparent while preserving
 * glowing edges, burgundy metallic highlights, and internal details.
 */
function createKeyedSliceTexture(
  img: HTMLImageElement,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  lumLow = 10,
  lumHigh = 34
): { texture: THREE.CanvasTexture; aspect: number } {
  const sx = Math.floor(u0 * img.naturalWidth);
  const sy = Math.floor(v0 * img.naturalHeight);
  const sw = Math.max(1, Math.floor((u1 - u0) * img.naturalWidth));
  const sh = Math.max(1, Math.floor((v1 - v0) * img.naturalHeight));

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  const imageData = ctx.getImageData(0, 0, sw, sh);
  const data = imageData.data;
  const range = Math.max(1, lumHigh - lumLow);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const maxCh = Math.max(r, g, b);
    if (maxCh <= lumLow) {
      data[i + 3] = 0;
    } else if (maxCh < lumHigh) {
      const a = (maxCh - lumLow) / range;
      data[i + 3] = Math.round(a * a * 255);
    }
  }
  ctx.putImageData(imageData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  return { texture, aspect: sw / sh };
}

function createLightStreakTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, 'rgba(244, 63, 94, 0)');
  grad.addColorStop(0.5, 'rgba(251, 113, 133, 0.85)');
  grad.addColorStop(1, 'rgba(244, 63, 94, 0)');

  const vGrad = ctx.createLinearGradient(0, 0, 0, 64);
  vGrad.addColorStop(0, 'rgba(0,0,0,0)');
  vGrad.addColorStop(0.5, 'rgba(255,255,255,1)');
  vGrad.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 24, 512, 16);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 512, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface LayerSpec {
  key: string;
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  height: number;
  explodedPos: [number, number, number];
  assembledPos: [number, number, number];
}

const LAYER_SPECS: LayerSpec[] = [
  {
    key: 'frontDisplay',
    u0: 0.075,
    v0: 0.055,
    u1: 0.215,
    v1: 0.87,
    height: 3.15,
    explodedPos: [-2.45, 0.02, 0.35],
    assembledPos: [0, 0, 0.12],
  },
  {
    key: 'displayShield',
    u0: 0.212,
    v0: 0.11,
    u1: 0.325,
    v1: 0.86,
    height: 2.95,
    explodedPos: [-1.62, 0.0, 0.2],
    assembledPos: [0, 0, 0.06],
  },
  {
    key: 'motherboard',
    u0: 0.32,
    v0: 0.12,
    u1: 0.44,
    v1: 0.86,
    height: 2.9,
    explodedPos: [-0.82, -0.02, 0.08],
    assembledPos: [0, 0, 0.02],
  },
  {
    key: 'cameraAssembly',
    u0: 0.455,
    v0: 0.08,
    u1: 0.605,
    v1: 0.34,
    height: 1.05,
    explodedPos: [0.05, 1.02, 0.05],
    assembledPos: [-0.15, 0.72, -0.02],
  },
  {
    key: 'battery',
    u0: 0.435,
    v0: 0.31,
    u1: 0.595,
    v1: 0.85,
    height: 2.1,
    explodedPos: [0.05, -0.34, 0.0],
    assembledPos: [0, -0.18, 0.0],
  },
  {
    key: 'titaniumChassis',
    u0: 0.592,
    v0: 0.07,
    u1: 0.75,
    v1: 0.88,
    height: 3.12,
    explodedPos: [1.05, 0.0, -0.12],
    assembledPos: [0, 0, -0.04],
  },
  {
    key: 'rearGlass',
    u0: 0.755,
    v0: 0.05,
    u1: 0.935,
    v1: 0.89,
    height: 3.22,
    explodedPos: [2.15, 0.02, -0.28],
    assembledPos: [0, 0, -0.1],
  },
];

export default function ThreeProductStage({
  scrollProgress,
  pointer,
  reducedMotion,
}: ThreeProductStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ scrollProgress, pointer, reducedMotion });
  stateRef.current = { scrollProgress, pointer, reducedMotion };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 0.05, 7.2);

    const phoneRoot = new THREE.Group();
    scene.add(phoneRoot);

    const disposables: THREE.Texture[] = [];
    const layerMeshes: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; spec: LayerSpec }[] = [];
    let assembledMesh: THREE.Mesh | null = null;
    let assembledMat: THREE.MeshBasicMaterial | null = null;

    // Pink-burgundy light streaks
    const streakTex = createLightStreakTexture();
    disposables.push(streakTex);
    const streakMat = new THREE.MeshBasicMaterial({
      map: streakTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    [-0.95, -0.1, 0.72].forEach((sy, idx) => {
      const streak = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.24), streakMat);
      streak.position.set(0, sy, -0.45 + idx * 0.12);
      phoneRoot.add(streak);
    });

    let disposed = false;

    // Load Assembled Photorealistic Burgundy iPhone Start Image
    const startImg = new Image();
    startImg.crossOrigin = 'anonymous';
    startImg.src = iphoneStartUrl;
    startImg.onload = () => {
      if (disposed) return;
      const { texture, aspect } = createKeyedSliceTexture(startImg, 0.02, 0.02, 0.98, 0.98, 8, 28);
      disposables.push(texture);
      assembledMat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 1,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const h = 3.55;
      assembledMesh = new THREE.Mesh(new THREE.PlaneGeometry(h * aspect, h), assembledMat);
      assembledMesh.renderOrder = 10;
      phoneRoot.add(assembledMesh);
    };

    // Load & Segment the 7 Photorealistic Exploded Components from Reference Image
    const refImg = new Image();
    refImg.crossOrigin = 'anonymous';
    refImg.src = iphoneExplodedRefUrl;
    refImg.onload = () => {
      if (disposed) return;
      LAYER_SPECS.forEach((spec, idx) => {
        const { texture, aspect } = createKeyedSliceTexture(
          refImg,
          spec.u0,
          spec.v0,
          spec.u1,
          spec.v1,
          12,
          36
        );
        disposables.push(texture);
        const mat = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(spec.height * aspect, spec.height), mat);
        mesh.position.set(...spec.assembledPos);
        mesh.renderOrder = idx + 1;
        phoneRoot.add(mesh);
        layerMeshes.push({ mesh, mat, spec });
      });
    };

    // Smooth Scroll-Controlled Render Loop (NO AUTOPLAY)
    let rafId = 0;
    const cur = {
      spread: 0,
      layersAlpha: 0,
      assembledAlpha: 1,
      rotY: 0,
      rotX: 0,
      camX: 0,
      camY: 0.05,
      camZ: 7.2,
      lookX: 0,
      lookY: 0,
      streakOpacity: 0,
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const { scrollProgress: sp, pointer: ptr, reducedMotion: rm } = stateRef.current;

      const isCompact = container.clientWidth < 768;
      const pTotal = clamp01(sp);

      let targetSpread = 0;
      let targetLayersAlpha = 0;
      let targetAssembledAlpha = 1;
      let targetRotY = 0;
      let targetRotX = 0;
      let targetCamX = 0;
      let targetCamY = 0.05;
      let targetCamZ = isCompact ? 8.8 : 6.6;
      let targetLookX = 0;
      let targetLookY = 0;
      let targetStreak = 0;

      if (pTotal < 0.14) {
        // SCENE 1: Initial Assembled Photorealistic Burgundy iPhone
        const p = smoothstep(0, 0.14, pTotal);
        targetAssembledAlpha = 1;
        targetLayersAlpha = 0;
        targetSpread = 0;
        targetRotY = lerp(-0.18, 0.22, p);
      } else if (pTotal < 0.34) {
        // SCENE 2: Scroll to Disassemble
        const p = smoothstep(0.14, 0.34, pTotal);
        targetAssembledAlpha = 1 - smoothstep(0.02, 0.38, p);
        targetLayersAlpha = smoothstep(0.0, 0.35, p);
        targetSpread = p;
        targetRotY = lerp(0.22, 0.12, p);
        targetCamZ = lerp(isCompact ? 8.8 : 6.6, isCompact ? 11.2 : 8.2, p);
        targetStreak = p * 0.55;
      } else if (pTotal < 0.56) {
        // SCENE 3: Full 7-Layer Exploded View (Matching Reference Image)
        const p = smoothstep(0.34, 0.56, pTotal);
        targetAssembledAlpha = 0;
        targetLayersAlpha = 1;
        targetSpread = 1;
        targetRotY = lerp(0.12, -0.16, p);
        targetRotX = Math.sin(p * Math.PI) * 0.06;
        targetCamZ = isCompact ? 11.4 : 8.4;
        targetStreak = 0.7;
      } else if (pTotal < 0.76) {
        // SCENE 4: Component Details (Triple Camera -> Motherboard -> Battery -> Chassis)
        const p = smoothstep(0.56, 0.76, pTotal);
        targetAssembledAlpha = 0;
        targetLayersAlpha = 1;
        targetSpread = 1;
        targetRotY = lerp(-0.16, 0.14, p);
        targetCamZ = isCompact ? 6.8 : 4.6;
        targetStreak = 0.45;
        if (p < 0.28) {
          targetLookX = 0.05;
          targetLookY = 0.95;
        } else if (p < 0.55) {
          targetLookX = -0.82;
          targetLookY = 0.0;
        } else if (p < 0.8) {
          targetLookX = 0.05;
          targetLookY = -0.32;
        } else {
          targetLookX = 1.05;
          targetLookY = 0.0;
        }
      } else if (pTotal < 0.91) {
        // SCENE 5: Reassembly
        const p = smoothstep(0.76, 0.91, pTotal);
        targetSpread = 1 - p;
        targetLayersAlpha = 1 - smoothstep(0.65, 1.0, p);
        targetAssembledAlpha = smoothstep(0.62, 1.0, p);
        targetRotY = lerp(0.14, 0.22, p);
        targetCamZ = lerp(isCompact ? 6.8 : 4.6, isCompact ? 8.8 : 6.6, p);
        targetStreak = (1 - p) * 0.45;
      } else {
        // SCENE 6: Final Hero Shot
        const p = smoothstep(0.91, 1.0, pTotal);
        targetAssembledAlpha = 1;
        targetLayersAlpha = 0;
        targetSpread = 0;
        targetRotY = lerp(0.22, -0.22, p);
        targetCamZ = isCompact ? 8.6 : 6.4;
      }

      const d = rm ? 1 : 0.12;
      cur.spread = lerp(cur.spread, targetSpread, d);
      cur.layersAlpha = lerp(cur.layersAlpha, targetLayersAlpha, d);
      cur.assembledAlpha = lerp(cur.assembledAlpha, targetAssembledAlpha, d);
      cur.rotY = lerp(cur.rotY, targetRotY + ptr.x * 0.1, d);
      cur.rotX = lerp(cur.rotX, targetRotX + ptr.y * 0.05, d);
      cur.camX = lerp(cur.camX, targetCamX, d);
      cur.camY = lerp(cur.camY, targetCamY, d);
      cur.camZ = lerp(cur.camZ, targetCamZ, d);
      cur.lookX = lerp(cur.lookX, targetLookX, d);
      cur.lookY = lerp(cur.lookY, targetLookY, d);
      cur.streakOpacity = lerp(cur.streakOpacity, targetStreak, d);

      if (assembledMesh && assembledMat) {
        assembledMat.opacity = cur.assembledAlpha;
        assembledMesh.visible = cur.assembledAlpha > 0.01;
        assembledMesh.scale.setScalar(1 + (1 - cur.assembledAlpha) * 0.06);
      }

      layerMeshes.forEach(({ mesh, mat, spec }) => {
        mat.opacity = cur.layersAlpha;
        mesh.visible = cur.layersAlpha > 0.01;
        mesh.position.set(
          lerp(spec.assembledPos[0], spec.explodedPos[0], cur.spread),
          lerp(spec.assembledPos[1], spec.explodedPos[1], cur.spread),
          lerp(spec.assembledPos[2], spec.explodedPos[2], cur.spread)
        );
      });

      phoneRoot.rotation.set(cur.rotX, cur.rotY, 0);
      streakMat.opacity = cur.streakOpacity;

      camera.position.set(cur.camX, cur.camY, cur.camZ);
      camera.lookAt(cur.lookX, cur.lookY, 0);

      renderer.render(scene, camera);
    };

    animate();

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      disposables.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="w-full h-full relative" />;
}
