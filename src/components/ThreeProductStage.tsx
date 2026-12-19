import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import iphoneStartUrl from '../assets/iphone-18-start.jpg';
import iphoneExplodedRefUrl from '../assets/iphone-exploded-ref.jpg';
import macbookStartUrl from '../assets/macbook-start.jpg';
import macbookExplodedRefUrl from '../assets/macbook-exploded-ref.jpg';

export type StageMode = 'auto' | 'iphone' | 'macbook';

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

function createLightStreakTexture(color = '244, 63, 94') {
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
  { u0: 0.075, v0: 0.055, u1: 0.215, v1: 0.87, height: 3.1, explodedPos: [-2.3, 0.02, 0.35], assembledPos: [0, 0, 0.1] },
  { u0: 0.212, v0: 0.11, u1: 0.325, v1: 0.86, height: 2.9, explodedPos: [-1.5, 0.0, 0.2], assembledPos: [0, 0, 0.05] },
  { u0: 0.32, v0: 0.12, u1: 0.44, v1: 0.86, height: 2.85, explodedPos: [-0.75, -0.02, 0.08], assembledPos: [0, 0, 0.02] },
  { u0: 0.455, v0: 0.08, u1: 0.605, v1: 0.34, height: 1.02, explodedPos: [0.05, 0.96, 0.05], assembledPos: [-0.14, 0.7, -0.02] },
  { u0: 0.435, v0: 0.31, u1: 0.595, v1: 0.85, height: 2.05, explodedPos: [0.05, -0.32, 0.0], assembledPos: [0, -0.18, 0.0] },
  { u0: 0.592, v0: 0.07, u1: 0.75, v1: 0.88, height: 3.06, explodedPos: [0.98, 0.0, -0.12], assembledPos: [0, 0, -0.04] },
  { u0: 0.755, v0: 0.05, u1: 0.935, v1: 0.89, height: 3.16, explodedPos: [2.0, 0.02, -0.28], assembledPos: [0, 0, -0.1] },
];

const MACBOOK_LAYERS: LayerSpec[] = [
  // 1. Liquid Retina XDR Display Lid
  { u0: 0.22, v0: 0.06, u1: 0.78, v1: 0.285, height: 1.15, explodedPos: [0, 1.48, 0.15], assembledPos: [0, 0.38, -0.15] },
  // 2. Anodized Keyboard Deck & Trackpad
  { u0: 0.22, v0: 0.24, u1: 0.78, v1: 0.47, height: 1.15, explodedPos: [0, 0.72, 0.1], assembledPos: [0, -0.18, 0.05] },
  // 3. Logic Board + M-Series Pro Silicon + Dual Radial Fans
  { u0: 0.25, v0: 0.43, u1: 0.75, v1: 0.625, height: 1.0, explodedPos: [0, 0.0, 0.05], assembledPos: [0, -0.25, 0.0] },
  // 4. 6-Cell Li-Po Battery Pack
  { u0: 0.25, v0: 0.58, u1: 0.74, v1: 0.755, height: 0.92, explodedPos: [0, -0.68, 0.0], assembledPos: [0, -0.3, -0.04] },
  // 5. Space Black Unibody Bottom Chassis
  { u0: 0.22, v0: 0.70, u1: 0.78, v1: 0.95, height: 1.25, explodedPos: [0, -1.35, -0.1], assembledPos: [0, -0.36, -0.08] },
];

export default function ThreeProductStage({
  scrollProgress,
  mode,
  pointer,
  reducedMotion,
}: ThreeProductStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ scrollProgress, mode, pointer, reducedMotion });
  stateRef.current = { scrollProgress, mode, pointer, reducedMotion };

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
    camera.position.set(0, 0.05, 7.6);

    const phoneRoot = new THREE.Group();
    const macRoot = new THREE.Group();
    scene.add(phoneRoot, macRoot);

    const disposables: THREE.Texture[] = [];
    const phoneLayerMeshes: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; spec: LayerSpec }[] = [];
    const macLayerMeshes: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; spec: LayerSpec }[] = [];

    let phoneAssembled: THREE.Mesh | null = null;
    let phoneAssembledMat: THREE.MeshBasicMaterial | null = null;
    let macAssembled: THREE.Mesh | null = null;
    let macAssembledMat: THREE.MeshBasicMaterial | null = null;

    // Rose-burgundy light streaks for iPhone
    const roseStreakTex = createLightStreakTexture('244, 63, 94');
    disposables.push(roseStreakTex);
    const roseStreakMat = new THREE.MeshBasicMaterial({
      map: roseStreakTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    [-0.9, -0.1, 0.7].forEach((sy, idx) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 0.22), roseStreakMat);
      m.position.set(0, sy, -0.45 + idx * 0.12);
      phoneRoot.add(m);
    });

    // Cool cyan light streaks for MacBook
    const cyanStreakTex = createLightStreakTexture('56, 189, 248');
    disposables.push(cyanStreakTex);
    const cyanStreakMat = new THREE.MeshBasicMaterial({
      map: cyanStreakTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    [-0.8, 0.0, 0.8].forEach((sy, idx) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 0.2), cyanStreakMat);
      m.position.set(0, sy, -0.45 + idx * 0.12);
      macRoot.add(m);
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

    // Load iPhone Start + 7 Exploded Layers
    loadImg(iphoneStartUrl, (img) => {
      const { texture, aspect } = createKeyedSliceTexture(img, 0.02, 0.02, 0.98, 0.98, 8, 28);
      disposables.push(texture);
      phoneAssembledMat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 1,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const h = 3.45;
      phoneAssembled = new THREE.Mesh(new THREE.PlaneGeometry(h * aspect, h), phoneAssembledMat);
      phoneAssembled.renderOrder = 10;
      phoneRoot.add(phoneAssembled);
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
        phoneRoot.add(mesh);
        phoneLayerMeshes.push({ mesh, mat, spec });
      });
    });

    // Load MacBook Start + 5 Exploded Layers
    loadImg(macbookStartUrl, (img) => {
      const { texture, aspect } = createKeyedSliceTexture(img, 0.14, 0.06, 0.86, 0.94, 8, 26);
      disposables.push(texture);
      macAssembledMat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 1,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const h = 3.2;
      macAssembled = new THREE.Mesh(new THREE.PlaneGeometry(h * aspect, h), macAssembledMat);
      macAssembled.renderOrder = 10;
      macRoot.add(macAssembled);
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
        macRoot.add(mesh);
        macLayerMeshes.push({ mesh, mat, spec });
      });
    });

    let rafId = 0;
    const cur = {
      phoneX: 0,
      phoneSpread: 0,
      phoneAssembledA: 1,
      phoneLayersA: 0,
      phoneRotY: 0,
      macX: 0,
      macSpread: 0,
      macAssembledA: 1,
      macLayersA: 0,
      macRotY: 0,
      camZ: 7.6,
      roseStreak: 0,
      cyanStreak: 0,
    };

    const evaluateSingleDevice = (p: number, isCompact: boolean) => {
      if (p < 0.14) {
        return {
          spread: 0,
          assembledA: 1,
          layersA: 0,
          rotY: lerp(-0.14, 0.16, smoothstep(0, 0.14, p)),
          camZ: isCompact ? 9.2 : 6.8,
          streak: 0,
        };
      }
      if (p < 0.36) {
        const t = smoothstep(0.14, 0.36, p);
        return {
          spread: t,
          assembledA: 1 - smoothstep(0.0, 0.35, t),
          layersA: smoothstep(0.0, 0.35, t),
          rotY: lerp(0.16, 0.08, t),
          camZ: lerp(isCompact ? 9.2 : 6.8, isCompact ? 11.4 : 8.4, t),
          streak: t * 0.6,
        };
      }
      if (p < 0.68) {
        const t = smoothstep(0.36, 0.68, p);
        return {
          spread: 1,
          assembledA: 0,
          layersA: 1,
          rotY: lerp(0.08, -0.14, t),
          camZ: isCompact ? 10.6 : 7.8,
          streak: 0.65,
        };
      }
      if (p < 0.88) {
        const t = smoothstep(0.68, 0.88, p);
        return {
          spread: 1 - t,
          assembledA: smoothstep(0.62, 1.0, t),
          layersA: 1 - smoothstep(0.65, 1.0, t),
          rotY: lerp(-0.14, 0.18, t),
          camZ: lerp(isCompact ? 10.6 : 7.8, isCompact ? 9.2 : 6.8, t),
          streak: (1 - t) * 0.5,
        };
      }
      const t = smoothstep(0.88, 1.0, p);
      return {
        spread: 0,
        assembledA: 1,
        layersA: 0,
        rotY: lerp(0.18, -0.15, t),
        camZ: isCompact ? 9.0 : 6.6,
        streak: 0,
      };
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const { scrollProgress: sp, mode: m, pointer: ptr, reducedMotion: rm } = stateRef.current;

      const isCompact = container.clientWidth < 768;
      const pTotal = clamp01(sp);

      let tPhoneX = 0;
      let tPhoneSpread = 0;
      let tPhoneAssembledA = 0;
      let tPhoneLayersA = 0;
      let tPhoneRotY = 0;
      let tRoseStreak = 0;

      let tMacX = 0;
      let tMacSpread = 0;
      let tMacAssembledA = 0;
      let tMacLayersA = 0;
      let tMacRotY = 0;
      let tCyanStreak = 0;

      let tCamZ = isCompact ? 9.8 : 7.6;

      if (m === 'iphone') {
        const st = evaluateSingleDevice(pTotal, isCompact);
        tPhoneX = 0;
        tPhoneSpread = st.spread;
        tPhoneAssembledA = st.assembledA;
        tPhoneLayersA = st.layersA;
        tPhoneRotY = st.rotY;
        tRoseStreak = st.streak;
        tCamZ = st.camZ;
        tMacX = -9;
      } else if (m === 'macbook') {
        const st = evaluateSingleDevice(pTotal, isCompact);
        tMacX = 0;
        tMacSpread = st.spread;
        tMacAssembledA = st.assembledA;
        tMacLayersA = st.layersA;
        tMacRotY = st.rotY;
        tCyanStreak = st.streak;
        tCamZ = st.camZ;
        tPhoneX = 9;
      } else {
        // 'auto' — Both Devices: Duo Intro -> iPhone Explode/Reassemble -> MacBook Explode/Reassemble -> Duo Finale
        if (pTotal < 0.14) {
          const p = smoothstep(0, 0.14, pTotal);
          tMacX = lerp(isCompact ? -1.1 : -1.75, isCompact ? -1.0 : -1.55, p);
          tPhoneX = lerp(isCompact ? 1.2 : 1.95, isCompact ? 1.1 : 1.75, p);
          tMacAssembledA = 1;
          tPhoneAssembledA = 1;
          tCamZ = isCompact ? 10.6 : 8.2;
        } else if (pTotal < 0.52) {
          // iPhone 7-Layer Exploded Choreography
          const localP = (pTotal - 0.14) / 0.38;
          const st = evaluateSingleDevice(localP, isCompact);
          tPhoneX = 0;
          tPhoneSpread = st.spread;
          tPhoneAssembledA = st.assembledA;
          tPhoneLayersA = st.layersA;
          tPhoneRotY = st.rotY;
          tRoseStreak = st.streak;
          tCamZ = st.camZ;
          tMacX = -6.5;
        } else if (pTotal < 0.88) {
          // MacBook Pro 5-Layer Exploded Choreography
          const localP = (pTotal - 0.52) / 0.36;
          const st = evaluateSingleDevice(localP, isCompact);
          tMacX = 0;
          tMacSpread = st.spread;
          tMacAssembledA = st.assembledA;
          tMacLayersA = st.layersA;
          tMacRotY = st.rotY;
          tCyanStreak = st.streak;
          tCamZ = st.camZ;
          tPhoneX = 6.5;
        } else {
          // Final Duo Reveal
          const p = smoothstep(0.88, 1.0, pTotal);
          tMacX = lerp(-4.0, isCompact ? -1.0 : -1.55, p);
          tPhoneX = lerp(4.0, isCompact ? 1.1 : 1.75, p);
          tMacAssembledA = 1;
          tPhoneAssembledA = 1;
          tCamZ = isCompact ? 10.6 : 8.2;
        }
      }

      const d = rm ? 1 : 0.12;
      cur.phoneX = lerp(cur.phoneX, tPhoneX, d);
      cur.phoneSpread = lerp(cur.phoneSpread, tPhoneSpread, d);
      cur.phoneAssembledA = lerp(cur.phoneAssembledA, tPhoneAssembledA, d);
      cur.phoneLayersA = lerp(cur.phoneLayersA, tPhoneLayersA, d);
      cur.phoneRotY = lerp(cur.phoneRotY, tPhoneRotY + ptr.x * 0.1, d);
      cur.roseStreak = lerp(cur.roseStreak, tRoseStreak, d);

      cur.macX = lerp(cur.macX, tMacX, d);
      cur.macSpread = lerp(cur.macSpread, tMacSpread, d);
      cur.macAssembledA = lerp(cur.macAssembledA, tMacAssembledA, d);
      cur.macLayersA = lerp(cur.macLayersA, tMacLayersA, d);
      cur.macRotY = lerp(cur.macRotY, tMacRotY + ptr.x * 0.08, d);
      cur.cyanStreak = lerp(cur.cyanStreak, tCyanStreak, d);

      cur.camZ = lerp(cur.camZ, tCamZ, d);

      // Update iPhone
      phoneRoot.position.set(cur.phoneX, 0, 0);
      phoneRoot.rotation.set(ptr.y * 0.05, cur.phoneRotY, 0);
      roseStreakMat.opacity = cur.roseStreak;

      if (phoneAssembled && phoneAssembledMat) {
        phoneAssembledMat.opacity = cur.phoneAssembledA;
        phoneAssembled.visible = cur.phoneAssembledA > 0.01;
      }
      phoneLayerMeshes.forEach(({ mesh, mat, spec }) => {
        mat.opacity = cur.phoneLayersA;
        mesh.visible = cur.phoneLayersA > 0.01;
        mesh.position.set(
          lerp(spec.assembledPos[0], spec.explodedPos[0], cur.phoneSpread),
          lerp(spec.assembledPos[1], spec.explodedPos[1], cur.phoneSpread),
          lerp(spec.assembledPos[2], spec.explodedPos[2], cur.phoneSpread)
        );
      });

      // Update MacBook
      macRoot.position.set(cur.macX, 0, 0);
      macRoot.rotation.set(ptr.y * 0.05, cur.macRotY, 0);
      cyanStreakMat.opacity = cur.cyanStreak;

      if (macAssembled && macAssembledMat) {
        macAssembledMat.opacity = cur.macAssembledA;
        macAssembled.visible = cur.macAssembledA > 0.01;
      }
      macLayerMeshes.forEach(({ mesh, mat, spec }) => {
        mat.opacity = cur.macLayersA;
        mesh.visible = cur.macLayersA > 0.01;
        mesh.position.set(
          lerp(spec.assembledPos[0], spec.explodedPos[0], cur.macSpread),
          lerp(spec.assembledPos[1], spec.explodedPos[1], cur.macSpread),
          lerp(spec.assembledPos[2], spec.explodedPos[2], cur.macSpread)
        );
      });

      camera.position.set(0, 0.05, cur.camZ);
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
  }, []);

  return <div ref={containerRef} className="w-full h-full relative" />;
}
