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
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  camera.position.set(0, 0.55, 6.8);
  camera.lookAt(0, 0.05, 0);

  // Studio Lightbox Environment via PMREMGenerator (zero external HDRI needed)
  function buildStudioEnv() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x2b1d15);

    const panelMat1 = new THREE.MeshBasicMaterial({ color: 0xfff5e6 });
    const panel1 = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), panelMat1);
    panel1.position.set(5, 6, 4);
    panel1.lookAt(0, 0, 0);
    envScene.add(panel1);

    const panelMat2 = new THREE.MeshBasicMaterial({ color: 0xffd7a8 });
    const panel2 = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), panelMat2);
    panel2.position.set(-6, 4, 3);
    panel2.lookAt(0, 0, 0);
    envScene.add(panel2);

    const panelMat3 = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const panel3 = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), panelMat3);
    panel3.position.set(0, 8, -4);
    panel3.lookAt(0, 0, 0);
    envScene.add(panel3);

    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;
    pmrem.dispose();
  }
  buildStudioEnv();

  // Studio Lights
  const hemiLight = new THREE.HemisphereLight(0xfff7ec, 0x5c3c28, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff3e2, 2.2);
  keyLight.position.set(4.5, 6.5, 5.0);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffcb8c, 1.35);
  rimLight.position.set(-5.0, 3.5, -4.5);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0xffe9d0, 1.1, 14);
  fillLight.position.set(-2.5, -1.5, 4.0);
  scene.add(fillLight);

  // Shared Materials
  const porcelainMat = new THREE.MeshStandardMaterial({
    color: 0xfbf8f3,
    roughness: 0.18,
    metalness: 0.04
  });

  const goldRimMat = new THREE.MeshStandardMaterial({
    color: 0xd3a15c,
    roughness: 0.25,
    metalness: 0.78
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5fbff,
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: 0.42,
    ior: 1.48
  });

  // Procedural Liquid Surface Texture Generator
  function createLiquidTexture(style) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');

    if (style === 'espresso' || style === 'americano') {
      const grad = g.createRadialGradient(256, 256, 20, 256, 256, 256);
      grad.addColorStop(0, '#3a1f12');
      grad.addColorStop(0.72, '#5a311a');
      grad.addColorStop(0.95, '#b87b46');
      grad.addColorStop(1, '#8b562c');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 512);
    } else if (style === 'lavender') {
      const grad = g.createRadialGradient(256, 256, 20, 256, 256, 256);
      grad.addColorStop(0, '#efe2f7');
      grad.addColorStop(0.65, '#d5bde6');
      grad.addColorStop(1, '#9e7bb8');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 512);
      // Swirl
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.lineWidth = 10;
      g.beginPath();
      g.arc(256, 256, 95, 0.2, 4.6);
      g.stroke();
    } else if (style === 'cocoa') {
      const grad = g.createRadialGradient(256, 256, 20, 256, 256, 256);
      grad.addColorStop(0, '#5a3322');
      grad.addColorStop(0.8, '#412316');
      grad.addColorStop(1, '#2b160d');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 512);
    } else {
      // Cappuccino / Latte / Flat white rosetta art
      const grad = g.createRadialGradient(256, 256, 30, 256, 256, 256);
      grad.addColorStop(0, '#b57845');
      grad.addColorStop(0.72, '#9a6033');
      grad.addColorStop(1, '#704120');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 512);

      // Creamy Rosetta heart
      g.fillStyle = '#f8efe4';
      g.beginPath();
      g.ellipse(256, 232, 68, 56, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(192, 245);
      g.quadraticCurveTo(256, 358, 320, 245);
      g.fill();

      g.fillStyle = '#9a6033';
      g.beginPath();
      g.arc(256, 205, 16, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ==================== BUILD 3D COFFEE CUP + SAUCER ====================
  const cupRoot = new THREE.Group();
  const cupPivot = new THREE.Group();
  cupRoot.add(cupPivot);
  scene.add(cupRoot);

  // Saucer
  const saucerPts = [
    new THREE.Vector2(0.0, -0.78),
    new THREE.Vector2(0.55, -0.78),
    new THREE.Vector2(1.08, -0.70),
    new THREE.Vector2(1.24, -0.58),
    new THREE.Vector2(1.22, -0.54),
    new THREE.Vector2(0.58, -0.68),
    new THREE.Vector2(0.0, -0.68)
  ];
  const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 48), porcelainMat);
  cupPivot.add(saucer);

  // Cup Body (Lathe)
  const cupPts = [
    new THREE.Vector2(0.0, -0.66),
    new THREE.Vector2(0.42, -0.66),
    new THREE.Vector2(0.54, -0.52),
    new THREE.Vector2(0.72, -0.10),
    new THREE.Vector2(0.84, 0.42),
    new THREE.Vector2(0.86, 0.54),
    new THREE.Vector2(0.81, 0.56),
    new THREE.Vector2(0.76, 0.44),
    new THREE.Vector2(0.64, -0.08),
    new THREE.Vector2(0.46, -0.52),
    new THREE.Vector2(0.0, -0.54)
  ];
  const cupMesh = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 52), porcelainMat);
  cupPivot.add(cupMesh);

  // Subtle gold rim on cup
  const rimGeo = new THREE.TorusGeometry(0.835, 0.016, 12, 52);
  const rimMesh = new THREE.Mesh(rimGeo, goldRimMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = 0.545;
  cupPivot.add(rimMesh);

  // Cup Handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.78, 0.34, 0),
    new THREE.Vector3(1.14, 0.36, 0),
    new THREE.Vector3(1.18, 0.04, 0),
    new THREE.Vector3(0.98, -0.22, 0),
    new THREE.Vector3(0.62, -0.26, 0)
  ]);
  const handleMesh = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 28, 0.068, 14, false), porcelainMat);
  cupPivot.add(handleMesh);

  // Liquid Surface Disc
  const liquidMat = new THREE.MeshStandardMaterial({
    map: createLiquidTexture('rosetta'),
    roughness: 0.32,
    metalness: 0.02
  });
  const liquidMesh = new THREE.Mesh(new THREE.CircleGeometry(0.74, 48), liquidMat);
  liquidMesh.rotation.x = -Math.PI / 2;
  liquidMesh.position.y = 0.39;
  cupPivot.add(liquidMesh);

  // Gentle 3D Steam Wisps
  const steamGroup = new THREE.Group();
  cupPivot.add(steamGroup);
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });
  const steamWisps = [];
  for (let i = 0; i < 4; i++) {
    const wisp = new THREE.Mesh(new THREE.SphereGeometry(0.11 + i * 0.02, 12, 12), steamMat.clone());
    wisp.scale.set(1, 1.7, 0.6);
    steamGroup.add(wisp);
    steamWisps.push({ mesh: wisp, offset: i * 1.55, xBase: (i - 1.5) * 0.16 });
  }

  // ==================== BUILD 3D BARISTA SPOON ====================
  const spoonGroup = new THREE.Group();
  const spoonMat = new THREE.MeshStandardMaterial({
    color: 0xe6e8ec,
    roughness: 0.14,
    metalness: 0.92
  });
  const spoonHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 1.55, 16), spoonMat);
  spoonHandle.position.y = 0.78;
  spoonGroup.add(spoonHandle);
  const spoonBowl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), spoonMat);
  spoonBowl.scale.set(0.85, 0.35, 1.35);
  spoonBowl.position.y = 0.02;
  spoonGroup.add(spoonBowl);
  spoonGroup.position.set(0, 3.2, 0);
  spoonGroup.visible = false;
  cupRoot.add(spoonGroup);

  // ==================== BUILD 3D INGREDIENT MESHES ====================
  function createBeanMesh() {
    const g = new THREE.Group();
    const beanMat = new THREE.MeshStandardMaterial({ color: 0x3b2012, roughness: 0.42, metalness: 0.05 });
    const half1 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), beanMat);
    half1.scale.set(0.75, 1.18, 0.62);
    half1.position.x = -0.05;
    const half2 = half1.clone();
    half2.position.x = 0.05;
    g.add(half1, half2);
    return g;
  }

  function createGlassLiquidMesh(liquidColor, tall = false, translucent = false) {
    const g = new THREE.Group();
    const h = tall ? 0.72 : 0.54;
    const rTop = tall ? 0.28 : 0.25;
    const rBot = tall ? 0.21 : 0.19;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 24, 1, true), glassMat);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(rBot, rBot, 0.05, 24), glassMat);
    base.position.y = -h / 2 + 0.025;
    const liqMat = new THREE.MeshStandardMaterial({
      color: liquidColor,
      roughness: translucent ? 0.12 : 0.25,
      transparent: translucent,
      opacity: translucent ? 0.65 : 0.96
    });
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(rTop * 0.9, rBot * 0.9, h * 0.78, 22), liqMat);
    liq.position.y = -h * 0.07;
    g.add(glass, base, liq);
    return g;
  }

  function createFoamMesh() {
    const g = new THREE.Group();
    const foamMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.72, metalness: 0.0 });
    const offsets = [
      [0, 0, 0, 0.22],
      [-0.18, -0.05, 0.05, 0.16],
      [0.18, -0.04, -0.04, 0.17],
      [0.04, 0.12, 0.08, 0.14],
      [-0.08, 0.10, -0.08, 0.13]
    ];
    for (const [x, y, z, r] of offsets) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), foamMat);
      s.position.set(x, y, z);
      g.add(s);
    }
    return g;
  }

  function createCaramelMesh() {
    const mat = new THREE.MeshStandardMaterial({ color: 0xc97428, roughness: 0.16, metalness: 0.05 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), mat);
    mesh.rotation.set(0.4, 0.6, 0.2);
    return mesh;
  }

  function createLavenderMesh() {
    const g = new THREE.Group();
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x5c7a4e, roughness: 0.7 });
    const budMat = new THREE.MeshStandardMaterial({ color: 0x8f6cb8, roughness: 0.55 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.75, 8), stemMat);
    stem.rotation.z = 0.25;
    g.add(stem);
    for (let i = 0; i < 7; i++) {
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), budMat);
      bud.scale.set(0.8, 1.3, 0.8);
      bud.position.set(-0.08 + i * 0.02, 0.02 + i * 0.06, (i % 2 ? 0.04 : -0.04));
      g.add(bud);
    }
    return g;
  }

  function createCocoaMesh() {
    const g = new THREE.Group();
    const chocMat = new THREE.MeshStandardMaterial({ color: 0x3b1f14, roughness: 0.38 });
    const sq1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.32), chocMat);
    sq1.rotation.set(0.25, 0.4, -0.2);
    const sq2 = sq1.clone();
    sq2.position.set(0.14, 0.11, -0.08);
    sq2.rotation.set(-0.3, 0.9, 0.25);
    g.add(sq1, sq2);
    return g;
  }

  function createMarshmallowMesh() {
    const g = new THREE.Group();
    const m1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.18, 16),
      new THREE.MeshStandardMaterial({ color: 0xfff6f2, roughness: 0.85 })
    );
    const m2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: 0xfadce4, roughness: 0.85 })
    );
    m1.position.set(-0.1, 0, 0.04);
    m1.rotation.z = 0.4;
    m2.position.set(0.12, 0.08, -0.05);
    m2.rotation.z = -0.35;
    g.add(m1, m2);
    return g;
  }

  function buildIngredientObject(kind) {
    switch (kind) {
      case 'bean': return createBeanMesh();
      case 'beans2': {
        const g = new THREE.Group();
        const b1 = createBeanMesh();
        b1.position.set(-0.14, -0.04, 0.06);
        const b2 = createBeanMesh();
        b2.position.set(0.14, 0.06, -0.04);
        b2.rotation.y = 1.1;
        g.add(b1, b2);
        return g;
      }
      case 'milk': return createGlassLiquidMesh(0xfffaf0, false, false);
      case 'milkTall': return createGlassLiquidMesh(0xfffaf0, true, false);
      case 'cream': return createGlassLiquidMesh(0xf9edd8, false, false);
      case 'water': return createGlassLiquidMesh(0xc9ebff, false, true);
      case 'foam': return createFoamMesh();
      case 'caramel': return createCaramelMesh();
      case 'lavender': return createLavenderMesh();
      case 'cocoa': return createCocoaMesh();
      case 'marshmallow': return createMarshmallowMesh();
      default: return createBeanMesh();
    }
  }

  // Active Exploded Ingredients Pool
  const ingredientsGroup = new THREE.Group();
  cupRoot.add(ingredientsGroup);
  let activeIngredients = []; // { mesh, targetPos, labelEl, phase, jitterSeed }
  let explodeAmount = 0; // 0 = inside cup, 1 = exploded & levitating
  let explodeTarget = 0;

  function clearLabelPills() {
    if (labelsContainer) labelsContainer.innerHTML = '';
  }

  function setIngredients(items) {
    while (ingredientsGroup.children.length) {
      ingredientsGroup.remove(ingredientsGroup.children[0]);
    }
    clearLabelPills();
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
          new THREE.Vector3(0.05, 1.58, -0.15),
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
        jitterSeed: idx * 3.1 + 0.7
      });
    });
  }

  // ==================== BUILD 6 DISTINCT 3D DESSERTS ====================
  const dessertRoot = new THREE.Group();
  const dessertPivot = new THREE.Group();
  dessertRoot.add(dessertPivot);
  scene.add(dessertRoot);

  // Porcelain plate shared under dessert
  const platePts = [
    new THREE.Vector2(0, -0.45),
    new THREE.Vector2(0.85, -0.45),
    new THREE.Vector2(1.38, -0.34),
    new THREE.Vector2(1.40, -0.30),
    new THREE.Vector2(0.86, -0.40),
    new THREE.Vector2(0, -0.40)
  ];
  const plateMesh = new THREE.Mesh(new THREE.LatheGeometry(platePts, 52), porcelainMat);
  dessertPivot.add(plateMesh);

  const dessertModels = {};

  function buildWedgeGeometry(radius, height) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(radius, -radius * 0.42);
    shape.quadraticCurveTo(radius * 1.06, 0, radius, radius * 0.42);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(-radius * 0.45, 0, 0);
    return geo;
  }

  // 1. Medovik (Layered honey cake wedge + walnut crumb)
  {
    const g = new THREE.Group();
    const honeyMat = new THREE.MeshStandardMaterial({ color: 0xc47b35, roughness: 0.68 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf7ebd2, roughness: 0.55 });
    for (let i = 0; i < 6; i++) {
      const layer = new THREE.Mesh(buildWedgeGeometry(1.35, 0.08), i % 2 === 0 ? honeyMat : creamMat);
      layer.position.y = -0.36 + i * 0.09;
      g.add(layer);
    }
    const crumbMat = new THREE.MeshStandardMaterial({ color: 0x8f5222, roughness: 0.85 });
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05), crumbMat);
      c.position.set(-0.2 + ((i * 37) % 100) / 110, 0.22, -0.22 + ((i * 53) % 100) / 220);
      g.add(c);
    }
    dessertModels.medovik = g;
  }

  // 2. Lavender Cheesecake
  {
    const g = new THREE.Group();
    const crust = new THREE.Mesh(buildWedgeGeometry(1.32, 0.12), new THREE.MeshStandardMaterial({ color: 0xb68148, roughness: 0.78 }));
    crust.position.y = -0.38;
    const body = new THREE.Mesh(buildWedgeGeometry(1.30, 0.36), new THREE.MeshStandardMaterial({ color: 0xf6f0f7, roughness: 0.42 }));
    body.position.y = -0.25;
    const glaze = new THREE.Mesh(buildWedgeGeometry(1.31, 0.07), new THREE.MeshStandardMaterial({ color: 0xa485c7, roughness: 0.22 }));
    glaze.position.y = 0.12;
    g.add(crust, body, glaze);
    dessertModels.cheesecake = g;
  }

  // 3. Cinnabon (Spiral cinnamon roll + white icing)
  {
    const g = new THREE.Group();
    const doughMat = new THREE.MeshStandardMaterial({ color: 0xd19453, roughness: 0.62 });
    const cinMat = new THREE.MeshStandardMaterial({ color: 0x6f3919, roughness: 0.75 });
    const icingMat = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.22 });
    const spiralPts = [];
    for (let t = 0; t <= 18; t++) {
      const ang = t * 0.65;
      const rad = 0.08 + t * 0.036;
      spiralPts.push(new THREE.Vector3(Math.cos(ang) * rad, 0, Math.sin(ang) * rad));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
    const roll = new THREE.Mesh(new THREE.TubeGeometry(spiralCurve, 64, 0.14, 14, false), doughMat);
    roll.position.y = -0.22;
    const swirl = new THREE.Mesh(new THREE.TubeGeometry(spiralCurve, 48, 0.045, 10, false), cinMat);
    swirl.position.y = -0.11;
    const icing = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 0.08, 28), icingMat);
    icing.position.y = -0.06;
    g.add(roll, swirl, icing);
    dessertModels.cinnabon = g;
  }

  // 4. Tiramisu (Layered block + cocoa pillows)
  {
    const g = new THREE.Group();
    const biscuitMat = new THREE.MeshStandardMaterial({ color: 0x613822, roughness: 0.75 });
    const mascMat = new THREE.MeshStandardMaterial({ color: 0xfaf0df, roughness: 0.45 });
    const cocoaMat = new THREE.MeshStandardMaterial({ color: 0x4b2919, roughness: 0.9 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.78), biscuitMat);
    b1.position.y = -0.30;
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 0.78), mascMat);
    m1.position.y = -0.12;
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.78), biscuitMat);
    b2.position.y = 0.04;
    g.add(b1, m1, b2);
    for (let x = -0.36; x <= 0.36; x += 0.36) {
      for (let z = -0.18; z <= 0.18; z += 0.36) {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), cocoaMat);
        dome.scale.set(1, 0.7, 1);
        dome.position.set(x, 0.15, z);
        g.add(dome);
      }
    }
    dessertModels.tiramisu = g;
  }

  // 5. Napoleon (Multi-layer flaky pastry square)
  {
    const g = new THREE.Group();
    const puffMat = new THREE.MeshStandardMaterial({ color: 0xdca560, roughness: 0.72 });
    const custMat = new THREE.MeshStandardMaterial({ color: 0xfaecc6, roughness: 0.38 });
    for (let i = 0; i < 7; i++) {
      const isPuff = i % 2 === 0;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(isPuff ? 1.12 : 1.06, isPuff ? 0.065 : 0.09, isPuff ? 0.88 : 0.84),
        isPuff ? puffMat : custMat
      );
      box.position.y = -0.34 + i * 0.082;
      g.add(box);
    }
    dessertModels.napoleon = g;
  }

  // 6. Chocolate Chunk Cookie
  {
    const g = new THREE.Group();
    const cookieMat = new THREE.MeshStandardMaterial({ color: 0xb87a42, roughness: 0.78 });
    const chocMat = new THREE.MeshStandardMaterial({ color: 0x2f180e, roughness: 0.32 });
    const saltMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.18, 32), cookieMat);
    base.position.y = -0.29;
    g.add(base);
    const chunks = [[-0.25, 0.12], [0.22, -0.18], [0.05, 0.3], [-0.32, -0.25], [0.35, 0.16]];
    for (const [cx, cz] of chunks) {
      const chunk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.14), chocMat);
      chunk.position.set(cx, -0.20, cz);
      chunk.rotation.set(cx, cz, 0.4);
      g.add(chunk);
    }
    const salt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.05), saltMat);
    salt.position.set(-0.08, -0.18, -0.06);
    g.add(salt);
    dessertModels.cookie = g;
  }

  let activeDessertMesh = null;
  function setDessert(id) {
    if (activeDessertMesh) dessertPivot.remove(activeDessertMesh);
    activeDessertMesh = dessertModels[id] || dessertModels.medovik;
    dessertPivot.add(activeDessertMesh);
  }

  // Initialize defaults
  setIngredients([
    { kind: 'bean', name: 'Эспрессо', amount: '18 г' },
    { kind: 'milk', name: 'Молоко', amount: '150 мл' },
    { kind: 'foam', name: 'Пенка', amount: '60 мл' }
  ]);
  setDessert('medovik');

  // ==================== SCENE & ANIMATION STATE ====================
  let currentScene = 0;
  let cupSpinVelocity = 0.28; // base gentle spin
  let spinBurst = 0; // positive = forward spin burst, negative = reverse spin burst
  let pointerX = 0;
  let pointerY = 0;

  // Targets per scene
  const cupState = {
    x: 0, y: 0.14, z: 0, scale: 1,
    tx: 0, ty: 0.14, tz: 0, tScale: 1
  };
  const dessertState = {
    x: 0, y: 0, z: -7.5, scale: 0.35, visible: false,
    tx: 0, ty: 0, tz: -7.5, tScale: 0.35
  };

  let switchToken = 0;
  let spoonPhase = 'idle'; // idle | down | stir | up
  let spoonTimer = 0;

  function updateLayoutTargets(sceneIdx) {
    const isMobile = window.innerWidth < 768;
    if (sceneIdx === 0) {
      cupState.tx = 0;
      cupState.ty = isMobile ? 0.22 : 0.16;
      cupState.tz = 0;
      cupState.tScale = isMobile ? 0.78 : 1.0;
      explodeTarget = 0;
      dessertState.tx = 0;
      dessertState.ty = 0;
      dessertState.tz = -7.5;
      dessertState.tScale = 0.35;
    } else if (sceneIdx === 1) {
      cupState.tx = isMobile ? 0 : 0.42;
      cupState.ty = isMobile ? 0.12 : 0.10;
      cupState.tz = 0;
      cupState.tScale = isMobile ? 0.72 : 0.94;
      explodeTarget = 1;
      dessertState.tx = 0;
      dessertState.ty = 0;
      dessertState.tz = -7.5;
      dessertState.tScale = 0.35;
    } else if (sceneIdx === 2) {
      // Cup shrinks and glides to LEFT edge, slowly spinning
      cupState.tx = isMobile ? -1.15 : -2.45;
      cupState.ty = isMobile ? 1.38 : 0.42;
      cupState.tz = -0.6;
      cupState.tScale = isMobile ? 0.34 : 0.44;
      explodeTarget = 0;
      // Dessert emerges from behind background to center
      dessertState.visible = true;
      dessertState.tx = isMobile ? 0 : -0.18;
      dessertState.ty = isMobile ? -0.18 : 0.12;
      dessertState.tz = 0.2;
      dessertState.tScale = isMobile ? 0.85 : 1.08;
    } else {
      // Scenes 3 & 4 covered by white sheets
      explodeTarget = 0;
    }
  }

  function setScene(nextScene, prevScene) {
    currentScene = nextScene;
    const dir = nextScene >= prevScene ? 1 : -1;
    // Spin burst in forward (+1) or reverse (-1) direction!
    if ((prevScene <= 2 || nextScene <= 2) && nextScene !== prevScene) {
      spinBurst = dir * (prefersReducedMotion ? 1.2 : 9.5);
    }
    updateLayoutTargets(nextScene);
  }

  function triggerDrinkSwitch(drink) {
    const token = ++switchToken;
    if (prefersReducedMotion) {
      liquidMat.map = createLiquidTexture(drink.liquidStyle);
      liquidMat.needsUpdate = true;
      setIngredients(drink.ingredients);
      explodeTarget = currentScene === 1 ? 1 : 0;
      return;
    }

    // Step 1: Collapse current ingredients back into cup
    explodeTarget = 0;
    spoonPhase = 'idle';

    setTimeout(() => {
      if (token !== switchToken) return;
      // Step 2: Drop spoon down & stir
      spoonGroup.visible = true;
      spoonPhase = 'down';
      spoonTimer = 0;
    }, 240);

    setTimeout(() => {
      if (token !== switchToken) return;
      spoonPhase = 'stir';
      spoonTimer = 0;
      liquidMat.map = createLiquidTexture(drink.liquidStyle);
      liquidMat.needsUpdate = true;
      spinBurst = 4.2;
    }, 460);

    setTimeout(() => {
      if (token !== switchToken) return;
      spoonPhase = 'up';
      spoonTimer = 0;
    }, 980);

    setTimeout(() => {
      if (token !== switchToken) return;
      spoonGroup.visible = false;
      spoonPhase = 'idle';
      setIngredients(drink.ingredients);
      if (currentScene === 1) {
        explodeTarget = 1;
      }
    }, 1200);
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

  // Render Loop
  let lastTime = performance.now();
  const projVec = new THREE.Vector3();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const t = now * 0.001;

    // Smoothly damp spin burst back to gentle base rotation
    spinBurst *= Math.pow(0.06, dt);
    const rotStep = (cupSpinVelocity + spinBurst) * dt;

    // Cup position & scale lerp
    const lerpSpeed = 1 - Math.pow(0.002, dt);
    cupState.x += (cupState.tx - cupState.x) * lerpSpeed;
    cupState.y += (cupState.ty - cupState.y) * lerpSpeed;
    cupState.z += (cupState.tz - cupState.z) * lerpSpeed;
    cupState.scale += (cupState.tScale - cupState.scale) * lerpSpeed;

    cupRoot.position.set(cupState.x, cupState.y + Math.sin(t * 1.4) * 0.03, cupState.z);
    cupRoot.scale.setScalar(cupState.scale);

    // Tilt cup slightly upward (0.34 rad) + subtle pointer tilt + Y-axis spin
    const targetTiltX = 0.34 + pointerY * 0.06;
    cupPivot.rotation.x += (targetTiltX - cupPivot.rotation.x) * 0.08;
    cupPivot.rotation.y += prefersReducedMotion ? 0 : rotStep;

    // Steam wisps
    for (const s of steamWisps) {
      const cycle = (t * 0.42 + s.offset) % 1;
      s.mesh.position.y = 0.55 + cycle * 1.15;
      s.mesh.position.x = s.xBase + Math.sin(t * 2.2 + s.offset) * 0.08;
      s.mesh.material.opacity = Math.sin(cycle * Math.PI) * (currentScene <= 2 ? 0.20 : 0);
    }

    // Barista Spoon animation
    if (spoonGroup.visible) {
      spoonTimer += dt;
      if (spoonPhase === 'down') {
        const p = Math.min(spoonTimer / 0.22, 1);
        spoonGroup.position.set(0.18 * p, 3.2 - p * 2.74, 0);
        spoonGroup.rotation.z = 0.16 * p;
      } else if (spoonPhase === 'stir') {
        const ang = spoonTimer * 10.5;
        spoonGroup.position.set(Math.cos(ang) * 0.24, 0.46, Math.sin(ang) * 0.24);
        spoonGroup.rotation.z = Math.cos(ang) * 0.18;
        spoonGroup.rotation.x = Math.sin(ang) * 0.18;
      } else if (spoonPhase === 'up') {
        const p = Math.min(spoonTimer / 0.22, 1);
        spoonGroup.position.set(0.18 * (1 - p), 0.46 + p * 2.8, 0);
      }
    }

    // Exploded Ingredients levitation + lively micro-quiver + 2D label projection
    explodeAmount += (explodeTarget - explodeAmount) * (1 - Math.pow(0.0015, dt));
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;

    for (const ing of activeIngredients) {
      const bobY = Math.sin(t * 2.4 + ing.phase) * 0.07;
      const quiverX = Math.sin(t * 9.5 + ing.jitterSeed) * 0.016 * explodeAmount;
      const quiverY = Math.cos(t * 11.2 + ing.jitterSeed) * 0.014 * explodeAmount;

      const px = THREE.MathUtils.lerp(0, ing.targetPos.x, explodeAmount) + quiverX;
      const py = THREE.MathUtils.lerp(0.35, ing.targetPos.y + bobY, explodeAmount) + quiverY;
      const pz = THREE.MathUtils.lerp(0, ing.targetPos.z, explodeAmount);

      ing.mesh.position.set(px, py, pz);
      ing.mesh.scale.setScalar(THREE.MathUtils.lerp(0.02, 0.82, explodeAmount));
      ing.mesh.rotation.y += dt * 0.9;
      ing.mesh.rotation.z = Math.sin(t * 2.1 + ing.phase) * 0.15;

      if (ing.pill) {
        if (explodeAmount > 0.55 && currentScene === 1) {
          ing.mesh.getWorldPosition(projVec);
          projVec.y -= 0.38;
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

    // Dessert emergence & rotation (Scene 2)
    dessertState.x += (dessertState.tx - dessertState.x) * lerpSpeed;
    dessertState.y += (dessertState.ty - dessertState.y) * lerpSpeed;
    dessertState.z += (dessertState.tz - dessertState.z) * lerpSpeed;
    dessertState.scale += (dessertState.tScale - dessertState.scale) * lerpSpeed;

    dessertRoot.visible = dessertState.z > -7.2 || currentScene === 2;
    dessertRoot.position.set(dessertState.x, dessertState.y + Math.sin(t * 1.3) * 0.025, dessertState.z);
    dessertRoot.scale.setScalar(dessertState.scale);
    dessertPivot.rotation.x += (0.34 + pointerY * 0.05 - dessertPivot.rotation.x) * 0.08;
    if (!prefersReducedMotion) {
      dessertPivot.rotation.y += (0.32 + spinBurst * 0.25) * dt;
    }

    // Skip WebGL render when covered by opaque white sheets (Scenes 3 & 4)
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
