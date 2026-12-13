import * as THREE from './vendor/three.module.min.js';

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
  renderer.toneMappingExposure = 1.06;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  camera.position.set(0, 0.58, 6.8);
  camera.lookAt(0, 0.05, 0);

  // ==================== STUDIO LIGHTBOX ENVIRONMENT ====================
  function buildStudioEnv() {
    const pmrem = new THREE.PMREMGenerator(renderer);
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
    pmrem.dispose();
  }
  buildStudioEnv();

  // Studio Lights
  scene.add(new THREE.HemisphereLight(0xfff8ee, 0x5c3c28, 1.0));

  const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.3);
  keyLight.position.set(4.5, 6.5, 5.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffcb8c, 1.45);
  rimLight.position.set(-5.2, 3.8, -4.4);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0xffe9d0, 1.15, 16);
  fillLight.position.set(-2.5, -1.2, 4.2);
  scene.add(fillLight);

  // ==================== PROCEDURAL PBR TEXTURES ====================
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
    clearcoatRoughness: 0.08
  });

  const goldRimMat = new THREE.MeshStandardMaterial({
    color: 0xd8a862,
    roughness: 0.22,
    metalness: 0.85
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

  // ==================== 1024x1024 LIQUID TEXTURES ====================
  function createLiquidTexture(style) {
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

      // Tiger-stripe crema flecks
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
      // Multi-leaf rosetta latte art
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
      // Center stem cut
      g.strokeStyle = '#9e6233';
      g.lineWidth = 18;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(512, 230);
      g.lineTo(512, 740);
      g.stroke();
    }

    // Fine micro-bubbles around rim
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
    return tex;
  }

  // ==================== SOFT CONTACT SHADOW TEXTURE ====================
  function createContactShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0, 'rgba(36, 22, 14, 0.22)');
    grad.addColorStop(0.55, 'rgba(36, 22, 14, 0.09)');
    grad.addColorStop(1, 'rgba(36, 22, 14, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  // ==================== BUILD 3D COFFEE CUP + SAUCER + STEAM RIBBONS ====================
  const cupRoot = new THREE.Group();
  const cupPivot = new THREE.Group();
  cupRoot.add(cupPivot);
  scene.add(cupRoot);

  // Soft contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 3.1),
    new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = -0.80;
  cupPivot.add(shadowDisc);

  // Sculpted Saucer
  const saucerPts = [
    new THREE.Vector2(0.0, -0.78),
    new THREE.Vector2(0.52, -0.78),
    new THREE.Vector2(0.68, -0.75),
    new THREE.Vector2(1.10, -0.68),
    new THREE.Vector2(1.28, -0.56),
    new THREE.Vector2(1.25, -0.52),
    new THREE.Vector2(1.06, -0.63),
    new THREE.Vector2(0.58, -0.68),
    new THREE.Vector2(0.42, -0.68),
    new THREE.Vector2(0.0, -0.68)
  ];
  cupPivot.add(new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 64), porcelainMat));

  // Refined Cup Body
  const cupPts = [
    new THREE.Vector2(0.0, -0.67),
    new THREE.Vector2(0.41, -0.67),
    new THREE.Vector2(0.46, -0.62),
    new THREE.Vector2(0.56, -0.48),
    new THREE.Vector2(0.74, -0.06),
    new THREE.Vector2(0.84, 0.40),
    new THREE.Vector2(0.87, 0.53),
    new THREE.Vector2(0.83, 0.565),
    new THREE.Vector2(0.79, 0.54),
    new THREE.Vector2(0.75, 0.42),
    new THREE.Vector2(0.63, -0.08),
    new THREE.Vector2(0.45, -0.52),
    new THREE.Vector2(0.0, -0.54)
  ];
  cupPivot.add(new THREE.Mesh(new THREE.LatheGeometry(cupPts, 64), porcelainMat));

  // Gold Rim
  const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(0.835, 0.015, 16, 64), goldRimMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = 0.555;
  cupPivot.add(rimMesh);

  // Sculpted Cup Handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.79, 0.36, 0),
    new THREE.Vector3(1.12, 0.40, 0),
    new THREE.Vector3(1.20, 0.14, 0),
    new THREE.Vector3(1.06, -0.18, 0),
    new THREE.Vector3(0.62, -0.26, 0)
  ]);
  cupPivot.add(new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 36, 0.068, 16, false), porcelainMat));

  // Liquid Disc + Ripple Ring
  const liquidMat = new THREE.MeshStandardMaterial({
    map: createLiquidTexture('rosetta'),
    roughness: 0.28,
    metalness: 0.02
  });
  const liquidMesh = new THREE.Mesh(new THREE.CircleGeometry(0.745, 56), liquidMat);
  liquidMesh.rotation.x = -Math.PI / 2;
  liquidMesh.position.y = 0.40;
  cupPivot.add(liquidMesh);

  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const rippleMesh = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.23, 40), rippleMat);
  rippleMesh.rotation.x = -Math.PI / 2;
  rippleMesh.position.y = 0.405;
  cupPivot.add(rippleMesh);

  // Curved Translucent Steam Ribbons (NO oval spheres!)
  function createSteamRibbonTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 256, 0, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.25, 'rgba(255,252,246,0.22)');
    grad.addColorStop(0.65, 'rgba(255,252,246,0.12)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    for (let x = 0; x < 128; x++) {
      const env = Math.sin((x / 128) * Math.PI);
      g.globalAlpha = env * env;
      g.fillRect(x, 0, 1, 256);
    }
    return new THREE.CanvasTexture(c);
  }

  const steamTex = createSteamRibbonTexture();
  const steamRibbons = [];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.PlaneGeometry(0.32, 1.15, 6, 18);
    const pos = geo.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const y = pos.getY(j);
      pos.setZ(j, Math.sin(y * 3.8 + i * 1.4) * 0.08);
      pos.setX(j, pos.getX(j) + Math.cos(y * 2.6 + i) * 0.04);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshBasicMaterial({
      map: steamTex,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ribbon = new THREE.Mesh(geo, mat);
    ribbon.position.set((i - 1) * 0.20, 0.98, (i - 1) * 0.06);
    ribbon.rotation.y = i * 0.85;
    cupPivot.add(ribbon);
    steamRibbons.push({ mesh: ribbon, phase: i * 2.1, baseX: (i - 1) * 0.20 });
  }

  // ==================== REAL SCULPTED 3D BARISTA SPOON ====================
  function createBaristaSpoon() {
    const g = new THREE.Group();
    const spoonMat = new THREE.MeshPhysicalMaterial({
      color: 0xeef1f5,
      metalness: 0.94,
      roughness: 0.14,
      clearcoat: 0.55,
      side: THREE.DoubleSide
    });

    // 1. Concave elliptical spoon bowl (parametric vertex-displaced disc)
    const bowlGeo = new THREE.SphereGeometry(0.145, 28, 18, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48);
    bowlGeo.scale(0.82, 0.36, 1.38);
    const bowl = new THREE.Mesh(bowlGeo, spoonMat);
    bowl.position.set(0, 0.04, 0.05);
    g.add(bowl);

    // 2. Graceful S-curved neck + tapered teardrop handle
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, -0.14),
      new THREE.Vector3(0, 0.14, -0.22),
      new THREE.Vector3(0, 0.55, -0.26),
      new THREE.Vector3(0, 1.05, -0.21),
      new THREE.Vector3(0, 1.48, -0.24)
    ]);
    const handleGeo = new THREE.TubeGeometry(neckCurve, 36, 0.024, 12, false);
    const hPos = handleGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const y = hPos.getY(i);
      const t = Math.max(0, Math.min(1, y / 1.48));
      // Flatten front-to-back & flare slightly into ergonomic teardrop top
      const widthScale = t < 0.3 ? 1.0 : 1.0 + Math.sin((t - 0.3) * Math.PI * 0.8) * 1.15;
      hPos.setX(i, hPos.getX(i) * widthScale);
      hPos.setZ(i, -0.24 + (hPos.getZ(i) + 0.24) * 0.55);
    }
    handleGeo.computeVertexNormals();
    g.add(new THREE.Mesh(handleGeo, spoonMat));

    // Rounded handle tip cap
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), spoonMat);
    cap.scale.set(1.3, 0.8, 0.55);
    cap.position.set(0, 1.48, -0.24);
    g.add(cap);

    g.position.set(0, 3.2, 0);
    g.visible = false;
    return g;
  }

  const spoonGroup = createBaristaSpoon();
  cupRoot.add(spoonGroup);

  // ==================== SCULPTED 3D EXPLODED INGREDIENTS ====================
  function createSculptedBean() {
    const geo = new THREE.SphereGeometry(0.20, 32, 24);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      // Elongate vertically into coffee bean proportions
      y *= 1.32;
      x *= 0.88;
      z *= 0.62;
      // Flatten belly (z > 0) and carve S-shaped crease
      if (z > 0) {
        z *= 0.55;
        const sCurve = Math.sin(y * 7.5) * 0.026;
        const distFromCrease = Math.abs(x - sCurve);
        if (distFromCrease < 0.042) {
          z -= (0.042 - distFromCrease) * 1.45;
        }
      }
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x3b1e10,
      bumpMap: roastBump,
      bumpScale: 0.012,
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.28,
      clearcoatRoughness: 0.42
    });
    return new THREE.Mesh(geo, mat);
  }

  function createCafeGlass(liquidColor, { tall = false, translucent = false, ice = false } = {}) {
    const g = new THREE.Group();
    const h = tall ? 0.78 : 0.56;
    const rTop = tall ? 0.27 : 0.25;
    const rBot = tall ? 0.20 : 0.185;
    const wall = 0.022;

    // Thick-bottomed café glass Lathe
    const pts = [
      new THREE.Vector2(0, -h / 2),
      new THREE.Vector2(rBot, -h / 2),
      new THREE.Vector2(rTop, h / 2),
      new THREE.Vector2(rTop - wall * 0.5, h / 2 + 0.01),
      new THREE.Vector2(rTop - wall, h / 2),
      new THREE.Vector2(rBot - wall, -h / 2 + 0.08),
      new THREE.Vector2(0, -h / 2 + 0.08)
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 36), glassMat));

    // Liquid inside with raised meniscus rim
    const liqH = h * 0.72;
    const liqMat = new THREE.MeshPhysicalMaterial({
      color: liquidColor,
      roughness: translucent ? 0.10 : 0.22,
      transparent: translucent,
      opacity: translucent ? 0.58 : 0.98,
      clearcoat: 0.65
    });
    const liq = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop * 0.86, rBot * 0.86, liqH, 32),
      liqMat
    );
    liq.position.y = -h / 2 + 0.08 + liqH / 2;
    g.add(liq);

    const meniscus = new THREE.Mesh(
      new THREE.TorusGeometry(rTop * 0.84, 0.012, 10, 32),
      liqMat
    );
    meniscus.rotation.x = Math.PI / 2;
    meniscus.position.y = -h / 2 + 0.08 + liqH;
    g.add(meniscus);

    if (ice) {
      const iceMat = new THREE.MeshPhysicalMaterial({
        color: 0xe6f7ff,
        roughness: 0.08,
        transparent: true,
        opacity: 0.52,
        clearcoat: 1.0
      });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), iceMat);
      cube.position.set(0.03, liq.position.y + liqH * 0.35, 0.02);
      cube.rotation.set(0.35, 0.6, -0.25);
      g.add(cube);
    }

    return g;
  }

  function createFoamSwirlMesh() {
    // Fluted soft-serve microfoam peak
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const r = Math.sin(t * Math.PI * 0.85) * (1 - t * 0.65) * 0.30;
      const y = -0.18 + t * 0.44;
      pts.push(new THREE.Vector2(Math.max(0.001, r), y));
    }
    const geo = new THREE.LatheGeometry(pts, 36);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ang = Math.atan2(z, x);
      const flute = 1 + Math.sin(ang * 5 + y * 10) * 0.10;
      pos.setXYZ(i, x * flute, y, z * flute);
    }
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color: 0xfff9f2,
      bumpMap: ceramicBump,
      bumpScale: 0.005,
      roughness: 0.68
    }));
  }

  function createCreamPitcher() {
    const g = new THREE.Group();
    const pts = [
      new THREE.Vector2(0, -0.22),
      new THREE.Vector2(0.18, -0.22),
      new THREE.Vector2(0.24, -0.05),
      new THREE.Vector2(0.19, 0.18),
      new THREE.Vector2(0.22, 0.24),
      new THREE.Vector2(0.19, 0.24),
      new THREE.Vector2(0.16, 0.16),
      new THREE.Vector2(0.19, -0.05),
      new THREE.Vector2(0, -0.18)
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 32), porcelainMat));
    const handle = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.19, 0.14, 0),
          new THREE.Vector3(0.32, 0.12, 0),
          new THREE.Vector3(0.30, -0.08, 0),
          new THREE.Vector3(0.21, -0.12, 0)
        ]),
        20, 0.025, 10, false
      ),
      porcelainMat
    );
    g.add(handle);
    const creamDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.165, 24),
      new THREE.MeshStandardMaterial({ color: 0xf9ebd2, roughness: 0.25 })
    );
    creamDisc.rotation.x = -Math.PI / 2;
    creamDisc.position.y = 0.14;
    g.add(creamDisc);
    return g;
  }

  function createCaramelCube() {
    const g = new THREE.Group();
    const shape = new THREE.Shape();
    const s = 0.14;
    shape.moveTo(-s, -s);
    shape.lineTo(s, -s);
    shape.lineTo(s, s);
    shape.lineTo(-s, s);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 4
    });
    geo.center();
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xc97022,
      roughness: 0.14,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08
    });
    g.add(new THREE.Mesh(geo, mat));
    const saltMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    for (const [x, z] of [[-0.04, 0.03], [0.05, -0.02], [0.01, 0.05]]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 0.028), saltMat);
      f.position.set(x, 0.165, z);
      g.add(f);
    }
    g.rotation.set(0.25, 0.45, -0.15);
    return g;
  }

  function createLavenderSprig() {
    const g = new THREE.Group();
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x5c7a4d, roughness: 0.72 });
    const budMat = new THREE.MeshStandardMaterial({ color: 0x8d67ba, roughness: 0.48 });
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.34, 0),
      new THREE.Vector3(-0.04, 0, 0.02),
      new THREE.Vector3(0.05, 0.36, -0.02)
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 20, 0.016, 8, false), stemMat));
    for (let i = 0; i < 16; i++) {
      const t = 0.35 + (i / 16) * 0.65;
      const pt = stemCurve.getPoint(t);
      const ang = i * 2.1;
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), budMat);
      bud.scale.set(0.72, 1.35, 0.72);
      bud.position.set(pt.x + Math.cos(ang) * 0.048, pt.y, pt.z + Math.sin(ang) * 0.048);
      bud.rotation.z = -Math.cos(ang) * 0.5;
      g.add(bud);
    }
    return g;
  }

  function createChocolateSquares() {
    const g = new THREE.Group();
    const chocMat = new THREE.MeshPhysicalMaterial({
      color: 0x381b10,
      roughness: 0.32,
      clearcoat: 0.25
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.26), chocMat);
    g.add(base);
    for (const x of [-0.09, 0.09]) {
      for (const z of [-0.06, 0.06]) {
        const sq = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.10), chocMat);
        sq.position.set(x, 0.04, z);
        g.add(sq);
      }
    }
    g.rotation.set(0.35, 0.5, -0.2);
    return g;
  }

  function createMarshmallowMesh() {
    const g = new THREE.Group();
    const m1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.16, 20),
      new THREE.MeshStandardMaterial({ color: 0xfff6f0, roughness: 0.85 })
    );
    const top1 = new THREE.Mesh(
      new THREE.CircleGeometry(0.105, 20),
      new THREE.MeshStandardMaterial({ color: 0xd9a068, roughness: 0.75 })
    );
    top1.rotation.x = -Math.PI / 2;
    top1.position.y = 0.081;
    m1.add(top1);
    m1.position.set(-0.09, 0, 0.04);
    m1.rotation.z = 0.35;

    const m2 = m1.clone();
    m2.position.set(0.11, 0.09, -0.05);
    m2.rotation.z = -0.35;
    g.add(m1, m2);
    return g;
  }

  function buildIngredientObject(kind) {
    switch (kind) {
      case 'bean': return createSculptedBean();
      case 'beans2': {
        const g = new THREE.Group();
        const b1 = createSculptedBean();
        b1.position.set(-0.14, -0.04, 0.05);
        const b2 = createSculptedBean();
        b2.position.set(0.14, 0.06, -0.04);
        b2.rotation.set(0.3, 1.2, -0.2);
        g.add(b1, b2);
        return g;
      }
      case 'milk': return createCafeGlass(0xfffaf2);
      case 'milkTall': return createCafeGlass(0xfffaf2, { tall: true });
      case 'cream': return createCreamPitcher();
      case 'water': return createCafeGlass(0xcbeeff, { translucent: true, ice: true });
      case 'foam': return createFoamSwirlMesh();
      case 'caramel': return createCaramelCube();
      case 'lavender': return createLavenderSprig();
      case 'cocoa': return createChocolateSquares();
      case 'marshmallow': return createMarshmallowMesh();
      default: return createSculptedBean();
    }
  }

  // ==================== EXPLODED INGREDIENTS POOL ====================
  const ingredientsGroup = new THREE.Group();
  cupRoot.add(ingredientsGroup);
  let activeIngredients = [];
  let explodeAmount = 0;
  let explodeTarget = 0;

  function setIngredients(items) {
    while (ingredientsGroup.children.length) {
      ingredientsGroup.remove(ingredientsGroup.children[0]);
    }
    if (labelsContainer) labelsContainer.innerHTML = '';
    activeIngredients = [];

    const isMobile = window.innerWidth < 768;
    const positions = isMobile
      ? [
          new THREE.Vector3(-0.88, 0.78, 0.30),
          new THREE.Vector3(0.88, 0.74, 0.24),
          new THREE.Vector3(0.02, 1.38, -0.10),
          new THREE.Vector3(-0.72, -0.10, 0.62)
        ]
      : [
          new THREE.Vector3(-1.45, 0.92, 0.35),
          new THREE.Vector3(1.48, 0.85, 0.25),
          new THREE.Vector3(0.05, 1.56, -0.15),
          new THREE.Vector3(-1.18, -0.15, 0.72)
        ];

    items.forEach((item, idx) => {
      const mesh = buildIngredientObject(item.kind);
      mesh.position.set(0, 0.35, 0);
      mesh.scale.setScalar(0.01);
      ingredientsGroup.add(mesh);

      let pill = null;
      if (labelsContainer) {
        pill = document.createElement('div');
        pill.className = 'ing-pill';
        pill.innerHTML = `<b>${item.name}</b><span>${item.amount}</span>`;
        labelsContainer.appendChild(pill);
      }

      activeIngredients.push({
        mesh,
        targetPos: positions[idx % positions.length].clone(),
        pill,
        phase: idx * 1.65,
        stagger: idx * 0.08
      });
    });
  }

  // ==================== 6 HIGH-DETAIL 3D DESSERTS ON PORCELAIN PLATE ====================
  const dessertRoot = new THREE.Group();
  const dessertPivot = new THREE.Group();
  dessertRoot.add(dessertPivot);
  scene.add(dessertRoot);

  // Soft contact shadow under dessert plate
  const plateShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.3, 3.3),
    new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, depthWrite: false })
  );
  plateShadow.rotation.x = -Math.PI / 2;
  plateShadow.position.y = -0.46;
  dessertPivot.add(plateShadow);

  const platePts = [
    new THREE.Vector2(0, -0.45),
    new THREE.Vector2(0.84, -0.45),
    new THREE.Vector2(1.42, -0.33),
    new THREE.Vector2(1.44, -0.29),
    new THREE.Vector2(0.88, -0.39),
    new THREE.Vector2(0, -0.39)
  ];
  dessertPivot.add(new THREE.Mesh(new THREE.LatheGeometry(platePts, 64), porcelainMat));

  function buildWedgeGeo(radius, height) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(radius, -radius * 0.43);
    shape.quadraticCurveTo(radius * 1.08, 0, radius, radius * 0.43);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 2
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(-radius * 0.46, 0, 0);
    return geo;
  }

  const dessertModels = {};

  // 1. Medovik (10 alternating honey sponge + cream layers, rosettes, walnut half)
  {
    const g = new THREE.Group();
    const honeyMat = new THREE.MeshStandardMaterial({ color: 0xc27730, bumpMap: pastryBump, bumpScale: 0.016, roughness: 0.78 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf8edd6, roughness: 0.48 });
    for (let i = 0; i < 10; i++) {
      const isCake = i % 2 === 0;
      const layer = new THREE.Mesh(buildWedgeGeo(1.36, isCake ? 0.052 : 0.044), isCake ? honeyMat : creamMat);
      layer.position.y = -0.37 + i * 0.054;
      g.add(layer);
    }
    // Piped cream rosettes & walnut half on top
    const topY = -0.37 + 10 * 0.054;
    for (const [rx, rz] of [[0.25, 0], [0.45, -0.22], [0.45, 0.22]]) {
      const ros = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.11, 12), creamMat);
      ros.position.set(rx, topY + 0.04, rz);
      g.add(ros);
    }
    const walnut = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x7c451c, bumpMap: roastBump, bumpScale: 0.018, roughness: 0.72 })
    );
    walnut.scale.set(1.2, 0.65, 0.9);
    walnut.position.set(0.05, topY + 0.04, 0);
    g.add(walnut);
    dessertModels.medovik = g;
  }

  // 2. Lavender Cheesecake (textured biscuit crust, velvet body, dripping lavender glaze, buds)
  {
    const g = new THREE.Group();
    const crust = new THREE.Mesh(
      buildWedgeGeo(1.34, 0.11),
      new THREE.MeshStandardMaterial({ color: 0xb27a40, bumpMap: pastryBump, bumpScale: 0.018, roughness: 0.82 })
    );
    crust.position.y = -0.38;
    const body = new THREE.Mesh(
      buildWedgeGeo(1.32, 0.36),
      new THREE.MeshPhysicalMaterial({ color: 0xf8f3fa, roughness: 0.36, clearcoat: 0.15 })
    );
    body.position.y = -0.26;
    const glazeMat = new THREE.MeshPhysicalMaterial({
      color: 0xa482cb,
      roughness: 0.12,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06
    });
    const glaze = new THREE.Mesh(buildWedgeGeo(1.33, 0.065), glazeMat);
    glaze.position.y = 0.11;
    // Glaze drips along wedge side
    for (const [dx, len] of [[-0.2, 0.14], [0.15, 0.19], [0.42, 0.11]]) {
      const drip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, len, 10), glazeMat);
      drip.position.set(dx, 0.11 - len / 2, 0.25 + dx * 0.2);
      g.add(drip);
    }
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 14), new THREE.MeshStandardMaterial({ color: 0x4b2a66, roughness: 0.25 }));
    berry.position.set(0.28, 0.22, 0);
    g.add(crust, body, glaze, berry);
    dessertModels.cheesecake = g;
  }

  // 3. Cinnabon (organic coiled brioche + cinnamon groove + draped cream-cheese frosting ribbons)
  {
    const g = new THREE.Group();
    const doughMat = new THREE.MeshStandardMaterial({ color: 0xd0904c, bumpMap: pastryBump, bumpScale: 0.015, roughness: 0.68 });
    const cinMat = new THREE.MeshStandardMaterial({ color: 0x5c2b12, roughness: 0.78 });
    const icingMat = new THREE.MeshPhysicalMaterial({ color: 0xfffaf4, roughness: 0.14, clearcoat: 0.85 });

    const pts = [];
    for (let t = 0; t <= 22; t++) {
      const ang = t * 0.62;
      const rad = 0.07 + t * 0.032;
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, 0, Math.sin(ang) * rad));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const roll = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.145, 16, false), doughMat);
    roll.position.y = -0.22;
    const swirl = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.055, 12, false), cinMat);
    swirl.position.y = -0.10;
    g.add(roll, swirl);

    // Glossy icing ribbons draped across top
    for (let i = -2; i <= 2; i++) {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.62, -0.22, i * 0.18),
        new THREE.Vector3(-0.22, -0.02, i * 0.18 + 0.06),
        new THREE.Vector3(0.22, -0.01, i * 0.18 - 0.05),
        new THREE.Vector3(0.62, -0.22, i * 0.18)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 24, 0.042, 10, false), icingMat));
    }
    dessertModels.cinnabon = g;
  }

  // 4. Tiramisu (espresso savoiardi layers + 6 piped mascarpone peaks + cocoa dust + coffee bean)
  {
    const g = new THREE.Group();
    const bisMat = new THREE.MeshStandardMaterial({ color: 0x5a321d, bumpMap: pastryBump, bumpScale: 0.015, roughness: 0.78 });
    const mascMat = new THREE.MeshStandardMaterial({ color: 0xfbf2e3, roughness: 0.42 });
    const cocoaMat = new THREE.MeshStandardMaterial({ color: 0x422112, bumpMap: pastryBump, bumpScale: 0.02, roughness: 0.94 });

    const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 0.80), bisMat);
    b1.position.y = -0.31;
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.16, 0.80), mascMat);
    m1.position.y = -0.15;
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 0.80), bisMat);
    b2.position.y = -0.01;
    const m2 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 0.80), mascMat);
    m2.position.y = 0.11;
    g.add(b1, m1, b2, m2);

    for (const x of [-0.36, 0, 0.36]) {
      for (const z of [-0.18, 0.18]) {
        const peak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.15, 18), cocoaMat);
        peak.position.set(x, 0.24, z);
        g.add(peak);
      }
    }
    const beanTop = createSculptedBean();
    beanTop.scale.setScalar(0.55);
    beanTop.position.set(0, 0.34, 0);
    beanTop.rotation.set(Math.PI / 2, 0.4, 0);
    g.add(beanTop);
    dessertModels.tiramisu = g;
  }

  // 5. Napoleon (9 flaky puff layers + vanilla custard + scattered crumbs)
  {
    const g = new THREE.Group();
    const puffMat = new THREE.MeshStandardMaterial({ color: 0xd9a058, bumpMap: pastryBump, bumpScale: 0.022, roughness: 0.75 });
    const custMat = new THREE.MeshStandardMaterial({ color: 0xfbefca, roughness: 0.35 });
    for (let i = 0; i < 9; i++) {
      const isPuff = i % 2 === 0;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(isPuff ? 1.14 : 1.06, isPuff ? 0.048 : 0.072, isPuff ? 0.88 : 0.82),
        isPuff ? puffMat : custMat
      );
      box.position.y = -0.35 + i * 0.062;
      box.rotation.y = isPuff ? (i % 4 === 0 ? 0.02 : -0.02) : 0;
      g.add(box);
    }
    for (let i = 0; i < 16; i++) {
      const crumb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.045), puffMat);
      crumb.position.set(((i * 31) % 90 - 45) / 100, 0.21, ((i * 57) % 70 - 35) / 100);
      g.add(crumb);
    }
    dessertModels.napoleon = g;
  }

  // 6. Chocolate Chunk Cookie (vertex-displaced organic bumpy cookie + melting choc chunks + sea salt)
  {
    const g = new THREE.Group();
    const cookieGeo = new THREE.CylinderGeometry(0.78, 0.84, 0.17, 40, 3);
    const cPos = cookieGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const x = cPos.getX(i);
      const y = cPos.getY(i);
      const z = cPos.getZ(i);
      if (y > 0) {
        cPos.setY(i, y + Math.sin(x * 7) * Math.cos(z * 6) * 0.024);
      }
    }
    cookieGeo.computeVertexNormals();
    const cookieMat = new THREE.MeshStandardMaterial({ color: 0xb7773c, bumpMap: pastryBump, bumpScale: 0.02, roughness: 0.82 });
    const base = new THREE.Mesh(cookieGeo, cookieMat);
    base.position.y = -0.29;
    g.add(base);

    const chocMat = new THREE.MeshPhysicalMaterial({ color: 0x2c160c, roughness: 0.24, clearcoat: 0.4 });
    const chunks = [
      [-0.28, 0.14], [0.24, -0.18], [0.06, 0.34], [-0.34, -0.24],
      [0.36, 0.16], [-0.04, -0.06], [0.16, 0.12], [-0.14, 0.32]
    ];
    for (const [cx, cz] of chunks) {
      const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.095), chocMat);
      chunk.scale.set(1.2, 0.65, 1.0);
      chunk.position.set(cx, -0.19, cz);
      chunk.rotation.set(cx * 2, cz * 3, 0.4);
      g.add(chunk);
    }
    const saltMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
    for (const [sx, sz] of [[-0.08, 0.10], [0.12, -0.04], [-0.22, -0.06]]) {
      const salt = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.025, 0.036), saltMat);
      salt.position.set(sx, -0.175, sz);
      g.add(salt);
    }
    dessertModels.cookie = g;
  }

  // ==================== SCENE & CONTINUOUS rAF TIMELINE STATE ====================
  let currentScene = 0;
  const cupSpinVelocity = 0.24;
  let spinBurst = 0;
  let pointerX = 0;
  let pointerY = 0;

  let activeDessertMesh = null;
  let dessertSettleScale = 1;
  function setDessert(id) {
    if (activeDessertMesh) dessertPivot.remove(activeDessertMesh);
    activeDessertMesh = dessertModels[id] || dessertModels.medovik;
    dessertPivot.add(activeDessertMesh);
    dessertSettleScale = 0.88;
    spinBurst = 3.2;
  }

  // Initialize defaults
  setIngredients([
    { kind: 'bean', name: 'Зерно', amount: '18 г' },
    { kind: 'milk', name: 'Молоко', amount: '150 мл' },
    { kind: 'foam', name: 'Пенка', amount: '60 мл' }
  ]);
  setDessert('medovik');

  const cupState = { x: 0, y: 0.16, z: 0, scale: 1, tx: 0, ty: 0.16, tz: 0, tScale: 1 };
  const dessertState = { x: 0, y: 0, z: -6.5, scale: 0.38, tx: 0, ty: 0, tz: -6.5, tScale: 0.38 };

  // Continuous rAF Spoon Stirring Timeline
  let stirActive = false;
  let stirElapsed = 0;
  let stirSwapped = false;
  let pendingDrink = null;
  let cupPulseBoost = 0;

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function updateLayoutTargets(sceneIdx) {
    const isMobile = window.innerWidth < 768;
    if (sceneIdx === 0) {
      cupState.tx = 0;
      cupState.ty = isMobile ? 0.20 : 0.14;
      cupState.tz = 0;
      cupState.tScale = isMobile ? 0.78 : 1.0;
      explodeTarget = 0;
      dessertState.tx = 0;
      dessertState.ty = 0;
      dessertState.tz = -6.5;
      dessertState.tScale = 0.38;
    } else if (sceneIdx === 1) {
      cupState.tx = isMobile ? 0 : 0.38;
      cupState.ty = isMobile ? 0.10 : 0.08;
      cupState.tz = 0;
      cupState.tScale = isMobile ? 0.72 : 0.94;
      explodeTarget = stirActive ? 0 : 1;
      dessertState.tx = 0;
      dessertState.ty = 0;
      dessertState.tz = -6.5;
      dessertState.tScale = 0.38;
    } else if (sceneIdx === 2) {
      cupState.tx = isMobile ? -1.15 : -2.42;
      cupState.ty = isMobile ? 1.38 : 0.40;
      cupState.tz = -0.5;
      cupState.tScale = isMobile ? 0.34 : 0.44;
      explodeTarget = 0;
      dessertState.tx = isMobile ? 0 : -0.15;
      dessertState.ty = isMobile ? -0.16 : 0.10;
      dessertState.tz = 0.25;
      dessertState.tScale = isMobile ? 0.85 : 1.08;
    } else {
      explodeTarget = 0;
    }
  }

  function setScene(nextScene, prevScene) {
    currentScene = nextScene;
    const dir = nextScene >= prevScene ? 1 : -1;
    if ((prevScene <= 2 || nextScene <= 2) && nextScene !== prevScene) {
      spinBurst = dir * (prefersReducedMotion ? 1.0 : 8.2);
    }
    updateLayoutTargets(nextScene);
  }

  function triggerDrinkSwitch(drink) {
    if (prefersReducedMotion) {
      liquidMat.map = createLiquidTexture(drink.liquidStyle);
      liquidMat.needsUpdate = true;
      setIngredients(drink.ingredients);
      explodeTarget = currentScene === 1 ? 1 : 0;
      return;
    }

    pendingDrink = drink;
    stirActive = true;
    stirElapsed = 0;
    stirSwapped = false;
    explodeTarget = 0; // smoothly pull current ingredients back into cup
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

    // Smoothly damp spin burst back to gentle base rotation
    spinBurst *= Math.pow(0.08, dt);
    const rotStep = (cupSpinVelocity + spinBurst) * dt;

    // Smooth critically-damped lerp for cup position & scale
    const lerpSpeed = 1 - Math.pow(0.0025, dt);
    cupState.x += (cupState.tx - cupState.x) * lerpSpeed;
    cupState.y += (cupState.ty - cupState.y) * lerpSpeed;
    cupState.z += (cupState.tz - cupState.z) * lerpSpeed;
    cupState.scale += (cupState.tScale - cupState.scale) * lerpSpeed;
    cupPulseBoost *= Math.pow(0.02, dt);

    cupRoot.position.set(cupState.x, cupState.y + Math.sin(t * 1.2) * 0.024, cupState.z);
    cupRoot.scale.setScalar(cupState.scale * (1 + cupPulseBoost * 0.032));

    const targetTiltX = 0.34 + pointerY * 0.05;
    cupPivot.rotation.x += (targetTiltX - cupPivot.rotation.x) * 0.08;
    cupPivot.rotation.y += prefersReducedMotion ? 0 : rotStep;

    // Curved Steam Ribbons
    for (const s of steamRibbons) {
      const wave = Math.sin(t * 1.1 + s.phase);
      s.mesh.position.y = 0.96 + Math.sin(t * 0.8 + s.phase) * 0.06;
      s.mesh.position.x = s.baseX + wave * 0.04;
      s.mesh.rotation.z = wave * 0.08;
      s.mesh.material.opacity = currentScene <= 2 ? 0.30 + Math.sin(t * 1.4 + s.phase) * 0.08 : 0;
    }

    // Continuous rAF Barista Spoon Stirring Timeline
    if (stirActive) {
      stirElapsed += dt;
      if (stirElapsed < 0.24) {
        // Phase 1: Waiting for ingredients to arc smoothly into cup
        spoonGroup.visible = false;
      } else if (stirElapsed < 0.52) {
        // Phase 2: Spoon descends gracefully at natural barista angle
        const p = easeOutCubic((stirElapsed - 0.24) / 0.28);
        spoonGroup.visible = true;
        spoonGroup.position.set(0.18 * p, 2.9 - p * 2.52, 0.10 * p);
        spoonGroup.rotation.set(0.12 * p, 0, -0.26 * p);
      } else if (stirElapsed < 1.24) {
        // Phase 3: 2 smooth orbital stirring loops + liquid texture swap + ripple
        const p = (stirElapsed - 0.52) / 0.72;
        const smoothAngle = easeInOutCubic(p) * Math.PI * 4;
        const r = 0.24 * Math.sin(p * Math.PI);
        spoonGroup.visible = true;
        spoonGroup.position.set(Math.cos(smoothAngle) * r, 0.38, Math.sin(smoothAngle) * r);
        spoonGroup.rotation.set(Math.sin(smoothAngle) * 0.16, 0, -0.24 - Math.cos(smoothAngle) * 0.14);

        // Expanding ripple ring on liquid surface
        rippleMesh.scale.setScalar(1 + (p * 2.2) % 1.8);
        rippleMat.opacity = Math.sin(p * Math.PI) * 0.28;

        if (p > 0.35 && !stirSwapped && pendingDrink) {
          stirSwapped = true;
          liquidMat.map = createLiquidTexture(pendingDrink.liquidStyle);
          liquidMat.needsUpdate = true;
          setIngredients(pendingDrink.ingredients);
          spinBurst = 3.6;
        }
      } else if (stirElapsed < 1.50) {
        // Phase 4: Spoon lifts cleanly out upward
        const p = easeInOutCubic((stirElapsed - 1.24) / 0.26);
        spoonGroup.position.set(0.16 * (1 - p), 0.38 + p * 2.7, 0);
        spoonGroup.rotation.set(0, 0, -0.24 * (1 - p));
        rippleMat.opacity = 0;
      } else {
        // Phase 5: Finish stir, subtle cup pulse, burst new ingredients out
        spoonGroup.visible = false;
        stirActive = false;
        cupPulseBoost = 1;
        if (currentScene === 1) explodeTarget = 1;
      }
    } else {
      rippleMat.opacity = 0;
    }

    // Calm Buoyant Levitation + Staggered Parabolic Arcs (NO harsh vibration!)
    explodeAmount += (explodeTarget - explodeAmount) * (1 - Math.pow(0.002, dt));
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;

    for (const ing of activeIngredients) {
      const localExp = Math.max(0, Math.min(1, (explodeAmount - ing.stagger * 0.4) / (1 - ing.stagger * 0.4)));
      const arcLift = Math.sin(localExp * Math.PI) * 0.26; // natural parabolic arc over cup rim
      const floatY = Math.sin(t * 1.45 + ing.phase) * 0.055;
      const floatX = Math.cos(t * 1.05 + ing.phase) * 0.022;

      const px = THREE.MathUtils.lerp(0, ing.targetPos.x + floatX, localExp);
      const py = THREE.MathUtils.lerp(0.36, ing.targetPos.y + floatY, localExp) + arcLift;
      const pz = THREE.MathUtils.lerp(0, ing.targetPos.z, localExp);

      ing.mesh.position.set(px, py, pz);
      ing.mesh.scale.setScalar(THREE.MathUtils.lerp(0.02, 0.84, localExp));
      ing.mesh.rotation.y += dt * 0.55;
      ing.mesh.rotation.z = Math.sin(t * 1.15 + ing.phase) * 0.07;

      if (ing.pill) {
        if (localExp > 0.60 && currentScene === 1) {
          ing.mesh.getWorldPosition(projVec);
          projVec.y -= 0.40;
          projVec.project(camera);
          const maxRight = w < 768 ? w - 86 : w - 64;
          const sx = Math.max(64, Math.min(maxRight, (projVec.x * 0.5 + 0.5) * w));
          const sy = Math.max(52, Math.min(h - 90, (-projVec.y * 0.5 + 0.5) * h));
          ing.pill.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, 0)`;
          ing.pill.classList.add('is-visible');
        } else {
          ing.pill.classList.remove('is-visible');
        }
      }
    }

    // Dessert emergence & settle
    dessertState.x += (dessertState.tx - dessertState.x) * lerpSpeed;
    dessertState.y += (dessertState.ty - dessertState.y) * lerpSpeed;
    dessertState.z += (dessertState.tz - dessertState.z) * lerpSpeed;
    dessertState.scale += (dessertState.tScale - dessertState.scale) * lerpSpeed;
    dessertSettleScale += (1 - dessertSettleScale) * lerpSpeed;

    dessertRoot.visible = dessertState.z > -6.3 || currentScene === 2;
    dessertRoot.position.set(dessertState.x, dessertState.y + Math.sin(t * 1.15) * 0.022, dessertState.z);
    dessertRoot.scale.setScalar(dessertState.scale * dessertSettleScale);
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
