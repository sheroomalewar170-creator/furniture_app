import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FurnitureDesign } from '../types/furniture';
import {
  Eye,
  Box,
  Layers,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Ruler,
} from 'lucide-react';

interface Visualizer3DProps {
  design: FurnitureDesign;
  onUpdateDesign?: (updated: Partial<FurnitureDesign>) => void;
}

const PALETTE_SWATCHES = [
  { id: 'walnut', label: 'Warm Walnut', hex: '#4a332a', rough: 0.52, metal: 0.04, grain: true },
  { id: 'oak', label: 'Natural Oak', hex: '#b08968', rough: 0.58, metal: 0.04, grain: true },
  { id: 'teak', label: 'Golden Teak', hex: '#8a5a36', rough: 0.48, metal: 0.05, grain: true },
  { id: 'slate', label: 'Slate Matte', hex: '#334155', rough: 0.45, metal: 0.08, grain: false },
  { id: 'sky', label: 'Nordic Blue', hex: '#0284c7', rough: 0.25, metal: 0.1, grain: false },
  { id: 'sage', label: 'Sage Green', hex: '#4d7c6f', rough: 0.35, metal: 0.06, grain: false },
  { id: 'white', label: 'Pure White', hex: '#f8fafc', rough: 0.18, metal: 0.08, grain: false },
  { id: 'marble', label: 'Warm Cream', hex: '#e7e0d3', rough: 0.22, metal: 0.08, grain: false },
];

function createProceduralSurfaceTexture(baseHex: string, hasGrain: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  if (hasGrain) {
    ctx.strokeStyle = 'rgba(0,0,0,0.09)';
    ctx.lineWidth = 1.5;
    for (let y = 0; y < 256; y += 5) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) {
        const wave = Math.sin(x * 0.04 + y * 0.15) * 2.2;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    for (let y = 2; y < 256; y += 9) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + 1.5);
      ctx.stroke();
    }
  } else {
    // Subtle micro-matte variation
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    for (let i = 0; i < 400; i++) {
      ctx.fillRect((i * 37) % 256, (i * 73) % 256, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Visualizer3D: React.FC<Visualizer3DProps> = ({ design, onUpdateDesign }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [drawersOpen, setDrawersOpen] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [showMeasurements, setShowMeasurements] = useState(true);

  // Live animation target refs so toggling doors/drawers/explode doesn't rebuild the WebGL context
  const doorsOpenRef = useRef(doorsOpen);
  const drawersOpenRef = useRef(drawersOpen);
  const explodedRef = useRef(exploded);
  doorsOpenRef.current = doorsOpen;
  drawersOpenRef.current = drawersOpen;
  explodedRef.current = exploded;

  const doorsGroupRef = useRef<{ group: THREE.Group; swingDir?: number }[]>([]);
  const drawersGroupRef = useRef<{ group: THREE.Group; origZ: number; openDistance: number }[]>([]);
  const piecesGroupRef = useRef<{ mesh: THREE.Mesh; origPos: THREE.Vector3; explodeDir: THREE.Vector3 }[]>([]);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const initialCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(3, 2.5, 4));
  const initialTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1, 0));

  const activeHex = design.colorCode || '#4a332a';

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(200, container.clientWidth);
    const height = Math.max(200, container.clientHeight);

    // Scale: 1 inch = 0.032 units
    const scale = 0.032;
    const W = Math.max(12, design.widthInches || 48) * scale;
    const H = Math.max(12, design.heightInches || 30) * scale;
    const D = Math.max(10, design.depthInches || 20) * scale;
    const carcassMm = design.carcassBoardThickness === 12 ? 12 : 18;
    const boardCarcass = (carcassMm / 25.4) * scale;
    const boardBack = ((design.backBoardThickness === 6 ? 6 : 12) / 25.4) * scale;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);

    // Camera
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.08, 120);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.domElement.setAttribute('data-design-canvas', 'true');
    const gl = renderer.getContext();
    const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbgInfo ? gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(String(rendererStr));

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // PMREM Environment for natural PBR reflections
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTexture: THREE.Texture | null = null;
    if (!isSoftwareGl) {
      pmrem = new THREE.PMREMGenerator(renderer);
      envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      scene.environmentIntensity = 0.65;
    }

    // OrbitControls (supports touch pinch-to-zoom, 1-finger orbit, 2-finger pan)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 0.8;
    controls.maxDistance = 18;
    controlsRef.current = controls;

    // Studio Lighting (warm key + cool hemisphere fill + rim)
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.45);
    keyLight.position.set(5.5, 9.5, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    fillLight.position.set(-5, 4, -4);
    scene.add(fillLight);

    // Subtle Studio Floor & Grid
    const floorGeo = new THREE.CircleGeometry(9, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.9,
      metalness: 0.05,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.005;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const grid = new THREE.GridHelper(12, 24, 0x1e293b, 0x131c2e);
    grid.position.y = 0;
    scene.add(grid);

    // Materials & Procedural Textures
    const matchedSwatch = PALETTE_SWATCHES.find(
      (s) => s.hex.toLowerCase() === activeHex.toLowerCase()
    );
    const isGlossyFinish =
      design.externalFinish === 'gloss_laminate' ||
      design.externalFinish === 'acrylic' ||
      design.externalFinish === 'paint';
    const isWoodFinish =
      design.externalFinish === 'veneer' ||
      matchedSwatch?.grain === true ||
      ['#4a332a', '#b08968', '#8a5a36'].includes(activeHex.toLowerCase());

    const mainTex = createProceduralSurfaceTexture(activeHex, isWoodFinish);
    const upperHex = design.kitchenConfig?.upperColorCode || '#f8fafc';
    const upperMatched = PALETTE_SWATCHES.find((s) => s.hex.toLowerCase() === upperHex.toLowerCase());
    const upperTex = createProceduralSurfaceTexture(upperHex, upperMatched?.grain === true);

    const shutterRoughness = isGlossyFinish ? 0.16 : matchedSwatch?.rough ?? 0.45;
    const shutterMetalness = isGlossyFinish ? 0.14 : matchedSwatch?.metal ?? 0.05;

    const disposableTextures: THREE.Texture[] = [mainTex, upperTex];
    const disposableMaterials: THREE.Material[] = [floorMat];

    const makeMat = (params: THREE.MeshStandardMaterialParameters) => {
      const m = new THREE.MeshStandardMaterial({ ...params, wireframe });
      disposableMaterials.push(m);
      return m;
    };

    const carcassMat = makeMat({ color: 0x334155, roughness: 0.65, metalness: 0.05 });
    const innerMat = makeMat({ color: 0xd6d3d1, roughness: 0.6, metalness: 0.02 });
    const shutterMat = makeMat({
      map: mainTex,
      roughness: shutterRoughness,
      metalness: shutterMetalness,
    });
    const upperShutterMat = makeMat({
      map: upperTex,
      roughness: isGlossyFinish ? 0.16 : 0.35,
      metalness: 0.08,
    });
    const backMat = makeMat({ color: 0x1e293b, roughness: 0.85 });
    const handleMat = makeMat({ color: 0xd4af37, metalness: 0.88, roughness: 0.22 });
    const steelMat = makeMat({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 });
    const glassMat = makeMat({
      color: 0xbae6fd,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.38,
    });
    const mattressMat = makeMat({ color: 0xf1f5f9, roughness: 0.9, metalness: 0 });
    const drawerBoxMat = makeMat({ color: 0x64748b, roughness: 0.72 });

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    doorsGroupRef.current = [];
    drawersGroupRef.current = [];
    piecesGroupRef.current = [];

    const addPiece = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
      parent: THREE.Group = rootGroup,
      explodeVec = new THREE.Vector3(0, 0, 0)
    ) => {
      const geo = new THREE.BoxGeometry(Math.max(0.005, w), Math.max(0.005, h), Math.max(0.005, d));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      piecesGroupRef.current.push({
        mesh,
        origPos: new THREE.Vector3(x, y, z),
        explodeDir: explodeVec,
      });
      return mesh;
    };

    // =====================================================
    // 1. WARDROBE
    // =====================================================
    if (design.type === 'wardrobe') {
      const sections = Math.max(1, design.wardrobeConfig?.sections || 3);
      const internalW = Math.max(0.2, W - 2 * boardCarcass);
      const sectionW = (internalW - (sections - 1) * boardCarcass) / sections;
      const skirtingH = 3.0 * scale;

      addPiece(boardCarcass, H, D, -W / 2 + boardCarcass / 2, H / 2, 0, carcassMat, rootGroup, new THREE.Vector3(-0.8, 0, 0));
      addPiece(boardCarcass, H, D, W / 2 - boardCarcass / 2, H / 2, 0, carcassMat, rootGroup, new THREE.Vector3(0.8, 0, 0));
      addPiece(internalW, boardCarcass, D, 0, H - boardCarcass / 2, 0, carcassMat, rootGroup, new THREE.Vector3(0, 0.7, 0));
      addPiece(internalW, boardCarcass, D, 0, skirtingH + boardCarcass / 2, 0, carcassMat, rootGroup, new THREE.Vector3(0, -0.5, 0));
      addPiece(internalW, skirtingH, boardCarcass, 0, skirtingH / 2, D / 2 - boardCarcass / 2, carcassMat);
      addPiece(internalW, H - skirtingH, boardBack, 0, skirtingH + (H - skirtingH) / 2, -D / 2 + boardBack / 2, backMat, rootGroup, new THREE.Vector3(0, 0, -0.8));

      for (let i = 1; i < sections; i++) {
        const divX = -internalW / 2 + i * (sectionW + boardCarcass) - boardCarcass / 2;
        const divH = H - skirtingH - 2 * boardCarcass;
        addPiece(boardCarcass, divH, D - boardCarcass, divX, skirtingH + boardCarcass + divH / 2, 0, innerMat);
      }

      const shelvesCount = design.wardrobeConfig?.shelvesCount ?? 6;
      for (let s = 0; s < shelvesCount; s++) {
        const secIndex = s % sections;
        const row = Math.floor(s / sections) + 1;
        const rowsPerCol = Math.max(1, Math.ceil(shelvesCount / sections));
        const shelfX = -internalW / 2 + secIndex * (sectionW + boardCarcass) + sectionW / 2;
        const shelfY = skirtingH + boardCarcass + (row * (H - skirtingH - 2 * boardCarcass)) / (rowsPerCol + 1);
        addPiece(sectionW, boardCarcass, D - boardCarcass * 1.5, shelfX, shelfY, 0, innerMat);
      }

      // Hanging rod in first bay
      const rodGeo = new THREE.CylinderGeometry(0.012, 0.012, sectionW * 0.96, 12);
      const rodMesh = new THREE.Mesh(rodGeo, steelMat);
      rodMesh.rotation.z = Math.PI / 2;
      rodMesh.position.set(-internalW / 2 + sectionW / 2, H * 0.76, 0);
      rootGroup.add(rodMesh);

      // Drawers
      const drawersCount = design.wardrobeConfig?.drawersCount ?? 2;
      for (let d = 0; d < drawersCount; d++) {
        const drawerGroup = new THREE.Group();
        const drawerW = sectionW - 0.015;
        const drawerH = 7.0 * scale;
        const drawerD = D - 0.05;
        const drawerY = skirtingH + boardCarcass + d * (drawerH + 0.01) + drawerH / 2;
        const secIdx = d < 3 ? sections - 1 : Math.max(0, sections - 2);
        const rowInSec = d < 3 ? d : d - 3;
        const drawerX = -internalW / 2 + secIdx * (sectionW + boardCarcass) + sectionW / 2;
        const actualY = skirtingH + boardCarcass + rowInSec * (drawerH + 0.01) + drawerH / 2;

        drawerGroup.position.set(drawerX, actualY || drawerY, 0);
        const frontMesh = new THREE.Mesh(new THREE.BoxGeometry(drawerW, drawerH, boardCarcass), shutterMat);
        frontMesh.position.set(0, 0, D / 2 - boardCarcass / 2);
        drawerGroup.add(frontMesh);

        const handle = new THREE.Mesh(new THREE.BoxGeometry(drawerW * 0.35, 0.014, 0.014), handleMat);
        handle.position.set(0, 0, D / 2 + 0.01);
        drawerGroup.add(handle);

        const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(drawerW - 0.03, drawerH - 0.025, drawerD), drawerBoxMat);
        drawerGroup.add(boxMesh);

        rootGroup.add(drawerGroup);
        drawersGroupRef.current.push({
          group: drawerGroup,
          origZ: 0,
          openDistance: 12 * scale,
        });
      }

      // Doors
      for (let i = 0; i < sections; i++) {
        const doorPivot = new THREE.Group();
        const doorW = W / sections - 0.008;
        const isRightHinge = i % 2 === 1;
        const pivotX = isRightHinge
          ? -W / 2 + (i + 1) * (W / sections)
          : -W / 2 + i * (W / sections);

        doorPivot.position.set(pivotX, skirtingH + (H - skirtingH) / 2, D / 2);
        const doorMesh = new THREE.Mesh(
          new THREE.BoxGeometry(doorW, H - skirtingH - 0.015, boardCarcass),
          shutterMat
        );
        doorMesh.position.set(isRightHinge ? -doorW / 2 : doorW / 2, 0, boardCarcass / 2);
        doorMesh.castShadow = true;
        doorPivot.add(doorMesh);

        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.32, 10), handleMat);
        handle.position.set(isRightHinge ? -doorW + 0.04 : doorW - 0.04, 0, boardCarcass + 0.018);
        doorPivot.add(handle);

        rootGroup.add(doorPivot);
        doorsGroupRef.current.push({ group: doorPivot, swingDir: isRightHinge ? 1 : -1 });
      }
    }

    // =====================================================
    // 2. MODULAR KITCHEN (Straight, L-Shaped, U-Shaped, Parallel)
    // =====================================================
    else if (design.type === 'kitchen') {
      const kCfg = design.kitchenConfig || {
        layoutType: 'l_shaped',
        wingLeftLengthInches: 72,
        wingRightLengthInches: 72,
        countertopHeightInches: 34,
        hasLowerCabinets: true,
        lowerShuttersCount: 6,
        lowerShelvesCount: 4,
        hasWallCabinets: true,
        wallCabinetHeightInches: 28,
        wallCabinetDepthInches: 13,
        upperShuttersCount: 6,
        upperShelvesCount: 4,
        tandemDrawersCount: 3,
        sinkUnitWidthInches: 32,
        cooktopUnitWidthInches: 36,
        shutterFinish: 'acrylic',
        countertopFinish: 'black_galaxy',
      };

      const layout = kCfg.layoutType || 'l_shaped';
      const baseH = Math.max(20, kCfg.countertopHeightInches || design.heightInches || 34) * scale;
      const baseD = Math.max(18, design.depthInches || 24) * scale;
      const wallH = (kCfg.wallCabinetHeightInches || 28) * scale;
      const wallD = (kCfg.wallCabinetDepthInches || 13) * scale;
      const backsplashGap = 18 * scale;
      const wallY = baseH + backsplashGap;
      const hasLower = kCfg.hasLowerCabinets !== false;
      const hasUpper = kCfg.hasWallCabinets !== false;

      const stoneColors: Record<string, number> = {
        black_galaxy: 0x111827,
        carrara_white: 0xf1f5f9,
        quartz_grey: 0x64748b,
        warm_beige: 0xd6c7b2,
      };
      const graniteMat = makeMat({
        color: stoneColors[kCfg.countertopFinish || 'black_galaxy'] ?? 0x111827,
        roughness: 0.14,
        metalness: 0.22,
      });
      const hobMat = makeMat({ color: 0x090d16, roughness: 0.08, metalness: 0.4 });
      const wallBgMat = makeMat({ color: 0x1e293b, roughness: 0.85 });

      const wingLeftLen = Math.max(36, kCfg.wingLeftLengthInches ?? 72) * scale;
      const wingRightLen = Math.max(36, kCfg.wingRightLengthInches ?? 72) * scale;

      const totalLowerShutters = Math.max(0, kCfg.lowerShuttersCount ?? 6);
      const totalUpperShutters = Math.max(0, kCfg.upperShuttersCount ?? 6);
      const totalDrawers = Math.max(0, kCfg.tandemDrawersCount ?? 3);
      const totalLowerShelves = Math.max(0, kCfg.lowerShelvesCount ?? 4);
      const totalUpperShelves = Math.max(0, kCfg.upperShelvesCount ?? 4);

      interface WingSpec {
        len: number;
        x: number;
        z: number;
        rotY: number;
        isMain: boolean;
        hasSink: boolean;
        hasHob: boolean;
        shutterShare: number;
        upperShare: number;
        hasDrawers: boolean;
      }

      const wings: WingSpec[] = [];
      if (layout === 'straight') {
        wings.push({
          len: W,
          x: 0,
          z: 0,
          rotY: 0,
          isMain: true,
          hasSink: true,
          hasHob: true,
          shutterShare: 1,
          upperShare: 1,
          hasDrawers: true,
        });
      } else if (layout === 'l_shaped') {
        const legNet = Math.max(baseD * 1.2, wingLeftLen - baseD);
        wings.push({
          len: W,
          x: 0,
          z: -legNet / 2,
          rotY: 0,
          isMain: true,
          hasSink: false,
          hasHob: true,
          shutterShare: W / (W + legNet),
          upperShare: W / (W + legNet),
          hasDrawers: true,
        });
        wings.push({
          len: legNet,
          x: -W / 2 + baseD / 2,
          z: -legNet / 2 + baseD / 2 + legNet / 2,
          rotY: Math.PI / 2,
          isMain: false,
          hasSink: true,
          hasHob: false,
          shutterShare: legNet / (W + legNet),
          upperShare: legNet / (W + legNet),
          hasDrawers: false,
        });
      } else if (layout === 'u_shaped') {
        const legLNet = Math.max(baseD * 1.2, wingLeftLen - baseD);
        const legRNet = Math.max(baseD * 1.2, wingRightLen - baseD);
        const maxLeg = Math.max(legLNet, legRNet);
        const totalL = W + legLNet + legRNet;
        wings.push({
          len: W,
          x: 0,
          z: -maxLeg / 2,
          rotY: 0,
          isMain: true,
          hasSink: false,
          hasHob: true,
          shutterShare: W / totalL,
          upperShare: W / totalL,
          hasDrawers: true,
        });
        wings.push({
          len: legLNet,
          x: -W / 2 + baseD / 2,
          z: -maxLeg / 2 + baseD / 2 + legLNet / 2,
          rotY: Math.PI / 2,
          isMain: false,
          hasSink: true,
          hasHob: false,
          shutterShare: legLNet / totalL,
          upperShare: legLNet / totalL,
          hasDrawers: false,
        });
        wings.push({
          len: legRNet,
          x: W / 2 - baseD / 2,
          z: -maxLeg / 2 + baseD / 2 + legRNet / 2,
          rotY: -Math.PI / 2,
          isMain: false,
          hasSink: false,
          hasHob: false,
          shutterShare: legRNet / totalL,
          upperShare: legRNet / totalL,
          hasDrawers: false,
        });
      } else {
        // parallel
        const oppLen = Math.max(W * 0.7, wingLeftLen);
        wings.push({
          len: W,
          x: 0,
          z: -0.9,
          rotY: 0,
          isMain: true,
          hasSink: false,
          hasHob: true,
          shutterShare: 0.5,
          upperShare: 0.5,
          hasDrawers: true,
        });
        wings.push({
          len: oppLen,
          x: 0,
          z: 0.9,
          rotY: Math.PI,
          isMain: false,
          hasSink: true,
          hasHob: false,
          shutterShare: 0.5,
          upperShare: 0.5,
          hasDrawers: false,
        });
      }

      wings.forEach((wing) => {
        const wGroup = new THREE.Group();
        wGroup.position.set(wing.x, 0, wing.z);
        wGroup.rotation.y = wing.rotY;
        rootGroup.add(wGroup);

        const len = wing.len;
        const plinthH = 4 * scale;
        const boxH = Math.max(0.2, baseH - plinthH);

        // Subtle architectural backsplash wall behind wing
        addPiece(len, baseH + backsplashGap + wallH + 0.15, 0.03, 0, (baseH + backsplashGap + wallH + 0.15) / 2, -baseD / 2 - 0.02, wallBgMat, wGroup);

        if (hasLower) {
          // Plinth kickboard
          addPiece(len - 0.04, plinthH, baseD - 0.08, 0, plinthH / 2, -0.02, carcassMat, wGroup);

          // Base carcass outer box (open front for visible shelves)
          addPiece(boardCarcass, boxH, baseD, -len / 2 + boardCarcass / 2, plinthH + boxH / 2, 0, carcassMat, wGroup);
          addPiece(boardCarcass, boxH, baseD, len / 2 - boardCarcass / 2, plinthH + boxH / 2, 0, carcassMat, wGroup);
          addPiece(len - 2 * boardCarcass, boardCarcass, baseD, 0, plinthH + boardCarcass / 2, 0, carcassMat, wGroup);
          addPiece(len - 2 * boardCarcass, boxH, boardBack, 0, plinthH + boxH / 2, -baseD / 2 + boardBack / 2, backMat, wGroup);

          // Lower shelves inside
          const wingLowerShelves = Math.max(0, Math.round(totalLowerShelves * wing.shutterShare));
          if (wingLowerShelves > 0) {
            const shelfCols = Math.max(1, Math.min(3, wingLowerShelves));
            const colW = (len - 2 * boardCarcass) / shelfCols;
            for (let s = 0; s < wingLowerShelves; s++) {
              const cIdx = s % shelfCols;
              const tier = Math.floor(s / shelfCols) + 1;
              const totalTiers = Math.ceil(wingLowerShelves / shelfCols) + 1;
              const sx = -len / 2 + boardCarcass + (cIdx + 0.5) * colW;
              const sy = plinthH + (tier * boxH) / totalTiers;
              addPiece(colW - 0.02, boardCarcass, baseD - 0.05, sx, sy, -0.01, innerMat, wGroup);
            }
          }

          // Countertop granite/quartz
          addPiece(len + 0.04, 0.055, baseD + 0.05, 0, baseH + 0.028, 0.015, graniteMat, wGroup, new THREE.Vector3(0, 0.4, 0));

          // Sink & Faucet
          if (wing.hasSink) {
            const sinkX = wing.isMain ? -len * 0.25 : 0;
            const sinkMesh = new THREE.Mesh(new THREE.BoxGeometry(Math.min(len * 0.36, 0.85), 0.02, baseD * 0.58), steelMat);
            sinkMesh.position.set(sinkX, baseH + 0.058, 0.01);
            wGroup.add(sinkMesh);

            const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 8, 16, Math.PI), steelMat);
            faucet.position.set(sinkX, baseH + 0.16, -baseD * 0.25);
            wGroup.add(faucet);
          }

          // Cooktop Hob
          if (wing.hasHob) {
            const hobX = layout === 'straight' ? len * 0.22 : 0;
            const hobMesh = new THREE.Mesh(new THREE.BoxGeometry(Math.min(len * 0.34, 0.82), 0.02, baseD * 0.56), hobMat);
            hobMesh.position.set(hobX, baseH + 0.058, 0.02);
            wGroup.add(hobMesh);

            // 3 Burners
            [-0.22, 0, 0.22].forEach((bx, bi) => {
              const burner = new THREE.Mesh(
                new THREE.CylinderGeometry(bi === 1 ? 0.055 : 0.075, bi === 1 ? 0.055 : 0.075, 0.015, 16),
                steelMat
              );
              burner.position.set(hobX + bx, baseH + 0.072, bi === 1 ? -0.04 : 0.04);
              wGroup.add(burner);
            });
          }

          // Tandem Drawer Stack on main wing
          const drawerZoneW = wing.hasDrawers && totalDrawers > 0 ? Math.min(len * 0.36, 0.95) : 0;
          const shuttersZoneW = len - drawerZoneW;

          if (drawerZoneW > 0 && totalDrawers > 0) {
            const dStartX = len / 2 - drawerZoneW;
            const dCount = Math.min(4, totalDrawers);
            const dH = (boxH - 0.02) / dCount;
            for (let d = 0; d < dCount; d++) {
              const dGroup = new THREE.Group();
              const dy = plinthH + (d + 0.5) * dH;
              dGroup.position.set(dStartX + drawerZoneW / 2, dy, 0);

              const front = new THREE.Mesh(new THREE.BoxGeometry(drawerZoneW - 0.012, dH - 0.012, boardCarcass), shutterMat);
              front.position.set(0, 0, baseD / 2);
              dGroup.add(front);

              const dBox = new THREE.Mesh(new THREE.BoxGeometry(drawerZoneW - 0.05, dH - 0.03, baseD - 0.06), drawerBoxMat);
              dGroup.add(dBox);

              const dHandle = new THREE.Mesh(new THREE.BoxGeometry(drawerZoneW * 0.42, 0.012, 0.015), handleMat);
              dHandle.position.set(0, 0, baseD / 2 + boardCarcass / 2 + 0.01);
              dGroup.add(dHandle);

              wGroup.add(dGroup);
              drawersGroupRef.current.push({
                group: dGroup,
                origZ: 0,
                openDistance: 12 * scale,
              });
            }
          }

          // Lower Base Shutters (Hinged Doors)
          const wingShutters = Math.max(wing.isMain && drawerZoneW > 0 ? 1 : 2, Math.round(totalLowerShutters * wing.shutterShare));
          if (wingShutters > 0 && shuttersZoneW > 0.15) {
            const doorW = shuttersZoneW / wingShutters - 0.01;
            const startX = -len / 2;
            for (let i = 0; i < wingShutters; i++) {
              const isRightHinge = i % 2 === 1;
              const doorPivot = new THREE.Group();
              const slotW = shuttersZoneW / wingShutters;
              const px = isRightHinge ? startX + (i + 1) * slotW : startX + i * slotW;
              doorPivot.position.set(px, plinthH + boxH / 2, baseD / 2);

              const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(doorW, boxH - 0.015, boardCarcass), shutterMat);
              doorMesh.position.set(isRightHinge ? -doorW / 2 : doorW / 2, 0, boardCarcass / 2);
              doorMesh.castShadow = true;
              doorPivot.add(doorMesh);

              const handle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.016), handleMat);
              handle.position.set(isRightHinge ? -doorW + 0.035 : doorW - 0.035, boxH * 0.25, boardCarcass + 0.014);
              doorPivot.add(handle);

              wGroup.add(doorPivot);
              doorsGroupRef.current.push({ group: doorPivot, swingDir: isRightHinge ? 1 : -1 });
            }
          }
        }

        // Upper Wall Cabinets
        if (hasUpper) {
          const wallZ = -baseD / 2 + wallD / 2;
          addPiece(boardCarcass, wallH, wallD, -len / 2 + boardCarcass / 2, wallY + wallH / 2, wallZ, carcassMat, wGroup);
          addPiece(boardCarcass, wallH, wallD, len / 2 - boardCarcass / 2, wallY + wallH / 2, wallZ, carcassMat, wGroup);
          addPiece(len - 2 * boardCarcass, boardCarcass, wallD, 0, wallY + wallH - boardCarcass / 2, wallZ, carcassMat, wGroup);
          addPiece(len - 2 * boardCarcass, boardCarcass, wallD, 0, wallY + boardCarcass / 2, wallZ, carcassMat, wGroup);
          addPiece(len - 2 * boardCarcass, wallH, boardBack, 0, wallY + wallH / 2, -baseD / 2 + boardBack / 2, backMat, wGroup);

          // Upper Internal Shelves
          const wingUpperShelves = Math.max(0, Math.round(totalUpperShelves * wing.upperShare));
          if (wingUpperShelves > 0) {
            const cols = Math.max(1, Math.min(3, wingUpperShelves));
            const colW = (len - 2 * boardCarcass) / cols;
            for (let s = 0; s < wingUpperShelves; s++) {
              const cIdx = s % cols;
              const tier = Math.floor(s / cols) + 1;
              const totalTiers = Math.ceil(wingUpperShelves / cols) + 1;
              const sx = -len / 2 + boardCarcass + (cIdx + 0.5) * colW;
              const sy = wallY + (tier * wallH) / totalTiers;
              addPiece(colW - 0.02, boardCarcass, wallD - 0.04, sx, sy, wallZ, innerMat, wGroup);
            }
          }

          // Chimney Hood above Hob
          if (wing.hasHob) {
            const hobX = layout === 'straight' ? len * 0.22 : 0;
            const hood = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, wallD + 0.08), steelMat);
            hood.position.set(hobX, wallY - 0.06, -baseD / 2 + (wallD + 0.08) / 2);
            wGroup.add(hood);
          }

          // Upper Wall Shutters (animated hinged doors!)
          const wingUpperShutters = Math.max(2, Math.round(totalUpperShutters * wing.upperShare));
          const uSlotW = len / wingUpperShutters;
          const uDoorW = uSlotW - 0.01;
          for (let i = 0; i < wingUpperShutters; i++) {
            const isRightHinge = i % 2 === 1;
            const doorPivot = new THREE.Group();
            const px = isRightHinge ? -len / 2 + (i + 1) * uSlotW : -len / 2 + i * uSlotW;
            doorPivot.position.set(px, wallY + wallH / 2, -baseD / 2 + wallD);

            const uDoorMesh = new THREE.Mesh(
              new THREE.BoxGeometry(uDoorW, wallH - 0.015, boardCarcass),
              upperShutterMat
            );
            uDoorMesh.position.set(isRightHinge ? -uDoorW / 2 : uDoorW / 2, 0, boardCarcass / 2);
            uDoorMesh.castShadow = true;
            doorPivot.add(uDoorMesh);

            const uHandle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.014), handleMat);
            uHandle.position.set(isRightHinge ? -uDoorW + 0.035 : uDoorW - 0.035, -wallH * 0.28, boardCarcass + 0.012);
            doorPivot.add(uHandle);

            wGroup.add(doorPivot);
            doorsGroupRef.current.push({ group: doorPivot, swingDir: isRightHinge ? 1 : -1 });
          }
        }
      });
    }

    // =====================================================
    // 3. TABLE (Dining / Study / Office / Coffee)
    // =====================================================
    else if (design.type === 'table') {
      const tCfg = design.tableConfig || {
        tableStyle: 'study',
        partitionsCount: 1,
        drawersCount: 2,
        doorsCount: 1,
        shelvesCount: 1,
        hasLowerShelf: true,
        legStyle: 'panel',
      };

      const topThick = Math.max(boardCarcass * 1.4, 0.035);
      const legH = Math.max(0.2, H - topThick);
      const drawersCount = Math.max(0, tCfg.drawersCount ?? 0);
      const doorsCount = Math.max(0, tCfg.doorsCount ?? 0);
      const shelvesCount = Math.max(0, tCfg.shelvesCount ?? (tCfg.hasLowerShelf ? 1 : 0));
      const partitionsCount = Math.max(0, tCfg.partitionsCount ?? 0);

      // Tabletop slab
      addPiece(W, topThick, D, 0, H - topThick / 2, 0, shutterMat, rootGroup, new THREE.Vector3(0, 0.45, 0));

      // Apron rails
      addPiece(W - 0.08, 0.14, boardCarcass, 0, H - topThick - 0.07, -D / 2 + 0.04, carcassMat);

      // Legs / End Panels
      if (tCfg.legStyle === 'four_leg') {
        const legS = 0.075;
        const insetX = W / 2 - legS / 2 - 0.02;
        const insetZ = D / 2 - legS / 2 - 0.02;
        [
          [-insetX, -insetZ],
          [insetX, -insetZ],
          [-insetX, insetZ],
          [insetX, insetZ],
        ].forEach(([lx, lz]) => {
          addPiece(legS, legH, legS, lx, legH / 2, lz, carcassMat);
        });
      } else {
        addPiece(boardCarcass, legH, D - 0.04, -W / 2 + boardCarcass / 2 + 0.02, legH / 2, 0, carcassMat, rootGroup, new THREE.Vector3(-0.4, 0, 0));
        addPiece(boardCarcass, legH, D - 0.04, W / 2 - boardCarcass / 2 - 0.02, legH / 2, 0, carcassMat, rootGroup, new THREE.Vector3(0.4, 0, 0));
      }

      // Drawers under tabletop
      const drawerH = 5.5 * scale;
      if (drawersCount > 0) {
        const totalDrawersW = W - 0.14;
        const dW = totalDrawersW / drawersCount - 0.012;
        for (let i = 0; i < drawersCount; i++) {
          const dGroup = new THREE.Group();
          const dx = -totalDrawersW / 2 + (i + 0.5) * (totalDrawersW / drawersCount);
          const dy = H - topThick - drawerH / 2 - 0.005;
          dGroup.position.set(dx, dy, 0);

          const front = new THREE.Mesh(new THREE.BoxGeometry(dW, drawerH, boardCarcass), shutterMat);
          front.position.set(0, 0, D / 2 - boardCarcass / 2 - 0.02);
          dGroup.add(front);

          const dBox = new THREE.Mesh(new THREE.BoxGeometry(dW - 0.03, drawerH - 0.02, D - 0.1), drawerBoxMat);
          dGroup.add(dBox);

          const dHandle = new THREE.Mesh(new THREE.BoxGeometry(dW * 0.35, 0.012, 0.015), handleMat);
          dHandle.position.set(0, 0, D / 2);
          dGroup.add(dHandle);

          rootGroup.add(dGroup);
          drawersGroupRef.current.push({
            group: dGroup,
            origZ: 0,
            openDistance: 10 * scale,
          });
        }
      }

      // Pedestal cabinet / partitions / doors / shelves
      const underTopY = H - topThick - (drawersCount > 0 ? drawerH + 0.01 : 0.05);
      const pedestalW = Math.min(W * 0.42, 0.72);
      const pedLeftX = W / 2 - pedestalW - 0.02;

      if (partitionsCount > 0) {
        for (let p = 0; p < partitionsCount; p++) {
          const px = partitionsCount === 1
            ? pedLeftX
            : -W / 2 + ((p + 1) * W) / (partitionsCount + 1);
          addPiece(boardCarcass, underTopY, D - 0.06, px, underTopY / 2, 0, innerMat);
        }
      }

      if (doorsCount > 0) {
        const doorSlotW = pedestalW / doorsCount;
        const doorW = doorSlotW - 0.01;
        for (let i = 0; i < doorsCount; i++) {
          const doorPivot = new THREE.Group();
          const isRight = i % 2 === 1;
          const px = isRight ? pedLeftX + (i + 1) * doorSlotW : pedLeftX + i * doorSlotW;
          doorPivot.position.set(px, underTopY / 2, D / 2 - 0.02);

          const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(doorW, underTopY - 0.02, boardCarcass), shutterMat);
          doorMesh.position.set(isRight ? -doorW / 2 : doorW / 2, 0, boardCarcass / 2);
          doorPivot.add(doorMesh);

          const handle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.14, 0.014), handleMat);
          handle.position.set(isRight ? -doorW + 0.03 : doorW - 0.03, underTopY * 0.25, boardCarcass + 0.012);
          doorPivot.add(handle);

          rootGroup.add(doorPivot);
          doorsGroupRef.current.push({ group: doorPivot, swingDir: isRight ? 1 : -1 });
        }
      }

      if (shelvesCount > 0) {
        for (let s = 0; s < shelvesCount; s++) {
          const sy = ((s + 1) * underTopY) / (shelvesCount + 1);
          if (doorsCount > 0) {
            addPiece(pedestalW, boardCarcass, D - 0.07, pedLeftX + pedestalW / 2, sy, 0, innerMat);
          } else {
            addPiece(W - 0.08, boardCarcass, D - 0.12, 0, sy * 0.65, 0, innerMat);
          }
        }
      }
    }

    // =====================================================
    // 4. BED (Hydraulic / Drawers / Side Tables / Shelves)
    // =====================================================
    else if (design.type === 'bed') {
      const bedL = D;
      const headH = (design.bedConfig?.headboardHeightInches || 48) * scale;
      const boxH = H;
      const partitionsCount = Math.max(1, design.bedConfig?.partitionsCount ?? 2);

      // Headboard
      addPiece(W, headH, boardCarcass * 2, 0, headH / 2, -bedL / 2, shutterMat);

      if (design.bedConfig?.hasCushionedHeadboard !== false) {
        const cushionMat = makeMat({ color: 0x334155, roughness: 0.88 });
        const cushion = new THREE.Mesh(new THREE.BoxGeometry(W * 0.9, headH * 0.66, 0.045), cushionMat);
        cushion.position.set(0, headH * 0.56, -bedL / 2 + boardCarcass + 0.025);
        rootGroup.add(cushion);
      }

      // Headboard shelves
      const headboardShelves = design.bedConfig?.shelvesCount ?? 0;
      for (let s = 0; s < headboardShelves; s++) {
        const sy = boxH + 0.25 + s * 0.22;
        addPiece(W * 0.35, boardCarcass, 0.16, s % 2 === 0 ? -W * 0.25 : W * 0.25, sy, -bedL / 2 + 0.1, shutterMat);
      }

      // Bed Box Rails & Internal Partitions
      addPiece(boardCarcass, boxH, bedL, -W / 2 + boardCarcass / 2, boxH / 2, 0, carcassMat);
      addPiece(boardCarcass, boxH, bedL, W / 2 - boardCarcass / 2, boxH / 2, 0, carcassMat);
      addPiece(W, boxH, boardCarcass, 0, boxH / 2, bedL / 2 - boardCarcass / 2, carcassMat);

      for (let p = 1; p <= partitionsCount; p++) {
        const px = -W / 2 + (p * W) / (partitionsCount + 1);
        addPiece(boardCarcass, boxH - 0.03, bedL - 0.06, px, boxH / 2, 0, innerMat);
      }

      // Hydraulic Lift-Up Platform + Mattress
      const platformGroup = new THREE.Group();
      platformGroup.position.set(0, boxH, -bedL / 2);

      const topPlat = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, boardCarcass, bedL - 0.04), carcassMat);
      topPlat.position.set(0, 0, bedL / 2);
      platformGroup.add(topPlat);

      const mattress = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.26, bedL - 0.08), mattressMat);
      mattress.position.set(0, 0.13 + boardCarcass / 2, bedL / 2);
      platformGroup.add(mattress);

      const pillowMat = makeMat({ color: 0xffffff, roughness: 0.95 });
      [-W * 0.23, W * 0.23].forEach((px) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(W * 0.38, 0.09, 0.24), pillowMat);
        pil.position.set(px, 0.3, 0.25);
        platformGroup.add(pil);
      });

      rootGroup.add(platformGroup);
      doorsGroupRef.current.push({ group: platformGroup });

      // Side Tables
      const sideTables = design.bedConfig?.sideTablesCount ?? 2;
      if (sideTables > 0) {
        const stW = 18 * scale;
        const stH = 18 * scale;
        const stD = 16 * scale;
        const dirs = sideTables === 1 ? [-1] : [-1, 1];
        dirs.forEach((dir) => {
          const stX = dir * (W / 2 + stW / 2 + 0.04);
          const stGroup = new THREE.Group();
          stGroup.position.set(stX, stH / 2, -bedL / 2 + stD / 2);
          stGroup.add(new THREE.Mesh(new THREE.BoxGeometry(stW, stH, stD), shutterMat));

          const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02), handleMat);
          lampBase.position.set(0, stH / 2 + 0.01, 0);
          stGroup.add(lampBase);

          const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.11, 16), pillowMat);
          lampShade.position.set(0, stH / 2 + 0.11, 0);
          stGroup.add(lampShade);

          rootGroup.add(stGroup);
        });
      }
    }

    // =====================================================
    // 5. TV UNIT
    // =====================================================
    else if (design.type === 'tv_unit') {
      const tvCfg = design.tvUnitConfig || {
        backPanelWidthInches: design.widthInches,
        backPanelHeightInches: design.heightInches,
        baseConsoleWidthInches: Math.round(design.widthInches * 0.85),
        baseConsoleHeightInches: 12,
        baseConsoleDepthInches: 14,
        hasSlatPanels: true,
        slatWidthInches: 1.5,
        openLedgesCount: 2,
        ledProfileGrooves: true,
        tvSizeInches: 55,
        drawersCount: 2,
        doorsCount: 2,
        partitionsCount: 2,
      };

      addPiece(W, H, boardCarcass, 0, H / 2, 0, backMat);

      if (tvCfg.hasSlatPanels !== false) {
        const slatCount = 14;
        const slatW = 0.032;
        for (let s = 0; s < slatCount; s++) {
          const sx = -W / 2 + 0.07 + s * (slatW + 0.02);
          addPiece(slatW, H, boardCarcass, sx, H / 2, boardCarcass, shutterMat);
        }
      }

      const tvScale = (tvCfg.tvSizeInches || 55) / 55;
      const tvW = Math.min(W * 0.58, W * 0.48 * tvScale);
      const tvH = tvW * 0.56;
      const tvScreenMat = makeMat({ color: 0x050505, roughness: 0.08, metalness: 0.85 });
      const tvMesh = new THREE.Mesh(new THREE.BoxGeometry(tvW, tvH, 0.02), tvScreenMat);
      tvMesh.position.set(W * 0.14, H * 0.55, 0.04);
      rootGroup.add(tvMesh);

      const consoleW = Math.min(W, (tvCfg.baseConsoleWidthInches || design.widthInches * 0.85) * scale);
      const consoleH = (tvCfg.baseConsoleHeightInches || 12) * scale;
      const consoleD = D;
      const consoleY = H * 0.2;

      addPiece(consoleW, boardCarcass, consoleD, 0, consoleY + consoleH / 2, consoleD / 2, carcassMat);
      addPiece(consoleW, boardCarcass, consoleD, 0, consoleY - consoleH / 2, consoleD / 2, carcassMat);
      addPiece(boardCarcass, consoleH, consoleD, -consoleW / 2 + boardCarcass / 2, consoleY, consoleD / 2, carcassMat);
      addPiece(boardCarcass, consoleH, consoleD, consoleW / 2 - boardCarcass / 2, consoleY, consoleD / 2, carcassMat);

      const doorsCount = tvCfg.doorsCount ?? 2;
      const drawersCount = tvCfg.drawersCount ?? 1;
      const totalBays = Math.max(1, doorsCount + drawersCount);
      const baySlotW = (consoleW - 2 * boardCarcass) / totalBays;

      for (let b = 0; b < totalBays; b++) {
        const bx = -consoleW / 2 + boardCarcass + b * baySlotW;
        if (b < drawersCount) {
          const dGroup = new THREE.Group();
          dGroup.position.set(bx + baySlotW / 2, consoleY, consoleD / 2);
          const front = new THREE.Mesh(new THREE.BoxGeometry(baySlotW - 0.01, consoleH - 0.02, boardCarcass), shutterMat);
          front.position.set(0, 0, consoleD / 2);
          dGroup.add(front);
          const dBox = new THREE.Mesh(new THREE.BoxGeometry(baySlotW - 0.03, consoleH - 0.04, consoleD - 0.04), drawerBoxMat);
          dGroup.add(dBox);
          rootGroup.add(dGroup);
          drawersGroupRef.current.push({ group: dGroup, origZ: consoleD / 2, openDistance: 8 * scale });
        } else {
          const doorPivot = new THREE.Group();
          doorPivot.position.set(bx, consoleY, consoleD);
          const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(baySlotW - 0.01, consoleH - 0.02, boardCarcass), shutterMat);
          doorMesh.position.set(baySlotW / 2, 0, boardCarcass / 2);
          doorPivot.add(doorMesh);
          rootGroup.add(doorPivot);
          doorsGroupRef.current.push({ group: doorPivot, swingDir: -1 });
        }
      }

      const ledges = tvCfg.openLedgesCount ?? 2;
      for (let l = 0; l < ledges; l++) {
        addPiece(W * 0.36, boardCarcass, 0.18, W * 0.14, H * (0.82 - l * 0.12), 0.1, shutterMat);
      }
    }

    // =====================================================
    // 6. CABINET / BOOKSHELF
    // =====================================================
    else {
      const cols = Math.max(
        1,
        design.type === 'bookshelf'
          ? design.bookshelfConfig?.columnsCount || 3
          : design.cabinetConfig?.columnsCount || 2
      );
      const shelvesCount =
        design.type === 'bookshelf'
          ? design.bookshelfConfig?.shelvesCount ?? 6
          : design.cabinetConfig?.shelvesCount ?? 6;
      const drawersCount = design.cabinetConfig?.drawersCount ?? 0;
      const skirtingH = design.type === 'bookshelf' ? boardCarcass : (design.cabinetConfig?.skirtingHeightInches || 3) * scale;

      const internalW = Math.max(0.2, W - 2 * boardCarcass);
      const colW = (internalW - (cols - 1) * boardCarcass) / cols;

      addPiece(boardCarcass, H, D, -W / 2 + boardCarcass / 2, H / 2, 0, carcassMat, rootGroup, new THREE.Vector3(-0.6, 0, 0));
      addPiece(boardCarcass, H, D, W / 2 - boardCarcass / 2, H / 2, 0, carcassMat, rootGroup, new THREE.Vector3(0.6, 0, 0));
      addPiece(internalW, boardCarcass, D, 0, H - boardCarcass / 2, 0, carcassMat, rootGroup, new THREE.Vector3(0, 0.5, 0));
      addPiece(internalW, boardCarcass, D, 0, skirtingH + boardCarcass / 2, 0, carcassMat);
      if (skirtingH > boardCarcass) {
        addPiece(internalW, skirtingH, boardCarcass, 0, skirtingH / 2, D / 2 - boardCarcass / 2, carcassMat);
      }
      addPiece(internalW, H - skirtingH, boardBack, 0, skirtingH + (H - skirtingH) / 2, -D / 2 + boardBack / 2, backMat);

      for (let c = 1; c < cols; c++) {
        const dx = -internalW / 2 + c * (colW + boardCarcass) - boardCarcass / 2;
        addPiece(boardCarcass, H - skirtingH - 2 * boardCarcass, D - 0.02, dx, skirtingH + (H - skirtingH) / 2, 0, innerMat);
      }

      const bookColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6];
      for (let s = 0; s < shelvesCount; s++) {
        const c = s % cols;
        const row = Math.floor(s / cols) + 1;
        const rows = Math.max(1, Math.ceil(shelvesCount / cols));
        const sx = -internalW / 2 + c * (colW + boardCarcass) + colW / 2;
        const sy = skirtingH + boardCarcass + (row * (H - skirtingH - 2 * boardCarcass)) / (rows + 1);
        addPiece(colW, boardCarcass, D - 0.02, sx, sy, 0, innerMat);

        if (design.type === 'bookshelf' && (s + c) % 2 === 0) {
          for (let b = 0; b < 3; b++) {
            const bMat = makeMat({ color: bookColors[(s + b) % bookColors.length], roughness: 0.75 });
            const book = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.16, D * 0.55), bMat);
            book.position.set(sx - colW / 4 + b * 0.032, sy + 0.08 + boardCarcass / 2, 0);
            rootGroup.add(book);
          }
        }
      }

      // Drawers
      for (let d = 0; d < drawersCount; d++) {
        const dGroup = new THREE.Group();
        const colIdx = d % cols;
        const rowIdx = Math.floor(d / cols);
        const dx = -internalW / 2 + colIdx * (colW + boardCarcass) + colW / 2;
        const dH = 6.5 * scale;
        const dy = skirtingH + boardCarcass + rowIdx * (dH + 0.01) + dH / 2;
        dGroup.position.set(dx, dy, 0);

        const front = new THREE.Mesh(new THREE.BoxGeometry(colW - 0.015, dH, boardCarcass), shutterMat);
        front.position.set(0, 0, D / 2 - boardCarcass / 2);
        dGroup.add(front);

        const dBox = new THREE.Mesh(new THREE.BoxGeometry(colW - 0.04, dH - 0.02, D - 0.06), drawerBoxMat);
        dGroup.add(dBox);

        const dHandle = new THREE.Mesh(new THREE.BoxGeometry(colW * 0.35, 0.012, 0.014), handleMat);
        dHandle.position.set(0, 0, D / 2 + 0.012);
        dGroup.add(dHandle);

        rootGroup.add(dGroup);
        drawersGroupRef.current.push({ group: dGroup, origZ: 0, openDistance: 10 * scale });
      }

      // Doors
      const showBottomCab =
        design.type === 'bookshelf'
          ? design.bookshelfConfig?.hasBottomCabinet !== false
          : design.cabinetConfig?.doorsCoverage !== 'fully_open';

      if (showBottomCab) {
        const doorsCount = design.type === 'bookshelf' ? cols : (design.cabinetConfig?.doorsCount ?? cols);
        const isFullDoor =
          design.type !== 'bookshelf' &&
          (design.cabinetConfig?.doorsCoverage === 'fully_closed' ||
            design.cabinetConfig?.doorsCoverage === 'glass_doors');
        const doorMatToUse = design.cabinetConfig?.doorsCoverage === 'glass_doors' ? glassMat : shutterMat;
        const doorH = isFullDoor ? H - skirtingH - 0.02 : (H - skirtingH) * 0.42;
        const doorStartY = skirtingH + doorH / 2 + (drawersCount > 0 ? 0.25 : 0);

        for (let c = 0; c < doorsCount; c++) {
          const isRight = c % 2 === 1;
          const doorPivot = new THREE.Group();
          const slotW = W / doorsCount;
          const doorW = slotW - 0.01;
          const px = isRight ? -W / 2 + (c + 1) * slotW : -W / 2 + c * slotW;
          doorPivot.position.set(px, Math.min(H / 2, doorStartY), D / 2);

          const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, boardCarcass), doorMatToUse);
          doorMesh.position.set(isRight ? -doorW / 2 : doorW / 2, 0, boardCarcass / 2);
          doorPivot.add(doorMesh);

          const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.22, 10), handleMat);
          handle.position.set(isRight ? -doorW + 0.035 : doorW - 0.035, 0, boardCarcass + 0.015);
          doorPivot.add(handle);

          rootGroup.add(doorPivot);
          doorsGroupRef.current.push({ group: doorPivot, swingDir: isRight ? 1 : -1 });
        }
      }
    }

    // Auto-frame camera using Box3 bounding box
    const bbox = new THREE.Box3().setFromObject(rootGroup);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    bbox.getCenter(center);
    bbox.getSize(size);

    const maxDim = Math.max(size.x, size.y, size.z, 1.2);
    const camDist = maxDim * 1.65;
    const initPos = new THREE.Vector3(center.x + camDist * 0.65, center.y + camDist * 0.42, center.z + camDist * 0.92);
    initialCamPosRef.current.copy(initPos);
    initialTargetRef.current.copy(center);

    camera.position.copy(initPos);
    controls.target.copy(center);
    controls.update();

    // Animation Loop with frame-rate independent THREE.MathUtils.damp
    let animId: number;
    let lastTime = performance.now();

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const dOpen = doorsOpenRef.current;
      const drOpen = drawersOpenRef.current;
      const exp = explodedRef.current;

      doorsGroupRef.current.forEach(({ group, swingDir = -1 }) => {
        if (design.type === 'bed') {
          const targetLift = dOpen ? -Math.PI * 0.22 : 0;
          group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetLift, 7, dt);
        } else {
          const targetAngle = dOpen ? swingDir * Math.PI * 0.52 : 0;
          group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetAngle, 7, dt);
        }
      });

      drawersGroupRef.current.forEach((item) => {
        const targetZ = drOpen ? item.origZ + item.openDistance : item.origZ;
        item.group.position.z = THREE.MathUtils.damp(item.group.position.z, targetZ, 8, dt);
      });

      const explodeFactor = exp ? 0.55 : 0;
      piecesGroupRef.current.forEach((item) => {
        const tx = item.origPos.x + item.explodeDir.x * explodeFactor;
        const ty = item.origPos.y + item.explodeDir.y * explodeFactor;
        const tz = item.origPos.z + item.explodeDir.z * explodeFactor;
        item.mesh.position.x = THREE.MathUtils.damp(item.mesh.position.x, tx, 7, dt);
        item.mesh.position.y = THREE.MathUtils.damp(item.mesh.position.y, ty, 7, dt);
        item.mesh.position.z = THREE.MathUtils.damp(item.mesh.position.z, tz, 7, dt);
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      const cw = Math.max(200, container.clientWidth);
      const ch = Math.max(200, container.clientHeight);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      rootGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
      floorGeo.dispose();
      disposableMaterials.forEach((m) => m.dispose());
      disposableTextures.forEach((t) => t.dispose());
      envTexture?.dispose();
      pmrem?.dispose();
      renderer.dispose();
    };
  }, [design, wireframe]);

  const handleZoom = (inOut: 'in' | 'out') => {
    if (cameraRef.current && controlsRef.current) {
      const factor = inOut === 'in' ? 0.84 : 1.18;
      const dir = cameraRef.current.position.clone().sub(controlsRef.current.target);
      dir.multiplyScalar(factor);
      cameraRef.current.position.copy(controlsRef.current.target).add(dir);
      controlsRef.current.update();
    }
  };

  const handleResetView = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.copy(initialCamPosRef.current);
      controlsRef.current.target.copy(initialTargetRef.current);
      controlsRef.current.update();
    }
  };

  return (
    <div className="relative w-full h-[380px] sm:h-[470px] bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl select-none">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing touch-none" />

      {/* Top Controls Bar */}
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 bg-slate-900/95 px-3 py-1.5 rounded-xl border border-slate-700 text-xs text-slate-200 pointer-events-auto shadow-lg">
          <Box className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="font-bold truncate max-w-[140px] sm:max-w-[200px]">{design.name}</span>
          <span className="text-slate-400 font-mono text-[11px] hidden sm:inline">
            {design.widthInches}&quot;W × {design.heightInches}&quot;H × {design.depthInches}&quot;D
          </span>
        </div>

        <div className="flex items-center gap-1 bg-slate-900/95 p-1 rounded-xl border border-slate-700 pointer-events-auto shadow-lg">
          <button
            onClick={() => setDoorsOpen(!doorsOpen)}
            className={`px-2 py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition flex items-center gap-1 ${
              doorsOpen ? 'bg-sky-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'
            }`}
            title="Toggle Open/Close Doors & Shutters"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{doorsOpen ? 'Close Doors' : 'Doors'}</span>
          </button>

          <button
            onClick={() => setDrawersOpen(!drawersOpen)}
            className={`px-2 py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition flex items-center gap-1 ${
              drawersOpen ? 'bg-indigo-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'
            }`}
            title="Pull Out / Close Drawers"
          >
            <Box className="w-3.5 h-3.5" />
            <span>{drawersOpen ? 'Close Drawers' : 'Drawers'}</span>
          </button>

          <button
            onClick={() => setExploded(!exploded)}
            className={`px-2 py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition flex items-center gap-1 ${
              exploded ? 'bg-amber-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'
            }`}
            title="Exploded Assembly View"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{exploded ? 'Assembled' : 'Explode'}</span>
          </button>

          <button
            onClick={() => setWireframe(!wireframe)}
            className={`px-2 py-1 text-[11px] rounded-lg transition font-medium ${
              wireframe ? 'bg-purple-600 text-white' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            Wire
          </button>
        </div>
      </div>

      {/* Measurement Overlay Badge */}
      {showMeasurements && (
        <div className="absolute top-14 left-3 bg-slate-900/95 px-3 py-2 rounded-xl border border-sky-800/60 shadow-lg text-[11px] space-y-0.5 font-mono text-slate-300 pointer-events-none">
          <div className="flex items-center gap-1.5 text-sky-400 font-bold">
            <Ruler className="w-3.5 h-3.5" />
            <span>3D METRICS</span>
          </div>
          <div>
            W: <span className="text-white font-bold">{design.widthInches}&quot;</span> ({Math.round(design.widthInches * 25.4)}mm)
          </div>
          <div>
            H: <span className="text-white font-bold">{design.heightInches}&quot;</span> ({Math.round(design.heightInches * 25.4)}mm)
          </div>
          <div>
            D: <span className="text-white font-bold">{design.depthInches}&quot;</span> ({Math.round(design.depthInches * 25.4)}mm)
          </div>
          <div className="text-[10px] text-slate-400 border-t border-slate-800 pt-0.5">
            Board: {design.carcassBoardThickness || 18}mm / Back: {design.backBoardThickness}mm
          </div>
        </div>
      )}

      {/* Quick Laminate Color Swatches (Bottom Left) */}
      <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-slate-900/95 px-2.5 py-1.5 rounded-xl border border-slate-700 shadow-lg">
        <span className="text-[10px] text-slate-400 font-semibold hidden sm:inline">Color:</span>
        {PALETTE_SWATCHES.map((sw) => {
          const isSelected = activeHex.toLowerCase() === sw.hex.toLowerCase();
          return (
            <button
              key={sw.id}
              onClick={() => onUpdateDesign && onUpdateDesign({ colorCode: sw.hex })}
              className={`w-5 h-5 rounded-full border-2 transition ${
                isSelected ? 'border-sky-400 scale-110 shadow' : 'border-slate-700 hover:scale-105'
              }`}
              style={{ backgroundColor: sw.hex }}
              title={sw.label}
            />
          );
        })}
      </div>

      {/* Camera Zoom & Reset Controls (Bottom Right) */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-slate-900/95 p-1 rounded-xl border border-slate-700 shadow-lg">
        <button
          onClick={() => handleZoom('in')}
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => handleZoom('out')}
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={handleResetView}
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition"
          title="Reset 3D Camera"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          onClick={() => setShowMeasurements(!showMeasurements)}
          className={`p-1.5 rounded-lg transition ${
            showMeasurements ? 'text-sky-400 bg-slate-800' : 'text-slate-400 hover:bg-slate-800'
          }`}
          title="Toggle Metrics HUD"
        >
          <Ruler className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
