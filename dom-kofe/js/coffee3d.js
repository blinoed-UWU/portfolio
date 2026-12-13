import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { RGBELoader } from './vendor/RGBELoader.js';

export function createCoffee3D({ canvas, labelsContainer, prefersReducedMotion }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });

  THREE.ColorManagement.enabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 45);
  camera.position.set(0, 0.62, 6.85);
  camera.lookAt(0, 0.04, 0);

  // ==================== SPRING PHYSICS HELPER ====================
  class Spring {
    constructor(value, stiffness = 170, damping = 22) {
      this.value = value;
      this.target = value;
      this.velocity = 0;
      this.stiffness = stiffness;
      this.damping = damping;
    }
    set(target) {
      this.target = target;
    }
    impulse(v) {
      this.velocity += v;
    }
    snap(value) {
      this.value = value;
      this.target = value;
      this.velocity = 0;
    }
    update(dt) {
      const force = (this.target - this.value) * this.stiffness;
      const accel = force - this.velocity * this.damping;
      this.velocity += accel * dt;
      this.value += this.velocity * dt;
      return this.value;
    }
  }

  // ==================== STUDIO FALLBACK + REAL CAFE HDRI ====================
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  function buildInstantStudioEnv() {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x2e1f16);
    const panels = [
      { pos: [5, 6, 4], size: [10, 6], color: 0xfff4e4 },
      { pos: [-6, 4, 3], size: [8, 5], color: 0xffd7a6 },
      { pos: [0, 8, -4], size: [9, 5], color: 0xffffff },
      { pos: [0, -4, 5], size: [10, 4], color: 0xffe6cc }
    ];
    for (const p of panels) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(p.size[0], p.size[1]),
        new THREE.MeshBasicMaterial({ color: p.color })
      );
      m.position.set(p.pos[0], p.pos[1], p.pos[2]);
      m.lookAt(0, 0, 0);
      envScene.add(m);
    }
    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;
  }
  buildInstantStudioEnv();

  const rgbeLoader = new RGBELoader();
  rgbeLoader.load(
    './models/venice_sunset_1k.hdr',
    (hdrTex) => {
      hdrTex.mapping = THREE.EquirectangularReflectionMapping;
      const rt = pmrem.fromEquirectangular(hdrTex);
      scene.environment = rt.texture;
      hdrTex.dispose();
    },
    undefined,
    () => {
      // Studio fallback remains active
    }
  );

  // Studio Lights
  scene.add(new THREE.HemisphereLight(0xfff8ee, 0x5c3c28, 0.95));

  const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.25);
  keyLight.position.set(4.5, 6.5, 5.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffcb8c, 1.4);
  rimLight.position.set(-5.2, 3.8, -4.4);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0xffe9d0, 1.1, 16);
  fillLight.position.set(-2.5, -1.2, 4.2);
  scene.add(fillLight);

  // ==================== PROCEDURAL PBR & LIQUID TEXTURES ====================
  function createNoiseBump(size, contrast = 28, scale = 2) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const img = g.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const n = Math.sin(x * 0.13 * scale) * Math.cos(y * 0.17 * scale) * 0.5 + (Math.random() - 0.5);
        const v = Math.max(0, Math.min(255, 128 + n * contrast));
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createCeramicTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#faf6f0';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 650; i++) {
      g.fillStyle = `rgba(140, 118, 98, ${(0.015 + Math.random() * 0.035).toFixed(3)})`;
      g.beginPath();
      g.arc(Math.random() * 512, Math.random() * 512, 0.5 + Math.random() * 1.1, 0, Math.PI * 2);
      g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  const ceramicTex = createCeramicTexture();
  const ceramicBump = createNoiseBump(256, 8, 1);
  const pastryBump = createNoiseBump(256, 46, 2.2);
  const roastBump = createNoiseBump(256, 34, 1.8);

  const porcelainMat = new THREE.MeshPhysicalMaterial({
    map: ceramicTex,
    bumpMap: ceramicBump,
    bumpScale: 0.004,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.55
  });

  const goldRimMat = new THREE.MeshStandardMaterial({
    color: 0xebb969,
    roughness: 0.16,
    metalness: 0.88,
    envMapIntensity: 1.3
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4faff,
    roughness: 0.06,
    metalness: 0.0,
    transparent: true,
    opacity: 0.36,
    ior: 1.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false
  });

  const liquidTexCache = new Map();
  function getLiquidTexture(style) {
    if (liquidTexCache.has(style)) return liquidTexCache.get(style);
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext('2d');

    if (style === 'espresso' || style === 'americano') {
      const grad = g.createRadialGradient(512, 512, 30, 512, 512, 512);
      grad.addColorStop(0, '#3a1d10');
      grad.addColorStop(0.58, '#69371b');
      grad.addColorStop(0.88, '#c28146');
      grad.addColorStop(1, '#8c5328');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      for (let i = 0; i < 420; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 110 + Math.random() * 360;
        g.fillStyle = `rgba(222, 162, 104, ${(0.08 + Math.random() * 0.16).toFixed(2)})`;
        g.beginPath();
        g.ellipse(512 + Math.cos(ang) * rad, 512 + Math.sin(ang) * rad, 10 + Math.random() * 22, 4 + Math.random() * 8, ang, 0, Math.PI * 2);
        g.fill();
      }
    } else if (style === 'lavender') {
      const grad = g.createRadialGradient(512, 512, 40, 512, 512, 512);
      grad.addColorStop(0, '#f3e9fa');
      grad.addColorStop(0.62, '#d8c0ea');
      grad.addColorStop(1, '#9d79bb');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);
      g.strokeStyle = 'rgba(255,255,255,0.62)';
      g.lineWidth = 22;
      g.lineCap = 'round';
      for (let r = 90; r <= 340; r += 85) {
        g.beginPath();
        g.arc(512, 512, r, r * 0.01, r * 0.01 + 4.1);
        g.stroke();
      }
    } else if (style === 'cocoa') {
      const grad = g.createRadialGradient(512, 512, 30, 512, 512, 512);
      grad.addColorStop(0, '#623724');
      grad.addColorStop(0.76, '#422215');
      grad.addColorStop(1, '#2a150c');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);
    } else {
      const grad = g.createRadialGradient(512, 512, 60, 512, 512, 512);
      grad.addColorStop(0, '#be804a');
      grad.addColorStop(0.7, '#9e6233');
      grad.addColorStop(1, '#6f3e1d');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      g.fillStyle = '#fbf3ea';
      for (let i = 0; i < 6; i++) {
        const y = 320 + i * 68;
        const w = 195 - i * 18;
        g.beginPath();
        g.ellipse(512, y, w, 40, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.beginPath();
      g.ellipse(512, 278, 86, 62, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#9e6233';
      g.lineWidth = 18;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(512, 230);
      g.lineTo(512, 740);
      g.stroke();
    }

    for (let i = 0; i < 180; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 360 + Math.random() * 130;
      g.fillStyle = 'rgba(255, 248, 238, 0.22)';
      g.beginPath();
      g.arc(512 + Math.cos(ang) * rad, 512 + Math.sin(ang) * rad, 1.5 + Math.random() * 3.5, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    liquidTexCache.set(style, tex);
    return tex;
  }

  function createContactShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0, 'rgba(36, 22, 14, 0.24)');
    grad.addColorStop(0.55, 'rgba(36, 22, 14, 0.09)');
    grad.addColorStop(1, 'rgba(36, 22, 14, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  // ==================== GLTF MODEL NORMALIZATION HELPER ====================
  const gltfLoader = new GLTFLoader();

  function normalizeModel(root, targetSize, { align = 'center', envIntensity = 1.15 } = {}) {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = targetSize / maxDim;

    const wrapper = new THREE.Group();
    root.scale.multiplyScalar(scale);
    root.position.set(
      -center.x * scale,
      align === 'bottom' ? -box.min.y * scale : -center.y * scale,
      -center.z * scale
    );
    wrapper.add(root);

    wrapper.traverse((obj) => {
      if (obj.isMesh) {
        obj.frustumCulled = false;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && 'envMapIntensity' in m) {
            m.envMapIntensity = envIntensity;
          }
        }
      }
    });

    return { wrapper, box: new THREE.Box3().setFromObject(wrapper) };
  }

  // ==================== HERO CUP + DUAL-LAYER SWIRL LIQUID + STEAM ====================
  const cupRoot = new THREE.Group();
  const cupPivot = new THREE.Group();
  cupRoot.add(cupPivot);
  scene.add(cupRoot);

  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = -0.86;
  cupPivot.add(shadowDisc);

  // Instant procedural fallback cup while cup.glb streams in
  const cupModelSlot = new THREE.Group();
  cupPivot.add(cupModelSlot);

  const fallbackCup = new THREE.Group();
  const saucerPts = [
    new THREE.Vector2(0.0, -0.78), new THREE.Vector2(0.54, -0.78),
    new THREE.Vector2(1.12, -0.68), new THREE.Vector2(1.26, -0.55),
    new THREE.Vector2(1.06, -0.63), new THREE.Vector2(0.42, -0.68),
    new THREE.Vector2(0.0, -0.68)
  ];
  fallbackCup.add(new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 48), porcelainMat));
  const cupPts = [
    new THREE.Vector2(0.0, -0.67), new THREE.Vector2(0.42, -0.67),
    new THREE.Vector2(0.74, -0.06), new THREE.Vector2(0.86, 0.53),
    new THREE.Vector2(0.81, 0.56), new THREE.Vector2(0.75, 0.42),
    new THREE.Vector2(0.45, -0.52), new THREE.Vector2(0.0, -0.54)
  ];
  fallbackCup.add(new THREE.Mesh(new THREE.LatheGeometry(cupPts, 48), porcelainMat));
  cupModelSlot.add(fallbackCup);

  let cupRimY = 0.43;
  let liquidRadius = 0.72;

  // Dual-layer liquid surface for vortex spin + smooth opacity crossfade
  const liquidGroup = new THREE.Group();
  liquidGroup.position.y = cupRimY;
  cupPivot.add(liquidGroup);

  const liquidMat = new THREE.MeshPhysicalMaterial({
    map: getLiquidTexture('rosetta'),
    roughness: 0.24,
    clearcoat: 0.35,
    clearcoatRoughness: 0.18,
    transparent: true,
    opacity: 1
  });
  const liquidMesh = new THREE.Mesh(new THREE.CircleGeometry(liquidRadius, 64), liquidMat);
  liquidMesh.rotation.x = -Math.PI / 2;
  liquidGroup.add(liquidMesh);

  const liquidNextMat = new THREE.MeshPhysicalMaterial({
    map: getLiquidTexture('rosetta'),
    roughness: 0.24,
    clearcoat: 0.35,
    clearcoatRoughness: 0.18,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const liquidNextMesh = new THREE.Mesh(new THREE.CircleGeometry(liquidRadius * 0.996, 64), liquidNextMat);
  liquidNextMesh.rotation.x = -Math.PI / 2;
  liquidNextMesh.position.y = 0.004;
  liquidGroup.add(liquidNextMesh);

  // 3 Concentric Ripples
  const ripples = [];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfff6e9,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.10, 0.14, 48), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = cupRimY + 0.012;
    cupPivot.add(mesh);
    ripples.push({ mesh, mat, phase: i * 0.33 });
  }

  // Load real cup.glb and unify stoneware porcelain + gold hairline rim
  let cupSwapPop = 0;
  gltfLoader.load(
    './models/cup.glb',
    (gltf) => {
      gltf.scene.traverse((obj) => {
        if (obj.name === 'Badge' || obj.name === 'BadgeText' || obj.name === 'SaucerWell') {
          obj.visible = false;
        } else if (obj.isMesh && (obj.name === 'CupBody' || obj.name === 'CupHandle' || obj.name === 'Saucer')) {
          obj.material = porcelainMat;
        }
      });

      const { wrapper, box } = normalizeModel(gltf.scene, 2.35, { align: 'bottom', envIntensity: 1.25 });
      wrapper.position.y = -0.78;
      wrapper.updateMatrixWorld(true);

      const h = box.max.y - box.min.y;
      const w = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
      // Place liquid surface cleanly near top of cup rim so latte art is always visible
      cupRimY = -0.78 + h * 0.88;
      liquidRadius = Math.min(0.76, w * 0.295);

      liquidGroup.position.y = cupRimY;
      liquidMesh.geometry.dispose();
      liquidMesh.geometry = new THREE.CircleGeometry(liquidRadius, 64);
      liquidNextMesh.geometry.dispose();
      liquidNextMesh.geometry = new THREE.CircleGeometry(liquidRadius * 0.996, 64);
      for (const r of ripples) {
        r.mesh.position.y = cupRimY + 0.012;
      }

      // Subtle brushed-gold hairline rim at top of cup
      const topY = -0.78 + h - 0.005;
      const goldRim = new THREE.Mesh(new THREE.TorusGeometry(liquidRadius * 1.07, 0.016, 16, 64), goldRimMat);
      goldRim.rotation.x = Math.PI / 2;
      goldRim.position.y = topY;
      wrapper.add(goldRim);

      cupModelSlot.remove(fallbackCup);
      cupModelSlot.add(wrapper);
      cupSwapPop = 1;
    },
    undefined,
    () => {}
  );

  // Curved Steam Ribbons
  const steamRibbons = [];
  for (let i = 0; i < 4; i++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.06, 0.25, 0.03),
      new THREE.Vector3(-0.05, 0.55, -0.02),
      new THREE.Vector3(0.03, 0.85, 0.02)
    ]);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xf7eee3,
      transparent: true,
      opacity: 0.26,
      depthWrite: false
    });
    const ribbon = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.024, 8, false), mat);
    ribbon.position.set((i - 1.5) * 0.20, 0.82, (i % 2 === 0 ? 1 : -1) * 0.14);
    cupPivot.add(ribbon);
    steamRibbons.push({ mesh: ribbon, baseX: ribbon.position.x, baseZ: ribbon.position.z, phase: i * 1.6 });
  }

  // ==================== SCULPTED 3D BARISTA SPOON ====================
  const spoonGroup = new THREE.Group();
  spoonGroup.visible = false;
  cupPivot.add(spoonGroup);

  const spoonMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6c896,
    roughness: 0.16,
    metalness: 0.88,
    clearcoat: 0.45,
    transparent: true,
    opacity: 1
  });

  // Concave teardrop spoon bowl + tapered S-curved barista handle
  const bowlGeo = new THREE.SphereGeometry(0.16, 28, 18, 0, Math.PI * 2, Math.PI * 0.50, Math.PI * 0.50);
  const bowlMesh = new THREE.Mesh(bowlGeo, spoonMat);
  bowlMesh.scale.set(0.86, 0.58, 1.42);
  bowlMesh.position.y = 0.08;
  const bowlRim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.012, 10, 28), spoonMat);
  bowlRim.rotation.x = Math.PI / 2;
  bowlRim.scale.set(0.86, 1.42, 1);
  bowlRim.position.y = 0.08;

  const handleMesh = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.09, -0.18),
        new THREE.Vector3(0, 0.46, -0.13),
        new THREE.Vector3(0, 1.08, -0.02),
        new THREE.Vector3(0, 1.56, 0.04)
      ]),
      28,
      0.026,
      12,
      false
    ),
    spoonMat
  );
  const handleFinial = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), spoonMat);
  handleFinial.scale.set(1.1, 1.45, 0.7);
  handleFinial.position.set(0, 1.57, 0.04);
  spoonGroup.add(bowlMesh, bowlRim, handleMesh, handleFinial);

  // ==================== SHARED EXTERNAL ASSET TEMPLATES FOR INGREDIENTS ====================
  const ingredientTemplates = {};

  function preloadIngredientGLTF(key, url, targetSize, postProcess) {
    gltfLoader.load(
      url,
      (gltf) => {
        const { wrapper } = normalizeModel(gltf.scene, targetSize, { align: 'center', envIntensity: 1.25 });
        if (postProcess) postProcess(wrapper);
        ingredientTemplates[key] = wrapper;
      },
      undefined,
      () => {}
    );
  }

  function stripThirdPartyVesselParts(w) {
    w.traverse((obj) => {
      if (obj.name === 'Badge' || obj.name === 'BadgeText') {
        obj.visible = false;
      } else if (obj.isMesh && (obj.name === 'MugBody' || obj.name === 'MugHandle' || obj.name === 'LatteBody' || obj.name === 'LatteHandle')) {
        obj.material = porcelainMat;
      }
    });
  }

  preloadIngredientGLTF('jug', './models/mug.glb', 0.86, stripThirdPartyVesselParts);
  preloadIngredientGLTF('glass', './models/glass.glb', 0.88, (w) => {
    w.traverse((obj) => {
      if (obj.isMesh) obj.material = glassMat;
    });
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.20, 0.44, 24),
      new THREE.MeshPhysicalMaterial({ color: 0xb8e6ff, roughness: 0.06, transparent: true, opacity: 0.72, ior: 1.33 })
    );
    water.position.y = -0.04;
    w.add(water);
  });
  preloadIngredientGLTF('latteGlass', './models/latte.glb', 0.98, stripThirdPartyVesselParts);

  // ==================== PROCEDURAL MICRO-INGREDIENTS ====================
  function createSculptedBean() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x4b2916,
      bumpMap: roastBump,
      bumpScale: 0.015,
      roughness: 0.42,
      metalness: 0.05
    });
    const halfGeo = new THREE.SphereGeometry(0.24, 24, 20, 0, Math.PI);
    const left = new THREE.Mesh(halfGeo, mat);
    left.scale.set(1.15, 0.82, 0.65);
    left.position.z = 0.014;
    const right = new THREE.Mesh(halfGeo, mat);
    right.scale.set(1.15, 0.82, 0.65);
    right.rotation.y = Math.PI;
    right.position.z = -0.014;
    const seam = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.22, 0.04, 0),
          new THREE.Vector3(-0.07, 0.14, 0.025),
          new THREE.Vector3(0.07, 0.14, -0.025),
          new THREE.Vector3(0.22, 0.04, 0)
        ]),
        18, 0.022, 8, false
      ),
      new THREE.MeshStandardMaterial({ color: 0x1d0e07, roughness: 0.85 })
    );
    g.add(left, right, seam);
    g.rotation.set(0.5, 0.3, 0.2);
    return g;
  }

  function buildIngredientMesh(kind) {
    const g = new THREE.Group();

    if (kind === 'bean') {
      g.add(createSculptedBean());
    } else if (kind === 'beans2') {
      const b1 = createSculptedBean();
      b1.position.set(-0.15, 0.06, 0.05);
      b1.scale.setScalar(0.84);
      const b2 = createSculptedBean();
      b2.position.set(0.16, -0.05, -0.04);
      b2.rotation.set(-0.4, 0.8, 0.3);
      b2.scale.setScalar(0.78);
      g.add(b1, b2);
    } else if (kind === 'milk' || kind === 'cream') {
      if (ingredientTemplates.jug) {
        g.add(ingredientTemplates.jug.clone());
      } else {
        const pitcherPts = [
          new THREE.Vector2(0.0, -0.34), new THREE.Vector2(0.22, -0.34),
          new THREE.Vector2(0.28, -0.10), new THREE.Vector2(0.20, 0.24),
          new THREE.Vector2(0.24, 0.36), new THREE.Vector2(0.18, 0.22),
          new THREE.Vector2(0.23, -0.10), new THREE.Vector2(0.0, -0.28)
        ];
        g.add(new THREE.Mesh(new THREE.LatheGeometry(pitcherPts, 32), porcelainMat));
      }
    } else if (kind === 'milkTall') {
      if (ingredientTemplates.latteGlass) {
        g.add(ingredientTemplates.latteGlass.clone());
      } else {
        const tallGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.84, 32, 1, true), glassMat);
        const tallMilk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.20, 0.15, 0.68, 32),
          new THREE.MeshPhysicalMaterial({ color: 0xfff8ee, roughness: 0.18 })
        );
        tallMilk.position.y = -0.06;
        g.add(tallGlass, tallMilk);
      }
    } else if (kind === 'water') {
      if (ingredientTemplates.glass) {
        g.add(ingredientTemplates.glass.clone());
      } else {
        const wGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.20, 0.66, 32, 1, true), glassMat);
        const water = new THREE.Mesh(
          new THREE.CylinderGeometry(0.23, 0.18, 0.44, 32),
          new THREE.MeshPhysicalMaterial({ color: 0xc2ebff, roughness: 0.08, transparent: true, opacity: 0.72, ior: 1.33 })
        );
        water.position.y = -0.08;
        g.add(wGlass, water);
      }
    } else if (kind === 'foam') {
      const foamMat = new THREE.MeshPhysicalMaterial({ color: 0xfffaf3, roughness: 0.34, clearcoat: 0.25 });
      const swirlPts = [];
      for (let i = 0; i <= 24; i++) {
        const p = i / 24;
        const ang = p * Math.PI * 5;
        const rad = 0.28 * (1 - p * 0.85);
        swirlPts.push(new THREE.Vector3(Math.cos(ang) * rad, -0.12 + p * 0.34, Math.sin(ang) * rad));
      }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(swirlPts), 48, 0.075, 12, false), foamMat));
    } else if (kind === 'caramel') {
      const carMat = new THREE.MeshPhysicalMaterial({
        color: 0xd9872e, roughness: 0.10, clearcoat: 1.0, transparent: true, opacity: 0.92, ior: 1.48
      });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), carMat);
      cube.rotation.set(0.3, 0.5, 0.2);
      g.add(cube);
      const saltMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
      for (let i = 0; i < 6; i++) {
        const fleck = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.04), saltMat);
        fleck.position.set((i - 2.5) * 0.06, 0.19, (i % 2 === 0 ? 1 : -1) * 0.07);
        g.add(fleck);
      }
    } else if (kind === 'lavender') {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.024, 0.66, 8),
        new THREE.MeshStandardMaterial({ color: 0x627c50, roughness: 0.7 })
      );
      g.add(stem);
      const budMat = new THREE.MeshStandardMaterial({ color: 0x9973c4, roughness: 0.45 });
      for (let i = 0; i < 10; i++) {
        const bud = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), budMat);
        const a = i * 1.4;
        bud.position.set(Math.cos(a) * 0.055, -0.02 + i * 0.038, Math.sin(a) * 0.055);
        bud.scale.set(0.85, 1.25, 0.85);
        g.add(bud);
      }
      g.rotation.z = -0.32;
    } else if (kind === 'cocoa') {
      const chocMat = new THREE.MeshPhysicalMaterial({ color: 0x3b1f12, roughness: 0.30, clearcoat: 0.35 });
      const sq1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 0.30), chocMat);
      sq1.rotation.set(0.35, 0.2, 0.1);
      const sq2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.10, 0.26), chocMat);
      sq2.position.set(0.10, 0.14, 0.05);
      sq2.rotation.set(-0.2, 0.6, -0.25);
      g.add(sq1, sq2);
    } else {
      const marshMat = new THREE.MeshStandardMaterial({ color: 0xfff8f4, roughness: 0.68 });
      const m1 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 20), marshMat);
      m1.position.set(-0.08, -0.04, 0);
      m1.rotation.z = 0.2;
      const m2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 20), marshMat);
      m2.position.set(0.13, 0.10, 0.05);
      m2.rotation.z = -0.35;
      g.add(m1, m2);
    }
    return g;
  }

  const ingredientGroup = new THREE.Group();
  cupRoot.add(ingredientGroup);
  let activeIngredients = [];
  let explodeAmount = 0;
  let explodeTarget = 0;

  function setIngredients(list) {
    for (const item of activeIngredients) {
      ingredientGroup.remove(item.mesh);
      if (item.pill && item.pill.parentNode) item.pill.parentNode.removeChild(item.pill);
    }
    activeIngredients = [];
    if (labelsContainer) labelsContainer.innerHTML = '';

    const isMobile = window.innerWidth < 768;
    const count = list.length;
    const slots = count === 2
      ? [
          new THREE.Vector3(isMobile ? -1.02 : -1.85, isMobile ? 1.56 : 1.04, 0.15),
          new THREE.Vector3(isMobile ? 0.98 : 1.85, isMobile ? 1.50 : 0.94, -0.10)
        ]
      : [
          new THREE.Vector3(isMobile ? -1.04 : -1.92, isMobile ? 1.52 : 1.04, 0.12),
          new THREE.Vector3(0.02, isMobile ? 2.04 : 1.62, -0.18),
          new THREE.Vector3(isMobile ? 1.00 : 1.92, isMobile ? 1.46 : 0.94, 0.16)
        ];

    list.forEach((ing, idx) => {
      const mesh = buildIngredientMesh(ing.kind);
      mesh.scale.setScalar(0.01);
      ingredientGroup.add(mesh);

      let pill = null;
      if (labelsContainer) {
        pill = document.createElement('div');
        pill.className = 'ing-pill';
        pill.innerHTML = `<strong>${ing.name}</strong> · ${ing.amount}`;
        labelsContainer.appendChild(pill);
      }

      activeIngredients.push({
        mesh,
        pill,
        targetPos: slots[idx] || new THREE.Vector3(0, 1.35, 0),
        phase: idx * 2.15,
        stagger: idx * 0.14
      });
    });
  }

  // ==================== REAL 3D DESSERTS ON PORCELAIN PLATE ====================
  const dessertRoot = new THREE.Group();
  const dessertPivot = new THREE.Group();
  dessertRoot.add(dessertPivot);
  scene.add(dessertRoot);

  const dShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, depthWrite: false })
  );
  dShadow.rotation.x = -Math.PI / 2;
  dShadow.position.y = -0.58;
  dessertPivot.add(dShadow);

  const platePts = [
    new THREE.Vector2(0.0, -0.54), new THREE.Vector2(0.84, -0.54),
    new THREE.Vector2(1.42, -0.45), new THREE.Vector2(1.58, -0.33),
    new THREE.Vector2(1.52, -0.29), new THREE.Vector2(1.22, -0.40),
    new THREE.Vector2(0.80, -0.44), new THREE.Vector2(0.0, -0.44)
  ];
  const dessertPlate = new THREE.Mesh(new THREE.LatheGeometry(platePts, 64), porcelainMat);
  const plateGoldRim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.011, 14, 64), goldRimMat);
  plateGoldRim.rotation.x = Math.PI / 2;
  plateGoldRim.position.y = -0.305;
  dessertPivot.add(dessertPlate, plateGoldRim);

  const dessertSlot = new THREE.Group();
  dessertPivot.add(dessertSlot);

  // 1024x1024 Laminated Flaky-Pastry PBR Textures for Croissant
  function createCroissantPBRTextures() {
    const size = 1024;
    const colC = document.createElement('canvas');
    colC.width = colC.height = size;
    const cg = colC.getContext('2d');

    const bumpC = document.createElement('canvas');
    bumpC.width = bumpC.height = size;
    const bg = bumpC.getContext('2d');

    const roughC = document.createElement('canvas');
    roughC.width = roughC.height = size;
    const rg = roughC.getContext('2d');

    // Rich golden butter pastry base
    const baseGrad = cg.createLinearGradient(0, 0, size, 0);
    baseGrad.addColorStop(0, '#a65c1e');
    baseGrad.addColorStop(0.25, '#cf8033');
    baseGrad.addColorStop(0.5, '#de9443');
    baseGrad.addColorStop(0.75, '#c6752b');
    baseGrad.addColorStop(1, '#9d531b');
    cg.fillStyle = baseGrad;
    cg.fillRect(0, 0, size, size);

    bg.fillStyle = '#808080';
    bg.fillRect(0, 0, size, size);
    rg.fillStyle = '#999999';
    rg.fillRect(0, 0, size, size);

    // Laminated puff-pastry layers + toasted crests
    for (let i = 0; i < 42; i++) {
      const y = (i / 42) * size;
      const bandH = 12 + (i % 3) * 6;
      const g = cg.createLinearGradient(0, y, 0, y + bandH);
      g.addColorStop(0, 'rgba(110, 50, 14, 0.48)');
      g.addColorStop(0.4, 'rgba(236, 170, 88, 0.35)');
      g.addColorStop(1, 'rgba(130, 62, 18, 0.42)');
      cg.fillStyle = g;
      cg.fillRect(0, y, size, bandH);

      const bGrad = bg.createLinearGradient(0, y, 0, y + bandH);
      bGrad.addColorStop(0, '#444444');
      bGrad.addColorStop(0.5, '#d6d6d6');
      bGrad.addColorStop(1, '#525252');
      bg.fillStyle = bGrad;
      bg.fillRect(0, y, size, bandH);

      rg.fillStyle = i % 2 === 0 ? '#787878' : '#b4b4b4';
      rg.fillRect(0, y, size, bandH * 0.5);
    }

    // Crisp baked crumb flecks & caramelized highlights
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1 + Math.random() * 2.8;
      cg.fillStyle = Math.random() > 0.45
        ? `rgba(116, 52, 14, ${(0.12 + Math.random() * 0.22).toFixed(2)})`
        : `rgba(248, 200, 128, ${(0.10 + Math.random() * 0.18).toFixed(2)})`;
      cg.beginPath();
      cg.arc(x, y, r, 0, Math.PI * 2);
      cg.fill();

      bg.fillStyle = `rgba(255,255,255,${(0.08 + Math.random() * 0.14).toFixed(2)})`;
      bg.fillRect(x, y, r, r);
    }

    const map = new THREE.CanvasTexture(colC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

    const roughnessMap = new THREE.CanvasTexture(roughC);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

    return { map, bumpMap, roughnessMap };
  }

  const croissantTex = createCroissantPBRTextures();
  const croissantMat = new THREE.MeshPhysicalMaterial({
    map: croissantTex.map,
    bumpMap: croissantTex.bumpMap,
    bumpScale: 0.028,
    roughnessMap: croissantTex.roughnessMap,
    roughness: 0.62,
    metalness: 0.01,
    clearcoat: 0.24,
    clearcoatRoughness: 0.32
  });

  function ensureGeometryUVs(geo) {
    if (!geo.attributes.position) return;
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const spanX = (bb.max.x - bb.min.x) || 1;
    const spanZ = (bb.max.z - bb.min.z) || 1;
    const pos = geo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = ((pos.getX(i) - bb.min.x) / spanX) * 1.4;
      uvs[i * 2 + 1] = ((pos.getZ(i) - bb.min.z) / spanZ) * 1.4;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }

  const DESSERT_ASSETS = {
    chocolate_cake: {
      url: './models/chocolate_cake.glb',
      size: 1.85,
      plate: true,
      yOffset: -0.44,
      postProcess(wrapper) {
        wrapper.traverse((o) => {
          if (o.name === 'Plate') o.visible = false;
        });
      }
    },
    tiramisu: { url: './models/tiramisu.glb', size: 1.85, plate: true, yOffset: -0.44 },
    croissant: {
      url: './models/croissant.glb',
      size: 1.95,
      plate: true,
      yOffset: -0.44,
      postProcess(wrapper) {
        wrapper.traverse((o) => {
          if (o.isMesh) {
            ensureGeometryUVs(o.geometry);
            o.material = croissantMat;
          }
        });
      }
    }
  };

  const dessertCache = {};
  function loadDessertModel(id, onReady) {
    if (dessertCache[id]) {
      if (onReady) onReady(dessertCache[id]);
      return;
    }
    const cfg = DESSERT_ASSETS[id] || DESSERT_ASSETS.chocolate_cake;
    gltfLoader.load(
      cfg.url,
      (gltf) => {
        const { wrapper } = normalizeModel(gltf.scene, cfg.size, { align: 'bottom', envIntensity: 1.2 });
        wrapper.position.y = cfg.yOffset;
        if (cfg.postProcess) cfg.postProcess(wrapper);
        dessertCache[id] = { mesh: wrapper, showPlate: cfg.plate };
        if (onReady) onReady(dessertCache[id]);
      },
      undefined,
      () => {}
    );
  }

  // Preload all 3 unified dessert models in background
  Object.keys(DESSERT_ASSETS).forEach((id) => loadDessertModel(id));

  // ==================== SCENE & SPRING ANIMATION STATE ====================
  let currentScene = 0;
  const cupSpinVelocity = 0.24;
  let spinBurst = 0;
  let pointerX = 0;
  let pointerY = 0;

  const cupSprings = {
    x: new Spring(0, 145, 21),
    y: new Spring(0.14, 145, 21),
    z: new Spring(0, 145, 21),
    scale: new Spring(1, 165, 22),
    tiltX: new Spring(0.34, 120, 20),
    bankZ: new Spring(0, 140, 18)
  };

  const dessertSprings = {
    x: new Spring(0, 140, 21),
    y: new Spring(0, 140, 21),
    z: new Spring(-6.5, 140, 21),
    scale: new Spring(0.38, 160, 22),
    swapY: new Spring(0, 210, 18),
    swapScale: new Spring(1, 220, 17)
  };

  let activeDessertId = 'chocolate_cake';
  let activeDessertMesh = null;
  let outgoingDessert = null;

  function mountDessertMesh(id) {
    loadDessertModel(id, (entry) => {
      if (id !== activeDessertId) return;
      if (activeDessertMesh) dessertSlot.remove(activeDessertMesh);
      activeDessertMesh = entry.mesh;
      dessertPlate.visible = entry.showPlate;
      dessertSlot.add(activeDessertMesh);
      dessertSprings.swapY.snap(-0.28);
      dessertSprings.swapY.set(0);
      dessertSprings.swapScale.snap(0.82);
      dessertSprings.swapScale.set(1);
    });
  }

  function setDessert(id) {
    activeDessertId = id;
    if (activeDessertMesh && !prefersReducedMotion) {
      outgoingDessert = { mesh: activeDessertMesh, elapsed: 0 };
      activeDessertMesh = null;
    } else {
      mountDessertMesh(id);
    }
    spinBurst = 3.4;
  }

  setIngredients([
    { kind: 'bean', name: 'Зерно', amount: '18 г' },
    { kind: 'milk', name: 'Молоко', amount: '150 мл' },
    { kind: 'foam', name: 'Пенка', amount: '60 мл' }
  ]);
  mountDessertMesh('chocolate_cake');

  // 5-Phase Barista Spoon Stirring Timeline
  let stirActive = false;
  let stirElapsed = 0;
  let stirSwapped = false;
  let pendingDrink = null;
  let liquidVortexSpeed = 0;

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function updateLayoutTargets(sceneIdx) {
    const isMobile = window.innerWidth < 768;
    if (sceneIdx === 0) {
      cupSprings.x.set(0);
      cupSprings.y.set(isMobile ? 0.20 : 0.14);
      cupSprings.z.set(0);
      cupSprings.scale.set(isMobile ? 0.78 : 1.0);
      explodeTarget = 0;
      dessertSprings.x.set(0);
      dessertSprings.y.set(0);
      dessertSprings.z.set(-6.5);
      dessertSprings.scale.set(0.38);
    } else if (sceneIdx === 1) {
      cupSprings.x.set(isMobile ? -0.02 : 0.34);
      cupSprings.y.set(isMobile ? -0.14 : 0.08);
      cupSprings.z.set(0);
      cupSprings.scale.set(isMobile ? 0.54 : 0.92);
      explodeTarget = stirActive ? 0 : 1;
      dessertSprings.x.set(0);
      dessertSprings.y.set(0);
      dessertSprings.z.set(-6.5);
      dessertSprings.scale.set(0.38);
    } else if (sceneIdx === 2) {
      cupSprings.x.set(isMobile ? -0.78 : -2.42);
      cupSprings.y.set(isMobile ? 0.50 : 0.40);
      cupSprings.z.set(-0.5);
      cupSprings.scale.set(isMobile ? 0.28 : 0.44);
      explodeTarget = 0;
      dessertSprings.x.set(isMobile ? -0.05 : -0.15);
      dessertSprings.y.set(isMobile ? -0.08 : 0.12);
      dessertSprings.z.set(0.25);
      dessertSprings.scale.set(isMobile ? 0.56 : 1.04);
    } else {
      explodeTarget = 0;
    }
  }

  function setScene(nextScene, prevScene) {
    currentScene = nextScene;
    const dir = nextScene >= prevScene ? 1 : -1;
    if ((prevScene <= 2 || nextScene <= 2) && nextScene !== prevScene) {
      spinBurst = dir * (prefersReducedMotion ? 1.0 : 8.5);
      cupSprings.bankZ.impulse(-dir * 0.18);
    }
    updateLayoutTargets(nextScene);
  }

  function triggerDrinkSwitch(drink) {
    if (prefersReducedMotion) {
      liquidMat.map = getLiquidTexture(drink.liquidStyle);
      liquidMat.needsUpdate = true;
      setIngredients(drink.ingredients);
      explodeTarget = currentScene === 1 ? 1 : 0;
      return;
    }

    pendingDrink = drink;
    stirActive = true;
    stirElapsed = 0;
    stirSwapped = false;
    explodeTarget = 0;
    cupSprings.y.impulse(-0.22);
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    updateLayoutTargets(currentScene);
  }

  window.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  // ==================== MAIN ANIMATION LOOP ====================
  let lastTime = performance.now();
  const projVec = new THREE.Vector3();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const t = now * 0.001;

    // Spin burst & banking
    spinBurst *= Math.pow(0.08, dt);
    const rotStep = (cupSpinVelocity + spinBurst) * dt;

    cupSwapPop *= Math.pow(0.05, dt);
    const cx = cupSprings.x.update(dt);
    const cy = cupSprings.y.update(dt);
    const cz = cupSprings.z.update(dt);
    const cScale = cupSprings.scale.update(dt);

    cupSprings.tiltX.set(0.34 + pointerY * 0.05);
    const cTiltX = cupSprings.tiltX.update(dt);
    const cBankZ = cupSprings.bankZ.update(dt);

    cupRoot.position.set(cx, cy + Math.sin(t * 1.15) * 0.022, cz);
    cupRoot.scale.setScalar(Math.max(0.05, cScale * (1 - cupSwapPop * 0.06)));

    cupPivot.rotation.x = cTiltX;
    cupPivot.rotation.z = cBankZ + pointerX * -0.025;
    cupPivot.rotation.y += prefersReducedMotion ? 0 : rotStep;

    // Steam Ribbons react to stir vortex speed
    const steamEnergy = 1 + liquidVortexSpeed * 0.45;
    for (const s of steamRibbons) {
      const wave = Math.sin(t * 1.15 * steamEnergy + s.phase);
      s.mesh.position.y = 0.82 + Math.sin(t * 0.85 * steamEnergy + s.phase) * 0.06;
      s.mesh.position.x = s.baseX + wave * 0.045;
      s.mesh.position.z = s.baseZ + Math.cos(t * 0.9 * steamEnergy + s.phase) * 0.03;
      s.mesh.rotation.z = wave * 0.09;
      s.mesh.material.opacity = currentScene <= 2 ? 0.26 + Math.sin(t * 1.4 + s.phase) * 0.07 : 0;
    }

    // 5-Phase Barista Spoon Stirring Timeline
    if (stirActive) {
      stirElapsed += dt;

      if (stirElapsed < 0.36) {
        // Phase 1: Vortex Recall (ingredients spiral inward over rim)
        spoonGroup.visible = false;
        liquidVortexSpeed = THREE.MathUtils.lerp(liquidVortexSpeed, 0.8, dt * 6);
      } else if (stirElapsed < 0.68) {
        // Phase 2: Spoon Dip from upper-right at ~22° barista tilt
        const p = easeOutCubic((stirElapsed - 0.36) / 0.32);
        spoonGroup.visible = true;
        spoonMat.opacity = p;
        spoonGroup.scale.setScalar(0.7 + 0.3 * p);
        spoonGroup.position.set(0.24 * p, cupRimY + 2.35 * (1 - p) - 0.08 * p, 0.12 * p);
        spoonGroup.rotation.set(0.14 * p, 0, -0.34 * p);
        liquidVortexSpeed = THREE.MathUtils.lerp(liquidVortexSpeed, 1.5, dt * 8);
      } else if (stirElapsed < 1.62) {
        // Phase 3: Orbital Barista Stir (2.5 loops) + Liquid Vortex Crossfade
        const p = (stirElapsed - 0.68) / 0.94;
        const smoothAngle = easeInOutCubic(p) * Math.PI * 5;
        const r = (liquidRadius * 0.42) * Math.sin(p * Math.PI);
        const sx = Math.cos(smoothAngle) * r;
        const sz = Math.sin(smoothAngle) * r;

        spoonGroup.visible = true;
        spoonMat.opacity = 1;
        spoonGroup.scale.setScalar(1);
        spoonGroup.position.set(sx, cupRimY - 0.08, sz);
        // Wrist-pivot natural tilt: top of handle orbits smaller radius than bowl
        spoonGroup.rotation.set(-sz * 0.65, 0, -0.22 + sx * 0.65);

        liquidVortexSpeed = 6.5 * Math.sin(p * Math.PI) + 1.2;

        // 3 Concentric Ripples
        for (const rp of ripples) {
          const rpP = (p * 2.4 + rp.phase) % 1;
          rp.mesh.scale.setScalar(1 + rpP * 3.6);
          rp.mat.opacity = Math.sin(rpP * Math.PI) * 0.28 * Math.sin(p * Math.PI);
        }

        // Prepare next drink texture & smoothly crossfade during stir
        if (!stirSwapped && pendingDrink) {
          stirSwapped = true;
          liquidNextMat.map = getLiquidTexture(pendingDrink.liquidStyle);
          liquidNextMat.needsUpdate = true;
          liquidNextMat.opacity = 0;
          setIngredients(pendingDrink.ingredients);
          spinBurst = 3.8;
        }
        const fadeP = Math.max(0, Math.min(1, (p - 0.15) / 0.65));
        liquidNextMat.opacity = easeInOutCubic(fadeP);
      } else if (stirElapsed < 1.96) {
        // Phase 4: Spoon lifts cleanly along curved exit arc
        const p = easeInOutCubic((stirElapsed - 1.62) / 0.34);
        spoonMat.opacity = 1 - p;
        spoonGroup.position.set(0.18 * p, (cupRimY - 0.08) + p * 2.45, 0);
        spoonGroup.rotation.set(0.1 * p, 0, -0.26 * (1 - p * 0.5));
        liquidVortexSpeed *= Math.pow(0.15, dt);
        for (const rp of ripples) rp.mat.opacity = 0;

        if (pendingDrink && liquidNextMat.opacity > 0.95) {
          liquidMat.map = liquidNextMat.map;
          liquidMat.needsUpdate = true;
          liquidNextMat.opacity = 0;
        }
      } else {
        // Phase 5: Tactile Cup Micro-Bounce & Fountain Reveal
        spoonGroup.visible = false;
        spoonMat.opacity = 1;
        stirActive = false;
        if (pendingDrink) {
          liquidMat.map = getLiquidTexture(pendingDrink.liquidStyle);
          liquidMat.needsUpdate = true;
          liquidNextMat.opacity = 0;
        }
        cupSprings.scale.impulse(0.45);
        cupSprings.y.impulse(0.32);
        if (currentScene === 1) explodeTarget = 1;
      }
    } else {
      liquidVortexSpeed *= Math.pow(0.08, dt);
      for (const rp of ripples) rp.mat.opacity = 0;
    }

    if (!prefersReducedMotion && liquidVortexSpeed > 0.01) {
      liquidMesh.rotation.z -= liquidVortexSpeed * dt;
      liquidNextMesh.rotation.z -= liquidVortexSpeed * dt;
    }

    // Exploded Ingredients: Vortex Recall + Staggered Parabolic Fountain + Calm Lissajous Float
    explodeAmount += (explodeTarget - explodeAmount) * (1 - Math.pow(0.0018, dt));
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;

    for (const ing of activeIngredients) {
      const localExp = Math.max(0, Math.min(1, (explodeAmount - ing.stagger * 0.38) / (1 - ing.stagger * 0.38)));
      const arcLift = Math.sin(localExp * Math.PI) * 0.34;
      const swirlAngle = (1 - localExp) * 1.4; // tangential spiral on recall/launch
      const floatY = Math.sin(t * 1.35 + ing.phase) * 0.055 + Math.cos(t * 0.75 + ing.phase) * 0.02;
      const floatX = Math.cos(t * 0.95 + ing.phase) * 0.026;

      const baseTargetX = ing.targetPos.x + floatX + pointerX * 0.08;
      const baseTargetZ = ing.targetPos.z + pointerY * -0.05;
      const cosS = Math.cos(swirlAngle);
      const sinS = Math.sin(swirlAngle);
      const rx = baseTargetX * cosS - baseTargetZ * sinS;
      const rz = baseTargetX * sinS + baseTargetZ * cosS;

      const px = THREE.MathUtils.lerp(0, rx, localExp);
      const py = THREE.MathUtils.lerp(cupRimY, ing.targetPos.y + floatY, localExp) + arcLift;
      const pz = THREE.MathUtils.lerp(0, rz, localExp);

      ing.mesh.position.set(px, py, pz);
      const targetIngScale = w < 768 ? 1.32 : 0.86;
      ing.mesh.scale.setScalar(THREE.MathUtils.lerp(0.02, targetIngScale, localExp));
      ing.mesh.rotation.y += dt * (0.52 + (1 - localExp) * 2.2);
      ing.mesh.rotation.z = Math.sin(t * 1.1 + ing.phase) * 0.07;

      if (ing.pill) {
        if (localExp > 0.62 && currentScene === 1) {
          ing.mesh.getWorldPosition(projVec);
          projVec.y -= 0.42;
          projVec.project(camera);
          const maxRight = w < 768 ? w - 116 : w - 64;
          const minLeft = w < 768 ? 76 : 64;
          const sx = Math.max(minLeft, Math.min(maxRight, (projVec.x * 0.5 + 0.5) * w));
          const sy = Math.max(52, Math.min(h - 90, (-projVec.y * 0.5 + 0.5) * h));
          ing.pill.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, 0)`;
          ing.pill.classList.add('is-visible');
        } else {
          ing.pill.classList.remove('is-visible');
        }
      }
    }

    // Outgoing dessert exit spin & scale down
    if (outgoingDessert) {
      outgoingDessert.elapsed += dt;
      const p = Math.min(1, outgoingDessert.elapsed / 0.22);
      const e = easeInOutCubic(p);
      outgoingDessert.mesh.scale.setScalar(1 - e * 0.72);
      outgoingDessert.mesh.position.y = -e * 0.22;
      outgoingDessert.mesh.rotation.y += dt * 4.5;
      if (p >= 1) {
        dessertSlot.remove(outgoingDessert.mesh);
        outgoingDessert.mesh.scale.setScalar(1);
        outgoingDessert.mesh.position.y = 0;
        outgoingDessert.mesh.rotation.y = 0;
        outgoingDessert = null;
        mountDessertMesh(activeDessertId);
      }
    }

    // Dessert emergence & spring settle
    const dx = dessertSprings.x.update(dt);
    const dy = dessertSprings.y.update(dt);
    const dz = dessertSprings.z.update(dt);
    const dScale = dessertSprings.scale.update(dt);
    const swapY = dessertSprings.swapY.update(dt);
    const swapScale = dessertSprings.swapScale.update(dt);

    dessertRoot.visible = dz > -6.3 || currentScene === 2;
    dessertRoot.position.set(dx, dy + Math.sin(t * 1.1) * 0.022 + swapY, dz);
    dessertRoot.scale.setScalar(Math.max(0.05, dScale * swapScale));
    dessertPivot.rotation.x += (0.34 + pointerY * 0.05 - dessertPivot.rotation.x) * 0.08;
    if (!prefersReducedMotion) {
      dessertPivot.rotation.y += (0.28 + spinBurst * 0.22) * dt;
    }

    if (currentScene <= 2) {
      renderer.render(scene, camera);
    }
  }

  resize();
  renderer.render(scene, camera);
  window.addEventListener('resize', resize);
  requestAnimationFrame(animate);

  return {
    setScene,
    triggerDrinkSwitch,
    setDessert,
    resize
  };
}
