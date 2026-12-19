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
    curveSegments: 16,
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
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

function createKeyboardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, 0, 1024, 512);

  // 6 rows of backlit Apple Magic Keyboard keys
  const rows = [14, 14, 13, 12, 11, 8];
  const rowY = [28, 102, 176, 250, 324, 398];
  const keyH = 58;

  rows.forEach((count, rIdx) => {
    const padX = 24;
    const totalW = 1024 - padX * 2;
    const gap = 10;
    const keyW = (totalW - gap * (count - 1)) / count;
    for (let c = 0; c < count; c++) {
      const x = padX + c * (keyW + gap);
      const y = rowY[rIdx];
      ctx.fillStyle = '#181c24';
      ctx.beginPath();
      ctx.roundRect(x, y, keyW, keyH, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOLEDTexture(variant: 'iphone' | 'macbook') {
  const canvas = document.createElement('canvas');
  canvas.width = variant === 'iphone' ? 512 : 1024;
  canvas.height = variant === 'iphone' ? 1024 : 640;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#030305';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (variant === 'iphone') {
    const grad = ctx.createRadialGradient(
      canvas.width * 0.5,
      canvas.height * 0.48,
      30,
      canvas.width * 0.5,
      canvas.height * 0.48,
      canvas.width * 0.85
    );
    grad.addColorStop(0, 'rgba(225, 29, 72, 0.72)');
    grad.addColorStop(0.45, 'rgba(136, 19, 55, 0.45)');
    grad.addColorStop(1, 'rgba(5, 2, 6, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Luminous burgundy silk waves
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, canvas.height * (0.25 + i * 0.14));
      ctx.bezierCurveTo(
        canvas.width * 0.35,
        canvas.height * (0.12 + i * 0.12),
        canvas.width * 0.65,
        canvas.height * (0.72 - i * 0.08),
        canvas.width,
        canvas.height * (0.45 + i * 0.1)
      );
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(251, 113, 133, 0.65)' : 'rgba(244, 63, 94, 0.45)';
      ctx.lineWidth = 6 - i;
      ctx.stroke();
    }

    // Dynamic Island
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.roundRect(canvas.width * 0.34, 28, canvas.width * 0.32, 34, 17);
    ctx.fill();
  } else {
    const grad = ctx.createRadialGradient(
      canvas.width * 0.5,
      canvas.height * 0.5,
      40,
      canvas.width * 0.5,
      canvas.height * 0.5,
      canvas.width * 0.65
    );
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
    grad.addColorStop(0.45, 'rgba(159, 18, 57, 0.38)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(0, canvas.height * (0.78 - i * 0.1));
      ctx.bezierCurveTo(
        canvas.width * 0.3,
        canvas.height * (0.2 + i * 0.09),
        canvas.width * 0.7,
        canvas.height * (0.85 - i * 0.1),
        canvas.width,
        canvas.height * (0.3 + i * 0.08)
      );
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(125, 211, 252, 0.5)' : 'rgba(251, 113, 133, 0.45)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Subtle macOS-style dock bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.roundRect(canvas.width * 0.28, canvas.height - 46, canvas.width * 0.44, 24, 12);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPCBTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0d1117';
  ctx.fillRect(0, 0, 512, 512);

  // Fine copper & gold micro-traces
  ctx.strokeStyle = 'rgba(217, 159, 68, 0.32)';
  ctx.lineWidth = 2;
  for (let i = 24; i < 488; i += 22) {
    ctx.beginPath();
    ctx.moveTo(20, i);
    ctx.lineTo(180, i);
    ctx.lineTo(210, i + 10);
    ctx.lineTo(492, i + 10);
    ctx.stroke();
  }

  // SMD components
  ctx.fillStyle = '#1f2937';
  for (let x = 40; x < 460; x += 48) {
    for (let y = 40; y < 460; y += 56) {
      if (x > 170 && x < 340 && y > 170 && y < 340) continue;
      ctx.fillRect(x, y, 22, 14);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(x, y, 4, 14);
      ctx.fillRect(x + 18, y, 4, 14);
      ctx.fillStyle = '#1f2937';
    }
  }

  // Central Pro Silicon Die
  const chipGrad = ctx.createLinearGradient(196, 196, 316, 316);
  chipGrad.addColorStop(0, '#f59e0b');
  chipGrad.addColorStop(0.5, '#fde68a');
  chipGrad.addColorStop(1, '#b45309');
  ctx.fillStyle = chipGrad;
  ctx.beginPath();
  ctx.roundRect(196, 196, 120, 120, 12);
  ctx.fill();

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRO', 256, 250);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('SILICON', 256, 272);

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
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(
      36,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 0.7, 9.2);

    // Studio Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 6, 6);
    scene.add(keyLight);

    const burgundyRim = new THREE.DirectionalLight(0xf43f5e, 2.4);
    burgundyRim.position.set(-5, 3, -4);
    scene.add(burgundyRim);

    const cyanFill = new THREE.DirectionalLight(0x38bdf8, 1.5);
    cyanFill.position.set(5, -2, 3);
    scene.add(cyanFill);

    // Shared Materials
    const spaceBlackMat = new THREE.MeshStandardMaterial({
      color: 0x161922,
      metalness: 0.9,
      roughness: 0.24,
    });
    const darkAnodizedMat = new THREE.MeshStandardMaterial({
      color: 0x0b0d12,
      metalness: 0.85,
      roughness: 0.35,
    });
    const burgundyTitaniumMat = new THREE.MeshStandardMaterial({
      color: 0x6b1229,
      metalness: 0.88,
      roughness: 0.22,
    });
    const burgundyMatteGlassMat = new THREE.MeshStandardMaterial({
      color: 0x4b0b1d,
      metalness: 0.45,
      roughness: 0.28,
    });
    const copperCoilMat = new THREE.MeshStandardMaterial({
      color: 0xd98a3c,
      metalness: 0.94,
      roughness: 0.2,
    });
    const batteryMat = new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      metalness: 0.65,
      roughness: 0.35,
    });
    const sapphireGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.15,
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 0.95,
    });

    const pcbTex = createPCBTexture();
    const pcbMat = new THREE.MeshStandardMaterial({
      map: pcbTex,
      metalness: 0.45,
      roughness: 0.42,
    });

    const iphoneScreenTex = createOLEDTexture('iphone');
    const iphoneScreenMat = new THREE.MeshStandardMaterial({
      map: iphoneScreenTex,
      emissive: 0xffffff,
      emissiveMap: iphoneScreenTex,
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.1,
    });

    const macScreenTex = createOLEDTexture('macbook');
    const macScreenMat = new THREE.MeshStandardMaterial({
      map: macScreenTex,
      emissive: 0xffffff,
      emissiveMap: macScreenTex,
      emissiveIntensity: 0.9,
      roughness: 0.1,
      metalness: 0.1,
    });

    // =========================================================
    // 1. SPACE BLACK MACBOOK PRO (Explodable 3D Layers)
    // =========================================================
    const macGroup = new THREE.Group();
    scene.add(macGroup);

    const macBottomShell = createExtrudedPanel(3.4, 2.35, 0.07, 0.14, spaceBlackMat, 0.02);
    macBottomShell.rotation.x = Math.PI / 2;
    macGroup.add(macBottomShell);

    const macBattery = createExtrudedPanel(2.6, 1.05, 0.045, 0.06, batteryMat, 0.01);
    macBattery.rotation.x = Math.PI / 2;
    macBattery.position.set(0, 0.05, 0.42);
    macGroup.add(macBattery);

    const macLogicBoard = createExtrudedPanel(2.4, 0.78, 0.04, 0.05, pcbMat, 0.01);
    macLogicBoard.rotation.x = Math.PI / 2;
    macLogicBoard.position.set(0, 0.06, -0.45);
    macGroup.add(macLogicBoard);

    // Dual Cooling Fans
    const fanGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.04, 24);
    const fanLeft = new THREE.Mesh(fanGeo, darkAnodizedMat);
    fanLeft.position.set(-0.92, 0.08, -0.5);
    const fanRight = new THREE.Mesh(fanGeo, darkAnodizedMat);
    fanRight.position.set(0.92, 0.08, -0.5);
    macGroup.add(fanLeft, fanRight);

    // Keyboard Deck + Trackpad
    const macKeyboardDeck = new THREE.Group();
    const deckBase = createExtrudedPanel(3.38, 2.33, 0.04, 0.14, spaceBlackMat, 0.012);
    deckBase.rotation.x = Math.PI / 2;
    macKeyboardDeck.add(deckBase);

    const keyWell = createExtrudedPanel(2.75, 1.05, 0.018, 0.04, darkAnodizedMat, 0.005);
    keyWell.rotation.x = Math.PI / 2;
    keyWell.position.set(0, 0.025, -0.25);
    macKeyboardDeck.add(keyWell);

    const kbTex = createKeyboardTexture();
    const kbSurface = new THREE.Mesh(
      new THREE.PlaneGeometry(2.68, 1.0),
      new THREE.MeshStandardMaterial({
        map: kbTex,
        emissive: 0xffffff,
        emissiveMap: kbTex,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      })
    );
    kbSurface.rotation.x = -Math.PI / 2;
    kbSurface.position.set(0, 0.042, -0.25);
    macKeyboardDeck.add(kbSurface);

    const trackpad = createExtrudedPanel(1.25, 0.78, 0.012, 0.05, darkAnodizedMat, 0.004);
    trackpad.rotation.x = Math.PI / 2;
    trackpad.position.set(0, 0.024, 0.65);
    macKeyboardDeck.add(trackpad);

    macKeyboardDeck.position.set(0, 0.09, 0);
    macGroup.add(macKeyboardDeck);

    // Hinged Display Lid
    const macLidPivot = new THREE.Group();
    macLidPivot.position.set(0, 0.13, -1.16);
    macGroup.add(macLidPivot);

    const macLidShell = createExtrudedPanel(3.4, 2.35, 0.055, 0.14, spaceBlackMat, 0.016);
    macLidShell.position.set(0, 1.175, 0);
    macLidPivot.add(macLidShell);

    const macDisplay = new THREE.Mesh(new THREE.PlaneGeometry(3.16, 2.08), macScreenMat);
    macDisplay.position.set(0, 1.19, 0.046);
    macLidPivot.add(macDisplay);

    // =========================================================
    // 2. DEEP BURGUNDY IPHONE 18 PRO MAX (Explodable 3D Layers)
    // =========================================================
    const phoneGroup = new THREE.Group();
    scene.add(phoneGroup);

    const phoneBackGlass = createExtrudedPanel(1.48, 3.04, 0.045, 0.24, burgundyMatteGlassMat, 0.015);
    phoneGroup.add(phoneBackGlass);

    const phoneMagSafe = new THREE.Group();
    const coilMesh = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.44, 48), copperCoilMat);
    coilMesh.position.z = 0.032;
    const alignBar = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.22), copperCoilMat);
    alignBar.position.set(0, -0.56, 0.032);
    phoneMagSafe.add(coilMesh, alignBar);
    phoneGroup.add(phoneMagSafe);

    const phoneFrame = createHollowFrame(1.54, 3.1, 0.09, 0.14, 0.26, burgundyTitaniumMat);
    phoneGroup.add(phoneFrame);

    const phoneBattery = createExtrudedPanel(0.92, 1.82, 0.075, 0.08, batteryMat, 0.01);
    phoneBattery.position.set(-0.12, -0.22, 0);
    phoneGroup.add(phoneBattery);

    const phoneLogicBoard = createExtrudedPanel(0.55, 1.55, 0.055, 0.05, pcbMat, 0.008);
    phoneLogicBoard.position.set(0.32, 0.18, 0);
    phoneGroup.add(phoneLogicBoard);

    const phoneDisplay = createExtrudedPanel(1.46, 3.02, 0.045, 0.23, darkAnodizedMat, 0.012);
    const oledFace = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 2.92), iphoneScreenMat);
    oledFace.position.z = 0.036;
    phoneDisplay.add(oledFace);
    phoneGroup.add(phoneDisplay);

    // Detachable Triple-Lens Pro Camera Module
    const phoneCameraPlateau = createExtrudedPanel(0.76, 0.78, 0.06, 0.16, burgundyTitaniumMat, 0.015);
    phoneCameraPlateau.position.set(-0.32, 0.98, -0.06);
    phoneGroup.add(phoneCameraPlateau);

    const createLens = (x: number, y: number) => {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.145, 0.09, 32),
        burgundyTitaniumMat
      );
      ring.rotation.x = Math.PI / 2;
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.115, 0.098, 32),
        sapphireGlassMat
      );
      glass.rotation.x = Math.PI / 2;
      g.add(ring, glass);
      g.position.set(x, y, -0.1);
      return g;
    };

    const lens1 = createLens(-0.48, 1.14);
    const lens2 = createLens(-0.48, 0.8);
    const lens3 = createLens(-0.16, 0.97);
    phoneGroup.add(lens1, lens2, lens3);

    // Animation loop (smooth 60 FPS)
    let rafId = 0;
    const clock = new THREE.Clock();
    const cur = {
      macExplode: 0,
      phoneExplode: 0,
      macX: -2.1,
      macY: -0.4,
      macZ: 0,
      macRotY: 0.35,
      macRotX: 0.16,
      macLid: -0.35,
      phoneX: 2.35,
      phoneY: 0.1,
      phoneZ: 0.25,
      phoneRotY: -0.45,
      phoneRotX: 0.08,
      camX: 0,
      camY: 0.55,
      camZ: 9.2,
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const { scrollProgress: sp, mode: m, pointer: ptr, reducedMotion: rm } = stateRef.current;

      const isCompact = container.clientWidth < 768;
      const baseCamZ = isCompact ? 11.4 : 8.9;

      // Determine target animation state based on scroll or manual mode
      let targetMacExplode = 0;
      let targetPhoneExplode = 0;
      let targetMacX = isCompact ? -1.1 : -2.05;
      let targetMacY = isCompact ? -0.95 : -0.45;
      let targetMacZ = 0;
      let targetMacRotY = 0.36;
      let targetMacRotX = 0.15;
      let targetMacLid = -0.34;

      let targetPhoneX = isCompact ? 1.25 : 2.3;
      let targetPhoneY = isCompact ? 1.05 : 0.1;
      let targetPhoneZ = 0.3;
      let targetPhoneRotY = -0.46;
      let targetPhoneRotX = 0.08;

      let targetCamX = 0;
      let targetCamY = 0.45;
      let targetCamZ = baseCamZ;

      const autoPulse = rm ? 0 : (Math.sin(t * 0.75) * 0.5 + 0.5);

      if (m === 'macbook') {
        targetMacX = 0;
        targetMacY = -0.82;
        targetMacZ = 0.2;
        targetMacRotY = rm ? 0.32 : Math.sin(t * 0.45) * 0.45 + 0.22;
        targetMacRotX = 0.22;
        targetMacLid = -0.28;
        targetMacExplode = Math.max(autoPulse * 0.85, smoothstep(0.05, 0.7, sp));
        targetPhoneX = 9.5;
        targetCamZ = isCompact ? 10.8 : 8.5;
      } else if (m === 'iphone') {
        targetPhoneX = 0;
        targetPhoneY = 0.05;
        targetPhoneZ = 0.6;
        targetPhoneRotY = rm ? -0.35 : Math.sin(t * 0.55) * 0.75;
        targetPhoneExplode = Math.max(autoPulse * 0.9, smoothstep(0.05, 0.7, sp));
        targetMacX = -9.5;
        targetCamZ = isCompact ? 9.2 : 6.9;
      } else if (m === 'duo') {
        targetMacLid = -0.38;
        targetMacRotY = 0.38 + Math.sin(t * 0.35) * 0.12;
        targetPhoneRotY = -0.46 + Math.cos(t * 0.4) * 0.18;
      } else {
        // 'auto' — 4-Act Cinematic Scroll Choreography
        if (sp < 0.25) {
          // Act 1: Combined Entry & Opening
          const p = smoothstep(0, 0.25, sp);
          targetMacX = lerp(isCompact ? -1.4 : -2.6, isCompact ? -0.9 : -1.95, p);
          targetPhoneX = lerp(isCompact ? 1.5 : 2.8, isCompact ? 1.0 : 2.2, p);
          targetMacLid = lerp(Math.PI * 0.48, -0.36, smoothstep(0.02, 0.22, sp));
          targetMacRotY = lerp(0.55, 0.32, p);
          targetPhoneRotY = lerp(-0.85, -0.35, p);
        } else if (sp < 0.55) {
          // Act 2: MacBook Pro 3D Exploded View
          const p = smoothstep(0.25, 0.55, sp);
          targetMacX = lerp(isCompact ? -0.9 : -1.95, 0, smoothstep(0.25, 0.35, sp));
          targetMacY = -0.78;
          targetMacZ = 0.2;
          targetMacRotY = 0.25 + Math.sin(p * Math.PI) * 0.65;
          targetMacRotX = 0.22;
          targetMacLid = -0.28;
          targetMacExplode = Math.sin(p * Math.PI);
          targetPhoneX = isCompact ? 6.5 : 8.5;
          targetCamZ = isCompact ? 10.8 : 8.5;
        } else if (sp < 0.82) {
          // Act 3: iPhone 18 Pro Max Burgundy 3D Exploded View
          const p = smoothstep(0.55, 0.82, sp);
          targetPhoneX = lerp(isCompact ? 3.5 : 4.5, 0, smoothstep(0.55, 0.65, sp));
          targetPhoneY = 0.05;
          targetPhoneZ = 0.8;
          targetPhoneRotY = -0.4 + p * Math.PI * 1.1;
          targetPhoneExplode = Math.sin(p * Math.PI);
          targetMacX = isCompact ? -6.5 : -7.5;
          targetCamZ = isCompact ? 8.6 : 6.5;
        } else {
          // Act 4: Reassembly & Final Duo Reveal
          const p = smoothstep(0.82, 1.0, sp);
          targetMacX = lerp(-4.5, isCompact ? -0.95 : -1.9, p);
          targetPhoneX = lerp(4.5, isCompact ? 1.05 : 2.15, p);
          targetMacLid = -0.34;
          targetMacRotY = lerp(-0.5, 0.34, p);
          targetPhoneRotY = lerp(0.8, -0.42, p);
          targetCamZ = baseCamZ;
        }
      }

      const d = rm ? 1 : 0.085;
      cur.macExplode = lerp(cur.macExplode, targetMacExplode, d);
      cur.phoneExplode = lerp(cur.phoneExplode, targetPhoneExplode, d);
      cur.macX = lerp(cur.macX, targetMacX, d);
      cur.macY = lerp(cur.macY, targetMacY, d);
      cur.macZ = lerp(cur.macZ, targetMacZ, d);
      cur.macRotY = lerp(cur.macRotY, targetMacRotY + ptr.x * 0.14, d);
      cur.macRotX = lerp(cur.macRotX, targetMacRotX + ptr.y * 0.08, d);
      cur.macLid = lerp(cur.macLid, targetMacLid, d);

      cur.phoneX = lerp(cur.phoneX, targetPhoneX, d);
      cur.phoneY = lerp(cur.phoneY, targetPhoneY, d);
      cur.phoneZ = lerp(cur.phoneZ, targetPhoneZ, d);
      cur.phoneRotY = lerp(cur.phoneRotY, targetPhoneRotY + ptr.x * 0.18, d);
      cur.phoneRotX = lerp(cur.phoneRotX, targetPhoneRotX + ptr.y * 0.08, d);

      cur.camX = lerp(cur.camX, targetCamX, d);
      cur.camY = lerp(cur.camY, targetCamY, d);
      cur.camZ = lerp(cur.camZ, targetCamZ, d);

      const floatOffset = rm ? 0 : Math.sin(t * 1.6) * 0.06;

      // Apply MacBook transforms + Exploded Layers
      macGroup.position.set(cur.macX, cur.macY + floatOffset, cur.macZ);
      macGroup.rotation.set(cur.macRotX, cur.macRotY, 0);

      const me = cur.macExplode;
      macBottomShell.position.y = -0.35 * me;
      macBattery.position.y = 0.05 + 0.12 * me;
      macLogicBoard.position.y = 0.06 + 0.42 * me;
      fanLeft.position.y = 0.08 + 0.52 * me;
      fanRight.position.y = 0.08 + 0.52 * me;
      if (!rm) {
        fanLeft.rotation.y = t * 4;
        fanRight.rotation.y = -t * 4;
      }
      macKeyboardDeck.position.y = 0.09 + 0.85 * me;
      macKeyboardDeck.position.z = 0.42 * me;
      macLidPivot.position.y = 0.13 + 1.35 * me;
      macLidPivot.rotation.x = cur.macLid - 0.25 * me;

      // Apply iPhone transforms + Exploded Layers
      phoneGroup.position.set(cur.phoneX, cur.phoneY - floatOffset, cur.phoneZ);
      phoneGroup.rotation.set(cur.phoneRotX, cur.phoneRotY, 0);

      const pe = cur.phoneExplode;
      phoneBackGlass.position.z = -1.25 * pe;
      phoneMagSafe.position.z = -0.78 * pe;
      phoneFrame.position.z = 0;
      phoneBattery.position.z = 0.45 * pe;
      phoneLogicBoard.position.z = 0.82 * pe;
      phoneDisplay.position.z = 1.35 * pe;

      phoneCameraPlateau.position.z = -0.06 - 1.55 * pe;
      lens1.position.z = -0.1 - 1.95 * pe;
      lens2.position.z = -0.1 - 2.1 * pe;
      lens3.position.z = -0.1 - 2.25 * pe;

      camera.position.set(cur.camX, cur.camY, cur.camZ);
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
      cancelAnimationFrame(rafId);
      ro.disconnect();
      pmrem.dispose();
      envTex.dispose();
      pcbTex.dispose();
      kbTex.dispose();
      iphoneScreenTex.dispose();
      macScreenTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="w-full h-full relative" />;
}
