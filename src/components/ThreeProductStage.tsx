import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import iphoneStartUrl from '../assets/iphone-18-start.jpg';
import iphoneExplodedRefUrl from '../assets/iphone-exploded-ref.jpg';
import macbookStartUrl from '../assets/macbook-start.jpg';
import macbookExplodedRefUrl from '../assets/macbook-exploded-ref.jpg';

export type StageDevice = 'iphone' | 'macbook';

interface ThreeProductStageProps {
  device: StageDevice;
  scrollProgress: number;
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
    const maxCh = Math.max(data[i], data[i + 1], data[i + 2]);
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

function createLightStreakTexture(color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, `rgba(${color}, 0)`);
  grad.addColorStop(0.5, `rgba(${color}, 0.85)`);
  grad.addColorStop(1, `rgba(${color}, 0)`);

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
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  height: number;
  explodedPos: [number, number, number];
  assembledPos: [number, number, number];
}

const IPHONE_LAYERS: LayerSpec[] = [
  { u0: 0.075, v0: 0.055, u1: 0.215, v1: 0.87, height: 3.1, explodedPos: [-2.25, 0.02, 0.35], assembledPos: [0, 0, 0.1] },
  { u0: 0.212, v0: 0.11, u1: 0.325, v1: 0.86, height: 2.9, explodedPos: [-1.48, 0.0, 0.2], assembledPos: [0, 0, 0.05] },
  { u0: 0.32, v0: 0.12, u1: 0.44, v1: 0.86, height: 2.85, explodedPos: [-0.74, -0.02, 0.08], assembledPos: [0, 0, 0.02] },
  { u0: 0.455, v0: 0.08, u1: 0.605, v1: 0.34, height: 1.02, explodedPos: [0.05, 0.96, 0.05], assembledPos: [-0.14, 0.7, -0.02] },
  { u0: 0.435, v0: 0.31, u1: 0.595, v1: 0.85, height: 2.05, explodedPos: [0.05, -0.32, 0.0], assembledPos: [0, -0.18, 0.0] },
  { u0: 0.592, v0: 0.07, u1: 0.75, v1: 0.88, height: 3.06, explodedPos: [0.96, 0.0, -0.12], assembledPos: [0, 0, -0.04] },
  { u0: 0.755, v0: 0.05, u1: 0.935, v1: 0.89, height: 3.16, explodedPos: [1.96, 0.02, -0.28], assembledPos: [0, 0, -0.1] },
];

const MACBOOK_LAYERS: LayerSpec[] = [
  { u0: 0.22, v0: 0.06, u1: 0.78, v1: 0.285, height: 1.15, explodedPos: [0, 1.45, 0.15], assembledPos: [0, 0.38, -0.15] },
  { u0: 0.22, v0: 0.24, u1: 0.78, v1: 0.47, height: 1.15, explodedPos: [0, 0.7, 0.1], assembledPos: [0, -0.18, 0.05] },
  { u0: 0.25, v0: 0.43, u1: 0.75, v1: 0.625, height: 1.0, explodedPos: [0, 0.0, 0.05], assembledPos: [0, -0.25, 0.0] },
  { u0: 0.25, v0: 0.58, u1: 0.74, v1: 0.755, height: 0.92, explodedPos: [0, -0.68, 0.0], assembledPos: [0, -0.3, -0.04] },
  { u0: 0.22, v0: 0.70, u1: 0.78, v1: 0.95, height: 1.25, explodedPos: [0, -1.35, -0.1], assembledPos: [0, -0.36, -0.08] },
];

export default function ThreeProductStage({
  device,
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

    const root = new THREE.Group();
    scene.add(root);

    const disposables: THREE.Texture[] = [];
    const layerMeshes: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; spec: LayerSpec }[] = [];
    let assembledMesh: THREE.Mesh | null = null;
    let assembledMat: THREE.MeshBasicMaterial | null = null;

    const streakTex = createLightStreakTexture(device === 'iphone' ? '244, 63, 94' : '56, 189, 248');
    disposables.push(streakTex);
    const streakMat = new THREE.MeshBasicMaterial({
      map: streakTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    [-0.85, -0.05, 0.72].forEach((sy, idx) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 0.22), streakMat);
      m.position.set(0, sy, -0.45 + idx * 0.12);
      root.add(m);
    });

    let disposed = false;

    const loadImg = (src: string, cb: (img: HTMLImageElement) => void) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = src;
      img.onload = () => {
        if (!disposed) cb(img);
      };
    };

    if (device === 'iphone') {
      loadImg(iphoneStartUrl, (img) => {
        const { texture, aspect } = createKeyedSliceTexture(img, 0.02, 0.02, 0.98, 0.98, 8, 28);
        disposables.push(texture);
        assembledMat = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          opacity: 1,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const h = 3.45;
        assembledMesh = new THREE.Mesh(new THREE.PlaneGeometry(h * aspect, h), assembledMat);
        assembledMesh.renderOrder = 10;
        root.add(assembledMesh);
      });

      loadImg(iphoneExplodedRefUrl, (img) => {
        IPHONE_LAYERS.forEach((spec, idx) => {
          const { texture, aspect } = createKeyedSliceTexture(img, spec.u0, spec.v0, spec.u1, spec.v1, 12, 36);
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
          root.add(mesh);
          layerMeshes.push({ mesh, mat, spec });
        });
      });
    } else {
      loadImg(macbookStartUrl, (img) => {
        const { texture, aspect } = createKeyedSliceTexture(img, 0.14, 0.06, 0.86, 0.94, 8, 26);
        disposables.push(texture);
        assembledMat = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          opacity: 1,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const h = 3.25;
        assembledMesh = new THREE.Mesh(new THREE.PlaneGeometry(h * aspect, h), assembledMat);
        assembledMesh.renderOrder = 10;
        root.add(assembledMesh);
      });

      loadImg(macbookExplodedRefUrl, (img) => {
        MACBOOK_LAYERS.forEach((spec, idx) => {
          const { texture, aspect } = createKeyedSliceTexture(img, spec.u0, spec.v0, spec.u1, spec.v1, 10, 32);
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
          root.add(mesh);
          layerMeshes.push({ mesh, mat, spec });
        });
      });
    }

    let rafId = 0;
    const cur = {
      spread: 0,
      assembledA: 1,
      layersA: 0,
      rotY: 0,
      camZ: 7.2,
      streak: 0,
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const { scrollProgress: sp, pointer: ptr, reducedMotion: rm } = stateRef.current;

      const isCompact = container.clientWidth < 768;
      const p = clamp01(sp);

      let tSpread = 0;
      let tAssembledA = 1;
      let tLayersA = 0;
      let tRotY = 0;
      let tCamZ = isCompact ? 8.6 : 6.6;
      let tStreak = 0;

      if (p < 0.14) {
        tRotY = lerp(-0.14, 0.16, smoothstep(0, 0.14, p));
      } else if (p < 0.36) {
        const t = smoothstep(0.14, 0.36, p);
        tSpread = t;
        tAssembledA = 1 - smoothstep(0.0, 0.35, t);
        tLayersA = smoothstep(0.0, 0.35, t);
        tRotY = lerp(0.16, 0.08, t);
        tCamZ = lerp(isCompact ? 8.6 : 6.6, isCompact ? 10.6 : 8.2, t);
        tStreak = t * 0.6;
      } else if (p < 0.68) {
        const t = smoothstep(0.36, 0.68, p);
        tSpread = 1;
        tAssembledA = 0;
        tLayersA = 1;
        tRotY = lerp(0.08, -0.14, t);
        tCamZ = isCompact ? 10.0 : 7.8;
        tStreak = 0.65;
      } else if (p < 0.88) {
        const t = smoothstep(0.68, 0.88, p);
        tSpread = 1 - t;
        tAssembledA = smoothstep(0.62, 1.0, t);
        tLayersA = 1 - smoothstep(0.65, 1.0, t);
        tRotY = lerp(-0.14, 0.18, t);
        tCamZ = lerp(isCompact ? 10.0 : 7.8, isCompact ? 8.6 : 6.6, t);
        tStreak = (1 - t) * 0.5;
      } else {
        const t = smoothstep(0.88, 1.0, p);
        tRotY = lerp(0.18, -0.15, t);
        tCamZ = isCompact ? 8.4 : 6.4;
      }

      const d = rm ? 1 : 0.065;
      cur.spread = lerp(cur.spread, tSpread, d);
      cur.assembledA = lerp(cur.assembledA, tAssembledA, d);
      cur.layersA = lerp(cur.layersA, tLayersA, d);
      cur.rotY = lerp(cur.rotY, tRotY + ptr.x * 0.1, d);
      cur.camZ = lerp(cur.camZ, tCamZ, d);
      cur.streak = lerp(cur.streak, tStreak, d);

      root.rotation.set(ptr.y * 0.05, cur.rotY, 0);
      streakMat.opacity = cur.streak;

      if (assembledMesh && assembledMat) {
        assembledMat.opacity = cur.assembledA;
        assembledMesh.visible = cur.assembledA > 0.01;
      }

      layerMeshes.forEach(({ mesh, mat, spec }) => {
        mat.opacity = cur.layersA;
        mesh.visible = cur.layersA > 0.01;
        mesh.position.set(
          lerp(spec.assembledPos[0], spec.explodedPos[0], cur.spread),
          lerp(spec.assembledPos[1], spec.explodedPos[1], cur.spread),
          lerp(spec.assembledPos[2], spec.explodedPos[2], cur.spread)
        );
      });

      camera.position.set(0, 0.04, cur.camZ);
      camera.lookAt(0, 0, 0);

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
  }, [device]);

  return <div ref={containerRef} className="w-full h-full relative" />;
}
