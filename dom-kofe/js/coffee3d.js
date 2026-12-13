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
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 45);
  camera.position.set(0, 0.64, 6.85);
  camera.lookAt(0, 0.04, 0);

  // ==================== HARMONIC SPRING HELPER ====================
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

  // ==================== NEUTRAL-WARM STUDIO SOFTBOX LIGHTING ====================
  // Avoids sunset/magenta HDRI tinting dark coffee or cocoa purple
  const pmrem = new THREE.PMREMGenerator(renderer);
  function buildNeutralWarmEnv() {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x3a2619);

    const panels = [
      { pos: [5, 7, 4], size: [10, 6], color: 0xfffaf2 },
      { pos: [-6, 5, 3], size: [9, 5], color: 0xffeccf },
      { pos: [0, 9, -4], size: [10, 6], color: 0xffffff },
      { pos: [0, -5, 5], size: [11, 5], color: 0xf7e6d2 }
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
    const rt = pmrem.fromScene(envScene, 0.045);
    scene.environment = rt.texture;
    pmrem.dispose();
  }
  buildNeutralWarmEnv();

  scene.add(new THREE.HemisphereLight(0xfffdf9, 0x5c3e2a, 1.05));

  const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.25);
  keyLight.position.set(4.5, 6.8, 5.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffdcb2, 1.15);
  rimLight.position.set(-5.2, 4.0, -4.4);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0xfff0dc, 1.05, 16);
  fillLight.position.set(-2.4, -1.0, 4.4);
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
    g.fillStyle = '#faf5ed';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 650; i++) {
      g.fillStyle = `rgba(136, 114, 94, ${(0.015 + Math.random() * 0.032).toFixed(3)})`;
      g.beginPath();
      g.arc(Math.random() * 512, Math.random() * 512, 0.5 + Math.random() * 1.05, 0, Math.PI * 2);
      g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  const ceramicTex = createCeramicTexture();
  const ceramicBump = createNoiseBump(256, 8, 1);
  const pastryBump = createNoiseBump(256, 38, 2.2);
  const roastBump = createNoiseBump(256, 30, 1.8);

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
    color: 0xe6b566,
    roughness: 0.18,
    metalness: 0.88,
    envMapIntensity: 1.15
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4fbff,
    roughness: 0.05,
    metalness: 0.0,
    transparent: true,
    opacity: 0.34,
    ior: 1.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false
  });

  function createContactShadowTexture(alphaMax = 0.24) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 12, 128, 128, 122);
    grad.addColorStop(0, `rgba(28, 17, 10, ${alphaMax})`);
    grad.addColorStop(0.55, `rgba(28, 17, 10, ${(alphaMax * 0.42).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(28, 17, 10, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  // ==================== 8 UNIQUE 1024x1024 LIQUID ARTWORKS ====================
  const liquidTexCache = new Map();
  function getLiquidTexture(style) {
    if (liquidTexCache.has(style)) return liquidTexCache.get(style);
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext('2d');

    if (style === 'hero') {
      // Slide 0 Specialty Golden-Copper Blend with Barista Swan Art
      const grad = g.createRadialGradient(512, 512, 50, 512, 512, 512);
      grad.addColorStop(0, '#d89b5a');
      grad.addColorStop(0.66, '#b46f35');
      grad.addColorStop(1, '#7a431b');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      g.fillStyle = '#fff8ef';
      for (let i = 0; i < 6; i++) {
        const y = 520 + i * 42;
        const w = 190 - i * 24;
        g.beginPath();
        g.ellipse(512, y, w, 28, -0.15, 0, Math.PI * 2);
        g.fill();
      }
      // Graceful swan neck & head
      g.strokeStyle = '#fff8ef';
      g.lineWidth = 34;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(510, 535);
      g.bezierCurveTo(470, 390, 565, 290, 512, 240);
      g.stroke();
      g.beginPath();
      g.ellipse(502, 238, 34, 22, -0.3, 0, Math.PI * 2);
      g.fill();
    } else if (style === 'espresso') {
      // Pure Dark Roast Espresso + Golden-Hazel Tiger-Stripe Crema Flecks (zero purple!)
      const grad = g.createRadialGradient(512, 512, 30, 512, 512, 512);
      grad.addColorStop(0, '#281207');
      grad.addColorStop(0.55, '#522811');
      grad.addColorStop(0.86, '#9c5a27');
      grad.addColorStop(1, '#713c16');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      for (let i = 0; i < 520; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 70 + Math.random() * 400;
        g.fillStyle = `rgba(218, 152, 86, ${(0.10 + Math.random() * 0.22).toFixed(2)})`;
        g.beginPath();
        g.ellipse(512 + Math.cos(ang) * rad, 512 + Math.sin(ang) * rad, 12 + Math.random() * 26, 4 + Math.random() * 9, ang, 0, Math.PI * 2);
        g.fill();
      }
    } else if (style === 'americano') {
      // Rich Dark Mahogany Coffee with Thin Delicate Amber Rim Ring
      const grad = g.createRadialGradient(512, 512, 40, 512, 512, 512);
      grad.addColorStop(0, '#180903');
      grad.addColorStop(0.76, '#2b1207');
      grad.addColorStop(0.91, '#7c4319');
      grad.addColorStop(0.96, '#be7a3c');
      grad.addColorStop(1, '#683513');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      for (let i = 0; i < 160; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 380 + Math.random() * 110;
        g.fillStyle = `rgba(232, 168, 98, ${(0.14 + Math.random() * 0.20).toFixed(2)})`;
        g.beginPath();
        g.arc(512 + Math.cos(ang) * rad, 512 + Math.sin(ang) * rad, 3 + Math.random() * 6, 0, Math.PI * 2);
        g.fill();
      }
    } else if (style === 'tulip') {
      // Flat White: Tight 3-Tier Stacked Tulip on Rich Dark Velvety Espresso
      const grad = g.createRadialGradient(512, 512, 40, 512, 512, 512);
      grad.addColorStop(0, '#78401d');
      grad.addColorStop(0.72, '#5a2d12');
      grad.addColorStop(1, '#3b1c0a');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      g.fillStyle = '#fffaf2';
      for (const [cy, rx, ry] of [[610, 180, 120], [490, 155, 105], [375, 120, 88]]) {
        g.beginPath();
        g.ellipse(512, cy, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
      }
      // Subtle stem indentation through tulip
      g.strokeStyle = '#6c3718';
      g.lineWidth = 16;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(512, 260);
      g.lineTo(512, 745);
      g.stroke();
    } else if (style === 'heart') {
      // Latte: Creamy Caramel-Milk Base + Crisp Winged Heart + Golden Caramel Drizzle
      const grad = g.createRadialGradient(512, 512, 60, 512, 512, 512);
      grad.addColorStop(0, '#d7a97a');
      grad.addColorStop(0.75, '#be8753');
      grad.addColorStop(1, '#8c582b');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      // Soft milk heart
      g.fillStyle = '#fff9f2';
      g.beginPath();
      g.moveTo(512, 680);
      g.bezierCurveTo(320, 540, 310, 340, 440, 340);
      g.bezierCurveTo(490, 340, 512, 385, 512, 405);
      g.bezierCurveTo(512, 385, 534, 340, 584, 340);
      g.bezierCurveTo(714, 340, 704, 540, 512, 680);
      g.fill();

      // Delicate golden caramel drizzle cross-grid
      g.strokeStyle = 'rgba(182, 92, 18, 0.72)';
      g.lineWidth = 10;
      g.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(220, 512 + i * 74);
        g.quadraticCurveTo(512, 480 + i * 74, 804, 512 + i * 74);
        g.stroke();
      }
    } else if (style === 'lavender') {
      // Lavender Raf: Creamy Soft-Lilac Vanilla Foam + Cream Spiral + Scattered Petals
      const grad = g.createRadialGradient(512, 512, 40, 512, 512, 512);
      grad.addColorStop(0, '#f7effd');
      grad.addColorStop(0.64, '#dfd0ee');
      grad.addColorStop(1, '#b697d2');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);
      g.strokeStyle = 'rgba(255, 255, 255, 0.76)';
      g.lineWidth = 24;
      g.lineCap = 'round';
      g.beginPath();
      for (let t = 0; t <= 42; t++) {
        const a = t * 0.42;
        const r = t * 7.8;
        const x = 512 + Math.cos(a) * r;
        const y = 512 + Math.sin(a) * r;
        if (t === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();

      // Tiny dried lavender petals
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4;
        const r = 60 + ((i * 37) % 280);
        g.fillStyle = 'rgba(104, 62, 148, 0.75)';
        g.beginPath();
        g.ellipse(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 11, 5, a, 0, Math.PI * 2);
        g.fill();
      }
    } else if (style === 'cocoa') {
      // Rich Warm Chocolate Cocoa (no purple tint!) + Velvet Cocoa Dust
      const grad = g.createRadialGradient(512, 512, 30, 512, 512, 512);
      grad.addColorStop(0, '#5a2d18');
      grad.addColorStop(0.72, '#3d1c0d');
      grad.addColorStop(1, '#261007');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      for (let i = 0; i < 650; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * 440;
        g.fillStyle = `rgba(34, 14, 6, ${(0.18 + Math.random() * 0.30).toFixed(2)})`;
        g.beginPath();
        g.arc(512 + Math.cos(ang) * rad, 512 + Math.sin(ang) * rad, 2 + Math.random() * 5, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      // 'rosetta' (Cappuccino): Classic Multi-Leaf Rosetta Fern
      const grad = g.createRadialGradient(512, 512, 55, 512, 512, 512);
      grad.addColorStop(0, '#b5743f');
      grad.addColorStop(0.70, '#8f5226');
      grad.addColorStop(1, '#613314');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      g.fillStyle = '#fcf4ea';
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
      g.strokeStyle = '#8f5226';
      g.lineWidth = 18;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(512, 230);
      g.lineTo(512, 740);
      g.stroke();
    }

    // Subtle micro-bubbles along rim
    for (let i = 0; i < 140; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 390 + Math.random() * 105;
      g.fillStyle = 'rgba(255, 248, 238, 0.16)';
      g.beginPath();
      g.arc(512 + Math.cos(ang) * rad, 512 + Math.sin(ang) * rad, 1.5 + Math.random() * 3.0, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    liquidTexCache.set(style, tex);
    return tex;
  }

  // ==================== STONEWARE CUP + OVAL HANDLE + DYNAMIC VOLUME ====================
  const cupRoot = new THREE.Group();
  const cupPivot = new THREE.Group();
  cupRoot.add(cupPivot);
  scene.add(cupRoot);

  // Outer ground shadow under saucer
  const outerShadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({ map: createContactShadowTexture(0.20), transparent: true, depthWrite: false })
  );
  outerShadowDisc.rotation.x = -Math.PI / 2;
  outerShadowDisc.position.y = -0.81;
  cupPivot.add(outerShadowDisc);

  // Sculpted Saucer (top well floor sits at y = -0.68)
  const saucerGroup = new THREE.Group();
  const saucerPts = [
    new THREE.Vector2(0.0, -0.78),
    new THREE.Vector2(0.54, -0.78),
    new THREE.Vector2(0.68, -0.75),
    new THREE.Vector2(1.12, -0.68),
    new THREE.Vector2(1.30, -0.56),
    new THREE.Vector2(1.27, -0.52),
    new THREE.Vector2(1.06, -0.63),
    new THREE.Vector2(0.60, -0.68),
    new THREE.Vector2(0.0, -0.68)
  ];
  saucerGroup.add(new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 72), porcelainMat));
  const saucerGoldRim = new THREE.Mesh(new THREE.TorusGeometry(1.285, 0.011, 14, 72), goldRimMat);
  saucerGoldRim.rotation.x = Math.PI / 2;
  saucerGoldRim.position.y = -0.538;
  saucerGroup.add(saucerGoldRim);
  cupPivot.add(saucerGroup);

  // Grounded AO contact shadow on top of saucer directly under cup foot
  const cupOnSaucerShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 1.12),
    new THREE.MeshBasicMaterial({ map: createContactShadowTexture(0.32), transparent: true, depthWrite: false })
  );
  cupOnSaucerShadow.rotation.x = -Math.PI / 2;
  cupOnSaucerShadow.position.y = -0.677;
  cupPivot.add(cupOnSaucerShadow);

  // cupBodyGroup origin is at bottom center of cup foot (y = -0.68 in cupPivot space)
  // so scaling XZ and Y keeps the cup permanently flush with the saucer!
  const cupBodyGroup = new THREE.Group();
  cupBodyGroup.position.y = -0.682;
  cupPivot.add(cupBodyGroup);

  // Precision 72-segment Cup Body (localY 0.0 -> 1.24; liquid inside at localY = 1.11)
  const cupPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.41, 0.0),
    new THREE.Vector2(0.47, 0.05),
    new THREE.Vector2(0.58, 0.22),
    new THREE.Vector2(0.75, 0.62),
    new THREE.Vector2(0.845, 1.08),
    new THREE.Vector2(0.87, 1.21),
    new THREE.Vector2(0.835, 1.245),
    new THREE.Vector2(0.79, 1.22),
    new THREE.Vector2(0.768, 1.11), // inner wall control point right at liquid height
    new THREE.Vector2(0.64, 0.60),
    new THREE.Vector2(0.44, 0.14),
    new THREE.Vector2(0.0, 0.12)
  ];
  cupBodyGroup.add(new THREE.Mesh(new THREE.LatheGeometry(cupPts, 72), porcelainMat));

  // Brushed Gold Rim around Cup Lip
  const cupGoldRim = new THREE.Mesh(new THREE.TorusGeometry(0.835, 0.014, 16, 72), goldRimMat);
  cupGoldRim.rotation.x = Math.PI / 2;
  cupGoldRim.position.y = 1.238;
  cupBodyGroup.add(cupGoldRim);

  // Smooth Oval Teacup Handle (vertically elongated oval anchored cleanly inside cup wall)
  const handlePts = [];
  for (let i = 0; i <= 28; i++) {
    const theta = (i / 28) * Math.PI - Math.PI / 2; // -90deg .. +90deg
    const hx = 0.72 + Math.cos(theta) * 0.44;
    const hy = 0.76 + Math.sin(theta) * 0.285;
    handlePts.push(new THREE.Vector3(hx, hy, 0));
  }
  const cupHandleMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handlePts), 40, 0.056, 16, false),
    porcelainMat
  );
  cupHandleMesh.scale.z = 0.68; // softly flattened ergonomic porcelain ribbon handle
  cupBodyGroup.add(cupHandleMesh);

  // ==================== FLUSH LIQUID SURFACE + COCOA MARSHMALLOWS ====================
  const cupRimLocalY = 1.11;
  const liquidRadius = 0.758; // strictly inside inner wall r=0.768 so coffee NEVER leaks outside!

  const liquidGroup = new THREE.Group();
  liquidGroup.position.y = cupRimLocalY;
  cupBodyGroup.add(liquidGroup);

  const liquidMat = new THREE.MeshPhysicalMaterial({
    map: getLiquidTexture('hero'),
    roughness: 0.30,
    clearcoat: 0.18,
    clearcoatRoughness: 0.25,
    envMapIntensity: 0.16,
    transparent: true,
    opacity: 1
  });
  const liquidMesh = new THREE.Mesh(new THREE.CircleGeometry(liquidRadius, 72), liquidMat);
  liquidMesh.rotation.x = -Math.PI / 2;
  liquidGroup.add(liquidMesh);

  const liquidNextMat = new THREE.MeshPhysicalMaterial({
    map: getLiquidTexture('rosetta'),
    roughness: 0.30,
    clearcoat: 0.18,
    clearcoatRoughness: 0.25,
    envMapIntensity: 0.16,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const liquidNextMesh = new THREE.Mesh(new THREE.CircleGeometry(liquidRadius * 0.996, 72), liquidNextMat);
  liquidNextMesh.rotation.x = -Math.PI / 2;
  liquidNextMesh.position.y = 0.004;
  liquidGroup.add(liquidNextMesh);

  // Floating 3D Mini-Marshmallows inside Cup (ONLY visible on 'cocoa')
  const cocoaMarshmallowsGroup = new THREE.Group();
  cocoaMarshmallowsGroup.visible = false;
  liquidGroup.add(cocoaMarshmallowsGroup);

  const cupMarshMatA = new THREE.MeshStandardMaterial({ color: 0xfff8f3, roughness: 0.64 });
  const cupMarshMatB = new THREE.MeshStandardMaterial({ color: 0xfdeee7, roughness: 0.64 });
  const marshPlacements = [
    [-0.20, 0.015, 0.16, 0.35, 0.2],
    [0.22, 0.012, -0.14, -0.25, 0.4],
    [0.02, 0.018, 0.04, 0.15, -0.3],
    [-0.32, 0.010, -0.20, 0.45, 0.15],
    [0.14, 0.014, 0.30, -0.4, -0.25],
    [-0.08, 0.011, -0.34, 0.2, 0.5],
    [0.34, 0.012, 0.08, -0.15, 0.3]
  ];
  const cupMarshmallowMeshes = marshPlacements.map(([mx, my, mz, rx, rz], idx) => {
    const mesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.072, 8, 16),
      idx % 2 === 0 ? cupMarshMatA : cupMarshMatB
    );
    mesh.position.set(mx, my, mz);
    mesh.rotation.set(rx, idx * 0.9, rz);
    cocoaMarshmallowsGroup.add(mesh);
    return { mesh, baseY: my, phase: idx * 1.1 };
  });

  // 3 Concentric Liquid Ripples (inside cupBodyGroup so they match cup rim diameter)
  const ripples = [];
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfff6e9,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.10, 0.135, 48), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = cupRimLocalY + 0.010;
    cupBodyGroup.add(mesh);
    ripples.push({ mesh, mat, phase: i * 0.33 });
  }

  // ==================== SLEEK STAINLESS-STEEL TEASPOON (NOT A LADLE!) ====================
  const spoonGroup = new THREE.Group();
  spoonGroup.visible = false;
  cupBodyGroup.add(spoonGroup);

  const spoonMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0f3f7,
    roughness: 0.14,
    metalness: 0.92,
    clearcoat: 0.35,
    envMapIntensity: 1.25,
    transparent: true,
    opacity: 1
  });

  // Shallow elongated oval teaspoon bowl (oriented almost inline along handle spine)
  const spoonBowlGeo = new THREE.SphereGeometry(0.115, 28, 18, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44);
  const spoonBowl = new THREE.Mesh(spoonBowlGeo, spoonMat);
  spoonBowl.scale.set(0.72, 0.28, 1.48); // very shallow teardrop scoop, NOT a deep ladle
  spoonBowl.rotation.x = -0.22; // gentle ~12.5deg barista teaspoon scoop tilt
  spoonBowl.position.set(0, 0.045, 0.06);

  // Delicate slim stainless-steel neck & softly widening flat handle
  const spoonStemPts = [
    new THREE.Vector3(0, 0.08, -0.09),
    new THREE.Vector3(0, 0.46, -0.15),
    new THREE.Vector3(0, 1.05, -0.21),
    new THREE.Vector3(0, 1.56, -0.24)
  ];
  const spoonHandle = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spoonStemPts), 28, 0.020, 10, false),
    spoonMat
  );
  spoonHandle.scale.set(1.35, 1.0, 0.55); // flat oval handle cross-section

  // Widened flat rounded teaspoon handle tip
  const spoonTip = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 12), spoonMat);
  spoonTip.scale.set(0.95, 1.85, 0.32);
  spoonTip.position.set(0, 1.56, -0.24);
  spoonTip.rotation.x = 0.08;

  spoonGroup.add(spoonBowl, spoonHandle, spoonTip);

  // ==================== HANDCRAFTED EXPLODED INGREDIENTS (SCENE 1) ====================
  // 1. Unified Solid Roasted Coffee Bean (zero gap between halves, realistic S-crease)
  function createSolidCoffeeBean(scale = 1.0) {
    const geo = new THREE.SphereGeometry(0.24, 40, 32);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cRoast = new THREE.Color(0x522914);
    const cCrease = new THREE.Color(0x1f0d06);
    const cTmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) * 1.18;
      let y = pos.getY(i) * 0.68;
      let z = pos.getZ(i) * 0.86;

      // Flatten bottom slightly like a roasted half-bean
      if (y < 0) y *= 0.62;

      // Smooth S-curved central crease along X axis on the dome face
      const seamZ = Math.sin(x * 7.2) * 0.028;
      const dist = Math.abs(z - seamZ);
      const grooveWeight = y > -0.02 ? Math.exp(-Math.pow(dist / 0.030, 2)) : 0;

      // Indent groove cleanly into solid surface + darken color inside groove
      y -= grooveWeight * 0.068;

      pos.setXYZ(i, x, y, z);
      cTmp.copy(cRoast).lerp(cCrease, grooveWeight * 0.92);
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        bumpMap: roastBump,
        bumpScale: 0.010,
        roughness: 0.44,
        metalness: 0.04
      })
    );
    mesh.scale.setScalar(scale);
    mesh.rotation.set(0.55, 0.32, 0.22);
    return mesh;
  }

  // 2. Whole Sculpted Cacao Pod (10 longitudinal organic ribs + stem)
  function createWholeCacaoPod() {
    const g = new THREE.Group();
    const geo = new THREE.SphereGeometry(0.29, 48, 36);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cRib = new THREE.Color(0xb35526);
    const cValley = new THREE.Color(0x5a2310);
    const cTmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const ang = Math.atan2(z, x);
      const tNorm = y / 0.29; // -1..1
      const taper = Math.pow(Math.max(0.08, 1 - Math.pow(tNorm * 0.92, 2)), 0.35);
      const rib = Math.pow(Math.cos(ang * 5), 2); // 10 clean cacao pod ribs
      const radialBoost = 0.84 + rib * 0.16;

      x *= taper * radialBoost * 0.78;
      z *= taper * radialBoost * 0.78;
      y *= 1.48; // elongated almond pod silhouette

      pos.setXYZ(i, x, y, z);
      cTmp.copy(cValley).lerp(cRib, rib * 0.85 + 0.15);
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const podMesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        bumpMap: roastBump,
        bumpScale: 0.014,
        roughness: 0.50,
        metalness: 0.03
      })
    );
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.036, 0.12, 10),
      new THREE.MeshStandardMaterial({ color: 0x4b2a17, roughness: 0.8 })
    );
    stem.position.y = 0.44;
    g.add(podMesh, stem);
    g.rotation.set(0.35, 0.2, 0.42);
    return g;
  }

  // 3. Soft Airy Steamed Milk Foam Cloud (NOT a soft-serve cone!)
  function createMilkFoamCloud() {
    const g = new THREE.Group();
    const foamMat = new THREE.MeshPhysicalMaterial({
      color: 0xfffaf3,
      bumpMap: ceramicBump,
      bumpScale: 0.008,
      roughness: 0.30,
      clearcoat: 0.38,
      clearcoatRoughness: 0.25,
      envMapIntensity: 0.7
    });

    const puffs = [
      [0.0, 0.02, 0.0, 0.23, 0.68],
      [-0.17, -0.02, 0.08, 0.17, 0.74],
      [0.18, -0.01, 0.06, 0.16, 0.74],
      [-0.08, -0.03, -0.15, 0.16, 0.72],
      [0.12, 0.01, -0.13, 0.15, 0.76],
      [-0.04, 0.12, 0.04, 0.14, 0.72],
      [0.09, 0.10, -0.03, 0.12, 0.72]
    ];
    for (const [px, py, pz, r, sy] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), foamMat);
      m.position.set(px, py, pz);
      m.scale.set(1.05, sy, 1.0);
      g.add(m);
    }
    return g;
  }

  // 4. Handleless Realistic Water Glass (thick glass base + aqua water + meniscus)
  function createHandlelessWaterGlass() {
    const g = new THREE.Group();
    const tumblerPts = [
      new THREE.Vector2(0.0, -0.34),
      new THREE.Vector2(0.20, -0.34),
      new THREE.Vector2(0.22, -0.31),
      new THREE.Vector2(0.265, 0.30),
      new THREE.Vector2(0.255, 0.32),
      new THREE.Vector2(0.242, 0.30),
      new THREE.Vector2(0.195, -0.23), // thick solid crystal base at bottom
      new THREE.Vector2(0.0, -0.23)
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(tumblerPts, 56), glassMat));

    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0xc8ebff,
      roughness: 0.06,
      transparent: true,
      opacity: 0.68,
      ior: 1.33,
      depthWrite: false
    });
    const waterBody = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.196, 0.40, 40), waterMat);
    waterBody.position.y = -0.025;
    g.add(waterBody);
    return g;
  }

  // 5. Rounded Beveled Soft Caramel Cube (ZERO salt!)
  function createRoundedCaramel() {
    const s = 0.24;
    const r = 0.055;
    const shape = new THREE.Shape();
    shape.moveTo(-s + r, -s);
    shape.lineTo(s - r, -s);
    shape.quadraticCurveTo(s, -s, s, -s + r);
    shape.lineTo(s, s - r);
    shape.quadraticCurveTo(s, s, s - r, s);
    shape.lineTo(-s + r, s);
    shape.quadraticCurveTo(-s, s, -s, s - r);
    shape.lineTo(-s, -s + r);
    shape.quadraticCurveTo(-s, -s, -s + r, -s);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.085,
      bevelSize: 0.085,
      bevelSegments: 8,
      curveSegments: 12
    });
    geo.center();

    const carMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9842b,
      roughness: 0.08,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.94,
      ior: 1.48
    });
    const mesh = new THREE.Mesh(geo, carMat);
    mesh.rotation.set(0.38, 0.52, 0.22);
    return mesh;
  }

  // 6. Clean Porcelain Milk Jug & Tall Latte Milk Glass
  function createMilkPitcher() {
    const g = new THREE.Group();
    const pts = [
      new THREE.Vector2(0.0, -0.32),
      new THREE.Vector2(0.22, -0.32),
      new THREE.Vector2(0.29, -0.06),
      new THREE.Vector2(0.21, 0.24),
      new THREE.Vector2(0.24, 0.34),
      new THREE.Vector2(0.19, 0.22),
      new THREE.Vector2(0.24, -0.06),
      new THREE.Vector2(0.0, -0.26)
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 40), porcelainMat));
    const milkSurf = new THREE.Mesh(
      new THREE.CircleGeometry(0.19, 32),
      new THREE.MeshPhysicalMaterial({ color: 0xfffaf2, roughness: 0.16, clearcoat: 0.4 })
    );
    milkSurf.rotation.x = -Math.PI / 2;
    milkSurf.position.y = 0.20;
    g.add(milkSurf);
    return g;
  }

  function createTallLatteGlass() {
    const g = new THREE.Group();
    const tallPts = [
      new THREE.Vector2(0.0, -0.40),
      new THREE.Vector2(0.17, -0.40),
      new THREE.Vector2(0.23, 0.40),
      new THREE.Vector2(0.22, 0.415),
      new THREE.Vector2(0.21, 0.40),
      new THREE.Vector2(0.155, -0.32),
      new THREE.Vector2(0.0, -0.32)
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(tallPts, 48), glassMat));
    const milkFill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.205, 0.156, 0.62, 36),
      new THREE.MeshPhysicalMaterial({ color: 0xfff8ef, roughness: 0.20 })
    );
    milkFill.position.y = 0.0;
    g.add(milkFill);
    return g;
  }

  function buildIngredientMesh(kind) {
    const g = new THREE.Group();
    if (kind === 'bean') {
      g.add(createSolidCoffeeBean(1.0));
    } else if (kind === 'beans2') {
      const b1 = createSolidCoffeeBean(0.84);
      b1.position.set(-0.15, 0.06, 0.05);
      const b2 = createSolidCoffeeBean(0.78);
      b2.position.set(0.16, -0.05, -0.04);
      b2.rotation.set(-0.35, 0.85, 0.30);
      g.add(b1, b2);
    } else if (kind === 'milk' || kind === 'cream') {
      g.add(createMilkPitcher());
    } else if (kind === 'milkTall') {
      g.add(createTallLatteGlass());
    } else if (kind === 'water') {
      g.add(createHandlelessWaterGlass());
    } else if (kind === 'foam') {
      g.add(createMilkFoamCloud());
    } else if (kind === 'caramel') {
      g.add(createRoundedCaramel());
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
      g.add(createWholeCacaoPod());
    } else {
      const marshMat = new THREE.MeshStandardMaterial({ color: 0xfff8f4, roughness: 0.66 });
      const m1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.14, 8, 20), marshMat);
      m1.position.set(-0.10, -0.03, 0);
      m1.rotation.z = 0.25;
      const m2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.12, 8, 20), marshMat);
      m2.position.set(0.14, 0.11, 0.04);
      m2.rotation.z = -0.4;
      g.add(m1, m2);
    }
    return g;
  }

  const ingredientGroup = new THREE.Group();
  cupRoot.add(ingredientGroup);
  let activeIngredients = [];
  let explodeAmount = 0;
  let explodeTarget = 0;

  function getIngredientSlots(count) {
    const isMobile = (canvas.clientWidth || window.innerWidth) < 768;
    return count === 2
      ? [
          new THREE.Vector3(isMobile ? -1.02 : -1.85, isMobile ? 1.62 : 1.24, 0.15),
          new THREE.Vector3(isMobile ? 0.96 : 1.85, isMobile ? 1.58 : 1.18, -0.10)
        ]
      : [
          new THREE.Vector3(isMobile ? -1.06 : -1.92, isMobile ? 1.58 : 1.26, 0.12),
          new THREE.Vector3(0.02, isMobile ? 1.96 : 1.78, -0.18),
          new THREE.Vector3(isMobile ? 0.98 : 1.92, isMobile ? 1.54 : 1.18, 0.16)
        ];
  }

  function setIngredients(list) {
    for (const item of activeIngredients) {
      ingredientGroup.remove(item.mesh);
      if (item.pill && item.pill.parentNode) item.pill.parentNode.removeChild(item.pill);
    }
    activeIngredients = [];
    if (labelsContainer) labelsContainer.innerHTML = '';

    const slots = getIngredientSlots(list.length);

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

  // ==================== GROUNDED COHESIVE 3D DESSERTS (SCENE 2) ====================
  const dessertRoot = new THREE.Group();
  const dessertPivot = new THREE.Group();
  dessertRoot.add(dessertPivot);
  scene.add(dessertRoot);

  // Outer ground shadow under porcelain plate
  const dShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({ map: createContactShadowTexture(0.20), transparent: true, depthWrite: false })
  );
  dShadow.rotation.x = -Math.PI / 2;
  dShadow.position.y = -0.58;
  dessertPivot.add(dShadow);

  // Unified Porcelain Dessert Plate (inner floor y = -0.440)
  const platePts = [
    new THREE.Vector2(0.0, -0.54),
    new THREE.Vector2(0.84, -0.54),
    new THREE.Vector2(1.42, -0.45),
    new THREE.Vector2(1.58, -0.33),
    new THREE.Vector2(1.52, -0.29),
    new THREE.Vector2(1.22, -0.40),
    new THREE.Vector2(0.80, -0.44),
    new THREE.Vector2(0.0, -0.44)
  ];
  const dessertPlate = new THREE.Mesh(new THREE.LatheGeometry(platePts, 72), porcelainMat);
  const plateGoldRim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.011, 14, 72), goldRimMat);
  plateGoldRim.rotation.x = Math.PI / 2;
  plateGoldRim.position.y = -0.305;
  dessertPivot.add(dessertPlate, plateGoldRim);

  // Dedicated AO contact shadow RIGHT ON TOP OF THE PLATE (prevents floating illusion!)
  const dessertOnPlateShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 1.85),
    new THREE.MeshBasicMaterial({ map: createContactShadowTexture(0.36), transparent: true, depthWrite: false })
  );
  dessertOnPlateShadow.rotation.x = -Math.PI / 2;
  dessertOnPlateShadow.position.y = -0.437;
  dessertPivot.add(dessertOnPlateShadow);

  const dessertSlot = new THREE.Group();
  dessertPivot.add(dessertSlot);

  // Dessert 1: Chocolate Bento Cake (compact Korean-style round cake on parchment, NOT bundt ring!)
  function createChocolateBentoCake() {
    const g = new THREE.Group();
    const baseY = -0.440; // flush into plate surface

    // Crisp square parchment doily under cake
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xfbf5ea, roughness: 0.88 });
    const paper = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.012, 1.24), paperMat);
    paper.position.y = baseY + 0.006;
    paper.rotation.y = 0.22;
    g.add(paper);

    // Cake body (silky chocolate buttercream cylinder with subtle spatula texture)
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b1c10,
      bumpMap: pastryBump,
      bumpScale: 0.008,
      roughness: 0.58,
      clearcoat: 0.08
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.57, 0.44, 56), bodyMat);
    body.position.y = baseY + 0.01 + 0.22;
    g.add(body);

    // Rich glossy dark-chocolate ganache cap + drips
    const ganacheMat = new THREE.MeshPhysicalMaterial({
      color: 0x220d06,
      roughness: 0.13,
      clearcoat: 0.94,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.85
    });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.576, 0.576, 0.065, 56), ganacheMat);
    cap.position.y = baseY + 0.445;
    g.add(cap);

    const dripCount = 16;
    for (let i = 0; i < dripCount; i++) {
      const a = (i / dripCount) * Math.PI * 2 + (i % 2) * 0.07;
      const len = 0.09 + ((i * 29) % 100) / 520;
      const dx = Math.cos(a) * 0.568;
      const dz = Math.sin(a) * 0.568;
      const drip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.021, len, 10), ganacheMat);
      drip.position.set(dx, baseY + 0.43 - len / 2, dz);
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), ganacheMat);
      drop.position.set(dx, baseY + 0.43 - len, dz);
      g.add(drip, drop);
    }

    // Scalloped chocolate-cream rosette border around top rim
    const pipeMat = new THREE.MeshPhysicalMaterial({ color: 0x5c2e19, roughness: 0.36, clearcoat: 0.22 });
    const rosetteCount = 12;
    for (let i = 0; i < rosetteCount; i++) {
      const a = (i / rosetteCount) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.076, 16, 14), pipeMat);
      puff.scale.set(1.0, 0.85, 1.0);
      puff.position.set(Math.cos(a) * 0.44, baseY + 0.505, Math.sin(a) * 0.44);
      g.add(puff);
    }

    // Minimalist Bento cream piping heart & glossy curl on top
    const creamPipeMat = new THREE.MeshStandardMaterial({ color: 0xfff5e8, roughness: 0.38 });
    const heartPts = [];
    for (let t = 0; t <= 36; t++) {
      const s = (t / 36) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(s), 3) * 0.011;
      const hz = -(13 * Math.cos(s) - 5 * Math.cos(2 * s) - 2 * Math.cos(3 * s) - Math.cos(4 * s)) * 0.011;
      heartPts.push(new THREE.Vector3(hx, baseY + 0.486, hz));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(heartPts, true), 48, 0.016, 10, true), creamPipeMat));

    return g;
  }

  // Dessert 2: Crisp Even-Sided Tiramisu inside Crystal-Clear Transparent Collar
  function createTiramisuSideTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    // Alternate crisp espresso-soaked savoiardi & velvety ivory mascarpone layers
    const layers = [
      { h: 0.28, col: '#4a2513', tex: true },  // soaked sponge bottom
      { h: 0.24, col: '#faf1e2', tex: false }, // mascarpone 1
      { h: 0.24, col: '#4f2815', tex: true },  // soaked sponge mid
      { h: 0.24, col: '#fff7eb', tex: false }  // mascarpone top
    ];
    let y = 256;
    for (const l of layers) {
      const pxH = l.h * 256;
      y -= pxH;
      g.fillStyle = l.col;
      g.fillRect(0, y, 512, pxH + 1);
      if (l.tex) {
        for (let i = 0; i < 400; i++) {
          g.fillStyle = Math.random() > 0.5 ? 'rgba(28, 12, 5, 0.32)' : 'rgba(130, 74, 38, 0.22)';
          g.beginPath();
          g.arc(Math.random() * 512, y + Math.random() * pxH, 1.5 + Math.random() * 2.5, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createTiramisu() {
    const g = new THREE.Group();
    const baseY = -0.440; // flush into plate!

    const sideMat = new THREE.MeshStandardMaterial({ map: createTiramisuSideTexture(), roughness: 0.62 });
    const topCocoaMat = new THREE.MeshStandardMaterial({ color: 0x452212, bumpMap: pastryBump, bumpScale: 0.015, roughness: 0.92 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef6ea, roughness: 0.44 });

    // Razor-straight layered rectangular body (1.16 x 0.44 x 0.80)
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.44, 0.80),
      [sideMat, sideMat, topCocoaMat, creamMat, sideMat, sideMat]
    );
    body.position.y = baseY + 0.22;
    g.add(body);

    // Neat uniform cocoa-dusted mascarpone dome pillows (4x3 aligned grid)
    const pillowGeo = new THREE.SphereGeometry(0.115, 22, 16);
    for (const x of [-0.40, -0.135, 0.135, 0.40]) {
      for (const z of [-0.24, 0, 0.24]) {
        const dome = new THREE.Mesh(pillowGeo, creamMat);
        dome.scale.set(1.02, 0.58, 1.02);
        dome.position.set(x, baseY + 0.445, z);
        g.add(dome);
        // Subtle cocoa dust cap on each dome
        const dust = new THREE.Mesh(
          new THREE.SphereGeometry(0.116, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
          topCocoaMat
        );
        dust.scale.set(1.02, 0.60, 1.02);
        dust.position.set(x, baseY + 0.447, z);
        g.add(dust);
      }
    }

    // Crystal-clear transparent acetate/glass collar around the even tiramisu sides (NO black box!)
    const collarMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.06,
      metalness: 0.0,
      transparent: true,
      opacity: 0.16,
      ior: 1.48,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false
    });
    const collar = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.46, 0.84), collarMat);
    collar.position.y = baseY + 0.23;
    g.add(collar);

    // Solid roasted coffee bean + mint garnish on center dome
    const beanGarnish = createSolidCoffeeBean(0.45);
    beanGarnish.position.set(0.02, baseY + 0.53, 0);
    beanGarnish.rotation.set(0.1, 0.5, 0);
    g.add(beanGarnish);

    return g;
  }

  // Dessert 3: Realistic Laminated Butter Croissant (smooth baked golden crust, NO wood stripes!)
  function createCroissantBakedTexture() {
    const size = 1024;
    const colC = document.createElement('canvas');
    colC.width = colC.height = size;
    const cg = colC.getContext('2d');

    const bumpC = document.createElement('canvas');
    bumpC.width = bumpC.height = size;
    const bg = bumpC.getContext('2d');

    // Warm smooth golden-honey baked crust base
    const grad = cg.createRadialGradient(size * 0.5, size * 0.45, 60, size * 0.5, size * 0.5, size * 0.65);
    grad.addColorStop(0, '#cf7d2e');
    grad.addColorStop(0.55, '#bd6a20');
    grad.addColorStop(1, '#8c4514');
    cg.fillStyle = grad;
    cg.fillRect(0, 0, size, size);

    bg.fillStyle = '#808080';
    bg.fillRect(0, 0, size, size);

    // Soft mottled artisanal oven-blister patches & butter highlights (non-linear -> NOT wooden!)
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const rx = 8 + Math.random() * 28;
      const ry = 5 + Math.random() * 18;
      const ang = Math.random() * Math.PI;
      const isDark = Math.random() > 0.45;
      cg.fillStyle = isDark
        ? `rgba(112, 48, 12, ${(0.06 + Math.random() * 0.14).toFixed(2)})`
        : `rgba(244, 188, 102, ${(0.07 + Math.random() * 0.16).toFixed(2)})`;
      cg.beginPath();
      cg.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2);
      cg.fill();

      bg.fillStyle = isDark ? 'rgba(60,60,60,0.22)' : 'rgba(220,220,220,0.22)';
      bg.beginPath();
      bg.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2);
      bg.fill();
    }

    // Crisp micro-crumb blisters
    for (let i = 0; i < 2200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1 + Math.random() * 2.2;
      cg.fillStyle = Math.random() > 0.4
        ? `rgba(128, 56, 15, ${(0.08 + Math.random() * 0.16).toFixed(2)})`
        : `rgba(255, 212, 138, ${(0.08 + Math.random() * 0.14).toFixed(2)})`;
      cg.beginPath();
      cg.arc(x, y, r, 0, Math.PI * 2);
      cg.fill();
    }

    const map = new THREE.CanvasTexture(colC);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bumpC);
    return { map, bumpMap };
  }

  function createRealisticCroissant() {
    const g = new THREE.Group();
    const { map, bumpMap } = createCroissantBakedTexture();
    const crustMat = new THREE.MeshPhysicalMaterial({
      map,
      bumpMap,
      bumpScale: 0.018,
      roughness: 0.48,
      metalness: 0.01,
      clearcoat: 0.28,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.9
    });

    const baseY = -0.440;
    const arcR = 0.72;
    const segs = 9; // 9 plump laminated dough layers curving into a French crescent

    for (let i = 0; i < segs; i++) {
      const u = (i - (segs - 1) / 2) / ((segs - 1) / 2); // -1 .. +1
      const theta = u * 1.12;
      const bell = Math.cos(u * Math.PI * 0.47); // thickest in middle, tapering smoothly to tips
      const rad = 0.068 + bell * 0.232;
      const len = 0.11 + bell * 0.24;

      const geo = new THREE.SphereGeometry(1, 28, 22);
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        let vx = pos.getX(v) * len;
        let vy = pos.getY(v) * rad * 0.88;
        let vz = pos.getZ(v) * rad * 1.06;
        // Subtle flaky baked puff variation + flat bottom resting on plate
        const puff = Math.sin(vx * 18 + vz * 14) * 0.008;
        vy += puff;
        if (vy < -rad * 0.45) vy = -rad * 0.45 - (vy + rad * 0.45) * 0.15;
        pos.setXYZ(v, vx, vy, vz);
      }
      geo.computeVertexNormals();

      const segMesh = new THREE.Mesh(geo, crustMat);
      // Position along curved crescent arc & tilt slightly outward
      const px = Math.sin(theta) * arcR;
      const pz = (Math.cos(theta) - 0.78) * arcR * 0.72;
      const py = baseY + rad * 0.44;
      segMesh.position.set(px, py, pz);
      segMesh.rotation.y = -theta * 0.92;
      segMesh.rotation.z = -u * 0.12;
      g.add(segMesh);
    }

    // Center slightly so curved croissant balances cleanly over plate center
    g.position.z = -0.02;
    return g;
  }

  const DESSERT_MODELS = {
    chocolate_cake: createChocolateBentoCake(),
    tiramisu: createTiramisu(),
    croissant: createRealisticCroissant()
  };

  // ==================== SCENE & SPRING ANIMATION STATE ====================
  let currentScene = 0;
  const cupSpinVelocity = 0.22;
  let spinBurst = 0;
  let pointerX = 0;
  let pointerY = 0;

  const cupSprings = {
    x: new Spring(0, 145, 21),
    y: new Spring(0.14, 145, 21),
    z: new Spring(0, 145, 21),
    scale: new Spring(1, 165, 22),
    tiltX: new Spring(0.36, 120, 20),
    bankZ: new Spring(0, 140, 18),
    volXZ: new Spring(1.0, 150, 20),
    volY: new Spring(1.0, 150, 20)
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
    const mesh = DESSERT_MODELS[id] || DESSERT_MODELS.chocolate_cake;
    if (activeDessertMesh) dessertSlot.remove(activeDessertMesh);
    activeDessertMesh = mesh;
    dessertSlot.add(activeDessertMesh);
    dessertSprings.swapY.snap(-0.18);
    dessertSprings.swapY.set(0);
    dessertSprings.swapScale.snap(0.84);
    dessertSprings.swapScale.set(1);
  }

  function setDessert(id) {
    activeDessertId = id;
    if (activeDessertMesh && !prefersReducedMotion) {
      outgoingDessert = { mesh: activeDessertMesh, elapsed: 0 };
      activeDessertMesh = null;
    } else {
      mountDessertMesh(id);
    }
    spinBurst = 3.2;
  }

  setIngredients([
    { kind: 'bean', name: 'Зерно', amount: '18 г' },
    { kind: 'milk', name: 'Молоко', amount: '150 мл' },
    { kind: 'foam', name: 'Молочная пенка', amount: '60 мл' }
  ]);
  mountDessertMesh('chocolate_cake');

  // 5-Phase Barista Teaspoon Stirring Timeline
  let stirActive = false;
  let stirElapsed = 0;
  let stirSwapped = false;
  let pendingDrink = null;
  let liquidVortexSpeed = 0;
  let sceneCrossfade = { active: false, elapsed: 0, style: 'rosetta' };

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function updateLayoutTargets(sceneIdx, activeDrink) {
    const isMobile = window.innerWidth < 768;
    if (sceneIdx === 0) {
      cupSprings.x.set(0);
      cupSprings.y.set(isMobile ? 0.12 : 0.02);
      cupSprings.z.set(0);
      cupSprings.scale.set(isMobile ? 0.76 : 0.98);
      cupSprings.volXZ.set(1.0);
      cupSprings.volY.set(1.0);
      explodeTarget = 0;
      dessertSprings.x.set(0);
      dessertSprings.y.set(0);
      dessertSprings.z.set(-6.5);
      dessertSprings.scale.set(0.38);
    } else if (sceneIdx === 1) {
      cupSprings.x.set(isMobile ? -0.06 : 0.34);
      cupSprings.y.set(isMobile ? -0.24 : 0.02);
      cupSprings.z.set(0);
      cupSprings.scale.set(isMobile ? 0.48 : 0.90);
      if (activeDrink?.cupScale) {
        cupSprings.volXZ.set(activeDrink.cupScale.xz);
        cupSprings.volY.set(activeDrink.cupScale.y);
      }
      explodeTarget = stirActive ? 0 : 1;
      dessertSprings.x.set(0);
      dessertSprings.y.set(0);
      dessertSprings.z.set(-6.5);
      dessertSprings.scale.set(0.38);
    } else if (sceneIdx === 2) {
      cupSprings.x.set(isMobile ? -0.62 : -2.28);
      cupSprings.y.set(isMobile ? 0.56 : 0.40);
      cupSprings.z.set(-0.5);
      cupSprings.scale.set(isMobile ? 0.24 : 0.42);
      if (activeDrink?.cupScale) {
        cupSprings.volXZ.set(activeDrink.cupScale.xz);
        cupSprings.volY.set(activeDrink.cupScale.y);
      }
      explodeTarget = 0;
      dessertSprings.x.set(isMobile ? -0.08 : -0.15);
      dessertSprings.y.set(isMobile ? -0.06 : 0.12);
      dessertSprings.z.set(0.25);
      dessertSprings.scale.set(isMobile ? 0.46 : 1.04);
    } else {
      explodeTarget = 0;
    }
  }

  let rememberedDrink = {
    id: 'cappuccino',
    liquidStyle: 'rosetta',
    cupScale: { xz: 1.0, y: 1.0 }
  };

  function setScene(nextScene, prevScene, activeDrink) {
    if (activeDrink) rememberedDrink = activeDrink;
    currentScene = nextScene;
    const dir = nextScene >= prevScene ? 1 : -1;
    if ((prevScene <= 2 || nextScene <= 2) && nextScene !== prevScene) {
      spinBurst = dir * (prefersReducedMotion ? 1.0 : 8.4);
      cupSprings.bankZ.impulse(-dir * 0.18);
    }

    // Distinct Hero blend on Scene 0 vs active menu drink on Scenes 1 & 2
    const targetStyle = nextScene === 0 ? 'hero' : (rememberedDrink.liquidStyle || 'rosetta');
    cocoaMarshmallowsGroup.visible = nextScene !== 0 && rememberedDrink.id === 'cocoa';
    liquidNextMat.map = getLiquidTexture(targetStyle);
    liquidNextMat.needsUpdate = true;
    liquidNextMat.opacity = 0;
    sceneCrossfade = { active: true, elapsed: 0, style: targetStyle };

    updateLayoutTargets(nextScene, rememberedDrink);
  }

  function triggerDrinkSwitch(drink) {
    rememberedDrink = drink;
    if (prefersReducedMotion) {
      liquidMat.map = getLiquidTexture(drink.liquidStyle);
      liquidMat.needsUpdate = true;
      cocoaMarshmallowsGroup.visible = drink.id === 'cocoa' && currentScene !== 0;
      if (drink.cupScale) {
        cupSprings.volXZ.set(drink.cupScale.xz);
        cupSprings.volY.set(drink.cupScale.y);
      }
      setIngredients(drink.ingredients);
      explodeTarget = currentScene === 1 ? 1 : 0;
      return;
    }

    pendingDrink = drink;
    stirActive = true;
    stirElapsed = 0;
    stirSwapped = false;
    explodeTarget = 0;
    cupSprings.y.impulse(-0.20);
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    updateLayoutTargets(currentScene, rememberedDrink);
    const slots = getIngredientSlots(activeIngredients.length);
    activeIngredients.forEach((ing, idx) => {
      if (slots[idx]) ing.targetPos.copy(slots[idx]);
    });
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

    spinBurst *= Math.pow(0.08, dt);
    const rotStep = (cupSpinVelocity + spinBurst) * dt;

    const cx = cupSprings.x.update(dt);
    const cy = cupSprings.y.update(dt);
    const cz = cupSprings.z.update(dt);
    const cScale = cupSprings.scale.update(dt);
    const vXZ = cupSprings.volXZ.update(dt);
    const vY = cupSprings.volY.update(dt);

    cupBodyGroup.scale.set(vXZ, vY, vXZ);
    const saucerMatch = THREE.MathUtils.lerp(1, vXZ, 0.55);
    saucerGroup.scale.set(saucerMatch, 1, saucerMatch);
    cupOnSaucerShadow.scale.setScalar(vXZ);

    cupSprings.tiltX.set(0.36 + pointerY * 0.05);
    const cTiltX = cupSprings.tiltX.update(dt);
    const cBankZ = cupSprings.bankZ.update(dt);

    cupRoot.position.set(cx, cy + Math.sin(t * 1.15) * 0.022, cz);
    cupRoot.scale.setScalar(Math.max(0.05, cScale));

    cupPivot.rotation.x = cTiltX;
    cupPivot.rotation.z = cBankZ + pointerX * -0.025;
    cupPivot.rotation.y += prefersReducedMotion ? 0 : rotStep;

    // Crossfade liquid when switching between Scene 0 (Hero Swan) & Scene 1 (Menu Drink)
    if (sceneCrossfade.active && !stirActive) {
      sceneCrossfade.elapsed += dt;
      const p = Math.min(1, sceneCrossfade.elapsed / 0.36);
      liquidNextMat.opacity = easeInOutCubic(p);
      if (p >= 1) {
        liquidMat.map = getLiquidTexture(sceneCrossfade.style);
        liquidMat.needsUpdate = true;
        liquidNextMat.opacity = 0;
        sceneCrossfade.active = false;
      }
    }

    // Gentle bobbing for 3D mini-marshmallows floating on cocoa
    if (cocoaMarshmallowsGroup.visible) {
      for (const m of cupMarshmallowMeshes) {
        m.mesh.position.y = m.baseY + Math.sin(t * 1.6 + m.phase) * 0.008;
      }
      if (!prefersReducedMotion && liquidVortexSpeed > 0.01) {
        cocoaMarshmallowsGroup.rotation.y -= liquidVortexSpeed * 0.65 * dt;
      }
    }

    // 5-Phase Barista Teaspoon Stirring Timeline
    if (stirActive) {
      stirElapsed += dt;

      if (stirElapsed < 0.36) {
        spoonGroup.visible = false;
        liquidVortexSpeed = THREE.MathUtils.lerp(liquidVortexSpeed, 0.8, dt * 6);
      } else if (stirElapsed < 0.68) {
        const p = easeOutCubic((stirElapsed - 0.36) / 0.32);
        spoonGroup.visible = true;
        spoonMat.opacity = p;
        spoonGroup.scale.setScalar(0.74 + 0.26 * p);
        spoonGroup.position.set(0.20 * p, cupRimLocalY + 2.25 * (1 - p) - 0.04 * p, 0.08 * p);
        spoonGroup.rotation.set(0.12 * p, 0, -0.26 * p);
        liquidVortexSpeed = THREE.MathUtils.lerp(liquidVortexSpeed, 1.5, dt * 8);
      } else if (stirElapsed < 1.62) {
        const p = (stirElapsed - 0.68) / 0.94;
        const smoothAngle = easeInOutCubic(p) * Math.PI * 5;
        const r = (liquidRadius * 0.42) * Math.sin(p * Math.PI);
        const sx = Math.cos(smoothAngle) * r;
        const sz = Math.sin(smoothAngle) * r;

        spoonGroup.visible = true;
        spoonMat.opacity = 1;
        spoonGroup.scale.setScalar(1);
        spoonGroup.position.set(sx, cupRimLocalY - 0.045, sz);
        spoonGroup.rotation.set(-sz * 0.48, 0, -0.18 + sx * 0.48);

        liquidVortexSpeed = 6.5 * Math.sin(p * Math.PI) + 1.2;

        for (const rp of ripples) {
          const rpP = (p * 2.4 + rp.phase) % 1;
          rp.mesh.scale.setScalar(1 + rpP * 3.6);
          rp.mat.opacity = Math.sin(rpP * Math.PI) * 0.28 * Math.sin(p * Math.PI);
        }

        if (!stirSwapped && pendingDrink) {
          stirSwapped = true;
          liquidNextMat.map = getLiquidTexture(pendingDrink.liquidStyle);
          liquidNextMat.needsUpdate = true;
          liquidNextMat.opacity = 0;
          cocoaMarshmallowsGroup.visible = pendingDrink.id === 'cocoa';
          if (pendingDrink.cupScale) {
            cupSprings.volXZ.set(pendingDrink.cupScale.xz);
            cupSprings.volY.set(pendingDrink.cupScale.y);
          }
          setIngredients(pendingDrink.ingredients);
          spinBurst = 3.8;
        }
        const fadeP = Math.max(0, Math.min(1, (p - 0.15) / 0.65));
        liquidNextMat.opacity = easeInOutCubic(fadeP);
      } else if (stirElapsed < 1.96) {
        const p = easeInOutCubic((stirElapsed - 1.62) / 0.34);
        spoonMat.opacity = 1 - p;
        spoonGroup.position.set(0.16 * p, (cupRimLocalY - 0.045) + p * 2.35, 0);
        spoonGroup.rotation.set(0.08 * p, 0, -0.22 * (1 - p * 0.5));
        liquidVortexSpeed *= Math.pow(0.15, dt);
        for (const rp of ripples) rp.mat.opacity = 0;

        if (pendingDrink && liquidNextMat.opacity > 0.95) {
          liquidMat.map = liquidNextMat.map;
          liquidMat.needsUpdate = true;
          liquidNextMat.opacity = 0;
        }
      } else {
        spoonGroup.visible = false;
        spoonMat.opacity = 1;
        stirActive = false;
        if (pendingDrink) {
          liquidMat.map = getLiquidTexture(pendingDrink.liquidStyle);
          liquidMat.needsUpdate = true;
          liquidNextMat.opacity = 0;
        }
        cupSprings.scale.impulse(0.42);
        cupSprings.y.impulse(0.30);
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
    const cupLaunchY = -0.682 + cupRimLocalY * vY;

    for (const ing of activeIngredients) {
      const localExp = Math.max(0, Math.min(1, (explodeAmount - ing.stagger * 0.38) / (1 - ing.stagger * 0.38)));
      const arcLift = Math.sin(localExp * Math.PI) * 0.34;
      const swirlAngle = (1 - localExp) * 1.4;
      const floatY = Math.sin(t * 1.35 + ing.phase) * 0.055 + Math.cos(t * 0.75 + ing.phase) * 0.02;
      const floatX = Math.cos(t * 0.95 + ing.phase) * 0.026;

      const baseTargetX = ing.targetPos.x + floatX + pointerX * 0.08;
      const baseTargetZ = ing.targetPos.z + pointerY * -0.05;
      const cosS = Math.cos(swirlAngle);
      const sinS = Math.sin(swirlAngle);
      const rx = baseTargetX * cosS - baseTargetZ * sinS;
      const rz = baseTargetX * sinS + baseTargetZ * cosS;

      const px = THREE.MathUtils.lerp(0, rx, localExp);
      const py = THREE.MathUtils.lerp(cupLaunchY, ing.targetPos.y + floatY, localExp) + arcLift;
      const pz = THREE.MathUtils.lerp(0, rz, localExp);

      ing.mesh.position.set(px, py, pz);
      const targetIngScale = w < 768 ? 1.02 : 0.88;
      ing.mesh.scale.setScalar(THREE.MathUtils.lerp(0.02, targetIngScale, localExp));
      ing.mesh.rotation.y += dt * (0.52 + (1 - localExp) * 2.2);
      ing.mesh.rotation.z = Math.sin(t * 1.1 + ing.phase) * 0.07;

      if (ing.pill) {
        if (localExp > 0.62 && currentScene === 1) {
          ing.mesh.getWorldPosition(projVec);
          projVec.y -= w < 768 ? 0.14 : 0.34;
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
      outgoingDessert.mesh.position.y = -e * 0.16;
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

    // Dessert emergence & grounded spring settle
    const dx = dessertSprings.x.update(dt);
    const dy = dessertSprings.y.update(dt);
    const dz = dessertSprings.z.update(dt);
    const dScale = dessertSprings.scale.update(dt);
    const swapY = dessertSprings.swapY.update(dt);
    const swapScale = dessertSprings.swapScale.update(dt);

    dessertRoot.visible = dz > -6.3 || currentScene === 2;
    dessertRoot.position.set(dx, dy + Math.sin(t * 1.1) * 0.022 + swapY, dz);
    dessertRoot.scale.setScalar(Math.max(0.05, dScale * swapScale));
    dessertPivot.rotation.x += (0.36 + pointerY * 0.05 - dessertPivot.rotation.x) * 0.08;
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
