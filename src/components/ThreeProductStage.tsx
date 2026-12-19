import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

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

function createRoundedRectShape(width: number, height: number, radius: number) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function createExtrudedPanel(
  width: number,
  height: number,
  depth: number,
  radius: number,
  material: THREE.Material,
  bevelSize = 0.015
) {
  const shape = createRoundedRectShape(width, height, radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 18,
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

function createHollowFrame(
  width: number,
  height: number,
  thickness: number,
  depth: number,
  radius: number,
  material: THREE.Material
) {
  const outer = createRoundedRectShape(width, height, radius);
  const inner = createRoundedRectShape(
    width - thickness * 2,
    height - thickness * 2,
    Math.max(0.04, radius - thickness * 0.6)
  );
  outer.holes.push(inner);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 18,
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

function createOLEDTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#040205';
  ctx.fillRect(0, 0, 512, 1024);

  const grad = ctx.createRadialGradient(256, 490, 30, 256, 490, 420);
  grad.addColorStop(0, 'rgba(244, 63, 94, 0.78)');
  grad.addColorStop(0.45, 'rgba(136, 19, 55, 0.48)');
  grad.addColorStop(1, 'rgba(4, 2, 5, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 240 + i * 145);
    ctx.bezierCurveTo(180, 120 + i * 120, 330, 740 - i * 80, 512, 460 + i * 95);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(251, 113, 133, 0.85)' : 'rgba(244, 63, 94, 0.55)';
    ctx.lineWidth = 7 - i;
    ctx.stroke();
  }

  // Dynamic Island
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.roundRect(174, 28, 164, 34, 17);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShieldTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 1024);
  grad.addColorStop(0, '#3f3f46');
  grad.addColorStop(0.5, '#27272a');
  grad.addColorStop(1, '#52525b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle brushed metal plate & thermal graphite sheet
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.roundRect(42, 70, 428, 884, 24);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 3;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPCBTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(0, 0, 512, 1024);

  // Copper/gold micro-traces
  ctx.strokeStyle = 'rgba(217, 159, 68, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 36; i < 988; i += 24) {
    ctx.beginPath();
    ctx.moveTo(20, i);
    ctx.lineTo(190, i);
    ctx.lineTo(220, i + 12);
    ctx.lineTo(492, i + 12);
    ctx.stroke();
  }

  // SMD Chips
  for (let x = 36; x < 450; x += 62) {
    for (let y = 44; y < 940; y += 72) {
      if (x > 130 && x < 380 && y > 340 && y < 560) continue;
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(x, y, 34, 24);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(x, y, 5, 24);
      ctx.fillRect(x + 29, y, 5, 24);
    }
  }

  // Central Pro Neural Silicon SoC
  const chipGrad = ctx.createLinearGradient(166, 370, 346, 550);
  chipGrad.addColorStop(0, '#f59e0b');
  chipGrad.addColorStop(0.5, '#fde68a');
  chipGrad.addColorStop(1, '#b45309');
  ctx.fillStyle = chipGrad;
  ctx.beginPath();
  ctx.roundRect(166, 370, 180, 180, 14);
  ctx.fill();

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRO', 256, 452);
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('SILICON', 256, 482);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBatteryTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 512, 1024);

  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 988);

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '600 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Rechargeable', 256, 430);
  ctx.fillText('Li-ion Battery', 256, 470);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '500 22px sans-serif';
  ctx.fillText('3.88V  •  18.2Wh', 256, 516);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 0.2, 7.6);

    // Pitch-Black Studio Lighting + Burgundy/Rose Metallic Rim Lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(3.5, 5, 6);
    scene.add(keyLight);

    const roseRimLeft = new THREE.DirectionalLight(0xf43f5e, 2.8);
    roseRimLeft.position.set(-5, 2, -2);
    scene.add(roseRimLeft);

    const burgundyRimRight = new THREE.DirectionalLight(0xe11d48, 2.2);
    burgundyRimRight.position.set(5, -1, -3);
    scene.add(burgundyRimRight);

    // Materials
    const burgundyTitaniumMat = new THREE.MeshStandardMaterial({
      color: 0x6b1229,
      metalness: 0.9,
      roughness: 0.2,
    });
    const burgundyMatteGlassMat = new THREE.MeshStandardMaterial({
      color: 0x4b0b1d,
      metalness: 0.42,
      roughness: 0.26,
    });
    const darkAnodizedMat = new THREE.MeshStandardMaterial({
      color: 0x090b10,
      metalness: 0.85,
      roughness: 0.32,
    });
    const sapphireGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x090d16,
      metalness: 0.15,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 0.98,
    });

    const oledTex = createOLEDTexture();
    const oledMat = new THREE.MeshStandardMaterial({
      map: oledTex,
      emissive: 0xffffff,
      emissiveMap: oledTex,
      emissiveIntensity: 0.95,
      roughness: 0.1,
      metalness: 0.08,
    });

    const shieldTex = createShieldTexture();
    const shieldMat = new THREE.MeshStandardMaterial({
      map: shieldTex,
      metalness: 0.78,
      roughness: 0.28,
    });

    const pcbTex = createPCBTexture();
    const pcbMat = new THREE.MeshStandardMaterial({
      map: pcbTex,
      metalness: 0.48,
      roughness: 0.38,
    });

    const batteryTex = createBatteryTexture();
    const batteryMat = new THREE.MeshStandardMaterial({
      map: batteryTex,
      metalness: 0.45,
      roughness: 0.4,
    });

    // =========================================================
    // 7 INDEPENDENT IPHONE 18 PRO MAX BURGUNDY COMPONENTS
    // =========================================================
    const phoneRoot = new THREE.Group();
    scene.add(phoneRoot);

    // 1. Front OLED Display
    const frontDisplay = createExtrudedPanel(1.46, 3.02, 0.04, 0.23, darkAnodizedMat, 0.012);
    const oledFace = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 2.92), oledMat);
    oledFace.position.z = 0.034;
    frontDisplay.add(oledFace);
    phoneRoot.add(frontDisplay);

    // 2. Display Shield Plate
    const displayShield = createExtrudedPanel(1.38, 2.88, 0.028, 0.18, shieldMat, 0.008);
    phoneRoot.add(displayShield);

    // 3. Motherboard / Logic Board
    const motherboard = createExtrudedPanel(0.58, 2.15, 0.042, 0.05, pcbMat, 0.008);
    phoneRoot.add(motherboard);

    // 4. Rechargeable Li-ion Battery
    const battery = createExtrudedPanel(0.86, 1.85, 0.068, 0.07, batteryMat, 0.01);
    phoneRoot.add(battery);

    // 5. Triple Camera Assembly (elevated module)
    const cameraAssembly = new THREE.Group();
    const camHousing = createExtrudedPanel(0.82, 0.82, 0.08, 0.17, burgundyTitaniumMat, 0.015);
    cameraAssembly.add(camHousing);

    const addCamLens = (lx: number, ly: number) => {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.15, 0.1, 32),
        burgundyTitaniumMat
      );
      ring.rotation.x = Math.PI / 2;
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.11, 32),
        sapphireGlassMat
      );
      glass.rotation.x = Math.PI / 2;
      g.add(ring, glass);
      g.position.set(lx, ly, -0.04);
      cameraAssembly.add(g);
    };
    addCamLens(-0.18, 0.18);
    addCamLens(-0.18, -0.18);
    addCamLens(0.18, 0.0);

    const flash = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.09, 20),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.45 })
    );
    flash.rotation.x = Math.PI / 2;
    flash.position.set(0.2, 0.24, -0.04);
    cameraAssembly.add(flash);
    phoneRoot.add(cameraAssembly);

    // 6. Internal Burgundy Titanium Chassis (Hollow CNC Frame)
    const titaniumChassis = createHollowFrame(1.54, 3.1, 0.095, 0.14, 0.26, burgundyTitaniumMat);
    phoneRoot.add(titaniumChassis);

    // 7. Rear Burgundy Glass Panel
    const rearGlass = createExtrudedPanel(1.48, 3.04, 0.042, 0.24, burgundyMatteGlassMat, 0.014);
    const rearPlateau = createExtrudedPanel(1.26, 0.88, 0.03, 0.18, burgundyTitaniumMat, 0.01);
    rearPlateau.position.set(0, 0.94, -0.035);
    rearGlass.add(rearPlateau);
    phoneRoot.add(rearGlass);

    // Pink-Burgundy Horizontal Light Streaks (visible during disassembly)
    const streakTex = createLightStreakTexture();
    const streakMat = new THREE.MeshBasicMaterial({
      map: streakTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const streaks: THREE.Mesh[] = [];
    [-0.9, -0.15, 0.65].forEach((sy, idx) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.28), streakMat);
      m.position.set(0, sy, -0.35 + idx * 0.25);
      phoneRoot.add(m);
      streaks.push(m);
    });

    // Subtle Reflective Studio Floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x050205,
      metalness: 0.92,
      roughness: 0.22,
    });
    const studioFloor = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), floorMat);
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.y = -2.05;
    scene.add(studioFloor);

    // Smooth Scroll-Linked Render Loop (NO AUTOPLAY)
    let rafId = 0;
    const cur = {
      camX: 0,
      camY: 0.18,
      camZ: 7.4,
      lookX: 0,
      lookY: 0,
      rotY: 0.22,
      rotX: 0.04,
      spread: 0,
      camLift: 0,
      streakOpacity: 0,
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const { scrollProgress: sp, mode: m, pointer: ptr, reducedMotion: rm } = stateRef.current;

      const isCompact = container.clientWidth < 768;
      const effectiveProgress = m === 'iphone' ? 0.45 : clamp01(sp);

      // 6-SCENE SCROLL-CONTROLLED CHOREOGRAPHY
      let targetSpread = 0;
      let targetCamLift = 0;
      let targetRotY = 0.22;
      let targetRotX = 0.04;
      let targetCamX = 0;
      let targetCamY = 0.15;
      let targetCamZ = isCompact ? 9.6 : 7.2;
      let targetLookX = 0;
      let targetLookY = 0;
      let targetStreak = 0;

      if (effectiveProgress < 0.14) {
        // SCENE 1: Initial Assembled Burgundy iPhone (slow 3D rotation)
        const p = smoothstep(0, 0.14, effectiveProgress);
        targetRotY = lerp(-0.25, 0.35, p);
        targetSpread = 0;
      } else if (effectiveProgress < 0.34) {
        // SCENE 2: Scroll to Disassemble
        const p = smoothstep(0.14, 0.34, effectiveProgress);
        targetSpread = p;
        targetCamLift = p * 0.72;
        targetRotY = lerp(0.35, 0.52, p);
        targetCamZ = lerp(isCompact ? 9.6 : 7.2, isCompact ? 11.4 : 8.6, p);
        targetStreak = p * 0.55;
      } else if (effectiveProgress < 0.56) {
        // SCENE 3: Full 7-Layer Exploded View (Camera slowly travels around)
        const p = smoothstep(0.34, 0.56, effectiveProgress);
        targetSpread = 1;
        targetCamLift = 0.72;
        targetRotY = lerp(0.52, -0.45, p);
        targetRotX = lerp(0.04, 0.12, Math.sin(p * Math.PI));
        targetCamZ = isCompact ? 11.6 : 8.8;
        targetStreak = 0.65;
      } else if (effectiveProgress < 0.76) {
        // SCENE 4: Component Details (Camera zooms to Triple Camera -> Motherboard -> Battery -> Chassis)
        const p = smoothstep(0.56, 0.76, effectiveProgress);
        targetSpread = 1;
        targetCamLift = 0.72;
        targetRotY = lerp(-0.45, 0.28, p);
        targetCamZ = isCompact ? 7.2 : 5.1;
        targetStreak = 0.45;
        if (p < 0.28) {
          targetLookX = 0.15;
          targetLookY = 0.95;
        } else if (p < 0.55) {
          targetLookX = -0.65;
          targetLookY = 0.0;
        } else if (p < 0.8) {
          targetLookX = 0.1;
          targetLookY = -0.2;
        } else {
          targetLookX = 0.95;
          targetLookY = 0.0;
        }
      } else if (effectiveProgress < 0.91) {
        // SCENE 5: Reassembly (All 7 components return smoothly)
        const p = smoothstep(0.76, 0.91, effectiveProgress);
        targetSpread = 1 - p;
        targetCamLift = (1 - p) * 0.72;
        targetRotY = lerp(0.28, 0.4, p);
        targetCamZ = lerp(isCompact ? 7.2 : 5.1, isCompact ? 9.6 : 7.2, p);
        targetStreak = (1 - p) * 0.45;
      } else {
        // SCENE 6: Final Hero Shot (Front & Rear Burgundy Rotation)
        const p = smoothstep(0.91, 1.0, effectiveProgress);
        targetSpread = 0;
        targetRotY = lerp(0.4, Math.PI + 0.35, p);
        targetCamZ = isCompact ? 9.2 : 6.9;
      }

      const d = rm ? 1 : 0.12;
      cur.spread = lerp(cur.spread, targetSpread, d);
      cur.camLift = lerp(cur.camLift, targetCamLift, d);
      cur.rotY = lerp(cur.rotY, targetRotY + ptr.x * 0.12, d);
      cur.rotX = lerp(cur.rotX, targetRotX + ptr.y * 0.06, d);
      cur.camX = lerp(cur.camX, targetCamX, d);
      cur.camY = lerp(cur.camY, targetCamY, d);
      cur.camZ = lerp(cur.camZ, targetCamZ, d);
      cur.lookX = lerp(cur.lookX, targetLookX, d);
      cur.lookY = lerp(cur.lookY, targetLookY, d);
      cur.streakOpacity = lerp(cur.streakOpacity, targetStreak, d);

      const s = cur.spread;

      // Exact 7-Layer Parallel Horizontal Alignment (Left -> Right matching reference image)
      // 1. Front OLED Display (far left)
      frontDisplay.position.set(-2.35 * s, 0, 0.15 * s);
      // 2. Display Shield
      displayShield.position.set(-1.55 * s, 0, 0.08 * s);
      // 3. Motherboard
      motherboard.position.set(-0.78 * s, 0.05 * s, 0);
      // 4. Triple Camera Assembly (elevated above battery)
      cameraAssembly.position.set(
        lerp(-0.32, 0.05, s),
        lerp(0.98, 0.96 + cur.camLift * 0.32, s),
        lerp(-0.08, -0.05, s)
      );
      // 5. Li-ion Battery
      battery.position.set(lerp(-0.1, 0.05, s), lerp(-0.22, -0.34, s), 0);
      // 6. Internal Titanium Chassis
      titaniumChassis.position.set(0.92 * s, 0, -0.06 * s);
      // 7. Rear Burgundy Glass (far right)
      rearGlass.position.set(1.85 * s, 0, -0.14 * s);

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
      cancelAnimationFrame(rafId);
      ro.disconnect();
      pmrem.dispose();
      envTex.dispose();
      oledTex.dispose();
      shieldTex.dispose();
      pcbTex.dispose();
      batteryTex.dispose();
      streakTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="w-full h-full relative" />;
}
