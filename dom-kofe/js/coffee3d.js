import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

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
    envScene.background = new THREE.Color(0x352317);

    const panels = [
      { pos: [5, 7, 4], size: [10, 6], color: 0xfffaf2 },
      { pos: [-6, 5, 3], size: [9, 5], color: 0xffeccf },
      { pos: [0, 9, -4], size: [10, 6], color: 0xffffff },
      { pos: [7.5, 2.8, 2.2], size: [1.8, 7.5], color: 0xfffdf7 }, // crisp window-mullion specular reflection on ceramic & glass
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
    const rt = pmrem.fromScene(envScene, 0.036);
    scene.environment = rt.texture;
    pmrem.dispose();
  }
  buildNeutralWarmEnv();

  scene.add(new THREE.HemisphereLight(0xfffdf9, 0x5c3e2a, 1.05));

  const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.30);
  keyLight.position.set(4.5, 6.8, 5.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffdcb2, 1.18);
  rimLight.position.set(-5.2, 4.0, -4.4);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0xfff0dc, 1.06, 16);
  fillLight.position.set(-2.4, -1.0, 4.4);
  scene.add(fillLight);

  // Subtle drink-keyed studio lighting color-temperature moods (preserves true coffee & cocoa tones)
  const DRINK_LIGHT_MOODS = {
    hero:      { rim: new THREE.Color(0xffdfb6), fill: new THREE.Color(0xfff1de), rimI: 1.18, fillI: 1.06 },
    rosetta:   { rim: new THREE.Color(0xffe3bc), fill: new THREE.Color(0xfff3e2), rimI: 1.18, fillI: 1.08 },
    espresso:  { rim: new THREE.Color(0xffcf94), fill: new THREE.Color(0xffe4c2), rimI: 1.32, fillI: 0.98 },
    americano: { rim: new THREE.Color(0xffd7a4), fill: new THREE.Color(0xffebd0), rimI: 1.24, fillI: 1.02 },
    tulip:     { rim: new THREE.Color(0xffdcb0), fill: new THREE.Color(0xffefd8), rimI: 1.20, fillI: 1.06 },
    heart:     { rim: new THREE.Color(0xffe6c4), fill: new THREE.Color(0xfff6e8), rimI: 1.16, fillI: 1.12 },
    lavender:  { rim: new THREE.Color(0xf0dcff), fill: new THREE.Color(0xfff2fa), rimI: 1.18, fillI: 1.08 },
    cocoa:     { rim: new THREE.Color(0xffca86), fill: new THREE.Color(0xffe1bc), rimI: 1.26, fillI: 1.04 }
  };
  let targetLightMood = DRINK_LIGHT_MOODS.hero;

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
    envMapIntensity: 0.58
  });

  // Hand-thrown stoneware material with subtle baked vertex AO inside recesses & foot creases
  const porcelainAOMat = new THREE.MeshPhysicalMaterial({
    map: ceramicTex,
    bumpMap: ceramicBump,
    bumpScale: 0.0045,
    vertexColors: true,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.60
  });

  function applyStonewareAO(geo, aoFn) {
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const colors = new Float32Array(pos.count * 3);
    const cLight = new THREE.Color(0xffffff);
    const cWarmAO = new THREE.Color(0xdccbbc);
    const cTmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const r = Math.hypot(vx, vz);
      const ny = norm.getY(i);
      const shade = Math.max(0, Math.min(1, aoFn(r, vy, ny)));
      cTmp.copy(cLight).lerp(cWarmAO, shade);
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }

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
      // Slide 0 Specialty Golden-Copper Blend with Hand-Poured Barista Swan Art
      const grad = g.createRadialGradient(512, 512, 40, 512, 512, 512);
      grad.addColorStop(0, '#cf8f4e');
      grad.addColorStop(0.64, '#ab672e');
      grad.addColorStop(0.92, '#7d441a');
      grad.addColorStop(1, '#5e3111');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      // Warm crema contrast halo under swan body
      const halo = g.createRadialGradient(505, 545, 20, 505, 545, 260);
      halo.addColorStop(0, 'rgba(110, 56, 20, 0.42)');
      halo.addColorStop(1, 'rgba(110, 56, 20, 0)');
      g.fillStyle = halo;
      g.fillRect(0, 0, 1024, 1024);

      g.save();
      g.filter = 'blur(1.5px)';
      g.fillStyle = '#fff9f0';
      // Poured curved swan wing plumes (sweeping C-strokes, not jagged ellipses)
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const yBase = 485 + i * 32;
        const span = 188 - i * 21;
        const lift = 68 - i * 6;
        g.beginPath();
        g.moveTo(498, yBase + 16);
        g.bezierCurveTo(498 - span * 0.55, yBase + 22, 500 - span, yBase - lift * 0.45, 516 - span * 0.88, yBase - lift);
        g.bezierCurveTo(504 - span * 0.42, yBase - lift * 0.25, 498 - span * 0.2, yBase - 4, 504, yBase - 8);
        g.bezierCurveTo(516 + span * 0.24, yBase - 4, 524 + span * 0.45, yBase - lift * 0.22, 510 + span * 0.78, yBase - lift * 0.85);
        g.bezierCurveTo(526 + span * 0.90, yBase - lift * 0.30, 516 + span * 0.48, yBase + 22, 498, yBase + 16);
        g.globalAlpha = 0.96 - t * 0.08;
        g.fill();
      }
      g.globalAlpha = 1;
      // Graceful S-curved swan neck & tapered crown head
      g.strokeStyle = '#fff9f0';
      g.lineWidth = 26;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(502, 495);
      g.bezierCurveTo(448, 392, 566, 304, 508, 242);
      g.stroke();

      g.beginPath();
      g.moveTo(510, 230);
      g.bezierCurveTo(542, 224, 540, 256, 502, 264);
      g.bezierCurveTo(476, 268, 466, 252, 456, 254);
      g.bezierCurveTo(474, 236, 490, 232, 510, 230);
      g.fill();
      g.restore();
    } else if (style === 'espresso') {
      // Freshly pulled rich dark-roast espresso with subtle warm rim against white porcelain
      const grad = g.createRadialGradient(512, 512, 30, 512, 512, 512);
      grad.addColorStop(0, '#1b0b04');
      grad.addColorStop(0.62, '#281106');
      grad.addColorStop(0.88, '#3c1b0a');
      grad.addColorStop(0.97, '#4c240f');
      grad.addColorStop(1, '#2b1207');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);
    } else if (style === 'americano') {
      // Freshly brewed deep black Americano with warm amber-brown meniscus at porcelain edge
      const grad = g.createRadialGradient(512, 512, 30, 512, 512, 512);
      grad.addColorStop(0, '#1c0b04');
      grad.addColorStop(0.72, '#291207');
      grad.addColorStop(0.90, '#3d1c0b');
      grad.addColorStop(0.97, '#5c2d13');
      grad.addColorStop(1, '#381809');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);
    } else if (style === 'tulip') {
      // Flat White: 3 Cupped Poured Microfoam Tulip Petals on Rich Velvety Crema
      const grad = g.createRadialGradient(512, 512, 40, 512, 512, 512);
      grad.addColorStop(0, '#854922');
      grad.addColorStop(0.72, '#633315');
      grad.addColorStop(1, '#3f1e0b');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      g.save();
      g.filter = 'blur(1.5px)';
      // 3 cradling crescent tulip tiers + top heart bud
      const tiers = [
        { cy: 625, w: 215, h: 145, indent: 56 },
        { cy: 500, w: 182, h: 126, indent: 46 },
        { cy: 386, w: 132, h: 102, indent: 32 }
      ];
      for (const tr of tiers) {
        // Dark crema shadow between tulip petals
        g.fillStyle = 'rgba(78, 38, 14, 0.55)';
        g.beginPath();
        g.ellipse(512, tr.cy - 8, tr.w * 1.03, tr.h * 0.92, 0, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = '#fffaf2';
        g.beginPath();
        g.moveTo(512, tr.cy + tr.h * 0.76);
        g.bezierCurveTo(512 - tr.w * 1.05, tr.cy + tr.h * 0.50, 512 - tr.w * 1.10, tr.cy - tr.h * 0.75, 512 - tr.w * 0.34, tr.cy - tr.h * 0.72);
        g.bezierCurveTo(512 - tr.w * 0.10, tr.cy - tr.h * 0.68, 512, tr.cy - tr.h * 0.72 + tr.indent, 512, tr.cy - tr.h * 0.72 + tr.indent);
        g.bezierCurveTo(512, tr.cy - tr.h * 0.72 + tr.indent, 512 + tr.w * 0.10, tr.cy - tr.h * 0.68, 512 + tr.w * 0.34, tr.cy - tr.h * 0.72);
        g.bezierCurveTo(512 + tr.w * 1.10, tr.cy - tr.h * 0.75, 512 + tr.w * 1.05, tr.cy + tr.h * 0.50, 512, tr.cy + tr.h * 0.76);
        g.fill();
      }
      // Pull-through barista stream line
      g.strokeStyle = '#683617';
      g.lineWidth = 11;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(512, 290);
      g.lineTo(512, 742);
      g.stroke();
      g.restore();
    } else if (style === 'heart') {
      // Latte: Creamy Caramel-Milk Base + Poured Monk's-Head Heart + Delicate Caramel Art
      const grad = g.createRadialGradient(512, 512, 60, 512, 512, 512);
      grad.addColorStop(0, '#d7a878');
      grad.addColorStop(0.75, '#bc8551');
      grad.addColorStop(1, '#8a562a');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      g.save();
      g.filter = 'blur(1.5px)';
      // Outer crema contrast ring
      g.fillStyle = 'rgba(126, 72, 28, 0.34)';
      g.beginPath();
      g.ellipse(512, 505, 224, 210, 0, 0, Math.PI * 2);
      g.fill();

      // Lush poured milk heart
      g.fillStyle = '#fff9f2';
      g.beginPath();
      g.moveTo(512, 706);
      g.bezierCurveTo(302, 558, 288, 332, 434, 330);
      g.bezierCurveTo(488, 330, 512, 382, 512, 412);
      g.bezierCurveTo(512, 382, 536, 330, 590, 330);
      g.bezierCurveTo(736, 332, 722, 558, 512, 706);
      g.fill();

      // Delicate golden caramel drizzle arcs
      g.strokeStyle = 'rgba(176, 86, 16, 0.68)';
      g.lineWidth = 8.5;
      g.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(250, 506 + i * 68);
        g.quadraticCurveTo(512, 542 + i * 68, 774, 506 + i * 68);
        g.stroke();
      }
      g.restore();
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
      // 'rosetta' (Cappuccino): Hand-Poured Curved Fern Rosetta with Crema Contrast Halo
      const grad = g.createRadialGradient(512, 512, 55, 512, 512, 512);
      grad.addColorStop(0, '#b87640');
      grad.addColorStop(0.70, '#915326');
      grad.addColorStop(1, '#613314');
      g.fillStyle = grad;
      g.fillRect(0, 0, 1024, 1024);

      const halo = g.createRadialGradient(512, 512, 40, 512, 512, 310);
      halo.addColorStop(0, 'rgba(92, 45, 16, 0.45)');
      halo.addColorStop(1, 'rgba(92, 45, 16, 0)');
      g.fillStyle = halo;
      g.fillRect(0, 0, 1024, 1024);

      g.save();
      g.filter = 'blur(1.4px)';
      g.fillStyle = '#fdf6ec';
      // 7 organic swept rosetta leaf pairs wrapping upward around the pour stream
      for (let i = 0; i < 7; i++) {
        const y = 695 - i * 56;
        const span = 212 * Math.sin(((i + 1.2) / 8.4) * Math.PI);
        const curl = 64;
        for (const dir of [-1, 1]) {
          g.beginPath();
          g.moveTo(512, y + 14);
          g.bezierCurveTo(
            512 + dir * span * 0.45, y + 20,
            512 + dir * span * 1.04, y - curl * 0.25,
            512 + dir * span * 0.86, y - curl
          );
          g.bezierCurveTo(
            512 + dir * span * 0.56, y - curl * 0.35,
            512 + dir * span * 0.26, y - 6,
            512, y - 10
          );
          g.closePath();
          g.fill();
        }
      }
      // Top heart crown of the rosetta
      g.beginPath();
      g.moveTo(512, 336);
      g.bezierCurveTo(432, 290, 434, 212, 484, 212);
      g.bezierCurveTo(504, 212, 512, 232, 512, 244);
      g.bezierCurveTo(512, 232, 520, 212, 540, 212);
      g.bezierCurveTo(590, 212, 592, 290, 512, 336);
      g.fill();

      // Delicate pull-through barista stem
      g.strokeStyle = '#8b4e23';
      g.lineWidth = 11;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(512, 234);
      g.lineTo(512, 738);
      g.stroke();
      g.restore();
    }

    // Subtle micro-bubbles along rim (skip for pure black espresso & uniform americano)
    if (style !== 'espresso' && style !== 'americano') {
      for (let i = 0; i < 140; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 390 + Math.random() * 105;
        g.fillStyle = 'rgba(255, 248, 238, 0.16)';
        g.beginPath();
        g.arc(512 + Math.cos(ang) * rad, 512 + Math.sin(ang) * rad, 1.5 + Math.random() * 3.0, 0, Math.PI * 2);
        g.fill();
      }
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
  const saucerGeo = applyStonewareAO(new THREE.LatheGeometry(saucerPts, 72), (r, y, ny) => {
    // Warm recessed AO in central cup-well & underside foot
    const wellAO = (ny > 0.2 && r < 0.72) ? (1 - r / 0.72) * 0.42 : 0;
    const underAO = ny < -0.2 ? 0.45 : 0;
    return Math.min(0.65, wellAO + underAO);
  });
  saucerGroup.add(new THREE.Mesh(saucerGeo, porcelainAOMat));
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
  const cupBodyGeo = applyStonewareAO(new THREE.LatheGeometry(cupPts, 72), (r, y, ny) => {
    // Subtle hand-thrown stoneware AO around foot base & inner rim above coffee meniscus
    const footAO = y < 0.22 ? (1 - y / 0.22) * 0.48 : 0;
    const innerRimAO = (y > 1.06 && y < 1.23 && r < 0.80) ? 0.34 : 0;
    const underFoot = ny < -0.5 ? 0.45 : 0;
    return Math.min(0.62, footAO + innerRimAO + underFoot);
  });
  cupBodyGroup.add(new THREE.Mesh(cupBodyGeo, porcelainAOMat));

  // Brushed Gold Rim around Cup Lip
  const cupGoldRim = new THREE.Mesh(new THREE.TorusGeometry(0.835, 0.014, 16, 72), goldRimMat);
  cupGoldRim.rotation.x = Math.PI / 2;
  cupGoldRim.position.y = 1.238;
  cupBodyGroup.add(cupGoldRim);

  // Smooth Oval Teacup Handle anchored cleanly inside cup wall thickness (never floating)
  const handlePts = [
    new THREE.Vector3(0.795, 1.03, 0), // top anchor centered inside upper ceramic wall thickness
    new THREE.Vector3(0.98, 1.04, 0),
    new THREE.Vector3(1.18, 0.90, 0),
    new THREE.Vector3(1.20, 0.72, 0),
    new THREE.Vector3(1.10, 0.54, 0),
    new THREE.Vector3(0.88, 0.44, 0),
    new THREE.Vector3(0.62, 0.45, 0)   // bottom anchor embedded inside lower wall
  ];
  const cupHandleMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handlePts), 44, 0.056, 16, false),
    porcelainMat
  );
  cupHandleMesh.scale.z = 0.68; // softly flattened ergonomic porcelain ribbon handle
  cupBodyGroup.add(cupHandleMesh);

  // ==================== FLUSH LIQUID SURFACE + MICRO-GLOSS MENISCUS + COCOA MARSHMALLOWS ====================
  const cupRimLocalY = 1.11;
  const liquidRadius = 0.758; // strictly inside inner wall r=0.768 so coffee NEVER leaks outside!

  const liquidGroup = new THREE.Group();
  liquidGroup.position.y = cupRimLocalY;
  cupBodyGroup.add(liquidGroup);

  const liquidMat = new THREE.MeshPhysicalMaterial({
    map: getLiquidTexture('hero'),
    roughness: 0.22,
    clearcoat: 0.36,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.18,
    transparent: true,
    opacity: 1
  });
  const liquidMesh = new THREE.Mesh(new THREE.CircleGeometry(liquidRadius, 72), liquidMat);
  liquidMesh.rotation.x = -Math.PI / 2;
  liquidGroup.add(liquidMesh);

  const liquidNextMat = new THREE.MeshPhysicalMaterial({
    map: getLiquidTexture('rosetta'),
    roughness: 0.22,
    clearcoat: 0.36,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.18,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const liquidNextMesh = new THREE.Mesh(new THREE.CircleGeometry(liquidRadius * 0.996, 72), liquidNextMat);
  liquidNextMesh.rotation.x = -Math.PI / 2;
  liquidNextMesh.position.y = 0.004;
  liquidGroup.add(liquidNextMesh);

  // Delicate capillary liquid meniscus catching light right where coffee meets stoneware inner wall
  const meniscusMat = new THREE.MeshPhysicalMaterial({
    color: 0xdcb486,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.16,
    depthWrite: false
  });
  const meniscusMesh = new THREE.Mesh(new THREE.TorusGeometry(liquidRadius - 0.006, 0.011, 10, 72), meniscusMat);
  meniscusMesh.rotation.x = Math.PI / 2;
  meniscusMesh.position.y = 0.005;
  liquidGroup.add(meniscusMesh);

  function applyLiquidSurfaceFinish(mat, style) {
    if (style === 'espresso' || style === 'americano') {
      mat.roughness = 0.09;
      mat.clearcoat = 0.86;
      mat.clearcoatRoughness = 0.07;
      mat.envMapIntensity = 0.40;
      meniscusMat.color.setHex(0xc88246);
      meniscusMat.opacity = 0.26;
    } else if (style === 'cocoa') {
      mat.roughness = 0.30;
      mat.clearcoat = 0.24;
      mat.clearcoatRoughness = 0.22;
      mat.envMapIntensity = 0.14;
      meniscusMat.color.setHex(0x8e5636);
      meniscusMat.opacity = 0.14;
    } else {
      mat.roughness = 0.22;
      mat.clearcoat = 0.36;
      mat.clearcoatRoughness = 0.16;
      mat.envMapIntensity = 0.18;
      meniscusMat.color.setHex(0xf3dfd0);
      meniscusMat.opacity = 0.14;
    }
  }

  // Cylindrical Marshmallow Geometry (flat top/bottom with soft 12% chamfer, NOT pill/capsule)
  function createMarshmallowGeometry(radius, height) {
    const h2 = height * 0.5;
    const ch = Math.min(radius * 0.24, height * 0.14);
    const rIn = Math.max(0.005, radius - ch);
    const pts = [
      new THREE.Vector2(0, -h2),
      new THREE.Vector2(rIn, -h2),
      new THREE.Vector2(radius * 0.96, -h2 + ch * 0.35),
      new THREE.Vector2(radius, -h2 + ch),
      new THREE.Vector2(radius, h2 - ch),
      new THREE.Vector2(radius * 0.96, h2 - ch * 0.35),
      new THREE.Vector2(rIn, h2),
      new THREE.Vector2(0, h2)
    ];
    return new THREE.LatheGeometry(pts, 28);
  }

  // Floating 3D Cylindrical Mini-Marshmallows inside Cup (ONLY visible on 'cocoa')
  const cocoaMarshmallowsGroup = new THREE.Group();
  cocoaMarshmallowsGroup.visible = false;
  liquidGroup.add(cocoaMarshmallowsGroup);

  const cupMarshMatA = new THREE.MeshStandardMaterial({ color: 0xfff8f3, roughness: 0.64 });
  const cupMarshMatB = new THREE.MeshStandardMaterial({ color: 0xfdeee7, roughness: 0.64 });
  const cupMarshGeo = createMarshmallowGeometry(0.064, 0.115);
  const marshPlacements = [
    [-0.22, 0.012, 0.18, 0.18, 0.14],
    [0.24, 0.010, -0.15, -0.16, 0.22],
    [0.02, 0.014, 0.04, 0.12, -0.18],
    [-0.34, 0.010, -0.22, 0.22, 0.10],
    [0.16, 0.012, 0.32, -0.20, -0.16],
    [-0.10, 0.010, -0.35, 0.15, 0.24],
    [0.36, 0.011, 0.10, -0.12, 0.18],
    [-0.04, 0.012, 0.38, 0.18, -0.20]
  ];
  const cupMarshmallowMeshes = marshPlacements.map(([mx, my, mz, rx, rz], idx) => {
    const mesh = new THREE.Mesh(cupMarshGeo, idx % 2 === 0 ? cupMarshMatA : cupMarshMatB);
    mesh.position.set(mx, my, mz);
    mesh.rotation.set(rx, idx * 0.9, rz);
    cocoaMarshmallowsGroup.add(mesh);
    return {
      mesh,
      x: mx,
      z: mz,
      vx: 0,
      vz: 0,
      baseY: my,
      tiltX: rx,
      tiltZ: rz,
      spinY: idx * 0.9,
      phase: idx * 1.15,
      r: 0.075
    };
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

  // ==================== SLEEK BARISTA TEASPOON (INLINE BOWL + FLAT HANDLE) ====================
  const spoonGroup = new THREE.Group();
  spoonGroup.visible = false;
  cupBodyGroup.add(spoonGroup);

  const spoonMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0f3f7,
    roughness: 0.13,
    metalness: 0.93,
    clearcoat: 0.35,
    envMapIntensity: 1.25,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1
  });

  // Shallow elongated oval teaspoon bowl aligned along the Y axis (NOT a 90deg ladle)
  const spoonBowlGeo = new THREE.SphereGeometry(1, 24, 18, 0, Math.PI, 0, Math.PI);
  const spoonBowl = new THREE.Mesh(spoonBowlGeo, spoonMat);
  spoonBowl.scale.set(0.082, 0.145, 0.028);
  spoonBowl.position.set(0, -0.02, 0.012);
  spoonBowl.rotation.x = 0.16; // gentle ~9deg ergonomic scoop angle

  // Tapered flat stainless-steel handle silhouette (narrow neck flaring to rounded tip)
  const handleShape = new THREE.Shape();
  handleShape.moveTo(-0.018, 0.09);
  handleShape.bezierCurveTo(-0.016, 0.45, -0.024, 1.02, -0.042, 1.44);
  handleShape.bezierCurveTo(-0.046, 1.54, -0.024, 1.59, 0.0, 1.59);
  handleShape.bezierCurveTo(0.024, 1.59, 0.046, 1.54, 0.042, 1.44);
  handleShape.bezierCurveTo(0.024, 1.02, 0.016, 0.45, 0.018, 0.09);
  handleShape.closePath();

  const spoonHandleGeo = new THREE.ExtrudeGeometry(handleShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 3,
    curveSegments: 16
  });
  // Softly curve the handle backward along Z for realistic ergonomic profile
  const shPos = spoonHandleGeo.attributes.position;
  for (let i = 0; i < shPos.count; i++) {
    const sy = shPos.getY(i);
    const t = Math.max(0, (sy - 0.09) / 1.50);
    shPos.setZ(i, shPos.getZ(i) - Math.pow(t, 1.35) * 0.085);
  }
  spoonHandleGeo.computeVertexNormals();
  const spoonHandle = new THREE.Mesh(spoonHandleGeo, spoonMat);

  spoonGroup.add(spoonBowl, spoonHandle);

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
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        bumpMap: roastBump,
        bumpScale: 0.010,
        roughness: 0.40,
        metalness: 0.03,
        clearcoat: 0.16,
        clearcoatRoughness: 0.38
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

  // 3. Seamless Whipped Steamed Microfoam Cloud (single continuous swirl mesh, zero sphere seams)
  function createMilkFoamCloud() {
    const g = new THREE.Group();
    const foamMat = new THREE.MeshPhysicalMaterial({
      color: 0xfffaf3,
      bumpMap: ceramicBump,
      bumpScale: 0.006,
      roughness: 0.28,
      clearcoat: 0.42,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.65
    });

    const geo = new THREE.SphereGeometry(0.28, 56, 42);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      let vy = pos.getY(i);
      let vz = pos.getZ(i);
      const rXZ = Math.hypot(vx, vz);
      const ang = Math.atan2(vz, vx);
      const yNorm = vy / 0.28; // -1..+1

      // Softly billowed multi-lobe whipped microfoam cloud + delicate swirl crest
      const lobes = 1 + 0.14 * Math.sin(ang * 3 + yNorm * 2.2) + 0.07 * Math.cos(ang * 5 - yNorm * 1.8);
      vx *= lobes * 1.16;
      vz *= lobes * 1.04;
      vy *= 0.68;

      if (yNorm > 0.2) {
        const crest = Math.pow((yNorm - 0.2) / 0.8, 1.5);
        vx += crest * 0.045;
        vy += crest * 0.055 * Math.max(0, 1 - rXZ * 2.2);
      }
      if (vy < -0.10) {
        vy = -0.10 + (vy + 0.10) * 0.32; // cushioned flat bottom
      }
      pos.setXYZ(i, vx, vy, vz);
    }
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, foamMat));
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
    const waterMeniscus = new THREE.Mesh(
      new THREE.TorusGeometry(0.228, 0.009, 10, 40),
      new THREE.MeshPhysicalMaterial({
        color: 0xeaf8ff,
        roughness: 0.04,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.52,
        depthWrite: false
      })
    );
    waterMeniscus.rotation.x = Math.PI / 2;
    waterMeniscus.position.y = 0.174;
    g.add(waterBody, waterMeniscus);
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
      emissive: 0x381503,
      emissiveIntensity: 0.16,
      roughness: 0.08,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.95,
      ior: 1.48
    });
    const mesh = new THREE.Mesh(geo, carMat);
    mesh.rotation.set(0.38, 0.52, 0.22);
    return mesh;
  }

  // 6. Sculpted Barista Porcelain Milk Pitcher (spout + handle + clean beveled rim), Glass Creamer & Tall Glass
  function createMilkPitcher() {
    const g = new THREE.Group();
    const pts = [
      new THREE.Vector2(0.0, -0.32),
      new THREE.Vector2(0.20, -0.32),
      new THREE.Vector2(0.23, -0.29),
      new THREE.Vector2(0.285, -0.08),
      new THREE.Vector2(0.225, 0.20),
      new THREE.Vector2(0.245, 0.31),
      new THREE.Vector2(0.238, 0.332),
      new THREE.Vector2(0.220, 0.330),
      new THREE.Vector2(0.206, 0.305),
      new THREE.Vector2(0.195, 0.19),
      new THREE.Vector2(0.235, -0.08),
      new THREE.Vector2(0.17, -0.26),
      new THREE.Vector2(0.0, -0.26)
    ];
    const pitcherGeo = new THREE.LatheGeometry(pts, 64);
    // Pinch barista pouring spout cleanly on +X rim
    const pPos = pitcherGeo.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      const vx = pPos.getX(i);
      const vy = pPos.getY(i);
      const vz = pPos.getZ(i);
      if (vx > 0.08 && vy > 0.18) {
        const angW = Math.max(0, 1 - Math.abs(vz) / 0.13);
        const hW = (vy - 0.18) / 0.152;
        const spout = angW * hW;
        pPos.setX(i, vx + spout * 0.075);
        pPos.setY(i, vy + spout * 0.018);
      }
    }
    pitcherGeo.computeVertexNormals();
    g.add(new THREE.Mesh(pitcherGeo, porcelainMat));

    // Ergonomic porcelain ear-handle anchored cleanly on -X wall
    const mhPts = [
      new THREE.Vector3(-0.195, 0.22, 0),
      new THREE.Vector3(-0.33, 0.23, 0),
      new THREE.Vector3(-0.38, 0.07, 0),
      new THREE.Vector3(-0.34, -0.10, 0),
      new THREE.Vector3(-0.24, -0.14, 0)
    ];
    const mhMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mhPts), 32, 0.026, 12, false),
      porcelainMat
    );
    mhMesh.scale.z = 0.72;
    g.add(mhMesh);

    // Warm glossy milk meniscus inside pitcher
    const milkSurf = new THREE.Mesh(
      new THREE.CircleGeometry(0.198, 40),
      new THREE.MeshPhysicalMaterial({ color: 0xfffbf4, roughness: 0.14, clearcoat: 0.55 })
    );
    milkSurf.rotation.x = -Math.PI / 2;
    milkSurf.position.y = 0.21;
    g.add(milkSurf);
    return g;
  }

  function createGlassCreamer() {
    const g = new THREE.Group();
    const bodyPts = [
      new THREE.Vector2(0.0, -0.32),
      new THREE.Vector2(0.19, -0.32),
      new THREE.Vector2(0.27, -0.14),
      new THREE.Vector2(0.28, 0.02),
      new THREE.Vector2(0.20, 0.20),
      new THREE.Vector2(0.23, 0.31),
      new THREE.Vector2(0.21, 0.32),
      new THREE.Vector2(0.18, 0.19),
      new THREE.Vector2(0.245, 0.02),
      new THREE.Vector2(0.235, -0.14),
      new THREE.Vector2(0.16, -0.26),
      new THREE.Vector2(0.0, -0.26)
    ];
    const creamerGeo = new THREE.LatheGeometry(bodyPts, 48);
    // Pinch pouring spout cleanly on +X rim
    const cPos = creamerGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const vx = cPos.getX(i);
      const vy = cPos.getY(i);
      const vz = cPos.getZ(i);
      if (vx > 0.08 && vy > 0.16) {
        const angW = Math.max(0, 1 - Math.abs(vz) / 0.13);
        const hW = (vy - 0.16) / 0.16;
        const spout = angW * hW;
        cPos.setX(i, vx + spout * 0.085);
        cPos.setY(i, vy + spout * 0.022);
      }
    }
    creamerGeo.computeVertexNormals();
    g.add(new THREE.Mesh(creamerGeo, glassMat));

    // Delicate curved transparent glass handle on -X side
    const chPts = [
      new THREE.Vector3(-0.185, 0.18, 0),
      new THREE.Vector3(-0.32, 0.19, 0),
      new THREE.Vector3(-0.37, 0.04, 0),
      new THREE.Vector3(-0.33, -0.12, 0),
      new THREE.Vector3(-0.235, -0.16, 0)
    ];
    const chMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(chPts), 28, 0.024, 12, false),
      glassMat
    );
    g.add(chMesh);

    // Rich warm-ivory cream fill inside lower 62% of the glass creamer
    const creamPts = [
      new THREE.Vector2(0.0, -0.255),
      new THREE.Vector2(0.155, -0.255),
      new THREE.Vector2(0.23, -0.14),
      new THREE.Vector2(0.24, 0.02),
      new THREE.Vector2(0.215, 0.085),
      new THREE.Vector2(0.0, 0.085)
    ];
    const creamFill = new THREE.Mesh(
      new THREE.LatheGeometry(creamPts, 36),
      new THREE.MeshPhysicalMaterial({
        color: 0xfff3dc,
        roughness: 0.18,
        clearcoat: 0.35,
        clearcoatRoughness: 0.18
      })
    );
    g.add(creamFill);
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
    } else if (kind === 'milk') {
      g.add(createMilkPitcher());
    } else if (kind === 'cream') {
      g.add(createGlassCreamer());
    } else if (kind === 'milkTall') {
      g.add(createTallLatteGlass());
    } else if (kind === 'water') {
      g.add(createHandlelessWaterGlass());
    } else if (kind === 'foam') {
      g.add(createMilkFoamCloud());
    } else if (kind === 'caramel') {
      g.add(createRoundedCaramel());
    } else if (kind === 'lavender') {
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.34, 0),
        new THREE.Vector3(0.012, -0.04, 0.008),
        new THREE.Vector3(-0.010, 0.22, 0.012),
        new THREE.Vector3(0.004, 0.36, 0.004)
      ]);
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x617b50, roughness: 0.68 });
      g.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 18, 0.015, 8, false), stemMat));

      // Two delicate sage-green botanical calyx leaves at stem base
      const lavLeafMat = new THREE.MeshStandardMaterial({ color: 0x6f8c5b, roughness: 0.62 });
      for (const dir of [-1, 1]) {
        const lGeo = new THREE.SphereGeometry(0.042, 10, 8);
        lGeo.scale(0.32, 1.85, 0.16);
        const leaf = new THREE.Mesh(lGeo, lavLeafMat);
        leaf.position.set(dir * 0.042, -0.14, 0.008);
        leaf.rotation.z = -dir * 0.56;
        g.add(leaf);
      }

      const budMatA = new THREE.MeshStandardMaterial({ color: 0x9973c4, roughness: 0.44 });
      const budMatB = new THREE.MeshStandardMaterial({ color: 0xb493dc, roughness: 0.42 });
      for (let i = 0; i < 12; i++) {
        const bud = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), i % 2 === 0 ? budMatA : budMatB);
        const a = i * 1.48;
        const rOff = 0.050 * (1 - i * 0.045);
        bud.position.set(Math.cos(a) * rOff, -0.04 + i * 0.036, Math.sin(a) * rOff);
        bud.scale.set(0.76, 1.32, 0.76);
        bud.rotation.z = -Math.cos(a) * 0.25;
        g.add(bud);
      }
      g.rotation.z = -0.32;
    } else if (kind === 'cocoa') {
      g.add(createWholeCacaoPod());
    } else {
      const marshMat = new THREE.MeshStandardMaterial({ color: 0xfff8f4, roughness: 0.66 });
      const ingMarshGeo = createMarshmallowGeometry(0.11, 0.19);
      const m1 = new THREE.Mesh(ingMarshGeo, marshMat);
      m1.position.set(-0.11, -0.03, 0);
      m1.rotation.set(0.22, 0.3, 0.24);
      const m2 = new THREE.Mesh(ingMarshGeo, marshMat);
      m2.scale.setScalar(0.88);
      m2.position.set(0.14, 0.11, 0.05);
      m2.rotation.set(-0.18, 1.1, -0.36);
      g.add(m1, m2);
    }
    return g;
  }

  // Cache ingredient meshes per kind so spinning roulette causes ZERO WebGL geometry/material leaks
  const ingredientMeshCache = new Map();
  function getIngredientMesh(kind) {
    if (!ingredientMeshCache.has(kind)) {
      ingredientMeshCache.set(kind, buildIngredientMesh(kind));
    }
    const mesh = ingredientMeshCache.get(kind);
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(0, 0, 0);
    if (kind === 'lavender') mesh.rotation.z = -0.32;
    if (kind === 'cocoa') mesh.rotation.set(0.35, 0.2, 0.42);
    mesh.scale.setScalar(0.01);
    return mesh;
  }

  const ingredientGroup = new THREE.Group();
  cupRoot.add(ingredientGroup);
  let activeIngredients = [];
  let explodeAmount = 0;
  let explodeTarget = 0;

  // Delicate SVG tether layer linking floating 3D ingredients to their glass pills in Scene 1
  const svgNS = 'http://www.w3.org/2000/svg';
  let tetherSvg = null;
  if (labelsContainer) {
    tetherSvg = document.createElementNS(svgNS, 'svg');
    tetherSvg.setAttribute('class', 'ingredient-tethers');
    tetherSvg.setAttribute('aria-hidden', 'true');
  }

  function getIngredientSlots(count) {
    const vw = canvas.clientWidth || window.innerWidth;
    const vh = canvas.clientHeight || window.innerHeight;
    const isMobile = vw < 768;
    const isShortMobile = isMobile && vh < 740;
    return count === 2
      ? [
          new THREE.Vector3(isMobile ? -1.04 : -1.85, isShortMobile ? 1.24 : (isMobile ? 1.38 : 1.24), 0.15),
          new THREE.Vector3(isMobile ? 1.00 : 1.85, isShortMobile ? 1.22 : (isMobile ? 1.36 : 1.18), -0.10)
        ]
      : [
          new THREE.Vector3(isMobile ? -1.10 : -1.92, isShortMobile ? 1.12 : (isMobile ? 1.24 : 1.26), 0.12),
          new THREE.Vector3(0.02, isShortMobile ? 1.56 : (isMobile ? 1.86 : 1.76), -0.18),
          new THREE.Vector3(isMobile ? 1.06 : 1.92, isShortMobile ? 1.10 : (isMobile ? 1.22 : 1.18), 0.16)
        ];
  }

  function setIngredients(list) {
    for (const item of activeIngredients) {
      ingredientGroup.remove(item.mesh);
      if (item.pill && item.pill.parentNode) item.pill.parentNode.removeChild(item.pill);
      if (item.tetherLine && item.tetherLine.parentNode) item.tetherLine.parentNode.removeChild(item.tetherLine);
      if (item.tetherDot && item.tetherDot.parentNode) item.tetherDot.parentNode.removeChild(item.tetherDot);
    }
    activeIngredients = [];
    if (labelsContainer) {
      labelsContainer.innerHTML = '';
      if (tetherSvg) {
        tetherSvg.innerHTML = '';
        labelsContainer.appendChild(tetherSvg);
      }
    }

    const slots = getIngredientSlots(list.length);

    list.forEach((ing, idx) => {
      const mesh = getIngredientMesh(ing.kind);
      ingredientGroup.add(mesh);

      let pill = null;
      let tetherLine = null;
      let tetherDot = null;
      if (labelsContainer) {
        pill = document.createElement('div');
        pill.className = 'ing-pill';
        pill.innerHTML = `<b>${ing.name}</b><span>${ing.amount}</span>`;
        labelsContainer.appendChild(pill);

        if (tetherSvg) {
          tetherLine = document.createElementNS(svgNS, 'line');
          tetherLine.setAttribute('class', 'ing-tether-line');
          tetherDot = document.createElementNS(svgNS, 'circle');
          tetherDot.setAttribute('class', 'ing-tether-dot');
          tetherDot.setAttribute('r', '2.5');
          tetherSvg.appendChild(tetherLine);
          tetherSvg.appendChild(tetherDot);
        }
      }

      activeIngredients.push({
        kind: ing.kind,
        amount: ing.amount,
        mesh,
        pill,
        tetherLine,
        tetherDot,
        targetPos: slots[idx] || new THREE.Vector3(0, 1.35, 0),
        phase: idx * 2.15,
        stagger: idx * 0.14
      });
    });
  }

  function updateIngredientName(kinds, newName) {
    const kindList = Array.isArray(kinds) ? kinds : [kinds];
    for (const item of activeIngredients) {
      if (kindList.includes(item.kind) && item.pill) {
        item.pill.innerHTML = `<b>${newName}</b><span>${item.amount}</span>`;
      }
    }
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
  const plateGeo = applyStonewareAO(new THREE.LatheGeometry(platePts, 72), (r, y, ny) => {
    const wellAO = (ny > 0.2 && r < 0.92) ? (1 - r / 0.92) * 0.34 : 0;
    const underAO = ny < -0.2 ? 0.44 : 0;
    return Math.min(0.60, wellAO + underAO);
  });
  const dessertPlate = new THREE.Mesh(plateGeo, porcelainAOMat);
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

  // Dessert 1: Realistic Artisanal Chocolate Bento Cake (spatula buttercream, domed ganache, raspberries, mint, chocolate shard)
  function createBentoSideTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#3a1c0f');
    grad.addColorStop(0.55, '#31160b');
    grad.addColorStop(1, '#261007');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 256);
    // Horizontal palette-knife buttercream bands
    for (let y = 8; y < 252; y += 14) {
      g.fillStyle = y % 28 === 0 ? 'rgba(84, 42, 22, 0.24)' : 'rgba(22, 9, 4, 0.20)';
      g.fillRect(0, y, 512, 4 + Math.random() * 4);
    }
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(98, 52, 28, ${(0.05 + Math.random() * 0.10).toFixed(2)})`;
      g.beginPath();
      g.arc(Math.random() * 512, Math.random() * 256, 1 + Math.random() * 2.2, 0, Math.PI * 2);
      g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createRaspberry(scale = 1.0) {
    const rg = new THREE.Group();
    const berryMat = new THREE.MeshPhysicalMaterial({
      color: 0x9b142c,
      roughness: 0.26,
      clearcoat: 0.62,
      clearcoatRoughness: 0.18
    });
    const ring1 = 6;
    for (let i = 0; i < ring1; i++) {
      const a = (i / ring1) * Math.PI * 2;
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), berryMat);
      d.position.set(Math.cos(a) * 0.025, 0.018, Math.sin(a) * 0.025);
      rg.add(d);
    }
    const ring2 = 5;
    for (let i = 0; i < ring2; i++) {
      const a = (i / ring2) * Math.PI * 2 + 0.3;
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), berryMat);
      d.position.set(Math.cos(a) * 0.020, 0.042, Math.sin(a) * 0.020);
      rg.add(d);
    }
    const topD = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), berryMat);
    topD.position.set(0, 0.060, 0);
    rg.add(topD);
    rg.scale.setScalar(scale);
    return rg;
  }

  function createChocolateBentoCake() {
    const g = new THREE.Group();
    const baseY = -0.440; // flush into plate surface

    // Crinkled parchment square under cake with softly curled corners
    const paperGeo = new THREE.PlaneGeometry(1.26, 1.26, 12, 12);
    paperGeo.rotateX(-Math.PI / 2);
    const pp = paperGeo.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const px = pp.getX(i);
      const pz = pp.getZ(i);
      const dist = Math.hypot(px, pz);
      const curl = Math.max(0, dist - 0.56) * 0.12 + Math.sin(px * 9 + pz * 7) * 0.004;
      pp.setY(i, baseY + 0.008 + curl);
    }
    paperGeo.computeVertexNormals();
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xfbf4e8, roughness: 0.90, side: THREE.DoubleSide });
    const paper = new THREE.Mesh(paperGeo, paperMat);
    paper.rotation.y = 0.24;
    g.add(paper);

    // Cake body (textured chocolate buttercream)
    const bodyMat = new THREE.MeshPhysicalMaterial({
      map: createBentoSideTexture(),
      bumpMap: pastryBump,
      bumpScale: 0.010,
      roughness: 0.56,
      clearcoat: 0.06
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.575, 0.44, 60), bodyMat);
    body.position.y = baseY + 0.012 + 0.22;
    g.add(body);

    // Domed glossy tempered dark-chocolate ganache glaze + continuous organic melted drip skirt (NO separate vertical pins!)
    const ganacheMat = new THREE.MeshPhysicalMaterial({
      color: 0x220d06,
      roughness: 0.14,
      clearcoat: 0.94,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.85,
      side: THREE.DoubleSide
    });
    const capPts = [
      new THREE.Vector2(0.0, 0.056),
      new THREE.Vector2(0.46, 0.052),
      new THREE.Vector2(0.555, 0.038),
      new THREE.Vector2(0.580, 0.012),
      new THREE.Vector2(0.576, -0.025)
    ];
    const cap = new THREE.Mesh(new THREE.LatheGeometry(capPts, 72), ganacheMat);
    cap.position.y = baseY + 0.448;
    g.add(cap);

    // Continuous sinusoidal melted-ganache drip curtain hugging the cake wall
    const skirtGeo = new THREE.CylinderGeometry(0.576, 0.574, 0.18, 128, 10, true);
    const skPos = skirtGeo.attributes.position;
    for (let i = 0; i < skPos.count; i++) {
      const vx = skPos.getX(i);
      const vy = skPos.getY(i); // -0.09 .. +0.09
      const vz = skPos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const vNorm = (0.09 - vy) / 0.18; // 0 at top rim, 1 at bottom hem
      const wave = 0.5
        + 0.24 * Math.sin(ang * 7 + 0.4)
        + 0.18 * Math.cos(ang * 11 - 0.9)
        + 0.12 * Math.sin(ang * 17 + 1.7);
      const dripReach = 0.028 + Math.pow(Math.max(0, wave), 1.75) * 0.165;
      const newY = 0.09 - vNorm * dripReach;
      // Gently swell outward at rounded drip tips
      const tipBudge = Math.sin(vNorm * Math.PI) * 0.004 + (vNorm > 0.82 ? 0.003 : 0);
      const radScale = (0.575 + tipBudge) / (Math.hypot(vx, vz) || 0.575);
      skPos.setXYZ(i, vx * radScale, newY, vz * radScale);
    }
    skirtGeo.computeVertexNormals();
    const skirtMesh = new THREE.Mesh(skirtGeo, ganacheMat);
    skirtMesh.position.y = baseY + 0.448 - 0.09;
    g.add(skirtMesh);

    // 12 Helically-twisted star-nozzle piped chocolate chantilly swirls around top rim (velvety, NOT shiny beads)
    const pipeMat = new THREE.MeshPhysicalMaterial({ color: 0x61311b, roughness: 0.48, clearcoat: 0.10 });
    const swirlGeo = new THREE.ConeGeometry(0.068, 0.092, 32, 12);
    const fp = swirlGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const vx = fp.getX(i);
      const vy = fp.getY(i); // -0.046 .. +0.046
      const vz = fp.getZ(i);
      const hNorm = (vy + 0.046) / 0.092; // 0 bottom .. 1 tip
      const ang = Math.atan2(vz, vx) + hNorm * 2.1; // helical pastry-bag twist
      const profile = Math.pow(1 - hNorm * 0.86, 0.65);
      const flute = 1 + 0.16 * Math.cos(ang * 7) * (1 - hNorm * 0.4);
      const rBase = Math.hypot(vx, vz);
      const rTarget = (rBase > 0.0001 ? 0.068 * profile * flute : 0);
      const baseAng = Math.atan2(vz, vx) + hNorm * 0.65;
      fp.setXYZ(i, Math.cos(baseAng) * rTarget, vy, Math.sin(baseAng) * rTarget);
    }
    swirlGeo.computeVertexNormals();
    const rosetteCount = 12;
    for (let i = 0; i < rosetteCount; i++) {
      const a = (i / rosetteCount) * Math.PI * 2;
      const puff = new THREE.Mesh(swirlGeo, pipeMat);
      puff.position.set(Math.cos(a) * 0.435, baseY + 0.520, Math.sin(a) * 0.435);
      puff.rotation.y = -a;
      g.add(puff);
    }

    // Artisanal garnish: 2 ruby raspberries, curved dark-chocolate shard, fresh mint leaf & gold specks
    const berry1 = createRaspberry(1.18);
    berry1.position.set(-0.08, baseY + 0.495, 0.04);
    berry1.rotation.set(0.12, 0.4, -0.15);
    const berry2 = createRaspberry(1.05);
    berry2.position.set(0.07, baseY + 0.495, 0.08);
    berry2.rotation.set(-0.14, 1.1, 0.12);
    g.add(berry1, berry2);

    // Curved dark-chocolate shard
    const shardGeo = new THREE.BoxGeometry(0.24, 0.16, 0.014, 6, 4, 1);
    const sp = shardGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const sx = sp.getX(i);
      sp.setZ(i, sp.getZ(i) + sx * sx * 1.4);
    }
    shardGeo.computeVertexNormals();
    const shard = new THREE.Mesh(shardGeo, ganacheMat);
    shard.position.set(0.02, baseY + 0.56, -0.07);
    shard.rotation.set(-0.34, 0.28, 0.18);
    g.add(shard);

    // Sculpted botanical fresh mint leaf with arched midrib
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.bezierCurveTo(0.048, 0.032, 0.056, 0.108, 0, 0.175);
    leafShape.bezierCurveTo(-0.056, 0.108, -0.048, 0.032, 0, 0);
    const leafGeo = new THREE.ShapeGeometry(leafShape, 12);
    const lp = leafGeo.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      const arch = Math.sin((ly / 0.175) * Math.PI) * 0.022 - Math.abs(lx) * 0.24;
      lp.setZ(i, arch);
    }
    leafGeo.rotateX(-Math.PI / 2);
    leafGeo.computeVertexNormals();
    const leafMat = new THREE.MeshPhysicalMaterial({
      color: 0x2c6b3a,
      roughness: 0.42,
      clearcoat: 0.18,
      side: THREE.DoubleSide
    });
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(-0.11, baseY + 0.506, -0.02);
    leaf.rotation.set(0.24, -0.62, 0.22);
    g.add(leaf);

    // Subtle edible gold-leaf specks
    const goldSpecMat = new THREE.MeshStandardMaterial({ color: 0xf4cb6e, metalness: 0.9, roughness: 0.2 });
    for (const [gx, gz] of [[0.18, -0.10], [-0.20, 0.12], [0.14, 0.18], [-0.04, -0.20]]) {
      const speck = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.004, 0.015), goldSpecMat);
      speck.position.set(gx, baseY + 0.502, gz);
      speck.rotation.y = gx * 4;
      g.add(speck);
    }

    return g;
  }

  // Dessert 2: Organic Rounded Artisanal Tiramisu inside Crystal-Clear Collar (NO coffee bean, NOT a Lego brick)
  function createTiramisuSideTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#fff6ea';
    g.fillRect(0, 0, 512, 256);

    // Hand-assembled wavy espresso-soaked savoiardi & mascarpone layers
    const bands = [
      { y0: 186, y1: 256, col: '#482210', tex: true },
      { y0: 128, y1: 192, col: '#faf0e0', tex: false },
      { y0: 66, y1: 132, col: '#502814', tex: true },
      { y0: 0, y1: 70, col: '#fff7eb', tex: false }
    ];
    for (const b of bands) {
      g.fillStyle = b.col;
      g.beginPath();
      g.moveTo(0, b.y1);
      for (let x = 0; x <= 512; x += 16) {
        const wave = Math.sin(x * 0.032 + b.y0 * 0.1) * 5;
        g.lineTo(x, b.y0 + wave);
      }
      g.lineTo(512, b.y1);
      g.closePath();
      g.fill();

      if (b.tex) {
        for (let i = 0; i < 340; i++) {
          g.fillStyle = Math.random() > 0.5 ? 'rgba(28, 12, 5, 0.30)' : 'rgba(130, 74, 38, 0.20)';
          g.beginPath();
          g.arc(Math.random() * 512, b.y0 + Math.random() * (b.y1 - b.y0), 1.5 + Math.random() * 2.4, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  function createRoundedRectShape(w, d, r) {
    const hw = w / 2;
    const hd = d / 2;
    const s = new THREE.Shape();
    s.moveTo(-hw + r, -hd);
    s.lineTo(hw - r, -hd);
    s.quadraticCurveTo(hw, -hd, hw, -hd + r);
    s.lineTo(hw, hd - r);
    s.quadraticCurveTo(hw, hd, hw - r, hd);
    s.lineTo(-hw + r, hd);
    s.quadraticCurveTo(-hw, hd, -hw, hd - r);
    s.lineTo(-hw, -hd + r);
    s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    return s;
  }

  function createCocoaDustTexture() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.fillStyle = '#4e2613';
    g.fillRect(0, 0, size, size);

    // Velvety sifted Dutch cocoa powder drift & micro-grains
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 6 + Math.random() * 18;
      g.fillStyle = Math.random() > 0.45
        ? `rgba(56, 25, 11, ${(0.06 + Math.random() * 0.08).toFixed(3)})`
        : `rgba(116, 62, 32, ${(0.05 + Math.random() * 0.07).toFixed(3)})`;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 3600; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      g.fillStyle = Math.random() > 0.5 ? 'rgba(34, 14, 6, 0.24)' : 'rgba(138, 78, 42, 0.18)';
      g.fillRect(x, y, 1.6, 1.6);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createTiramisu() {
    const g = new THREE.Group();
    const baseY = -0.440; // flush into plate!

    const sideTex = createTiramisuSideTexture();
    const cocoaTex = createCocoaDustTexture();
    const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.64 });
    const topCocoaMat = new THREE.MeshStandardMaterial({
      map: cocoaTex,
      bumpMap: pastryBump,
      bumpScale: 0.022,
      roughness: 0.96,
      metalness: 0.0
    });

    // Softly rounded artisanal portion (not a sharp Lego brick)
    const bodyShape = createRoundedRectShape(1.12, 0.78, 0.18);
    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.39,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.020,
      bevelSegments: 4,
      curveSegments: 14
    });
    bodyGeo.rotateX(-Math.PI / 2);
    // Remap side UVs cleanly from perimeter angle & height for wavy tiramisu layers
    const bp = bodyGeo.attributes.position;
    const buv = new Float32Array(bp.count * 2);
    for (let i = 0; i < bp.count; i++) {
      const vx = bp.getX(i);
      const vy = bp.getY(i);
      const vz = bp.getZ(i);
      const u = (Math.atan2(vz, vx) + Math.PI) / (Math.PI * 2);
      const v = Math.max(0, Math.min(1, vy / 0.42));
      buv[i * 2] = u * 2.0;
      buv[i * 2 + 1] = v;
    }
    bodyGeo.setAttribute('uv', new THREE.BufferAttribute(buv, 2));

    const body = new THREE.Mesh(bodyGeo, [topCocoaMat, sideMat]);
    body.position.y = baseY + 0.022;
    g.add(body);

    // Continuous seamless undulating mascarpone-cocoa pillow blanket (zero overlapping puddle seams!)
    const blanketGeo = new THREE.PlaneGeometry(1.10, 0.76, 56, 40);
    blanketGeo.rotateX(-Math.PI / 2);
    const blPos = blanketGeo.attributes.position;
    for (let i = 0; i < blPos.count; i++) {
      let bx = blPos.getX(i);
      let bz = blPos.getZ(i);
      // Clamp smoothly to rounded-rect inner boundary (hw=0.55, hd=0.38, r=0.17)
      const ix = Math.max(0, Math.abs(bx) - (0.55 - 0.17));
      const iz = Math.max(0, Math.abs(bz) - (0.38 - 0.17));
      const cornerExcess = Math.hypot(ix, iz) - 0.17;
      if (cornerExcess > 0) {
        const pull = cornerExcess / (Math.hypot(ix, iz) || 1);
        bx -= Math.sign(bx) * ix * pull;
        bz -= Math.sign(bz) * iz * pull;
      }
      // Edge taper factor (0 at perimeter -> 1 inside)
      const edgeDistX = Math.max(0, 0.54 - Math.abs(bx));
      const edgeDistZ = Math.max(0, 0.37 - Math.abs(bz));
      const edgeEnv = Math.min(1, Math.min(edgeDistX, edgeDistZ) / 0.11);

      // Soft hand-piped diagonal mascarpone waves under sifted cocoa powder
      const wave1 = Math.pow(Math.cos(bx * 6.8 + bz * 3.2), 2) * 0.036;
      const wave2 = Math.pow(Math.sin(bx * 3.4 - bz * 6.2), 2) * 0.024;
      const dome = (1 - Math.pow(bx / 0.62, 2) * 0.35 - Math.pow(bz / 0.44, 2) * 0.35) * 0.022;
      const by = (wave1 + wave2 + dome) * Math.pow(edgeEnv, 0.65);
      blPos.setXYZ(i, bx, by, bz);
    }
    blanketGeo.computeVertexNormals();
    const blanketMesh = new THREE.Mesh(blanketGeo, topCocoaMat);
    blanketMesh.position.y = baseY + 0.428;
    g.add(blanketMesh);

    // Matching open-top/bottom crystal-clear transparent acetate collar around the rounded sides
    const collarOuter = createRoundedRectShape(1.19, 0.85, 0.20);
    const collarInner = createRoundedRectShape(1.16, 0.82, 0.19);
    collarOuter.holes.push(collarInner);
    const collarGeo = new THREE.ExtrudeGeometry(collarOuter, {
      depth: 0.45,
      bevelEnabled: false,
      curveSegments: 14
    });
    collarGeo.rotateX(-Math.PI / 2);
    const collarMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.06,
      metalness: 0.0,
      transparent: true,
      opacity: 0.18,
      ior: 1.48,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false
    });
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.y = baseY + 0.005;
    g.add(collar);

    return g;
  }

  // Dessert 3: Realistic Laminated Butter Croissant (soft baked pastry dough, ZERO wood grain!)
  function createCroissantDoughTexture() {
    const size = 512;
    const colC = document.createElement('canvas');
    colC.width = colC.height = size;
    const cg = colC.getContext('2d');

    const bumpC = document.createElement('canvas');
    bumpC.width = bumpC.height = size;
    const bg = bumpC.getContext('2d');

    // Light warm buttery golden-dough base (vertex colors provide oven-browning gradient)
    cg.fillStyle = '#f5dca6';
    cg.fillRect(0, 0, size, size);

    bg.fillStyle = '#808080';
    bg.fillRect(0, 0, size, size);

    // Fine isotropic floury/doughy mottling (NO dark brown ellipses, NO stripes!)
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 4 + Math.random() * 14;
      const isWarm = Math.random() > 0.45;
      cg.fillStyle = isWarm
        ? `rgba(224, 174, 96, ${(0.05 + Math.random() * 0.05).toFixed(3)})`
        : `rgba(255, 240, 204, ${(0.06 + Math.random() * 0.06).toFixed(3)})`;
      cg.beginPath();
      cg.arc(x, y, r, 0, Math.PI * 2);
      cg.fill();

      bg.fillStyle = isWarm ? 'rgba(95,95,95,0.14)' : 'rgba(165,165,165,0.14)';
      bg.beginPath();
      bg.arc(x, y, r * 0.8, 0, Math.PI * 2);
      bg.fill();
    }

    // Tiny flaky pastry micro-pores & crumbs
    for (let i = 0; i < 1800; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 0.8 + Math.random() * 1.2;
      cg.fillStyle = Math.random() > 0.5
        ? `rgba(212, 152, 74, ${(0.07 + Math.random() * 0.08).toFixed(3)})`
        : `rgba(255, 246, 222, ${(0.08 + Math.random() * 0.08).toFixed(3)})`;
      cg.beginPath();
      cg.arc(x, y, r, 0, Math.PI * 2);
      cg.fill();

      bg.fillStyle = Math.random() > 0.5 ? 'rgba(75,75,75,0.16)' : 'rgba(185,185,185,0.16)';
      bg.beginPath();
      bg.arc(x, y, r, 0, Math.PI * 2);
      bg.fill();
    }

    const map = new THREE.CanvasTexture(colC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    return { map, bumpMap };
  }

  const croissantTex = createCroissantDoughTexture();
  const croissantCrustMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map: croissantTex.map,
    bumpMap: croissantTex.bumpMap,
    bumpScale: 0.007,
    roughness: 0.66,
    metalness: 0.0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.52,
    envMapIntensity: 0.55
  });

  function applyCroissantDoughMapping(geo) {
    if (!geo.attributes.position) return;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const spanX = (bb.max.x - bb.min.x) || 1;
    const spanY = (bb.max.y - bb.min.y) || 1;
    const spanZ = (bb.max.z - bb.min.z) || 1;
    const maxSpan = Math.max(spanX, spanY, spanZ) || 1;
    const uvScale = 1.6 / maxSpan;

    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uvs = new Float32Array(pos.count * 2);
    const colors = new Float32Array(pos.count * 3);
    const cPaleButter = new THREE.Color(0xfae3b0);
    const cGoldenBake = new THREE.Color(0xd98632);
    const cToastedCrest = new THREE.Color(0xad5115);
    const cTmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const nx = norm.getX(i);
      const ny = norm.getY(i);
      const nz = norm.getZ(i);
      const ax = Math.abs(nx);
      const ay = Math.abs(ny);
      const az = Math.abs(nz);

      // Zero-stretch triplanar/box UV projection
      if (ay >= ax && ay >= az) {
        uvs[i * 2] = (vx - bb.min.x) * uvScale;
        uvs[i * 2 + 1] = (vz - bb.min.z) * uvScale;
      } else if (ax >= ay && ax >= az) {
        uvs[i * 2] = (vz - bb.min.z) * uvScale;
        uvs[i * 2 + 1] = (vy - bb.min.y) * uvScale;
      } else {
        uvs[i * 2] = (vx - bb.min.x) * uvScale;
        uvs[i * 2 + 1] = (vy - bb.min.y) * uvScale;
      }

      // 3-stop 3D oven-browning gradient (pale butter folds -> golden dough -> toasted egg-wash crests)
      const yNorm = (vy - bb.min.y) / spanY;
      const up = Math.max(0, ny);
      const flakeWave = Math.sin(vx * 16 + vy * 12) * Math.cos(vz * 16) * 0.07;
      const toast = Math.max(0, Math.min(1, yNorm * 0.62 + up * 0.48 + flakeWave));
      if (toast < 0.58) {
        cTmp.copy(cPaleButter).lerp(cGoldenBake, toast / 0.58);
      } else {
        cTmp.copy(cGoldenBake).lerp(cToastedCrest, (toast - 0.58) / 0.42);
      }
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }

  function createRealisticCroissant() {
    const g = new THREE.Group();
    const crustMat = croissantCrustMat;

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
      applyCroissantDoughMapping(geo);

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

    // Scale down cleanly to fit comfortably inside porcelain plate rim
    g.scale.setScalar(0.90);
    g.position.set(0, -0.440 * (1 - 0.90), -0.02);
    return g;
  }

  const DESSERT_MODELS = {
    chocolate_cake: createChocolateBentoCake(),
    tiramisu: createTiramisu(),
    croissant: createRealisticCroissant()
  };

  // Load sculptural croissant.glb lazily after hero draw (or immediately on Scene 1/2) + smooth silent swap
  const gltfLoader = new GLTFLoader();
  let croissantLoadStarted = false;
  function loadCroissantGLB() {
    if (croissantLoadStarted) return;
    croissantLoadStarted = true;
    gltfLoader.load(
      './models/croissant.glb',
      (gltf) => {
        const root = gltf.scene;
        root.traverse((o) => {
          if (o.isMesh) {
            applyCroissantDoughMapping(o.geometry);
            o.material = croissantCrustMat;
          }
        });
        const box = new THREE.Box3().setFromObject(root);
        const sizeVec = new THREE.Vector3();
        const centerVec = new THREE.Vector3();
        box.getSize(sizeVec);
        box.getCenter(centerVec);
        const maxDim = Math.max(sizeVec.x, sizeVec.y, sizeVec.z) || 1;
        const targetSize = 1.62; // comfortable, well-proportioned size inside plate rim (r=1.55)
        const s = targetSize / maxDim;

        const wrapper = new THREE.Group();
        root.scale.setScalar(s);
        root.position.set(-centerVec.x * s, -box.min.y * s - 0.440, -centerVec.z * s);
        wrapper.add(root);

        // Scatter 5 tiny golden flaky pastry crumbs naturally on the porcelain plate around croissant
        const crumbMat = new THREE.MeshStandardMaterial({ color: 0xd98a39, roughness: 0.75 });
        for (const [cx, cz, cs] of [[0.52, 0.34, 0.018], [-0.46, 0.38, 0.015], [0.38, -0.42, 0.014], [-0.54, -0.24, 0.016], [0.12, 0.48, 0.012]]) {
          const crumb = new THREE.Mesh(new THREE.DodecahedronGeometry(cs, 0), crumbMat);
          crumb.scale.set(1.2, 0.45, 0.9);
          crumb.position.set(cx, -0.434, cz);
          crumb.rotation.y = cx * 5;
          wrapper.add(crumb);
        }

        DESSERT_MODELS.croissant = wrapper;
        if (activeDessertId === 'croissant' && !outgoingDessert) {
          mountDessertMesh('croissant', true);
        }
      },
      undefined,
      () => {}
    );
  }
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(loadCroissantGLB, { timeout: 1200 });
  } else {
    setTimeout(loadCroissantGLB, 900);
  }

  // ==================== SCENE & SPRING ANIMATION STATE ====================
  let currentScene = 0;
  let rafId = null;
  let hideAfterScene3At = 0;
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

  function mountDessertMesh(id, silent = false) {
    const mesh = DESSERT_MODELS[id] || DESSERT_MODELS.chocolate_cake;
    if (activeDessertMesh) dessertSlot.remove(activeDessertMesh);
    activeDessertMesh = mesh;
    dessertSlot.add(activeDessertMesh);
    if (silent) {
      dessertSprings.swapY.snap(0);
      dessertSprings.swapScale.snap(1);
    } else {
      dessertSprings.swapY.snap(-0.16);
      dessertSprings.swapY.set(0);
      dessertSprings.swapScale.snap(0.86);
      dessertSprings.swapScale.set(1);
    }
  }

  function setDessert(id) {
    activeDessertId = id;
    loadCroissantGLB();
    ensureAnimating();
    if (outgoingDessert) {
      // Already exiting a previous dessert — let it finish cleanly and mount latest activeDessertId
      spinBurst = 2.6;
      return;
    }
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
  mountDessertMesh('chocolate_cake', true);
  applyLiquidSurfaceFinish(liquidMat, 'hero');

  // 5-Phase Barista Teaspoon Stirring Timeline
  let stirActive = false;
  let stirElapsed = 0;
  let stirSwapped = false;
  let pendingDrink = null;
  let liquidVortexSpeed = 0;
  let sceneCrossfade = { active: false, elapsed: 0, style: 'rosetta' };

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function hideAllIngredientOverlays() {
    for (const ing of activeIngredients) {
      if (ing.pill) ing.pill.classList.remove('is-visible');
      if (ing.tetherLine) ing.tetherLine.classList.remove('is-visible');
      if (ing.tetherDot) ing.tetherDot.classList.remove('is-visible');
    }
  }

  function cancelActiveStir(finalizeStyle) {
    if (!stirActive) return;
    stirActive = false;
    stirElapsed = 0;
    stirSwapped = false;
    spoonGroup.visible = false;
    spoonMat.opacity = 1;
    for (const rp of ripples) rp.mat.opacity = 0;
    if (pendingDrink) {
      if (pendingDrink.cupScale) {
        cupSprings.volXZ.set(pendingDrink.cupScale.xz);
        cupSprings.volY.set(pendingDrink.cupScale.y);
      }
      setIngredients(pendingDrink.ingredients);
      pendingDrink = null;
    }
    if (finalizeStyle) {
      liquidMat.map = getLiquidTexture(finalizeStyle);
      liquidMat.needsUpdate = true;
      applyLiquidSurfaceFinish(liquidMat, finalizeStyle);
      liquidNextMat.opacity = 0;
    }
  }

  function updateLayoutTargets(sceneIdx, activeDrink) {
    const vw = canvas.clientWidth || window.innerWidth;
    const vh = canvas.clientHeight || window.innerHeight;
    const isMobile = vw < 768;
    const isShortMobile = isMobile && vh < 740;

    if (sceneIdx === 0) {
      cupSprings.x.set(0);
      cupSprings.y.set(isMobile ? -0.04 : -0.10);
      cupSprings.z.set(0);
      cupSprings.scale.set(isMobile ? 0.72 : 0.94);
      cupSprings.volXZ.set(1.0);
      cupSprings.volY.set(1.0);
      explodeTarget = 0;
      dessertSprings.x.set(0);
      dessertSprings.y.set(0);
      dessertSprings.z.set(-6.5);
      dessertSprings.scale.set(0.38);
    } else if (sceneIdx === 1) {
      cupSprings.x.set(isMobile ? -0.02 : 0.34);
      cupSprings.y.set(isShortMobile ? -0.26 : (isMobile ? -0.18 : 0.02));
      cupSprings.z.set(0);
      cupSprings.scale.set(isShortMobile ? 0.44 : (isMobile ? 0.49 : 0.90));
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
      cupSprings.x.set(isMobile ? -0.84 : -2.28);
      cupSprings.y.set(isShortMobile ? 0.16 : (isMobile ? 0.30 : 0.40));
      cupSprings.z.set(-0.5);
      cupSprings.scale.set(isShortMobile ? 0.19 : (isMobile ? 0.22 : 0.42));
      if (activeDrink?.cupScale) {
        cupSprings.volXZ.set(activeDrink.cupScale.xz);
        cupSprings.volY.set(activeDrink.cupScale.y);
      }
      explodeTarget = 0;
      dessertSprings.x.set(isMobile ? 0.12 : -0.15);
      dessertSprings.y.set(isShortMobile ? -0.18 : (isMobile ? -0.10 : 0.12));
      dessertSprings.z.set(0.25);
      dessertSprings.scale.set(isShortMobile ? 0.41 : (isMobile ? 0.46 : 1.04));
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

    if (nextScene === 1 || nextScene === 2) {
      loadCroissantGLB();
    }

    // Cancel any active spoon stir cleanly when leaving Scene 1 so spoon never lingers or overwrites Scene 0 Hero Swan
    if (nextScene !== 1 && stirActive) {
      cancelActiveStir(nextScene === 0 ? null : (rememberedDrink.liquidStyle || 'rosetta'));
    }

    if (nextScene > 2) {
      hideAfterScene3At = performance.now() + 720;
      hideAllIngredientOverlays();
    } else {
      hideAfterScene3At = 0;
    }

    const dir = nextScene >= prevScene ? 1 : -1;
    if ((prevScene <= 2 || nextScene <= 2) && nextScene !== prevScene) {
      spinBurst = dir * (prefersReducedMotion ? 1.0 : 8.4);
      cupSprings.bankZ.impulse(-dir * 0.18);
    }

    // Distinct Hero blend on Scene 0 vs active menu drink on Scenes 1 & 2
    const targetStyle = nextScene === 0 ? 'hero' : (rememberedDrink.liquidStyle || 'rosetta');
    targetLightMood = DRINK_LIGHT_MOODS[targetStyle] || DRINK_LIGHT_MOODS.rosetta;
    cocoaMarshmallowsGroup.visible = nextScene !== 0 && rememberedDrink.id === 'cocoa';
    liquidNextMat.map = getLiquidTexture(targetStyle);
    liquidNextMat.needsUpdate = true;
    applyLiquidSurfaceFinish(liquidNextMat, targetStyle);
    liquidNextMat.opacity = 0;
    sceneCrossfade = { active: true, elapsed: 0, style: targetStyle };

    updateLayoutTargets(nextScene, rememberedDrink);
    ensureAnimating();
  }

  function triggerDrinkSwitch(drink) {
    rememberedDrink = drink;
    targetLightMood = DRINK_LIGHT_MOODS[drink.liquidStyle] || DRINK_LIGHT_MOODS.rosetta;
    ensureAnimating();

    if (prefersReducedMotion) {
      liquidMat.map = getLiquidTexture(drink.liquidStyle);
      liquidMat.needsUpdate = true;
      applyLiquidSurfaceFinish(liquidMat, drink.liquidStyle);
      cocoaMarshmallowsGroup.visible = drink.id === 'cocoa' && currentScene !== 0;
      if (drink.cupScale) {
        cupSprings.volXZ.set(drink.cupScale.xz);
        cupSprings.volY.set(drink.cupScale.y);
      }
      setIngredients(drink.ingredients);
      explodeTarget = currentScene === 1 ? 1 : 0;
      renderer.render(scene, camera);
      return;
    }

    sceneCrossfade.active = false;
    pendingDrink = drink;
    explodeTarget = 0;

    if (stirActive && stirElapsed >= 0.48 && stirElapsed < 1.62) {
      // Spoon is already inside the cup — smoothly retarget without vanishing or teleporting
      if (liquidNextMat.opacity > 0.55) {
        liquidMat.map = liquidNextMat.map;
        liquidMat.needsUpdate = true;
        liquidNextMat.opacity = 0;
      }
      stirElapsed = 0.68;
      stirSwapped = false;
      return;
    }
    if (stirActive && stirElapsed >= 1.62) {
      // Spoon was lifting out — smoothly dip back in
      stirElapsed = 0.42;
      stirSwapped = false;
      return;
    }

    stirActive = true;
    stirElapsed = 0;
    stirSwapped = false;
    cupSprings.y.impulse(-0.20);
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (tetherSvg) {
      tetherSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    }
    updateLayoutTargets(currentScene, rememberedDrink);
    const slots = getIngredientSlots(activeIngredients.length);
    activeIngredients.forEach((ing, idx) => {
      if (slots[idx]) ing.targetPos.copy(slots[idx]);
      ing.pillHalfW = 0;
    });
    if (currentScene <= 2) {
      renderer.render(scene, camera);
    }
  }

  // Tactile horizontal drag-to-spin & tap-to-swirl on 3D canvas
  let userSpinVelocity = 0;
  let tactileRippleTimer = 0;
  let canvasDrag = { active: false, pointerId: null, startX: 0, lastX: 0, startY: 0, moved: false };

  window.addEventListener('pointermove', (e) => {
    if (currentScene > 2) return;
    pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    if (canvasDrag.active && (canvasDrag.pointerId === null || e.pointerId === canvasDrag.pointerId)) {
      const dx = e.clientX - canvasDrag.lastX;
      canvasDrag.lastX = e.clientX;
      if (Math.hypot(e.clientX - canvasDrag.startX, e.clientY - canvasDrag.startY) > 6) {
        canvasDrag.moved = true;
      }
      if (Math.abs(e.clientX - canvasDrag.startX) > Math.abs(e.clientY - canvasDrag.startY)) {
        userSpinVelocity = THREE.MathUtils.clamp(dx * 0.14, -7.5, 7.5);
      }
    }
  }, { passive: true });

  canvas.addEventListener('pointerdown', (e) => {
    if (currentScene > 2 || canvasDrag.active) return;
    canvasDrag = { active: true, pointerId: e.pointerId, startX: e.clientX, lastX: e.clientX, startY: e.clientY, moved: false };
  }, { passive: true });

  function finishCanvasDrag(e, cancelled = false) {
    if (!canvasDrag.active) return;
    if (e && canvasDrag.pointerId !== null && e.pointerId !== canvasDrag.pointerId) return;
    const wasTap = !cancelled && !canvasDrag.moved;
    canvasDrag.active = false;
    canvasDrag.pointerId = null;
    if (wasTap && (currentScene === 0 || currentScene === 1) && !stirActive && !prefersReducedMotion) {
      // Tactile cup tap: gentle liquid swirl + concentric surface ripple + soft spring bounce
      liquidVortexSpeed = Math.min(4.8, liquidVortexSpeed + 2.8);
      tactileRippleTimer = 0.65;
      cupSprings.y.impulse(-0.085);
      cupSprings.scale.impulse(0.09);
      ensureAnimating();
    }
  }

  window.addEventListener('pointerup', (e) => finishCanvasDrag(e, false), { passive: true });
  window.addEventListener('pointercancel', (e) => finishCanvasDrag(e, true), { passive: true });

  // ==================== MAIN ANIMATION LOOP ====================
  let lastTime = 0;
  const projVec = new THREE.Vector3();
  const anchorVec = new THREE.Vector3();

  function ensureAnimating() {
    if (document.hidden || rafId !== null) return;
    lastTime = 0;
    rafId = requestAnimationFrame(animate);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && currentScene <= 2) {
      ensureAnimating();
    }
  });

  function animate(now) {
    if (document.hidden) {
      rafId = null;
      return;
    }

    // Suspend 3D physics & WebGL render loop cleanly while covered by Sheets 3 & 4
    if (currentScene > 2 && hideAfterScene3At && now > hideAfterScene3At && explodeAmount < 0.01) {
      hideAllIngredientOverlays();
      rafId = null;
      return;
    }

    rafId = requestAnimationFrame(animate);
    const dt = lastTime ? Math.max(0, Math.min((now - lastTime) / 1000, 0.05)) : 1 / 60;
    lastTime = now;
    const t = now * 0.001;

    // Smooth drink-keyed lighting mood lerp (clamped strictly to [0, 1])
    const lightLerp = Math.max(0, Math.min(1, 1 - Math.pow(0.04, dt)));
    rimLight.color.lerp(targetLightMood.rim, lightLerp);
    fillLight.color.lerp(targetLightMood.fill, lightLerp);
    rimLight.intensity += (targetLightMood.rimI - rimLight.intensity) * lightLerp;
    fillLight.intensity += (targetLightMood.fillI - fillLight.intensity) * lightLerp;

    spinBurst *= Math.pow(0.08, dt);
    userSpinVelocity *= Math.pow(0.06, dt);
    const rotStep = (cupSpinVelocity + spinBurst + (currentScene <= 1 ? userSpinVelocity : 0)) * dt;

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
        applyLiquidSurfaceFinish(liquidMat, sceneCrossfade.style);
        liquidNextMat.opacity = 0;
        sceneCrossfade.active = false;
      }
    }

    // 5-Phase Barista Teaspoon Stirring Timeline
    let spoonInCup = false;
    let spoonTipX = 0;
    let spoonTipZ = 0;
    let spoonVelX = 0;
    let spoonVelZ = 0;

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

        spoonInCup = true;
        spoonTipX = sx;
        spoonTipZ = sz;
        const spoonLen = Math.hypot(sx, sz) || 1;
        spoonVelX = -sz / spoonLen;
        spoonVelZ = sx / spoonLen;

        spoonGroup.visible = true;
        spoonMat.opacity = 1;
        spoonGroup.scale.setScalar(1);
        spoonGroup.position.set(sx, cupRimLocalY - 0.035, sz);
        spoonGroup.rotation.set(-sz * 0.44, 0, -0.16 + sx * 0.44);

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
          applyLiquidSurfaceFinish(liquidNextMat, pendingDrink.liquidStyle);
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
        spoonGroup.position.set(0.16 * p, (cupRimLocalY - 0.035) + p * 2.35, 0);
        spoonGroup.rotation.set(0.08 * p, 0, -0.20 * (1 - p * 0.5));
        liquidVortexSpeed *= Math.pow(0.15, dt);
        for (const rp of ripples) rp.mat.opacity = 0;

        if (pendingDrink && liquidNextMat.opacity > 0.95) {
          liquidMat.map = liquidNextMat.map;
          liquidMat.needsUpdate = true;
          applyLiquidSurfaceFinish(liquidMat, pendingDrink.liquidStyle);
          liquidNextMat.opacity = 0;
        }
      } else {
        spoonGroup.visible = false;
        spoonMat.opacity = 1;
        stirActive = false;
        if (pendingDrink) {
          liquidMat.map = getLiquidTexture(pendingDrink.liquidStyle);
          liquidMat.needsUpdate = true;
          applyLiquidSurfaceFinish(liquidMat, pendingDrink.liquidStyle);
          liquidNextMat.opacity = 0;
          pendingDrink = null;
        }
        cupSprings.scale.impulse(0.42);
        cupSprings.y.impulse(0.30);
        if (currentScene === 1) explodeTarget = 1;
      }
    } else {
      liquidVortexSpeed *= Math.pow(0.08, dt);
      if (tactileRippleTimer > 0) {
        tactileRippleTimer = Math.max(0, tactileRippleTimer - dt);
        const tp = 1 - tactileRippleTimer / 0.65;
        for (const rp of ripples) {
          const rpP = Math.min(1, tp * 1.3 + rp.phase * 0.45);
          rp.mesh.scale.setScalar(1 + rpP * 3.2);
          rp.mat.opacity = Math.sin(rpP * Math.PI) * 0.22 * (1 - tp);
        }
      } else {
        for (const rp of ripples) rp.mat.opacity = 0;
      }
    }

    // Free-floating & stirring physics for cylindrical marshmallows in cocoa
    if (cocoaMarshmallowsGroup.visible && !prefersReducedMotion) {
      const maxR = liquidRadius - 0.13;
      for (let i = 0; i < cupMarshmallowMeshes.length; i++) {
        const m = cupMarshmallowMeshes[i];

        // Gentle free-floating sinusoidal surface drift
        m.vx += Math.sin(t * 0.72 + m.phase) * 0.065 * dt;
        m.vz += Math.cos(t * 0.64 + m.phase * 1.3) * 0.065 * dt;

        // Tangential vortex swirl matching the spoon's (-z, +x) clockwise orbit
        if (liquidVortexSpeed > 0.04) {
          const dist = Math.hypot(m.x, m.z) + 0.04;
          const swirlFactor = liquidVortexSpeed * 1.15;
          m.vx += (-m.z / dist) * swirlFactor * dt;
          m.vz += (m.x / dist) * swirlFactor * dt;
        }

        // Direct radial separation + forward wake drag from moving teaspoon tip
        if (spoonInCup) {
          const dxS = m.x - spoonTipX;
          const dzS = m.z - spoonTipZ;
          const dS = Math.hypot(dxS, dzS);
          if (dS < 0.32) {
            const wake = ((0.32 - dS) / 0.32) * 3.4 * dt;
            m.vx += spoonVelX * wake;
            m.vz += spoonVelZ * wake;
            if (dS < 0.22 && dS > 0.001) {
              const push = ((0.22 - dS) / 0.22) * 3.2 * dt;
              m.vx += (dxS / dS) * push;
              m.vz += (dzS / dS) * push;
            }
          }
        }

        // Soft damping
        const damp = Math.pow(0.28, dt);
        m.vx *= damp;
        m.vz *= damp;
        m.x += m.vx * dt;
        m.z += m.vz * dt;

        // Cup wall boundary bounce
        const rNow = Math.hypot(m.x, m.z);
        if (rNow > maxR && rNow > 0.001) {
          const nx = m.x / rNow;
          const nz = m.z / rNow;
          m.x = nx * maxR;
          m.z = nz * maxR;
          const dot = m.vx * nx + m.vz * nz;
          if (dot > 0) {
            m.vx -= 1.5 * dot * nx;
            m.vz -= 1.5 * dot * nz;
          }
        }
      }

      // Pairwise soft repulsion so marshmallows never overlap
      const minDist = 0.155;
      for (let i = 0; i < cupMarshmallowMeshes.length; i++) {
        for (let j = i + 1; j < cupMarshmallowMeshes.length; j++) {
          const a = cupMarshmallowMeshes[i];
          const b = cupMarshmallowMeshes[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const d = Math.hypot(dx, dz);
          if (d < minDist && d > 0.0001) {
            const overlap = (minDist - d) * 0.5;
            const nx = dx / d;
            const nz = dz / d;
            a.x -= nx * overlap;
            a.z -= nz * overlap;
            b.x += nx * overlap;
            b.z += nz * overlap;
          }
        }
      }

      // Apply updated surface coordinates, bobbing & rocking
      for (const m of cupMarshmallowMeshes) {
        const stirLift = Math.min(0.018, liquidVortexSpeed * 0.003);
        m.mesh.position.set(
          m.x,
          m.baseY + Math.sin(t * 1.65 + m.phase) * (0.007 + stirLift),
          m.z
        );
        m.spinY -= (0.16 + liquidVortexSpeed * 0.65) * dt;
        m.mesh.rotation.set(
          m.tiltX + Math.sin(t * 1.4 + m.phase) * (0.08 + stirLift * 5),
          m.spinY,
          m.tiltZ + Math.cos(t * 1.2 + m.phase) * (0.08 + stirLift * 5)
        );
      }
    }

    if (!prefersReducedMotion && liquidVortexSpeed > 0.01) {
      liquidMesh.rotation.z -= liquidVortexSpeed * dt;
      liquidNextMesh.rotation.z -= liquidVortexSpeed * dt;
    }

    // Exploded Ingredients: Vortex Recall + Staggered Parabolic Fountain + Calm Lissajous Float
    explodeAmount += (explodeTarget - explodeAmount) * (1 - Math.pow(0.0018, dt));
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const isMobile = w < 768;
    const cupLaunchY = -0.682 + cupRimLocalY * vY;

    const visiblePills = [];
    const minTop = isMobile ? (h < 740 ? 204 : 236) : 44;
    const maxBottom = isMobile ? h - 166 : h - 86;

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
      const targetIngScale = isMobile ? 0.96 : 0.88;
      ing.mesh.scale.setScalar(THREE.MathUtils.lerp(0.02, targetIngScale, localExp));
      ing.mesh.rotation.y += dt * (0.52 + (1 - localExp) * 2.2);
      ing.mesh.rotation.z = Math.sin(t * 1.1 + ing.phase) * 0.07;

      if (ing.pill) {
        if (localExp > 0.62 && currentScene === 1) {
          ing.mesh.getWorldPosition(anchorVec);
          projVec.copy(anchorVec);
          anchorVec.y -= isMobile ? 0.06 : 0.14;
          projVec.y -= isMobile ? 0.24 : 0.42;

          anchorVec.project(camera);
          projVec.project(camera);

          const ax = (anchorVec.x * 0.5 + 0.5) * w;
          const ay = (-anchorVec.y * 0.5 + 0.5) * h;

          if (!ing.pillHalfW) {
            ing.pillHalfW = Math.max(44, (ing.pill.offsetWidth || 110) * 0.5);
          }
          const marginX = isMobile ? 10 : 24;
          const minLeft = ing.pillHalfW + marginX;
          const maxRight = Math.max(minLeft, w - ing.pillHalfW - marginX);

          const sx = Math.max(minLeft, Math.min(maxRight, (projVec.x * 0.5 + 0.5) * w));
          const sy = Math.max(minTop, Math.min(maxBottom, (-projVec.y * 0.5 + 0.5) * h));
          visiblePills.push({ ing, ax, ay, sx, sy, halfW: ing.pillHalfW });
        } else {
          ing.pill.classList.remove('is-visible');
          if (ing.tetherLine) ing.tetherLine.classList.remove('is-visible');
          if (ing.tetherDot) ing.tetherDot.classList.remove('is-visible');
        }
      }
    }

    // 2D collision-free Y-separation pass so ingredient pills never overlap on narrow 375px screens
    if (visiblePills.length > 1) {
      visiblePills.sort((a, b) => a.sy - b.sy);
      const minGapY = 36;
      const minGapX = 8;
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < visiblePills.length; i++) {
          for (let j = i + 1; j < visiblePills.length; j++) {
            const a = visiblePills[i];
            const b = visiblePills[j];
            const overlapX = Math.abs(a.sx - b.sx) < (a.halfW + b.halfW + minGapX);
            const overlapY = (b.sy - a.sy) < minGapY;
            if (overlapX && overlapY) {
              const pushedB = a.sy + minGapY;
              if (pushedB <= maxBottom) {
                b.sy = pushedB;
              } else {
                b.sy = maxBottom;
                a.sy = Math.max(minTop, b.sy - minGapY);
              }
            }
          }
        }
      }
    }

    for (const vp of visiblePills) {
      const { ing, ax, ay, sx, sy } = vp;
      ing.pill.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, 0)`;
      ing.pill.classList.add('is-visible');

      if (ing.tetherLine && ing.tetherDot) {
        if (sy > ay + 10) {
          ing.tetherLine.setAttribute('x1', ax.toFixed(1));
          ing.tetherLine.setAttribute('y1', ay.toFixed(1));
          ing.tetherLine.setAttribute('x2', sx.toFixed(1));
          ing.tetherLine.setAttribute('y2', (sy + 2).toFixed(1));
          ing.tetherDot.setAttribute('cx', ax.toFixed(1));
          ing.tetherDot.setAttribute('cy', ay.toFixed(1));
          ing.tetherLine.classList.add('is-visible');
          ing.tetherDot.classList.add('is-visible');
        } else {
          ing.tetherLine.classList.remove('is-visible');
          ing.tetherDot.classList.remove('is-visible');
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
      dessertPivot.rotation.y += (0.28 + spinBurst * 0.22 + (currentScene === 2 ? userSpinVelocity : 0)) * dt;
    }

    if (currentScene <= 2) {
      renderer.render(scene, camera);
    }
  }

  resize();
  renderer.render(scene, camera);
  window.addEventListener('resize', resize);
  ensureAnimating();

  return {
    setScene,
    triggerDrinkSwitch,
    updateIngredientName(kinds, newName) {
      updateIngredientName(kinds, newName);
      for (const item of activeIngredients) item.pillHalfW = 0;
    },
    setDessert,
    resize
  };
}
