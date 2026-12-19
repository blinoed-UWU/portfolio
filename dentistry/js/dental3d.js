import * as THREE from './vendor/three.module.min.js';
import { mergeGeometries, toCreasedNormals } from './vendor/BufferGeometryUtils.js';

const VALID_MODES = ['enamel', 'microscope', 'implant', 'veneer', 'airflow'];

const VITA_SHADES = {
  BL1: { color: 0xfafdfc, emissive: 0x0a1414, clearcoat: 0.98, roughness: 0.11 },
  BL3: { color: 0xf4f2ea, emissive: 0x060a09, clearcoat: 0.94, roughness: 0.14 },
  A1:  { color: 0xede7d6, emissive: 0x040402, clearcoat: 0.90, roughness: 0.16 },
  A2:  { color: 0xe2d7be, emissive: 0x020200, clearcoat: 0.86, roughness: 0.18 }
};

const MODE_CALLOUTS = {
  enamel: [
    {
      id: 'enamel-cusps',
      pillLabel: 'Эмаль · бугры',
      title: 'Эмаль · жевательные бугры',
      metric: 'IOR 1.62',
      desc: 'Призматическая эмаль жевательных бугров и фиссур восстанавливается послойно с точным воспроизведением микрорельефа.',
      localAnchor: [0.64, 0.86, 0.34],
      bias: [1.0, -0.55],
      zone: 'crown'
    },
    {
      id: 'enamel-dentin',
      pillLabel: 'Дентин и пульпа',
      title: 'Дентин и пульпа',
      metric: '3D-КТ',
      desc: 'Включите режим КТ-просвета, чтобы увидеть внутренний дентин, пульпарную камеру и изогнутые корневые каналы.',
      localAnchor: [-0.62, 0.24, 0.38],
      bias: [-1.0, -0.05],
      zone: 'crown'
    },
    {
      id: 'enamel-roots',
      pillLabel: 'Корни · 3 канала',
      title: 'Корневая система',
      metric: '3 канала',
      desc: 'Трёхкорневая анатомия моляра с естественным изгибом у верхушек оценивается на 3D-томографии до начала лечения.',
      localAnchor: [0.38, -0.98, 0.26],
      bias: [0.95, 0.52],
      zone: 'roots'
    }
  ],
  microscope: [
    {
      id: 'micro-fissure',
      pillLabel: 'Фиссура ×25',
      title: 'Микрофиссура · ZEISS ×25',
      metric: '×25 ZEISS',
      desc: '25-кратное увеличение Carl Zeiss выявляет начальный фиссурный кариес и микротрещины эмали до развития боли.',
      localAnchor: [0.06, 0.88, 0.04],
      bias: [1.0, -0.62],
      zone: 'crown'
    },
    {
      id: 'micro-margin',
      pillLabel: 'Точность 0.02 мм',
      title: 'Щадящая обработка',
      metric: '0.02 мм',
      desc: 'Точность оптики позволяет удалять только поражённые ткани и сохранять максимум здоровой собственной эмали.',
      localAnchor: [-0.56, 0.72, 0.26],
      bias: [-1.0, -0.1],
      zone: 'crown'
    },
    {
      id: 'micro-canals',
      pillLabel: 'Устья каналов',
      title: 'Устья корневых каналов',
      metric: 'Эндодонтия',
      desc: 'Коаксиальный свет подсвечивает тончайшие устья корневых каналов и помогает безопасно пройти сложную анатомию.',
      localAnchor: [0.30, -0.32, 0.26],
      bias: [0.95, 0.56],
      zone: 'roots'
    }
  ],
  implant: [
    {
      id: 'implant-crown',
      pillLabel: 'Цирконий CAD',
      title: 'Коронка из циркония',
      metric: 'CAD/CAM',
      desc: 'Индивидуальная коронка из многослойного диоксида циркония повторяет полупрозрачность и оттенок живой эмали.',
      localAnchor: [0.58, 0.48, 0.24],
      anchorRef: 'crown',
      bias: [1.0, -0.58],
      zone: 'crown'
    },
    {
      id: 'implant-abutment',
      pillLabel: 'Абатмент Hex',
      title: 'Абатмент Hex · 0.02 мм',
      metric: '0.02 мм',
      desc: 'Анодированный шестигранный абатмент исключает микроподвижность и формирует естественный контур десны.',
      localAnchor: [-0.42, 0.14, 0.22],
      anchorRef: 'abutment',
      bias: [-1.0, 0.0],
      zone: 'implant'
    },
    {
      id: 'implant-screw',
      pillLabel: 'Титан Grade 4',
      title: 'Имплантат · титан Grade 4',
      metric: 'Grade 4',
      desc: 'Биосовместимый хирургический титан Grade 4 со спиральной микрорезьбой гарантирует первичную стабильность.',
      localAnchor: [0.42, -0.26, 0.20],
      anchorRef: 'screw',
      bias: [0.98, 0.56],
      zone: 'implant'
    }
  ],
  veneer: [
    {
      id: 'veneer-shell',
      pillLabel: 'Винир 0.3 мм',
      title: 'Керамика E.max · 0.3 мм',
      metric: '0.3 мм',
      desc: 'Ультратонкая керамическая пластинка из дисиликата лития 0.3 мм воспроизводит живую оптику натуральной эмали.',
      localAnchor: [0.42, 0.52, 0.36],
      anchorRef: 'veneerShell',
      bias: [1.0, -0.56],
      zone: 'veneer'
    },
    {
      id: 'veneer-shade',
      pillLabel: 'Оттенок VITA',
      title: 'Шкала оттенков VITA',
      metric: 'BL1–A2',
      desc: 'Подбор оттенка и прозрачности режущего края по клинической шкале VITA при естественном спектре освещения.',
      localAnchor: [-0.48, 0.14, 0.30],
      anchorRef: 'veneerShell',
      bias: [-1.0, 0.04],
      zone: 'veneer'
    },
    {
      id: 'veneer-prep',
      pillLabel: 'Живая эмаль',
      title: 'Щадящая фиксация',
      metric: 'Без обточки',
      desc: 'Бережная фиксация в пределах собственного слоя эмали сохраняет прочность и жизнеспособность зуба.',
      localAnchor: [0.24, -0.78, 0.16],
      anchorRef: 'incisorBase',
      bias: [0.95, 0.56],
      zone: 'roots'
    }
  ],
  airflow: [
    {
      id: 'airflow-mist',
      pillLabel: 'Струя 14 мкм',
      title: 'Поток эритритола 14 мкм',
      metric: '14 мкм',
      desc: 'Тёплая мелкодисперсная воздушно-водная смесь мягко удаляет биоплёнку и пигментный налёт без царапин эмали.',
      localAnchor: [0.76, 0.16, 0.38],
      bias: [1.0, -0.52],
      zone: 'crown'
    },
    {
      id: 'airflow-margin',
      pillLabel: 'Зона десны',
      title: 'Пришеечная зона и десна',
      metric: 'Бережно',
      desc: 'Деликатное очищение вдоль линии десны и в межзубных промежутках снимает воспаление и кровоточивость.',
      localAnchor: [-0.72, -0.06, 0.34],
      bias: [-1.0, 0.02],
      zone: 'roots'
    },
    {
      id: 'airflow-polish',
      pillLabel: 'Блеск эмали',
      title: 'Полировка и реминерализация',
      metric: '1 визит',
      desc: 'Завершающая реминерализация возвращает зеркальный блеск эмали и замедляет повторное образование налёта.',
      localAnchor: [0.44, 0.84, 0.24],
      bias: [0.92, 0.52],
      zone: 'crown'
    }
  ]
};

const CAMERA_PRESETS = {
  enamel:     { dist: 5.55, pitch: 0.30, yaw: 0.44, targetY: -0.06 },
  microscope: { dist: 4.18, pitch: 0.88, yaw: 0.28, targetY: 0.38 },
  implant:    { dist: 6.82, pitch: 0.14, yaw: 0.36, targetY: -0.03 },
  veneer:     { dist: 5.20, pitch: 0.14, yaw: 0.52, targetY: 0.04 },
  airflow:    { dist: 5.40, pitch: 0.24, yaw: -0.32, targetY: -0.04 }
};

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

class Spring {
  constructor(value, stiffness = 150, damping = 20) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }
  set(target) {
    this.target = target;
  }
  snap(value) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }
  impulse(v) {
    this.velocity += v;
  }
  update(dt) {
    const force = (this.target - this.value) * this.stiffness;
    const accel = force - this.velocity * this.damping;
    this.velocity += accel * dt;
    this.value += this.velocity * dt;
    return this.value;
  }
}

// ==================== PROCEDURAL MICRO-TEXTURES ====================

function createLatheBrushTexture(size = 256, verticalStreaks = false) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    const band = Math.sin(y * 0.65) * 14 + Math.sin(y * 2.1) * 8;
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const axisBand = verticalStreaks
        ? Math.sin(x * 0.72) * 12 + Math.sin(x * 2.4) * 6
        : band;
      const micro = Math.sin(x * 0.19 + y * 0.43) * 5;
      const v = Math.max(0, Math.min(255, Math.round(128 + axisBand + micro)));
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.needsUpdate = true;
  return tex;
}

function createSoftParticleTexture(size = 64) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.32, 'rgba(218, 250, 245, 0.85)');
  grad.addColorStop(0.7, 'rgba(84, 206, 194, 0.25)');
  grad.addColorStop(1.0, 'rgba(14, 107, 99, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMicroscopeGlowTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0.0, 'rgba(24, 184, 168, 0.55)');
  grad.addColorStop(0.35, 'rgba(14, 107, 99, 0.22)');
  grad.addColorStop(0.72, 'rgba(14, 107, 99, 0.05)');
  grad.addColorStop(1.0, 'rgba(14, 107, 99, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(16, 25, 24, 0.22)');
  grad.addColorStop(0.42, 'rgba(16, 25, 24, 0.11)');
  grad.addColorStop(0.75, 'rgba(16, 25, 24, 0.03)');
  grad.addColorStop(1.0, 'rgba(16, 25, 24, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ==================== SCULPTED ANATOMICAL GEOMETRIES ====================

/**
 * Multi-cusp sculpted anatomical molar crown with 4 distinct rounded cusps,
 * central fossa, developmental fissures, scalloped CEJ constriction, and
 * natural cervical-ivory to pearlescent-enamel vertex colors.
 */
function buildMolarCrownGeometry({
  uSegs = 88,
  vSegs = 56,
  scaleXZ = 1.0,
  scaleY = 1.0,
  cuspBoost = 1.0,
  fissureDepth = 1.0,
  tuckBase = true,
  cervicalTint = new THREE.Color(0xded1b8),
  enamelTint = new THREE.Color(0xfefefe),
  fissureTint = new THREE.Color(0xada494)
} = {}) {
  const profilePoints = [
    new THREE.Vector2(tuckBase ? 0.64 : 0.72, tuckBase ? -0.13 : -0.02),
    new THREE.Vector2(0.72, -0.01),
    new THREE.Vector2(0.93, 0.20),
    new THREE.Vector2(1.04, 0.48),
    new THREE.Vector2(0.96, 0.77),
    new THREE.Vector2(0.79, 0.96),
    new THREE.Vector2(0.50, 0.95),
    new THREE.Vector2(0.24, 0.88),
    new THREE.Vector2(0.0025, 0.85)
  ];
  const profileCurve = new THREE.SplineCurve(profilePoints);

  const cusps = [
    { x: 0.46, z: 0.40, h: 0.28 * cuspBoost, s: 0.33 },  // Mesiobuccal
    { x: -0.45, z: 0.38, h: 0.24 * cuspBoost, s: 0.31 }, // Distobuccal
    { x: 0.43, z: -0.40, h: 0.26 * cuspBoost, s: 0.33 }, // Mesiolingual
    { x: -0.41, z: -0.37, h: 0.21 * cuspBoost, s: 0.30 } // Distolingual
  ];

  const row = uSegs + 1;
  const vertCount = row * (vSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const tmpColor = new THREE.Color();

  for (let iv = 0; iv <= vSegs; iv++) {
    const t = iv / vSegs;
    const prof = profileCurve.getPoint(t);
    const baseR = prof.x;
    const baseY = prof.y;

    const occlusalMask = smoothstep(0.36, 0.66, t);
    const fissureMask = smoothstep(0.54, 0.80, t);
    const wallMask = smoothstep(0.08, 0.44, t) * (1 - smoothstep(0.68, 0.90, t));
    const cejScallopMask = 1 - smoothstep(0.02, 0.36, t);

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Rounded-square rhomboidal molar contour with subtle buccal/lingual developmental groove
      const squircle = 1.0 + 0.068 * Math.cos(4 * theta - Math.PI) + 0.042 * Math.cos(2 * theta);
      const buccalLingualGroove = -0.042 * Math.pow(Math.abs(sinT), 8) * wallMask;
      const rMod = baseR * (squircle + buccalLingualGroove);

      const xRaw = rMod * 1.06 * cosT;
      const zRaw = rMod * 0.94 * sinT;
      let yRaw = baseY + 0.055 * Math.cos(2 * theta) * cejScallopMask;

      // 4 anatomical occlusal cusps
      let cuspLift = 0;
      for (let c = 0; c < cusps.length; c++) {
        const cp = cusps[c];
        const dx = xRaw - cp.x;
        const dz = zRaw - cp.z;
        cuspLift += cp.h * Math.exp(-(dx * dx + dz * dz) / (2 * cp.s * cp.s));
      }
      // Subtle mesial & distal marginal ridges enclosing the occlusal basin
      const marginalRidge = 0.075 * (
        Math.exp(-((xRaw - 0.72) * (xRaw - 0.72)) / 0.045 - (zRaw * zRaw) / 0.14) +
        Math.exp(-((xRaw + 0.70) * (xRaw + 0.70)) / 0.045 - (zRaw * zRaw) / 0.14)
      );
      yRaw += (cuspLift + marginalRidge) * occlusalMask;

      // Smooth central fossa basin & primary mesiodistal / buccolingual fissures
      const fossa = 0.115 * Math.exp(-(xRaw * xRaw + zRaw * zRaw) / 0.20);
      const dMD = zRaw - 0.036 * Math.sin(xRaw * 2.8);
      const grooveMD = 0.064 * Math.exp(-(dMD * dMD) / 0.019) * Math.exp(-(xRaw * xRaw) / 0.56);
      const dBL = xRaw + 0.015 - 0.030 * zRaw;
      const grooveBL = 0.056 * Math.exp(-(dBL * dBL) / 0.018) * Math.exp(-(zRaw * zRaw) / 0.48);
      const grooveTotal = (fossa + grooveMD + grooveBL) * fissureMask * fissureDepth;
      yRaw -= grooveTotal;

      // Subtle perikymata enamel horizontal micro-luster bands on axial walls
      const perikymata = 0.004 * Math.sin(t * 48) * wallMask;

      const idx = iv * row + iu;
      positions[idx * 3]     = (xRaw + cosT * perikymata) * scaleXZ;
      positions[idx * 3 + 1] = yRaw * scaleY;
      positions[idx * 3 + 2] = (zRaw + sinT * perikymata) * scaleXZ;

      uvs[idx * 2]     = u;
      uvs[idx * 2 + 1] = t;

      // Natural cervical-to-enamel vertex tint + crisp occlusal fissure ambient occlusion
      const cervicalMix = smoothstep(0.05, 0.44, t);
      tmpColor.copy(cervicalTint).lerp(enamelTint, cervicalMix);
      const fissureShade = Math.min(0.78, grooveTotal * 3.25);
      if (fissureShade > 0.01) {
        tmpColor.lerp(fissureTint, fissureShade);
      }
      colors[idx * 3]     = tmpColor.r;
      colors[idx * 3 + 1] = tmpColor.g;
      colors[idx * 3 + 2] = tmpColor.b;
    }
  }

  const indices = [];
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * row + iu;
      const b = (iv + 1) * row + iu;
      const c = (iv + 1) * row + (iu + 1);
      const d = iv * row + (iu + 1);
      // Outward winding: (b - a) x (d - a) points outward along +R / +Y
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Custom organic tapered root tube along a curved spine with oval fluting
 * and smoothly closed rounded biological apex (no flat caps or sharp cones).
 */
function buildTaperedRootGeometry(curve, {
  lengthSegs = 34,
  radialSegs = 28,
  rxBase = 0.29,
  rzBase = 0.25,
  taperPower = 1.22,
  minRatio = 0.26,
  fluteAmp = 0.07,
  topColor = new THREE.Color(0xe7dcca),
  apexColor = new THREE.Color(0xd5bfa0)
} = {}) {
  const frames = curve.computeFrenetFrames(lengthSegs, false);
  const row = radialSegs + 1;
  const vertCount = row * (lengthSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const pt = new THREE.Vector3();
  const cTmp = new THREE.Color();

  for (let il = 0; il <= lengthSegs; il++) {
    const t = il / lengthSegs;
    curve.getPointAt(t, pt);
    const N = frames.normals[il];
    const B = frames.binormals[il];

    // Smooth taper + biological rounded apical dome over the last 14%
    let taper = 1 - (1 - minRatio) * Math.pow(t, taperPower);
    if (t > 0.86) {
      const capT = (t - 0.86) / 0.14;
      taper *= Math.max(0.015, Math.cos(capT * Math.PI * 0.5));
    }
    // Slight organic flare right where root merges into furcation trunk
    const neckFlare = 1 + 0.12 * Math.exp(-(t * t) / 0.025);

    cTmp.copy(topColor).lerp(apexColor, smoothstep(0.1, 0.92, t));

    for (let ir = 0; ir <= radialSegs; ir++) {
      const u = ir / radialSegs;
      const theta = u * Math.PI * 2;
      const flute = 1 - fluteAmp * Math.cos(2 * theta) * (1 - smoothstep(0.68, 0.96, t));
      const rx = rxBase * taper * neckFlare * flute;
      const rz = rzBase * taper * neckFlare * flute;

      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const idx = il * row + ir;
      positions[idx * 3]     = pt.x + (N.x * cosT * rx + B.x * sinT * rz);
      positions[idx * 3 + 1] = pt.y + (N.y * cosT * rx + B.y * sinT * rz);
      positions[idx * 3 + 2] = pt.z + (N.z * cosT * rx + B.z * sinT * rz);

      uvs[idx * 2]     = u;
      uvs[idx * 2 + 1] = t;

      colors[idx * 3]     = cTmp.r;
      colors[idx * 3 + 1] = cTmp.g;
      colors[idx * 3 + 2] = cTmp.b;
    }
  }

  const indices = [];
  for (let il = 0; il < lengthSegs; il++) {
    for (let ir = 0; ir < radialSegs; ir++) {
      const a = il * row + ir;
      const b = (il + 1) * row + ir;
      const c = (il + 1) * row + (ir + 1);
      const d = il * row + (ir + 1);
      // Right-handed Frenet (N, B, T): (d - a) x (b - a) = B x T = +N (outward)
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Smooth sculpted molar root trunk transitioning organically from the squircle
 * CEJ cervical neck into a 3-lobed furcation arch.
 */
function buildRootTrunkGeometry({
  uSegs = 64,
  vSegs = 28,
  topColor = new THREE.Color(0xeae0ce),
  bottomColor = new THREE.Color(0xe2d4bc)
} = {}) {
  const trunkCurve = new THREE.SplineCurve([
    new THREE.Vector2(0.006, -0.35),
    new THREE.Vector2(0.28, -0.39),
    new THREE.Vector2(0.52, -0.43),
    new THREE.Vector2(0.61, -0.32),
    new THREE.Vector2(0.67, -0.14),
    new THREE.Vector2(0.73, 0.08)
  ]);

  const row = uSegs + 1;
  const vertCount = row * (vSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const cTmp = new THREE.Color();

  for (let iv = 0; iv <= vSegs; iv++) {
    const t = iv / vSegs;
    const pt = trunkCurve.getPoint(t);
    const baseR = pt.x;
    const y = pt.y;

    const furcationLobe = smoothstep(0.18, 0.55, t) * (1 - smoothstep(0.55, 0.94, t));
    cTmp.copy(bottomColor).lerp(topColor, smoothstep(0.2, 0.95, t));

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const theta = u * Math.PI * 2;
      const squircle = 1.0 + 0.062 * Math.cos(4 * theta - Math.PI) + 0.036 * Math.cos(2 * theta);
      const triLobe = 1.0 + 0.13 * Math.sin(3 * theta - Math.PI * 0.5) * furcationLobe;
      const r = baseR * squircle * triLobe;

      const idx = iv * row + iu;
      positions[idx * 3]     = r * 1.04 * Math.cos(theta);
      positions[idx * 3 + 1] = y + 0.048 * Math.cos(2 * theta) * smoothstep(0.55, 1.0, t);
      positions[idx * 3 + 2] = r * 0.94 * Math.sin(theta);

      uvs[idx * 2]     = u;
      uvs[idx * 2 + 1] = t;

      colors[idx * 3]     = cTmp.r;
      colors[idx * 3 + 1] = cTmp.g;
      colors[idx * 3 + 2] = cTmp.b;
    }
  }

  const indices = [];
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * row + iu;
      const b = (iv + 1) * row + iu;
      const c = (iv + 1) * row + (iu + 1);
      const d = iv * row + (iu + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Precision Grade-4 Titanium Implant Fixture with true continuous helical
 * buttress screw threads, apical self-tapping flutes, machined transmucosal
 * collar, and recessed internal hexagonal bore.
 */
function buildHelicalTitaniumScrewGeometry({
  uSegs = 80,
  vSegs = 136
} = {}) {
  const row = uSegs + 1;
  const vertCount = row * (vSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  const valleyColor = new THREE.Color(0x7c8988);
  const crestColor = new THREE.Color(0xedf2f1);
  const boreColor = new THREE.Color(0x5d6968);
  const tmpColor = new THREE.Color();

  const yBottom = -0.92;
  const yApexEnd = -0.82;
  const yThreadEnd = 0.24;
  const yCollarTop = 0.46;
  const pitch = 0.132;

  for (let iv = 0; iv <= vSegs; iv++) {
    const t = iv / vSegs;

    let y = 0;
    let rBase = 0.42;
    let isBore = false;
    let isThreaded = false;

    if (t <= 0.08) {
      // Rounded self-tapping apical dome
      const ft = t / 0.08;
      const ang = ft * Math.PI * 0.5;
      y = THREE.MathUtils.lerp(yBottom, yApexEnd, 1 - Math.cos(ang));
      rBase = Math.max(0.003, 0.24 * Math.sin(ang));
    } else if (t <= 0.72) {
      // Conical helical threaded implant body
      const ft = (t - 0.08) / 0.64;
      y = THREE.MathUtils.lerp(yApexEnd, yThreadEnd, ft);
      rBase = THREE.MathUtils.lerp(0.24, 0.425, Math.pow(ft, 0.88));
      isThreaded = true;
    } else if (t <= 0.84) {
      // Machined transmucosal collar with micro-bevel shoulder
      const ft = (t - 0.72) / 0.12;
      y = THREE.MathUtils.lerp(yThreadEnd, yCollarTop, ft);
      const collarFlare = ft < 0.75
        ? THREE.MathUtils.lerp(0.425, 0.475, smoothstep(0, 0.75, ft))
        : THREE.MathUtils.lerp(0.475, 0.445, (ft - 0.75) / 0.25);
      // Ultra-fine laser micro-grooves on collar
      rBase = collarFlare + Math.sin(ft * Math.PI * 8) * 0.006 * (1 - ft);
    } else if (t <= 0.89) {
      // Top machined flat platform stepping inward to internal hex rim
      const ft = (t - 0.84) / 0.05;
      y = yCollarTop;
      rBase = THREE.MathUtils.lerp(0.445, 0.265, ft);
    } else if (t <= 0.96) {
      // Recessed internal hexagonal socket bore wall
      const ft = (t - 0.89) / 0.07;
      y = THREE.MathUtils.lerp(yCollarTop, 0.26, ft);
      rBase = 0.26;
      isBore = true;
    } else {
      // Closed floor of internal hex bore
      const ft = (t - 0.96) / 0.04;
      y = 0.26;
      rBase = THREE.MathUtils.lerp(0.26, 0.003, ft);
      isBore = true;
    }

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const theta = u * Math.PI * 2;
      let r = rBase;
      tmpColor.copy(crestColor);

      if (isThreaded) {
        const bodyT = (y - yApexEnd) / (yThreadEnd - yApexEnd);
        const fadeIn = smoothstep(0.0, 0.12, bodyT);
        const fadeOut = 1 - smoothstep(0.88, 1.0, bodyT);
        const helix = ((y - yApexEnd) / pitch) - (theta / (Math.PI * 2));
        const frac = helix - Math.floor(helix);

        // Precision surgical buttress trapezoidal thread profile
        let crest = 0;
        if (frac < 0.22) {
          crest = frac / 0.22;
        } else if (frac < 0.36) {
          crest = 1.0;
        } else if (frac < 0.72) {
          crest = 1.0 - (frac - 0.36) / 0.36;
        } else {
          crest = 0.0;
        }

        // 3 self-tapping vertical/helical apical cutting flutes
        const fluteZone = 1 - smoothstep(0.08, 0.44, bodyT);
        const fluteWave = Math.pow(Math.max(0, Math.cos(3 * (theta + bodyT * 0.45))), 6);
        const fluteCut = 1 - 0.62 * fluteWave * fluteZone;

        const effectiveCrest = crest * fadeIn * fadeOut * fluteCut;
        r += 0.084 * effectiveCrest;

        // Machined dark-thread root groove AO so helical pitch reads sharply against daylight
        const aoMix = smoothstep(0.05, 0.85, effectiveCrest) * (1 - 0.32 * fluteWave * fluteZone);
        tmpColor.copy(valleyColor).lerp(crestColor, aoMix);
      } else if (isBore) {
        // True 6-sided hexagonal socket cross-section (1 / cos(mod angle))
        const sector = Math.PI / 3;
        const rel = ((theta % sector) + sector) % sector - sector * 0.5;
        const hexFactor = 0.92 / Math.cos(Math.min(0.48, Math.abs(rel)));
        r = rBase * hexFactor;
        tmpColor.copy(boreColor);
      } else if (t > 0.72 && t <= 0.84) {
        const ft = (t - 0.72) / 0.12;
        const grooveAO = 0.74 + 0.26 * (0.5 + 0.5 * Math.sin(ft * Math.PI * 8));
        tmpColor.copy(valleyColor).lerp(crestColor, grooveAO);
      } else if (t <= 0.08) {
        tmpColor.copy(valleyColor).lerp(crestColor, 0.58);
      }

      const idx = iv * row + iu;
      positions[idx * 3]     = r * Math.cos(theta);
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = r * Math.sin(theta);

      colors[idx * 3]     = tmpColor.r;
      colors[idx * 3 + 1] = tmpColor.g;
      colors[idx * 3 + 2] = tmpColor.b;

      uvs[idx * 2]     = u;
      uvs[idx * 2 + 1] = t;
    }
  }

  const indices = [];
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * row + iu;
      const b = (iv + 1) * row + iu;
      const c = (iv + 1) * row + (iu + 1);
      const d = iv * row + (iu + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Gold-anodized precision Hex Abutment: lower 6-faceted anti-rotation base,
 * sculpted gingival emergence collar with precision crown shoulder seat,
 * and tapered prosthetic post with milled anti-rotation buccal flat.
 */
function buildGoldHexAbutmentGeometry({
  uSegs = 72,
  vSegs = 64
} = {}) {
  const row = uSegs + 1;
  const vertCount = row * (vSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  for (let iv = 0; iv <= vSegs; iv++) {
    const t = iv / vSegs;
    let y = 0;
    let rBase = 0.24;
    let hexWeight = 0;
    let flatWeight = 0;

    if (t <= 0.04) {
      const ft = t / 0.04;
      y = -0.20;
      rBase = THREE.MathUtils.lerp(0.003, 0.23, ft);
      hexWeight = 1.0;
    } else if (t <= 0.30) {
      // Lower 6-sided precision hex engagement pin
      const ft = (t - 0.04) / 0.26;
      y = THREE.MathUtils.lerp(-0.20, 0.00, ft);
      rBase = 0.235;
      hexWeight = 1.0;
    } else if (t <= 0.56) {
      // Gingival emergence profile flaring gracefully to crown shoulder
      const ft = (t - 0.30) / 0.26;
      y = THREE.MathUtils.lerp(0.00, 0.20, ft);
      rBase = THREE.MathUtils.lerp(0.32, 0.44, smoothstep(0, 0.92, ft));
      hexWeight = 1 - smoothstep(0, 0.14, ft);
    } else if (t <= 0.62) {
      // Crisp 0.02 mm crown margin shoulder step
      const ft = (t - 0.56) / 0.06;
      y = THREE.MathUtils.lerp(0.20, 0.22, ft);
      rBase = THREE.MathUtils.lerp(0.44, 0.34, ft);
    } else if (t <= 0.88) {
      // Tapered upper prosthetic post with anti-rotation flat
      const ft = (t - 0.62) / 0.26;
      y = THREE.MathUtils.lerp(0.22, 0.58, ft);
      rBase = THREE.MathUtils.lerp(0.34, 0.255, ft);
      flatWeight = smoothstep(0.05, 0.22, ft) * (1 - smoothstep(0.88, 1.0, ft));
    } else if (t <= 0.93) {
      // Beveled top rim stepping into retention screw chimney
      const ft = (t - 0.88) / 0.05;
      y = 0.58;
      rBase = THREE.MathUtils.lerp(0.265, 0.11, ft);
    } else {
      // Recessed internal prosthetic screw access chimney
      const ft = (t - 0.93) / 0.07;
      y = THREE.MathUtils.lerp(0.58, 0.42, ft);
      rBase = ft < 0.72 ? 0.11 : THREE.MathUtils.lerp(0.11, 0.003, (ft - 0.72) / 0.28);
    }

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const theta = u * Math.PI * 2;
      let r = rBase;

      if (hexWeight > 0.001) {
        const sector = Math.PI / 3;
        const rel = ((theta % sector) + sector) % sector - sector * 0.5;
        const hexMult = 0.91 / Math.cos(Math.min(0.47, Math.abs(rel)));
        r = THREE.MathUtils.lerp(rBase, rBase * hexMult, hexWeight);
      }

      let x = r * Math.cos(theta);
      let z = r * Math.sin(theta);

      // Anti-rotation buccal flat plane on upper prosthetic post
      if (flatWeight > 0.001 && z > 0) {
        const flatLimit = rBase * 0.82;
        if (z > flatLimit) {
          z = THREE.MathUtils.lerp(z, flatLimit, flatWeight);
        }
      }

      const idx = iv * row + iu;
      positions[idx * 3]     = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2]     = u;
      uvs[idx * 2 + 1] = t;
    }
  }

  const indices = [];
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * row + iu;
      const b = (iv + 1) * row + iu;
      const c = (iv + 1) * row + (iu + 1);
      const d = iv * row + (iu + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Shared labial surface evaluator for the Maxillary Central Incisor and its
 * matched 0.3 mm E.max Ceramic Veneer Lamina (u in [-1, 1], v in [0, 1]).
 */
function incisorHalfWidth(v) {
  return (0.37 + 0.22 * Math.sin(Math.min(1, v * 0.92 + 0.08) * Math.PI * 0.64))
    * (1 - 0.06 * Math.pow(Math.max(0, v - 0.82) / 0.18, 2));
}

function sampleIncisorLabialSurface(u, v) {
  const halfW = incisorHalfWidth(v) * 0.97;
  const x = u * halfW;

  // Scalloped gingival arch along cervical margin (v = 0) & subtle natural incisal corners
  const cejArch = -0.10 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - smoothstep(0, 0.42, v));
  const incisalCorner = -0.045 * Math.pow(Math.abs(u), 3.6) * smoothstep(0.72, 1.0, v)
    - (u < 0 ? 0.022 * Math.pow(-u, 2.2) * smoothstep(0.72, 1.0, v) : 0);
  const y = -0.02 + v * 1.18 + cejArch + incisalCorner;

  // Exact labial convexity matching buildIncisorCrownGeometry's front face (+Z)
  const incisalPinch = Math.max(0.08, Math.cos(Math.pow(v, 1.45) * Math.PI * 0.46));
  const sinArc = Math.sqrt(Math.max(0.0, 1 - u * u * 0.94));
  const lobe = 0.011 * Math.cos(u * Math.PI * 2.5) * smoothstep(0.18, 0.84, v);
  const z = 0.04 * (1 - v) + 0.37 * incisalPinch * Math.pow(sinArc, 0.78) + lobe;

  return { x, y, z };
}

/**
 * Sculpted anatomical Maxillary Central Incisor crown (continuous closed loop:
 * convex labial face, concave palatal fossa + raised cervical cingulum, smooth CEJ).
 */
function buildIncisorCrownGeometry({
  uSegs = 76,
  vSegs = 50,
  scale = 1.0,
  cervicalTint = new THREE.Color(0xe6d7be),
  enamelTint = new THREE.Color(0xf4eee0)
} = {}) {
  const row = uSegs + 1;
  const vertCount = row * (vSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const cTmp = new THREE.Color();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const halfWidth = incisorHalfWidth(v);
    const incisalPinch = Math.max(0.08, Math.cos(Math.pow(v, 1.45) * Math.PI * 0.46));
    const labDepth = 0.36 * incisalPinch;
    const palDepth = 0.32 * incisalPinch;

    // Smooth rounded closure at the top incisal edge (v -> 1) and tucked base (v -> 0)
    const ridgeCap = v > 0.93 ? Math.max(0.015, Math.cos(((v - 0.93) / 0.07) * Math.PI * 0.5)) : 1.0;
    const zShift = 0.04 * (1 - v);

    cTmp.copy(cervicalTint).lerp(enamelTint, smoothstep(0.08, 0.58, v));

    for (let iu = 0; iu <= uSegs; iu++) {
      const uFrac = iu / uSegs;
      const theta = uFrac * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const xRaw = halfWidth * cosT;
      let zRaw;
      if (sinT >= 0) {
        const lobe = 0.010 * Math.cos(cosT * Math.PI * 2.5) * smoothstep(0.18, 0.82, v);
        zRaw = zShift + (labDepth * Math.pow(sinT, 0.78) + lobe * sinT) * ridgeCap;
      } else {
        const absSin = -sinT;
        const cingulum = 0.14 * Math.exp(-Math.pow((v - 0.24) / 0.20, 2));
        const palatalFossa = 0.12 * Math.exp(-Math.pow((v - 0.64) / 0.22, 2)) * Math.pow(absSin, 1.4);
        zRaw = zShift + (-palDepth * Math.pow(absSin, 0.85) - cingulum * absSin + palatalFossa) * ridgeCap;
      }

      const cejScallop = -0.10 * Math.abs(sinT) * (1 - smoothstep(0, 0.40, v));
      const incisalRound = -0.038 * Math.pow(Math.abs(cosT), 3.4) * smoothstep(0.72, 1.0, v);
      const yRaw = -0.02 + v * 1.18 + cejScallop + incisalRound;

      const idx = iv * row + iu;
      positions[idx * 3]     = xRaw * scale;
      positions[idx * 3 + 1] = yRaw * scale;
      positions[idx * 3 + 2] = zRaw * scale;

      uvs[idx * 2]     = uFrac;
      uvs[idx * 2 + 1] = v;

      colors[idx * 3]     = cTmp.r;
      colors[idx * 3 + 1] = cTmp.g;
      colors[idx * 3 + 2] = cTmp.b;
    }
  }

  const indices = [];
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * row + iu;
      const b = (iv + 1) * row + iu;
      const c = (iv + 1) * row + (iu + 1);
      const d = iv * row + (iu + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Razor-thin closed double-walled 0.3 mm E.max Ceramic Veneer Lamina sculpted
 * precisely to conform to the incisor's convex labial enamel face with creased
 * crisp porcelain chamfer margins (zero dark silhouette edge interpolation).
 */
function buildEmaxVeneerShellGeometry({
  uSegs = 44,
  vSegs = 40,
  thickness = 0.042
} = {}) {
  const row = uSegs + 1;
  const sideVerts = row * (vSegs + 1);
  const positions = new Float32Array(sideVerts * 2 * 3);
  const uvs = new Float32Array(sideVerts * 2 * 2);

  const p = new THREE.Vector3();
  const pu = new THREE.Vector3();
  const pv = new THREE.Vector3();
  const nrm = new THREE.Vector3();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const dv = v < 0.99 ? 0.01 : -0.01;
    for (let iu = 0; iu <= uSegs; iu++) {
      const uFrac = iu / uSegs;
      const u = (uFrac * 2 - 1) * 0.94; // match 94% labial wrap without over-extending past line angles
      const du = u < 0.92 ? 0.01 : -0.01;

      const s0 = sampleIncisorLabialSurface(u, v);
      const sU = sampleIncisorLabialSurface(u + du, v);
      const sV = sampleIncisorLabialSurface(u, v + dv);

      p.set(s0.x, s0.y, s0.z);
      pu.set((sU.x - s0.x) / du, (sU.y - s0.y) / du, (sU.z - s0.z) / du);
      pv.set((sV.x - s0.x) / dv, (sV.y - s0.y) / dv, (sV.z - s0.z) / dv);
      nrm.crossVectors(pu, pv).normalize();

      const edgeU = 1 - Math.pow(Math.abs(u / 0.94), 6) * 0.25;
      const edgeV = 1 - Math.pow(Math.abs(v * 2 - 1), 6) * 0.22;
      const localThick = thickness * edgeU * edgeV;

      const frontIdx = iv * row + iu;
      positions[frontIdx * 3]     = p.x + nrm.x * localThick;
      positions[frontIdx * 3 + 1] = p.y + nrm.y * localThick;
      positions[frontIdx * 3 + 2] = p.z + nrm.z * localThick;
      uvs[frontIdx * 2]           = uFrac;
      uvs[frontIdx * 2 + 1]       = v;

      const backIdx = sideVerts + frontIdx;
      positions[backIdx * 3]     = p.x;
      positions[backIdx * 3 + 1] = p.y;
      positions[backIdx * 3 + 2] = p.z;
      uvs[backIdx * 2]           = uFrac;
      uvs[backIdx * 2 + 1]       = v;
    }
  }

  const indices = [];
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * row + iu;
      const b = iv * row + (iu + 1);
      const c = (iv + 1) * row + (iu + 1);
      const d = (iv + 1) * row + iu;
      indices.push(a, b, c);
      indices.push(a, c, d);
    }
  }
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = sideVerts + iv * row + iu;
      const b = sideVerts + iv * row + (iu + 1);
      const c = sideVerts + (iv + 1) * row + (iu + 1);
      const d = sideVerts + (iv + 1) * row + iu;
      indices.push(a, c, b);
      indices.push(a, d, c);
    }
  }
  for (let iu = 0; iu < uSegs; iu++) {
    const f0 = iu, f1 = iu + 1, b0 = sideVerts + f0, b1 = sideVerts + f1;
    indices.push(f0, b0, b1, f0, b1, f1);
  }
  for (let iu = 0; iu < uSegs; iu++) {
    const f0 = vSegs * row + iu, f1 = vSegs * row + iu + 1, b0 = sideVerts + f0, b1 = sideVerts + f1;
    indices.push(f0, f1, b1, f0, b1, b0);
  }
  for (let iv = 0; iv < vSegs; iv++) {
    const f0 = iv * row, f1 = (iv + 1) * row, b0 = sideVerts + f0, b1 = sideVerts + f1;
    indices.push(f0, f1, b1, f0, b1, b0);
  }
  for (let iv = 0; iv < vSegs; iv++) {
    const f0 = iv * row + uSegs, f1 = (iv + 1) * row + uSegs, b0 = sideVerts + f0, b1 = sideVerts + f1;
    indices.push(f0, b0, b1, f0, b1, f1);
  }

  const rawGeom = new THREE.BufferGeometry();
  rawGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  rawGeom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  rawGeom.setIndex(indices);
  const creased = toCreasedNormals(rawGeom, Math.PI * 0.34);
  rawGeom.dispose();
  return creased;
}

// ==================== MAIN FACTORY ====================

export function createDental3D({
  canvas,
  labelsContainer = null,
  prefersReducedMotion = false,
  onPartSelect = null
} = {}) {
  const state = {
    mode: 'enamel',
    xray: false,
    implantExploded: true,
    vitaShade: 'BL3',
    highlightedZone: 'all',
    selectedPartId: null,
    activeLabelsCount: 0,
    webglReady: false
  };

  function createFallbackController() {
    return {
      setMode(mode) {
        if (VALID_MODES.includes(mode)) {
          state.mode = mode;
          if (mode === 'implant') state.implantExploded = true;
        }
      },
      setXray(enabled) {
        state.xray = Boolean(enabled);
      },
      setImplantExploded(exploded) {
        state.implantExploded = Boolean(exploded);
      },
      setVitaShade(shadeCode) {
        if (VITA_SHADES[shadeCode]) state.vitaShade = shadeCode;
      },
      highlightToothZone(zone) {
        state.highlightedZone = zone || 'all';
      },
      resize() {},
      getState() {
        return {
          mode: state.mode,
          xray: state.xray,
          implantExploded: state.implantExploded,
          vitaShade: state.vitaShade,
          activeLabelsCount: 0,
          webglReady: false
        };
      },
      dispose() {}
    };
  }

  if (!canvas) {
    return createFallbackController();
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    if (!renderer || !renderer.getContext()) {
      return createFallbackController();
    }
  } catch (_err) {
    return createFallbackController();
  }

  state.webglReady = true;
  THREE.ColorManagement.enabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);

  // Track disposables cleanly
  const disposables = {
    geometries: [],
    materials: [],
    textures: [],
    renderTargets: []
  };
  const trackGeo = (g) => { disposables.geometries.push(g); return g; };
  const trackMat = (m) => { disposables.materials.push(m); return m; };
  const trackTex = (t) => { disposables.textures.push(t); return t; };

  // ==================== CARL ZEISS OPTICAL STUDIO ENVIRONMENT ====================
  // sigma = 0.032 (strictly <= 0.036 to prevent Three.js PMREM warnings)
  const pmrem = new THREE.PMREMGenerator(renderer);
  function buildZeissStudioEnv() {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xadc2bf);

    const tempGeos = [];
    const tempMats = [];
    const panels = [
      { pos: [0, 9.5, 2.0],     size: [13, 7],    color: 0xffffff }, // broad overhead clinical diffuser
      { pos: [6.8, 5.2, 5.2],   size: [2.8, 9],   color: 0xf7fffd }, // crisp vertical optical highlight strip
      { pos: [-7.2, 4.4, -3.0], size: [8.5, 6],   color: 0xa9e0d8 }, // cool Zeiss teal-tinted rim reflector
      { pos: [0, -6.5, 4.0],    size: [13, 7],    color: 0xd5e3e0 }, // neutral porcelain bounce floor
      { pos: [-6.4, -0.4, 4.8], size: [2.6, 8.2], color: 0x203331 }, // deeper silhouette edge contrast for porcelain & titanium
      { pos: [6.2, -1.2, -4.6], size: [2.8, 7.2], color: 0x2d4441 }  // secondary rim contrast reflector
    ];

    for (const p of panels) {
      const g = new THREE.PlaneGeometry(p.size[0], p.size[1]);
      const m = new THREE.MeshBasicMaterial({ color: p.color });
      tempGeos.push(g);
      tempMats.push(m);
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
      mesh.lookAt(0, 0, 0);
      envScene.add(mesh);
    }

    const envRT = pmrem.fromScene(envScene, 0.032);
    scene.environment = envRT.texture;
    disposables.renderTargets.push(envRT);

    for (const g of tempGeos) g.dispose();
    for (const m of tempMats) m.dispose();
    pmrem.dispose();
  }
  buildZeissStudioEnv();

  // Balanced clinical studio light rig (preserves BL1 porcelain contour & occlusal fissure contrast)
  scene.add(new THREE.HemisphereLight(0xfdfefe, 0x8ea6a2, 0.96));

  const keyLight = new THREE.DirectionalLight(0xfffbf4, 1.72);
  keyLight.position.set(4.8, 6.4, 5.4);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x82d6cb, 1.24);
  rimLight.position.set(-5.6, 3.8, -4.4);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xe4eeec, 0.68);
  fillLight.position.set(0.4, -4.2, 4.2);
  scene.add(fillLight);

  const focusPointLight = new THREE.PointLight(0x16b3a4, 0.0, 6.2);
  focusPointLight.position.set(2.2, 2.0, 1.8);
  scene.add(focusPointLight);

  // Procedural micro-textures
  const titaniumBrushTex = trackTex(createLatheBrushTexture(256, false));
  const goldBrushTex = trackTex(createLatheBrushTexture(256, true));
  const mistParticleTex = trackTex(createSoftParticleTexture(64));
  const microscopeGlowTex = trackTex(createMicroscopeGlowTexture(128));
  const contactShadowTex = trackTex(createContactShadowTexture(128));

  // ==================== SHARED MATERIALS ====================
  const initialShade = VITA_SHADES[state.vitaShade];

  const enamelMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialShade.color),
    emissive: new THREE.Color(initialShade.emissive),
    emissiveIntensity: 0.45,
    vertexColors: true,
    roughness: initialShade.roughness,
    metalness: 0.0,
    clearcoat: initialShade.clearcoat,
    clearcoatRoughness: 0.11,
    ior: 1.62,
    reflectivity: 0.72,
    sheen: 0.18,
    sheenRoughness: 0.32,
    sheenColor: new THREE.Color(0xdcf3ef),
    transparent: false,
    opacity: 1.0,
    depthWrite: true
  }));

  const rootsMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xffffff),
    emissive: new THREE.Color(0x040707),
    emissiveIntensity: 0.25,
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.0,
    clearcoat: 0.22,
    clearcoatRoughness: 0.42,
    ior: 1.54,
    sheen: 0.12,
    sheenColor: new THREE.Color(0xc5e7e2),
    transparent: false,
    opacity: 1.0,
    depthWrite: true
  }));

  const dentinMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xe2c594),
    emissive: new THREE.Color(0x3a2a12),
    emissiveIntensity: 0.22,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.24,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  }));

  const pulpMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xc85a53),
    emissive: new THREE.Color(0x88241e),
    emissiveIntensity: 0.65,
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.4,
    transparent: true,
    opacity: 0.0,
    depthWrite: true
  }));

  const titaniumMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xc2cbca),
    vertexColors: true,
    metalness: 0.88,
    roughness: 0.23,
    bumpMap: titaniumBrushTex,
    bumpScale: 0.011,
    clearcoat: 0.20,
    clearcoatRoughness: 0.24
  }));

  const goldAbutmentMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xc6a15b),
    metalness: 0.85,
    roughness: 0.22,
    bumpMap: goldBrushTex,
    bumpScale: 0.006,
    clearcoat: 0.25,
    clearcoatRoughness: 0.22
  }));

  const zirconiaCrownMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialShade.color),
    emissive: new THREE.Color(initialShade.emissive),
    emissiveIntensity: 0.42,
    vertexColors: true,
    roughness: initialShade.roughness,
    metalness: 0.0,
    clearcoat: 0.95,
    clearcoatRoughness: 0.10,
    ior: 1.62,
    sheen: 0.16,
    sheenColor: new THREE.Color(0xdcf3ef),
    transparent: false,
    opacity: 1.0,
    depthWrite: true
  }));

  const incisorBaseMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xe5dbc6),
    emissive: new THREE.Color(0x050503),
    emissiveIntensity: 0.22,
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.0,
    clearcoat: 0.62,
    clearcoatRoughness: 0.22,
    ior: 1.58,
    transparent: false,
    opacity: 1.0,
    depthWrite: true
  }));

  const veneerShellMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialShade.color),
    emissive: new THREE.Color(initialShade.emissive),
    emissiveIntensity: 0.46,
    roughness: Math.max(0.09, initialShade.roughness - 0.02),
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    ior: 1.58,
    iridescence: 0.18,
    iridescenceIOR: 1.35,
    sheen: 0.26,
    sheenRoughness: 0.24,
    sheenColor: new THREE.Color(0x9ee8df),
    transparent: false,
    opacity: 1.0,
    depthWrite: true
  }));

  // ==================== STAGE ROOT & ZEISS OPTICAL CALIBRATION RING ====================
  const stageRoot = new THREE.Group();
  scene.add(stageRoot);

  // Grounded soft optical shadow disc beneath specimen (fades smoothly in dark CBCT X-ray mode)
  const stageShadowMat = trackMat(new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  }));
  const stageShadowDisc = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.2, 3.2)),
    stageShadowMat
  );
  stageShadowDisc.rotation.x = -Math.PI * 0.5;
  stageShadowDisc.position.y = -1.78;
  stageRoot.add(stageShadowDisc);

  // Subtle Carl Zeiss optical calibration ring framing the specimen
  const calibrationRingGroup = new THREE.Group();
  calibrationRingGroup.rotation.x = 0.22;
  calibrationRingGroup.position.y = -0.10;
  stageRoot.add(calibrationRingGroup);

  const ringMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x0e6b63,
    roughness: 0.35,
    metalness: 0.45,
    transparent: true,
    opacity: 0.26,
    depthWrite: false
  }));
  const ringGoldMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xb6924c,
    roughness: 0.3,
    metalness: 0.65,
    transparent: true,
    opacity: 0.48,
    depthWrite: false
  }));

  const outerCalibRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.88, 0.008, 12, 120)),
    ringMat
  );
  outerCalibRing.rotation.x = Math.PI * 0.5;
  calibrationRingGroup.add(outerCalibRing);

  const innerCalibArcA = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.76, 0.011, 10, 48, Math.PI * 0.32)),
    ringGoldMat
  );
  innerCalibArcA.rotation.x = Math.PI * 0.5;
  innerCalibArcA.rotation.z = 0.25;
  calibrationRingGroup.add(innerCalibArcA);

  const innerCalibArcB = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.76, 0.011, 10, 48, Math.PI * 0.32)),
    ringGoldMat
  );
  innerCalibArcB.rotation.x = Math.PI * 0.5;
  innerCalibArcB.rotation.z = Math.PI + 0.25;
  calibrationRingGroup.add(innerCalibArcB);

  // 8 precision optical tick notches around the calibration ring
  const tickGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.012, 0.11));
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, i % 2 === 0 ? ringGoldMat : ringMat);
    tick.position.set(Math.cos(ang) * 1.88, 0, Math.sin(ang) * 1.88);
    tick.rotation.y = -ang + Math.PI * 0.5;
    calibrationRingGroup.add(tick);
  }

  // Trios 3D Optical Laser Scan Wave (sweeps vertically once on mode/X-ray switch)
  const laserGroup = new THREE.Group();
  laserGroup.visible = false;
  stageRoot.add(laserGroup);

  const laserRingMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x0e8b80,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  }));
  const laserRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.42, 0.012, 10, 80)),
    laserRingMat
  );
  laserRing.rotation.x = Math.PI * 0.5;
  laserGroup.add(laserRing);

  const laserDiscMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x16b5a6,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  }));
  const laserDisc = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.18, 1.40, 64)),
    laserDiscMat
  );
  laserDisc.rotation.x = Math.PI * 0.5;
  laserGroup.add(laserDisc);

  // Specimen Pivot (user pointer/touch drag orbits this cleanly)
  const specimenPivot = new THREE.Group();
  stageRoot.add(specimenPivot);

  // ==================== 1. ANATOMICAL MOLAR ASSEMBLY (enamel / microscope / airflow) ====================
  const molarGroup = new THREE.Group();
  specimenPivot.add(molarGroup);

  const molarCrownMesh = new THREE.Mesh(
    trackGeo(buildMolarCrownGeometry()),
    enamelMat
  );
  molarCrownMesh.renderOrder = 3;
  molarGroup.add(molarCrownMesh);

  // Three organically curved anatomical roots + merged furcation root trunk
  const rootCurves = [
    // Mesiobuccal root
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.35, -0.22, 0.27),
      new THREE.Vector3(0.47, -0.76, 0.34),
      new THREE.Vector3(0.41, -1.16, 0.30),
      new THREE.Vector3(0.28, -1.48, 0.22)
    ]),
    // Distobuccal root
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, -0.22, 0.25),
      new THREE.Vector3(-0.44, -0.72, 0.30),
      new THREE.Vector3(-0.47, -1.08, 0.25),
      new THREE.Vector3(-0.50, -1.36, 0.18)
    ]),
    // Palatal / lingual anchor root
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, -0.22, -0.34),
      new THREE.Vector3(0.04, -0.80, -0.46),
      new THREE.Vector3(-0.02, -1.22, -0.42),
      new THREE.Vector3(-0.09, -1.56, -0.34)
    ])
  ];

  const rootParts = [
    buildRootTrunkGeometry(),
    buildTaperedRootGeometry(rootCurves[0], { rxBase: 0.26, rzBase: 0.22, fluteAmp: 0.08 }),
    buildTaperedRootGeometry(rootCurves[1], { rxBase: 0.24, rzBase: 0.20, fluteAmp: 0.07 }),
    buildTaperedRootGeometry(rootCurves[2], { rxBase: 0.29, rzBase: 0.25, fluteAmp: 0.05 })
  ];
  const mergedRootsGeo = trackGeo(mergeGeometries(rootParts, false));
  for (const g of rootParts) g.dispose();

  const molarRootsMesh = new THREE.Mesh(mergedRootsGeo, rootsMat);
  molarRootsMesh.renderOrder = 2;
  molarGroup.add(molarRootsMesh);

  // Internal Anatomy: Dentin Core + 4-Horn Pulp Chamber + 3 Curved Root Canals
  const internalAnatomyGroup = new THREE.Group();
  internalAnatomyGroup.visible = false;
  molarGroup.add(internalAnatomyGroup);

  const dentinCoreMesh = new THREE.Mesh(
    trackGeo(buildMolarCrownGeometry({
      uSegs: 48,
      vSegs: 32,
      scaleXZ: 0.76,
      scaleY: 0.72,
      cuspBoost: 0.9,
      fissureDepth: 0.65,
      tuckBase: true
    })),
    dentinMat
  );
  dentinCoreMesh.position.y = -0.02;
  dentinCoreMesh.renderOrder = 2;
  internalAnatomyGroup.add(dentinCoreMesh);

  const pulpChamberMesh = new THREE.Mesh(
    trackGeo(buildMolarCrownGeometry({
      uSegs: 36,
      vSegs: 24,
      scaleXZ: 0.42,
      scaleY: 0.44,
      cuspBoost: 1.35,
      fissureDepth: 0.45,
      tuckBase: true
    })),
    pulpMat
  );
  pulpChamberMesh.position.y = -0.14;
  pulpChamberMesh.renderOrder = 1;
  internalAnatomyGroup.add(pulpChamberMesh);

  // 3 root canals tracing the exact same anatomical root splines
  const canalGeos = rootCurves.map((rc) => {
    const pts = [
      new THREE.Vector3(rc.points[0].x * 0.55, -0.10, rc.points[0].z * 0.55),
      rc.getPointAt(0.18),
      rc.getPointAt(0.55),
      rc.getPointAt(0.84),
      rc.getPointAt(0.95)
    ];
    const canalCurve = new THREE.CatmullRomCurve3(pts);
    return buildTaperedRootGeometry(canalCurve, {
      lengthSegs: 24,
      radialSegs: 12,
      rxBase: 0.068,
      rzBase: 0.062,
      taperPower: 0.95,
      minRatio: 0.24,
      fluteAmp: 0.0
    });
  });
  const mergedCanalsGeo = trackGeo(mergeGeometries(canalGeos, false));
  for (const g of canalGeos) g.dispose();
  const pulpCanalsMesh = new THREE.Mesh(mergedCanalsGeo, pulpMat);
  pulpCanalsMesh.renderOrder = 1;
  internalAnatomyGroup.add(pulpCanalsMesh);

  // Carl Zeiss ×25 Microscope Optical Crosshair Reticle & Fissure Diagnostic Focus
  const microscopeReticleGroup = new THREE.Group();
  microscopeReticleGroup.position.set(0.01, 1.30, 0.01);
  microscopeReticleGroup.visible = false;
  molarGroup.add(microscopeReticleGroup);

  const reticleTealMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x0a5d56,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  }));
  const reticleAccentMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xb6924c,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  }));

  const retOuterRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.58, 0.014, 12, 72)),
    reticleTealMat
  );
  retOuterRing.rotation.x = Math.PI * 0.5;
  retOuterRing.renderOrder = 6;
  microscopeReticleGroup.add(retOuterRing);

  const retInnerArcA = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.42, 0.015, 10, 48, Math.PI * 0.44)),
    reticleAccentMat
  );
  retInnerArcA.rotation.x = Math.PI * 0.5;
  retInnerArcA.renderOrder = 6;
  microscopeReticleGroup.add(retInnerArcA);

  const retInnerArcB = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.42, 0.015, 10, 48, Math.PI * 0.44)),
    reticleAccentMat
  );
  retInnerArcB.rotation.x = Math.PI * 0.5;
  retInnerArcB.rotation.z = Math.PI;
  retInnerArcB.renderOrder = 6;
  microscopeReticleGroup.add(retInnerArcB);

  const retCenterRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.11, 0.012, 10, 40)),
    reticleTealMat
  );
  retCenterRing.rotation.x = Math.PI * 0.5;
  retCenterRing.position.y = -0.12;
  retCenterRing.renderOrder = 6;
  microscopeReticleGroup.add(retCenterRing);

  const crosshairBarGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.010, 0.015));
  const crosshairPositions = [
    [0.54, 0, 0, 0],
    [-0.54, 0, 0, 0],
    [0, 0, 0.54, Math.PI * 0.5],
    [0, 0, -0.54, Math.PI * 0.5]
  ];
  for (const [cx, cy, cz, ry] of crosshairPositions) {
    const bar = new THREE.Mesh(crosshairBarGeo, reticleTealMat);
    bar.position.set(cx, cy, cz);
    bar.rotation.y = ry;
    bar.renderOrder = 6;
    microscopeReticleGroup.add(bar);
  }

  const fissureGlowMat = trackMat(new THREE.MeshBasicMaterial({
    map: microscopeGlowTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide
  }));
  const fissureGlowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.76, 0.76)),
    fissureGlowMat
  );
  fissureGlowPlane.rotation.x = -Math.PI * 0.5;
  fissureGlowPlane.position.y = -0.20;
  fissureGlowPlane.renderOrder = 5;
  microscopeReticleGroup.add(fissureGlowPlane);

  // AirFlow Prophylaxis Luminous Mist Stream + Cervical Polishing Halo
  const airflowGroup = new THREE.Group();
  airflowGroup.visible = false;
  molarGroup.add(airflowGroup);

  const MIST_COUNT = 150;
  const mistPositions = new Float32Array(MIST_COUNT * 3);
  const mistMeta = [];
  for (let i = 0; i < MIST_COUNT; i++) {
    const angle = (i / MIST_COUNT) * Math.PI * 2 * 2.5;
    const radius = 0.88 + (i % 7) * 0.065;
    const yOff = -0.22 + ((i * 37) % 100) / 100 * 0.72;
    const speed = 0.75 + (i % 5) * 0.16;
    mistMeta.push({ angle, radius, yOff, speed, phase: i * 0.41 });
    mistPositions[i * 3]     = Math.cos(angle) * radius;
    mistPositions[i * 3 + 1] = yOff;
    mistPositions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const mistGeo = trackGeo(new THREE.BufferGeometry());
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
  const mistMat = trackMat(new THREE.PointsMaterial({
    map: mistParticleTex,
    color: 0x5cd8cb,
    size: 0.13,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.NormalBlending
  }));
  const mistPoints = new THREE.Points(mistGeo, mistMat);
  airflowGroup.add(mistPoints);

  const cervicalPolishMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x1ab5a6,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  }));
  const cervicalPolishRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.96, 0.012, 10, 80)),
    cervicalPolishMat
  );
  cervicalPolishRing.rotation.x = Math.PI * 0.5;
  cervicalPolishRing.position.y = 0.05;
  airflowGroup.add(cervicalPolishRing);

  // ==================== 2. 3-LEVEL EXPLODED TITANIUM IMPLANT ASSEMBLY ====================
  const implantGroup = new THREE.Group();
  implantGroup.visible = false;
  specimenPivot.add(implantGroup);

  const implantScrewGroup = new THREE.Group();
  implantGroup.add(implantScrewGroup);
  const implantScrewMesh = new THREE.Mesh(
    trackGeo(buildHelicalTitaniumScrewGeometry()),
    titaniumMat
  );
  implantScrewGroup.add(implantScrewMesh);

  const implantAbutmentGroup = new THREE.Group();
  implantGroup.add(implantAbutmentGroup);
  const implantAbutmentMesh = new THREE.Mesh(
    trackGeo(buildGoldHexAbutmentGeometry()),
    goldAbutmentMat
  );
  implantAbutmentGroup.add(implantAbutmentMesh);

  const implantCrownGroup = new THREE.Group();
  implantGroup.add(implantCrownGroup);
  const implantCrownMesh = new THREE.Mesh(
    trackGeo(buildMolarCrownGeometry({
      uSegs: 76,
      vSegs: 48,
      scaleXZ: 0.78,
      scaleY: 0.88,
      tuckBase: false
    })),
    zirconiaCrownMat
  );
  implantCrownMesh.renderOrder = 3;
  implantCrownGroup.add(implantCrownMesh);

  // Vertical optical alignment guide axis + datum interface rings (visible when exploded)
  const implantAxisGroup = new THREE.Group();
  implantGroup.add(implantAxisGroup);

  const axisLineMat = trackMat(new THREE.LineDashedMaterial({
    color: 0x0e6b63,
    dashSize: 0.08,
    gapSize: 0.06,
    transparent: true,
    opacity: 0.55
  }));
  const axisGeo = trackGeo(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -1.78, 0),
    new THREE.Vector3(0, 1.78, 0)
  ]));
  const axisLine = new THREE.Line(axisGeo, axisLineMat);
  axisLine.computeLineDistances();
  implantAxisGroup.add(axisLine);

  const datumRingMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xb6924c,
    transparent: true,
    opacity: 0.45,
    depthWrite: false
  }));
  const datumRingUpper = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.56, 0.007, 8, 64)),
    datumRingMat
  );
  datumRingUpper.rotation.x = Math.PI * 0.5;
  datumRingUpper.position.y = 0.56;
  implantAxisGroup.add(datumRingUpper);

  const datumRingLower = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.52, 0.007, 8, 64)),
    datumRingMat
  );
  datumRingLower.rotation.x = Math.PI * 0.5;
  datumRingLower.position.y = -0.24;
  implantAxisGroup.add(datumRingLower);

  // ==================== 3. 0.3 MM E.MAX CERAMIC VENEER + ANTERIOR INCISOR ====================
  const veneerGroup = new THREE.Group();
  veneerGroup.visible = false;
  specimenPivot.add(veneerGroup);

  const incisorBaseGroup = new THREE.Group();
  veneerGroup.add(incisorBaseGroup);

  const incisorCrownMesh = new THREE.Mesh(
    trackGeo(buildIncisorCrownGeometry()),
    incisorBaseMat
  );
  incisorCrownMesh.renderOrder = 2;
  incisorBaseGroup.add(incisorCrownMesh);

  const incisorRootCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.02, 0.02),
    new THREE.Vector3(-0.02, -0.58, -0.04),
    new THREE.Vector3(-0.06, -1.12, -0.08),
    new THREE.Vector3(-0.14, -1.52, -0.10)
  ]);
  const incisorRootMesh = new THREE.Mesh(
    trackGeo(buildTaperedRootGeometry(incisorRootCurve, {
      lengthSegs: 32,
      radialSegs: 28,
      rxBase: 0.34,
      rzBase: 0.32,
      taperPower: 1.15,
      minRatio: 0.22,
      fluteAmp: 0.04
    })),
    rootsMat
  );
  incisorRootMesh.renderOrder = 2;
  incisorBaseGroup.add(incisorRootMesh);

  // Internal incisor pulp canal (revealed on X-ray in veneer mode!)
  const incisorInternalGroup = new THREE.Group();
  incisorInternalGroup.visible = false;
  incisorBaseGroup.add(incisorInternalGroup);

  const incisorDentinMesh = new THREE.Mesh(
    trackGeo(buildIncisorCrownGeometry({ uSegs: 36, vSegs: 24, scale: 0.72 })),
    dentinMat
  );
  incisorDentinMesh.position.y = 0.04;
  incisorInternalGroup.add(incisorDentinMesh);

  const incisorCanalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.62, 0.02),
    new THREE.Vector3(0.0, 0.04, 0.01),
    new THREE.Vector3(-0.02, -0.60, -0.04),
    new THREE.Vector3(-0.12, -1.42, -0.09)
  ]);
  const incisorCanalMesh = new THREE.Mesh(
    trackGeo(buildTaperedRootGeometry(incisorCanalCurve, {
      lengthSegs: 26,
      radialSegs: 12,
      rxBase: 0.075,
      rzBase: 0.068,
      taperPower: 0.9,
      minRatio: 0.22,
      fluteAmp: 0
    })),
    pulpMat
  );
  incisorInternalGroup.add(incisorCanalMesh);

  // Separate 0.3 mm Curved E.max Ceramic Veneer Lamina + Zeiss Optical Seating Guides
  const veneerShellGroup = new THREE.Group();
  veneerGroup.add(veneerShellGroup);

  const veneerShellMesh = new THREE.Mesh(
    trackGeo(buildEmaxVeneerShellGeometry()),
    veneerShellMat
  );
  veneerShellMesh.renderOrder = 4;
  veneerShellGroup.add(veneerShellMesh);

  // Subtle optical shimmer frame along the veneer trajectory
  const veneerGuidesMat = trackMat(new THREE.LineDashedMaterial({
    color: 0x0e6b63,
    dashSize: 0.045,
    gapSize: 0.045,
    transparent: true,
    opacity: 0.52
  }));
  const veneerGuideLines = [];
  const guideAnchors = [
    [-0.50, 0.98, 0.34],
    [0.50, 0.98, 0.34],
    [-0.42, 0.14, 0.30],
    [0.42, 0.14, 0.30]
  ];
  for (const [gx, gy, gz] of guideAnchors) {
    const gGeo = trackGeo(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(gx, gy, gz),
      new THREE.Vector3(gx, gy, gz + 0.44)
    ]));
    const line = new THREE.Line(gGeo, veneerGuidesMat);
    line.computeLineDistances();
    veneerGroup.add(line);
    veneerGuideLines.push(line);
  }

  // ==================== HARMONIC SPRINGS & TRANSITION STATE ====================
  const springs = {
    camDist:  new Spring(CAMERA_PRESETS.enamel.dist, 110, 18),
    camPitch: new Spring(CAMERA_PRESETS.enamel.pitch, 105, 18),
    camYaw:   new Spring(CAMERA_PRESETS.enamel.yaw, 95, 17),
    camY:     new Spring(CAMERA_PRESETS.enamel.targetY, 110, 19),

    xray:     new Spring(0, 120, 20),
    micro:    new Spring(0, 115, 19),
    airflow:  new Spring(0, 110, 19),

    // Assembly presence scales (clean spring morph between Molar, Implant, Veneer)
    molarPresence:   new Spring(1, 130, 20),
    implantPresence: new Spring(0, 130, 20),
    veneerPresence:  new Spring(0, 130, 20),

    // Implant 3-tier vertical harmonic springs (exploded vs flush locked)
    implantExplode: new Spring(1, 115, 17),
    // Veneer labial seating clearance
    veneerGap:      new Spring(0.42, 110, 17),
    // Zone focus pulse
    zonePulse:      new Spring(0, 140, 18)
  };

  // Current smooth porcelain VITA color targets
  const targetVitaColor = new THREE.Color(initialShade.color);
  const targetVitaEmissive = new THREE.Color(initialShade.emissive);
  const currentVitaColor = new THREE.Color(initialShade.color);
  const currentVitaEmissive = new THREE.Color(initialShade.emissive);
  let targetVitaRoughness = initialShade.roughness;
  let targetVitaClearcoat = initialShade.clearcoat;
  let currentVitaRoughness = initialShade.roughness;
  let currentVitaClearcoat = initialShade.clearcoat;

  const xrayGlassColor = new THREE.Color(0xc2ece6);
  const xrayGlassEmissive = new THREE.Color(0x0b4a45);
  const workingColor = new THREE.Color();
  const workingEmissive = new THREE.Color();

  // Trios 3D Laser Scan state
  let laserElapsed = 99;
  const LASER_DURATION = 0.85;
  function triggerLaserScan() {
    if (prefersReducedMotion) {
      laserGroup.visible = false;
      return;
    }
    laserElapsed = 0;
    laserGroup.visible = true;
  }

  // ==================== POINTER & TOUCH DRAG-TO-ORBIT ====================
  let isDragging = false;
  let dragPointerId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let touchDirectionLocked = null; // null | 'orbit' | 'scroll'
  let userYawOffset = 0;
  let userPitchOffset = 0;
  let userYawVelocity = 0;
  let idleTime = 0;

  canvas.style.touchAction = 'pan-y';
  canvas.style.cursor = 'grab';

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    isDragging = true;
    dragPointerId = e.pointerId;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    touchDirectionLocked = e.pointerType === 'mouse' ? 'orbit' : null;
    userYawVelocity = 0;
    if (e.pointerType === 'mouse') {
      canvas.style.cursor = 'grabbing';
      try { canvas.setPointerCapture(e.pointerId); } catch (_err) {}
    }
  }

  function onPointerMove(e) {
    if (!isDragging || e.pointerId !== dragPointerId) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    if (touchDirectionLocked === null) {
      const totalDx = Math.abs(e.clientX - dragStartX);
      const totalDy = Math.abs(e.clientY - dragStartY);
      if (totalDx + totalDy < 6) return;
      if (totalDy > totalDx * 1.25) {
        // Let vertical page scrolling work naturally on touch devices
        touchDirectionLocked = 'scroll';
        isDragging = false;
        dragPointerId = null;
        return;
      }
      touchDirectionLocked = 'orbit';
      try { canvas.setPointerCapture(e.pointerId); } catch (_err) {}
    }

    if (touchDirectionLocked !== 'orbit') return;
    const sensitivity = e.pointerType === 'touch' ? 0.0095 : 0.0072;
    userYawOffset += dx * sensitivity;
    userYawVelocity = dx * sensitivity * 24;
    userPitchOffset = Math.max(-0.55, Math.min(0.62, userPitchOffset + dy * sensitivity * 0.72));
  }

  function onPointerUp(e) {
    if (dragPointerId !== null && e.pointerId === dragPointerId) {
      isDragging = false;
      touchDirectionLocked = null;
      canvas.style.cursor = 'grab';
      try { canvas.releasePointerCapture(e.pointerId); } catch (_err) {}
      dragPointerId = null;
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  // ==================== COLLISION-FREE TETHERED 3D CALLOUT PILLS ====================
  const SVG_NS = 'http://www.w3.org/2000/svg';
  let tetherSvg = null;
  let activeCallouts = [];

  if (labelsContainer) {
    labelsContainer.innerHTML = '';
    tetherSvg = document.createElementNS(SVG_NS, 'svg');
    tetherSvg.setAttribute('class', 'dental-tethers');
    tetherSvg.setAttribute('aria-hidden', 'true');
    tetherSvg.style.position = 'absolute';
    tetherSvg.style.inset = '0';
    tetherSvg.style.width = '100%';
    tetherSvg.style.height = '100%';
    tetherSvg.style.pointerEvents = 'none';
    tetherSvg.style.overflow = 'visible';
    labelsContainer.appendChild(tetherSvg);
  }

  function buildCalloutsForMode(mode) {
    if (!labelsContainer || !tetherSvg) {
      activeCallouts = [];
      state.activeLabelsCount = 0;
      return;
    }

    for (const c of activeCallouts) {
      if (c.button && c.button.parentNode) c.button.parentNode.removeChild(c.button);
      if (c.line && c.line.parentNode) c.line.parentNode.removeChild(c.line);
      if (c.dot && c.dot.parentNode) c.dot.parentNode.removeChild(c.dot);
      if (c.ring && c.ring.parentNode) c.ring.parentNode.removeChild(c.ring);
    }
    activeCallouts = [];

    const defs = MODE_CALLOUTS[mode] || [];
    for (const def of defs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dental-callout';
      btn.dataset.partId = def.id;
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', `${def.title} — ${def.metric}`);
      btn.style.position = 'absolute';
      btn.style.left = '0px';
      btn.style.top = '0px';
      btn.innerHTML =
        `<span class="dental-callout-dot" aria-hidden="true"></span>` +
        `<span class="dental-callout-title">${def.pillLabel || def.title}</span>`;

      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        state.selectedPartId = def.id;
        for (const item of activeCallouts) {
          const active = item.def.id === def.id;
          item.button.classList.toggle('is-active', active);
          item.button.setAttribute('aria-pressed', active ? 'true' : 'false');
        }
        highlightToothZone(def.zone || 'all');
        // Tactile response when clicking veneer shell callout
        if (state.mode === 'veneer' && def.id === 'veneer-shell') {
          springs.veneerGap.set(springs.veneerGap.target > 0.2 ? 0.04 : 0.42);
        }
        if (typeof onPartSelect === 'function') {
          onPartSelect({
            id: def.id,
            title: def.title,
            metric: def.metric,
            desc: def.desc
          });
        }
      });

      labelsContainer.appendChild(btn);

      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('class', 'dental-tether-line');
      line.setAttribute('stroke', 'rgba(14, 107, 99, 0.44)');
      line.setAttribute('stroke-width', '1.25');
      line.setAttribute('stroke-linecap', 'round');
      tetherSvg.appendChild(line);

      const ring = document.createElementNS(SVG_NS, 'circle');
      ring.setAttribute('class', 'dental-tether-ring');
      ring.setAttribute('r', '5.5');
      ring.setAttribute('fill', 'rgba(14, 107, 99, 0.14)');
      ring.setAttribute('stroke', 'rgba(14, 107, 99, 0.48)');
      ring.setAttribute('stroke-width', '1');
      tetherSvg.appendChild(ring);

      const dot = document.createElementNS(SVG_NS, 'circle');
      dot.setAttribute('class', 'dental-tether-dot');
      dot.setAttribute('r', '2.75');
      dot.setAttribute('fill', '#0E6B63');
      dot.setAttribute('stroke', '#FFFFFF');
      dot.setAttribute('stroke-width', '1.15');
      tetherSvg.appendChild(dot);

      activeCallouts.push({
        def,
        button: btn,
        line,
        ring,
        dot,
        halfW: 0,
        halfH: 0
      });
    }

    state.activeLabelsCount = activeCallouts.length;
  }

  function invalidateCalloutMetrics() {
    for (const c of activeCallouts) {
      c.halfW = 0;
      c.halfH = 0;
    }
  }

  const anchorWorldVec = new THREE.Vector3();
  const anchorProjVec = new THREE.Vector3();

  function resolveAnchorObject(def) {
    if (state.mode === 'implant') {
      if (def.anchorRef === 'crown') return implantCrownGroup;
      if (def.anchorRef === 'abutment') return implantAbutmentGroup;
      if (def.anchorRef === 'screw') return implantScrewGroup;
      return implantGroup;
    }
    if (state.mode === 'veneer') {
      if (def.anchorRef === 'veneerShell') return veneerShellGroup;
      return incisorBaseGroup;
    }
    return molarGroup;
  }

  function updateCalloutOverlay() {
    if (!labelsContainer || !tetherSvg || activeCallouts.length === 0) {
      state.activeLabelsCount = 0;
      return;
    }

    const w = labelsContainer.clientWidth || canvas.clientWidth || 360;
    const h = labelsContainer.clientHeight || canvas.clientHeight || 360;
    if (w < 60 || h < 60) return;

    const isCompact = w < 460;
    const edgePadX = isCompact ? 10 : 16;
    const topSafe = isCompact ? 22 : 26;
    const bottomSafe = isCompact ? 22 : 26;
    const gapX = isCompact ? 10 : 14;
    const gapY = isCompact ? 12 : 12;

    // Sync SVG tether stroke/dot colors cleanly between light Porcelain and dark CBCT X-ray backdrops
    const tetherStroke = state.xray ? 'rgba(126, 224, 211, 0.58)' : 'rgba(14, 107, 99, 0.44)';
    const ringFill = state.xray ? 'rgba(126, 224, 211, 0.22)' : 'rgba(14, 107, 99, 0.14)';
    const ringStroke = state.xray ? 'rgba(126, 224, 211, 0.72)' : 'rgba(14, 107, 99, 0.48)';
    const dotFill = state.xray ? '#7EE0D3' : '#0E6B63';
    const dotStroke = state.xray ? '#0D1E1D' : '#FFFFFF';

    const placed = [];
    for (const c of activeCallouts) {
      const host = resolveAnchorObject(c.def);
      if (!host.visible) {
        c.button.classList.remove('is-visible');
        c.button.style.pointerEvents = 'none';
        c.line.style.opacity = '0';
        c.ring.style.opacity = '0';
        c.dot.style.opacity = '0';
        continue;
      }

      anchorWorldVec.set(c.def.localAnchor[0], c.def.localAnchor[1], c.def.localAnchor[2]);
      host.localToWorld(anchorWorldVec);
      anchorProjVec.copy(anchorWorldVec).project(camera);

      if (anchorProjVec.z > 1 || anchorProjVec.z < -1) {
        c.button.classList.remove('is-visible');
        c.button.style.pointerEvents = 'none';
        c.line.style.opacity = '0';
        c.ring.style.opacity = '0';
        c.dot.style.opacity = '0';
        continue;
      }

      if (!c.halfW || !c.halfH) {
        const bw = c.button.offsetWidth || (isCompact ? 124 : 156);
        const bh = c.button.offsetHeight || 32;
        c.halfW = Math.min(w * 0.44, bw * 0.5);
        c.halfH = Math.max(15, bh * 0.5);
      }

      const ax = (anchorProjVec.x * 0.5 + 0.5) * w;
      const ay = (-anchorProjVec.y * 0.5 + 0.5) * h;

      // Project callout cleanly outward toward safe peripheral bands around the specimen
      const offsetX = c.def.bias[0] * (isCompact ? Math.min(92, w * 0.25) : Math.min(168, w * 0.28));
      const offsetY = c.def.bias[1] * (isCompact ? Math.min(54, h * 0.14) : Math.min(72, h * 0.16));

      const minX = edgePadX + c.halfW;
      const maxX = Math.max(minX, w - edgePadX - c.halfW);
      const minY = topSafe + c.halfH;
      const maxY = Math.max(minY, h - bottomSafe - c.halfH);

      const sx = Math.max(minX, Math.min(maxX, ax + offsetX));
      const sy = Math.max(minY, Math.min(maxY, ay + offsetY));

      placed.push({
        c,
        ax,
        ay,
        sx,
        sy,
        halfW: c.halfW,
        halfH: c.halfH,
        minX,
        maxX,
        minY,
        maxY
      });
    }

    // Explicit 2D AABB collision repulsion & vertical separation so 0 pills ever overlap or clip
    if (placed.length > 1) {
      for (let iter = 0; iter < 6; iter++) {
        for (let i = 0; i < placed.length; i++) {
          for (let j = i + 1; j < placed.length; j++) {
            const a = placed[i];
            const b = placed[j];
            const dx = b.sx - a.sx;
            const dy = b.sy - a.sy;
            const minDistX = a.halfW + b.halfW + gapX;
            const minDistY = a.halfH + b.halfH + gapY;
            const penX = minDistX - Math.abs(dx);
            const penY = minDistY - Math.abs(dy);

            if (penX > 0 && penY > 0) {
              if (penY <= penX * 1.35) {
                const dirY = dy >= 0 ? 1 : -1;
                const shift = penY * 0.54;
                a.sy = Math.max(a.minY, Math.min(a.maxY, a.sy - dirY * shift));
                b.sy = Math.max(b.minY, Math.min(b.maxY, b.sy + dirY * shift));
              } else {
                const dirX = dx >= 0 ? 1 : -1;
                const shift = penX * 0.54;
                a.sx = Math.max(a.minX, Math.min(a.maxX, a.sx - dirX * shift));
                b.sx = Math.max(b.minX, Math.min(b.maxX, b.sx + dirX * shift));
              }
            }
          }
        }
      }

      // Final deterministic top-to-bottom sweep guarantee for narrow 375px viewports
      placed.sort((a, b) => a.sy - b.sy);
      for (let i = 1; i < placed.length; i++) {
        const prev = placed[i - 1];
        const curr = placed[i];
        const overlapX = Math.abs(curr.sx - prev.sx) < (curr.halfW + prev.halfW + gapX);
        const minStepY = prev.halfH + curr.halfH + gapY;
        if (overlapX && (curr.sy - prev.sy) < minStepY) {
          curr.sy = prev.sy + minStepY;
        }
      }
      // Pull back upward if last item pushed past bottom safe margin
      const last = placed[placed.length - 1];
      if (last.sy > last.maxY) {
        const excess = last.sy - last.maxY;
        last.sy = last.maxY;
        for (let i = placed.length - 2; i >= 0; i--) {
          const next = placed[i + 1];
          const curr = placed[i];
          const overlapX = Math.abs(next.sx - curr.sx) < (next.halfW + curr.halfW + gapX);
          const minStepY = next.halfH + curr.halfH + gapY;
          if (overlapX && (next.sy - curr.sy) < minStepY) {
            curr.sy = Math.max(curr.minY, next.sy - minStepY);
          } else {
            curr.sy = Math.max(curr.minY, curr.sy - excess * 0.25);
          }
        }
      }
    }

    let visibleCount = 0;
    for (const p of placed) {
      const { c, ax, ay, sx, sy, halfW, halfH } = p;
      c.button.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -50%)`;
      c.button.classList.add('is-visible');
      c.button.style.pointerEvents = 'auto';
      visibleCount++;

      // Terminate tether line cleanly at the pill border edge closest to the 3D anchor
      const vx = ax - sx;
      const vy = ay - sy;
      const clampedX = sx + Math.max(-halfW, Math.min(halfW, vx));
      const clampedY = sy + Math.max(-halfH, Math.min(halfH, vy));
      const dist = Math.hypot(ax - clampedX, ay - clampedY);

      if (dist > 6) {
        c.line.setAttribute('stroke', tetherStroke);
        c.line.setAttribute('x1', ax.toFixed(1));
        c.line.setAttribute('y1', ay.toFixed(1));
        c.line.setAttribute('x2', clampedX.toFixed(1));
        c.line.setAttribute('y2', clampedY.toFixed(1));
        c.line.style.opacity = '1';
      } else {
        c.line.style.opacity = '0';
      }

      const clampedAx = Math.max(8, Math.min(w - 8, ax));
      const clampedAy = Math.max(topSafe - 10, Math.min(h - 10, ay));
      c.ring.setAttribute('fill', ringFill);
      c.ring.setAttribute('stroke', ringStroke);
      c.ring.setAttribute('cx', clampedAx.toFixed(1));
      c.ring.setAttribute('cy', clampedAy.toFixed(1));
      c.ring.style.opacity = '1';
      c.dot.setAttribute('fill', dotFill);
      c.dot.setAttribute('stroke', dotStroke);
      c.dot.setAttribute('cx', clampedAx.toFixed(1));
      c.dot.setAttribute('cy', clampedAy.toFixed(1));
      c.dot.style.opacity = '1';
    }
    state.activeLabelsCount = visibleCount;
  }

  // ==================== CONTROLLER METHODS ====================

  function applyCameraPresetForCurrentMode() {
    const preset = CAMERA_PRESETS[state.mode] || CAMERA_PRESETS.enamel;
    const aspect = camera.aspect || 1;
    // Adaptive pull-back on both narrow mobile (<1.05) and wide short desktop (>1.48, e.g. 618x392)
    const mobileDistBoost = aspect < 0.88 ? 0.65 : (aspect < 1.05 ? 0.28 : 0);
    const wideDistBoost = aspect > 1.48 ? 0.22 : 0;
    springs.camDist.set(preset.dist + mobileDistBoost + wideDistBoost);
    springs.camPitch.set(preset.pitch);
    springs.camYaw.set(preset.yaw);
    springs.camY.set(preset.targetY);
  }

  function setMode(mode) {
    if (!VALID_MODES.includes(mode)) return;
    const changed = state.mode !== mode;
    state.mode = mode;
    state.selectedPartId = null;

    const isMolar = mode === 'enamel' || mode === 'microscope' || mode === 'airflow';
    springs.molarPresence.set(isMolar ? 1 : 0);
    springs.implantPresence.set(mode === 'implant' ? 1 : 0);
    springs.veneerPresence.set(mode === 'veneer' ? 1 : 0);
    springs.micro.set(mode === 'microscope' ? 1 : 0);
    springs.airflow.set(mode === 'airflow' ? 1 : 0);

    if (mode === 'implant') {
      state.implantExploded = true;
      springs.implantExplode.set(1);
    }
    if (mode === 'veneer') {
      springs.veneerGap.set(0.42);
    }

    // Smoothly recenter user drag offset on mode change
    userYawOffset *= 0.25;
    userPitchOffset *= 0.25;
    applyCameraPresetForCurrentMode();
    buildCalloutsForMode(mode);

    if (changed) {
      triggerLaserScan();
    }
  }

  function setXray(enabled) {
    const next = Boolean(enabled);
    const turnedOn = next && !state.xray;
    state.xray = next;
    springs.xray.set(next ? 1 : 0);
    if (turnedOn) {
      triggerLaserScan();
    }
  }

  function setImplantExploded(exploded) {
    state.implantExploded = Boolean(exploded);
    springs.implantExplode.set(state.implantExploded ? 1 : 0);
    if (!state.implantExploded) {
      // Crisp micro-impulse simulating precision clinical hex-lock seating
      springs.implantExplode.impulse(-1.4);
    }
  }

  function setVitaShade(shadeCode) {
    const spec = VITA_SHADES[shadeCode];
    if (!spec) return;
    state.vitaShade = shadeCode;
    targetVitaColor.setHex(spec.color);
    targetVitaEmissive.setHex(spec.emissive);
    targetVitaRoughness = spec.roughness;
    targetVitaClearcoat = spec.clearcoat;
  }

  function highlightToothZone(zone) {
    const normalized = ['crown', 'roots', 'implant', 'veneer', 'all'].includes(zone) ? zone : 'all';
    state.highlightedZone = normalized;
    springs.zonePulse.set(normalized === 'all' ? 0 : 1);
    springs.zonePulse.impulse(normalized === 'all' ? 0 : 3.2);

    const preset = CAMERA_PRESETS[state.mode] || CAMERA_PRESETS.enamel;
    if (normalized === 'roots') {
      springs.camPitch.set(Math.max(-0.08, preset.pitch - 0.22));
      springs.camY.set(preset.targetY - 0.28);
    } else if (normalized === 'crown') {
      springs.camPitch.set(preset.pitch + 0.22);
      springs.camY.set(preset.targetY + 0.22);
    } else if (normalized === 'veneer' && state.mode === 'veneer') {
      springs.camYaw.set(0.72);
      springs.camY.set(0.10);
    } else {
      applyCameraPresetForCurrentMode();
    }
  }

  function setMaterialTransparency(mat, wantTransparent, wantDepthWrite = !wantTransparent) {
    if (mat.transparent !== wantTransparent || mat.depthWrite !== wantDepthWrite) {
      mat.transparent = wantTransparent;
      mat.depthWrite = wantDepthWrite;
      mat.needsUpdate = true;
    }
  }

  // ==================== RESIZE & RESPONSIVE FRAMING ====================
  function resize() {
    if (disposed) return;
    const parent = canvas.parentElement;
    const w = Math.max(1, Math.floor(canvas.clientWidth || (parent ? parent.clientWidth : 480)));
    const h = Math.max(1, Math.floor(canvas.clientHeight || (parent ? parent.clientHeight : 420)));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    applyCameraPresetForCurrentMode();
    invalidateCalloutMetrics();
  }

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
    resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(canvas.parentElement);
  }
  window.addEventListener('resize', resize);

  // ==================== ANIMATION LOOP (SAFE DT + HIDDEN PAUSE) ====================
  let rafId = null;
  let lastTime = 0;
  let disposed = false;

  function stepFrame(dt) {
    idleTime += prefersReducedMotion ? 0 : dt;

    // Smooth VITA ceramic shade lerping
    const colorLerp = 1 - Math.pow(0.0012, dt);
    currentVitaColor.lerp(targetVitaColor, colorLerp);
    currentVitaEmissive.lerp(targetVitaEmissive, colorLerp);
    currentVitaRoughness += (targetVitaRoughness - currentVitaRoughness) * colorLerp;
    currentVitaClearcoat += (targetVitaClearcoat - currentVitaClearcoat) * colorLerp;

    // Update harmonic springs
    const camDist = springs.camDist.update(dt);
    const camPitchBase = springs.camPitch.update(dt);
    const camYawBase = springs.camYaw.update(dt);
    const camY = springs.camY.update(dt);

    const xrayAmt = Math.max(0, Math.min(1, springs.xray.update(dt)));
    const microAmt = Math.max(0, Math.min(1, springs.micro.update(dt)));
    const airflowAmt = Math.max(0, Math.min(1, springs.airflow.update(dt)));

    const molarScale = Math.max(0, springs.molarPresence.update(dt));
    const implantScale = Math.max(0, springs.implantPresence.update(dt));
    const veneerScale = Math.max(0, springs.veneerPresence.update(dt));
    const explodeAmt = Math.max(-0.05, Math.min(1.04, springs.implantExplode.update(dt)));
    const veneerGap = Math.max(0.02, springs.veneerGap.update(dt));
    const zonePulse = Math.max(0, springs.zonePulse.update(dt));

    // Gentle inertial orbit decay & soft pitch return
    if (!isDragging) {
      if (Math.abs(userYawVelocity) > 0.001) {
        userYawOffset += userYawVelocity * dt;
        userYawVelocity *= Math.pow(0.025, dt);
      } else {
        userYawVelocity = 0;
      }
      userPitchOffset *= Math.pow(0.28, dt);
    }

    const idleFloatY = prefersReducedMotion ? 0 : Math.sin(idleTime * 1.15) * 0.032;
    const idleYawSway = prefersReducedMotion ? 0 : Math.sin(idleTime * 0.42) * 0.10;

    // Camera spherical positioning
    const finalPitch = Math.max(-0.35, Math.min(1.22, camPitchBase + userPitchOffset));
    const finalYaw = camYawBase + userYawOffset + idleYawSway;
    const horiz = Math.cos(finalPitch) * camDist;
    camera.position.set(
      Math.sin(finalYaw) * horiz,
      camY + Math.sin(finalPitch) * camDist,
      Math.cos(finalYaw) * horiz
    );
    camera.lookAt(0, camY, 0);

    specimenPivot.position.y = idleFloatY;

    // Zeiss calibration ring subtle optical rotation
    if (!prefersReducedMotion) {
      calibrationRingGroup.rotation.y += dt * 0.14;
    }

    // Trios 3D Laser Scan Wave animation
    if (laserElapsed < LASER_DURATION && !prefersReducedMotion) {
      laserElapsed += dt;
      const p = Math.min(1, laserElapsed / LASER_DURATION);
      const env = Math.sin(p * Math.PI);
      laserGroup.visible = true;
      laserGroup.position.y = THREE.MathUtils.lerp(-1.62, 1.52, smoothstep(0, 1, p));
      laserRingMat.opacity = env * 0.58;
      laserDiscMat.opacity = env * 0.11;
    } else if (laserGroup.visible) {
      laserGroup.visible = false;
      laserRingMat.opacity = 0;
      laserDiscMat.opacity = 0;
    }

    // CBCT X-ray glass OR Microscope coaxial optical transillumination (keeps depthWrite=true in microscope
    // mode so concave occlusal enamel renders strictly front-to-back with zero inverted-cone artifacts)
    const microTrans = microAmt * (1 - xrayAmt);
    const wantEnamelTrans = xrayAmt > 0.03 || microTrans > 0.05;
    const enamelDepthWrite = xrayAmt <= 0.03;

    // Ground contact shadow fades seamlessly on dark CBCT X-ray backdrop & ring brightens subtly
    stageShadowMat.opacity = Math.max(0, (1 - xrayAmt) * 0.88);
    ringMat.color.setHex(xrayAmt > 0.35 ? 0x67d8ca : 0x0e6b63);
    ringMat.opacity = THREE.MathUtils.lerp(0.26, 0.42, xrayAmt);

    // Enamel porcelain optical shading + CBCT X-ray glass / Microscope transillumination
    const polishBoost = airflowAmt * 0.08;
    const zoneGlow = zonePulse * (state.highlightedZone === 'crown' ? 0.14 : 0);

    workingColor.copy(currentVitaColor).lerp(xrayGlassColor, xrayAmt * 0.78 + microTrans * 0.14);
    workingEmissive.copy(currentVitaEmissive).lerp(xrayGlassEmissive, xrayAmt * 0.92 + microTrans * 0.12);
    enamelMat.color.copy(workingColor);
    enamelMat.emissive.copy(workingEmissive);
    enamelMat.emissiveIntensity = 0.42 + xrayAmt * 1.15 + microTrans * 0.06 + zoneGlow;
    enamelMat.sheen = THREE.MathUtils.lerp(0.18, 0.62, Math.max(xrayAmt, microTrans * 0.45));
    enamelMat.roughness = Math.max(0.08, currentVitaRoughness - polishBoost);
    enamelMat.clearcoat = Math.min(1.0, currentVitaClearcoat + polishBoost);
    setMaterialTransparency(enamelMat, wantEnamelTrans, enamelDepthWrite);
    if (xrayAmt > 0.03) {
      enamelMat.opacity = THREE.MathUtils.lerp(1.0, 0.25, xrayAmt);
    } else if (microTrans > 0.05) {
      enamelMat.opacity = THREE.MathUtils.lerp(1.0, 0.56, microTrans);
    } else {
      enamelMat.opacity = 1.0;
    }

    // Roots cementum X-ray / Microscope transillumination (reveals upper canal orifices under Zeiss reticle)
    const rootsWantTrans = xrayAmt > 0.03 || microTrans > 0.05;
    const rootsDepthWrite = xrayAmt <= 0.03;
    rootsMat.color.setHex(0xffffff).lerp(xrayGlassColor, xrayAmt * 0.72 + microTrans * 0.10);
    rootsMat.emissive.setHex(0x040707).lerp(xrayGlassEmissive, xrayAmt * 0.9 + (state.highlightedZone === 'roots' ? zonePulse * 0.35 : 0));
    rootsMat.emissiveIntensity = 0.25 + xrayAmt * 1.05 + (state.highlightedZone === 'roots' ? zonePulse * 0.4 : 0);
    setMaterialTransparency(rootsMat, rootsWantTrans, rootsDepthWrite);
    if (xrayAmt > 0.03) {
      rootsMat.opacity = THREE.MathUtils.lerp(1.0, 0.23, xrayAmt);
    } else if (microTrans > 0.05) {
      rootsMat.opacity = THREE.MathUtils.lerp(1.0, 0.52, microTrans);
    } else {
      rootsMat.opacity = 1.0;
    }

    // Internal Dentin & Pulp Chamber/Canals reveal (both CBCT X-ray AND Microscope coaxial transillumination)
    const molarAnatomyVis = Math.max(xrayAmt, microAmt * 0.88);
    internalAnatomyGroup.visible = molarAnatomyVis > 0.04 && molarScale > 0.04;
    incisorInternalGroup.visible = xrayAmt > 0.04 && veneerScale > 0.04;
    if (internalAnatomyGroup.visible || incisorInternalGroup.visible) {
      dentinMat.opacity = Math.max(xrayAmt * 0.46, microTrans * 0.30);
      dentinMat.emissiveIntensity = 0.22 + xrayAmt * 0.35;
      pulpMat.opacity = Math.min(0.96, Math.max(xrayAmt * 0.98, microTrans * 0.86));
      pulpMat.emissiveIntensity = 0.65 + xrayAmt * 0.45 + microTrans * 0.22 + (prefersReducedMotion ? 0 : Math.sin(idleTime * 2.4) * 0.14);
    }

    // Zirconia implant crown shading + X-ray reveal of gold hex abutment inside
    zirconiaCrownMat.color.copy(currentVitaColor).lerp(xrayGlassColor, xrayAmt * 0.72);
    zirconiaCrownMat.emissive.copy(currentVitaEmissive).lerp(xrayGlassEmissive, xrayAmt * 0.85);
    zirconiaCrownMat.emissiveIntensity = 0.42 + xrayAmt * 0.65;
    zirconiaCrownMat.roughness = currentVitaRoughness;
    zirconiaCrownMat.clearcoat = Math.min(1.0, currentVitaClearcoat + 0.02);
    setMaterialTransparency(zirconiaCrownMat, xrayAmt > 0.03);
    zirconiaCrownMat.opacity = xrayAmt > 0.03 ? THREE.MathUtils.lerp(1.0, 0.24, xrayAmt) : 1.0;

    // Veneer E.max ceramic shell + natural underlying prepared incisor
    veneerShellMat.color.copy(currentVitaColor).lerp(xrayGlassColor, xrayAmt * 0.65);
    veneerShellMat.emissive.copy(currentVitaEmissive).lerp(xrayGlassEmissive, xrayAmt * 0.78);
    veneerShellMat.emissiveIntensity = 0.46 + xrayAmt * 0.55 + (state.highlightedZone === 'veneer' ? zonePulse * 0.25 : 0);
    veneerShellMat.roughness = Math.max(0.08, currentVitaRoughness - 0.02);
    setMaterialTransparency(veneerShellMat, xrayAmt > 0.03);
    veneerShellMat.opacity = xrayAmt > 0.03 ? THREE.MathUtils.lerp(1.0, 0.28, xrayAmt) : 1.0;

    incisorBaseMat.color.setHex(0xe5dbc6).lerp(xrayGlassColor, xrayAmt * 0.65);
    setMaterialTransparency(incisorBaseMat, xrayAmt > 0.03);
    incisorBaseMat.opacity = xrayAmt > 0.03 ? THREE.MathUtils.lerp(1.0, 0.22, xrayAmt) : 1.0;

    // 1. Molar visibility & Microscope/AirFlow overlays
    molarGroup.visible = molarScale > 0.02;
    if (molarGroup.visible) {
      molarGroup.scale.setScalar(Math.max(0.001, molarScale));
      molarGroup.position.y = (1 - molarScale) * -0.45;
    }

    microscopeReticleGroup.visible = microAmt > 0.03 && molarGroup.visible;
    if (microscopeReticleGroup.visible) {
      reticleTealMat.opacity = microAmt * 0.92;
      reticleAccentMat.opacity = microAmt * 0.95;
      fissureGlowMat.opacity = microAmt * (0.72 + (prefersReducedMotion ? 0 : Math.sin(idleTime * 2.6) * 0.16));
      if (!prefersReducedMotion) {
        retInnerArcA.rotation.z += dt * 0.55;
        retInnerArcB.rotation.z += dt * 0.55;
      }
      focusPointLight.intensity = microAmt * 0.48;
    } else {
      focusPointLight.intensity = xrayAmt * 0.65;
    }

    airflowGroup.visible = airflowAmt > 0.03 && molarGroup.visible;
    if (airflowGroup.visible) {
      mistMat.opacity = airflowAmt * 0.82;
      cervicalPolishMat.opacity = airflowAmt * (0.42 + (prefersReducedMotion ? 0 : Math.sin(idleTime * 3.0) * 0.14));
      cervicalPolishRing.position.y = 0.04 + (prefersReducedMotion ? 0 : Math.sin(idleTime * 1.8) * 0.16);
      const scaleRing = 0.98 + (prefersReducedMotion ? 0 : Math.cos(idleTime * 1.8) * 0.04);
      cervicalPolishRing.scale.setScalar(scaleRing);

      if (!prefersReducedMotion) {
        const posAttr = mistGeo.getAttribute('position');
        const arr = posAttr.array;
        for (let i = 0; i < MIST_COUNT; i++) {
          const m = mistMeta[i];
          const ang = m.angle + idleTime * m.speed;
          const swirlR = m.radius + Math.sin(idleTime * 2.1 + m.phase) * 0.09;
          const swirlY = m.yOff + Math.sin(idleTime * 1.6 + m.phase * 1.3) * 0.12;
          arr[i * 3]     = Math.cos(ang) * swirlR;
          arr[i * 3 + 1] = swirlY;
          arr[i * 3 + 2] = Math.sin(ang) * swirlR;
        }
        posAttr.needsUpdate = true;
      }
    }

    // 2. 3-Level Exploded Titanium Implant positioning (harmonic spring lock/explode)
    implantGroup.visible = implantScale > 0.02;
    if (implantGroup.visible) {
      implantGroup.scale.setScalar(Math.max(0.001, implantScale));
      const e = Math.max(0, explodeAmt);
      implantScrewGroup.position.y = THREE.MathUtils.lerp(-0.38, -0.72, e);
      implantAbutmentGroup.position.y = THREE.MathUtils.lerp(0.08, -0.02, e);
      implantCrownGroup.position.y = THREE.MathUtils.lerp(0.21, 0.64, e);

      const guideAlpha = smoothstep(0.08, 0.75, e);
      implantAxisGroup.visible = guideAlpha > 0.02;
      axisLineMat.opacity = guideAlpha * 0.55;
      datumRingMat.opacity = guideAlpha * 0.48;
      if (!prefersReducedMotion && e > 0.25) {
        datumRingUpper.rotation.z += dt * 0.3;
        datumRingLower.rotation.z -= dt * 0.25;
      }
    }

    // 3. 0.3 mm E.max Ceramic Veneer Lamina glide positioning
    veneerGroup.visible = veneerScale > 0.02;
    if (veneerGroup.visible) {
      veneerGroup.scale.setScalar(Math.max(0.001, veneerScale));
      const breathe = prefersReducedMotion ? 0 : Math.sin(idleTime * 1.45) * 0.032;
      const gap = Math.max(0.015, veneerGap + breathe * (veneerGap > 0.15 ? 1 : 0));
      veneerShellGroup.position.z = gap;
      const guideVis = smoothstep(0.06, 0.26, gap);
      veneerGuidesMat.opacity = guideVis * 0.46;
      for (const gl of veneerGuideLines) {
        gl.visible = guideVis > 0.02;
        gl.scale.z = Math.max(0.05, gap / 0.44);
      }
    }

    renderer.render(scene, camera);
    updateCalloutOverlay();
  }

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      lastTime = 0;
      return;
    }
    const dt = lastTime === 0 ? 0.016 : Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
    lastTime = now;
    stepFrame(dt);
  }

  function onVisibilityChange() {
    if (disposed) return;
    if (document.hidden) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTime = 0;
    } else if (rafId === null) {
      lastTime = 0;
      rafId = requestAnimationFrame(animate);
    }
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  // Initial setup & first synchronous render
  buildCalloutsForMode(state.mode);
  resize();
  stepFrame(0.016);
  rafId = requestAnimationFrame(animate);

  return {
    setMode,
    setXray,
    setImplantExploded,
    setVitaShade,
    highlightToothZone,
    resize,
    getState() {
      return {
        mode: state.mode,
        xray: state.xray,
        implantExploded: state.implantExploded,
        vitaShade: state.vitaShade,
        activeLabelsCount: state.activeLabelsCount,
        webglReady: state.webglReady
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', resize);
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);

      if (labelsContainer) {
        labelsContainer.innerHTML = '';
      }
      activeCallouts = [];
      state.activeLabelsCount = 0;

      for (const g of disposables.geometries) g.dispose();
      for (const m of disposables.materials) m.dispose();
      for (const t of disposables.textures) t.dispose();
      for (const rt of disposables.renderTargets) rt.dispose();
      renderer.dispose();
    }
  };
}
