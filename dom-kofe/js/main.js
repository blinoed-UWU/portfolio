import { createCoffee3D } from './coffee3d.js?v=20261217b';
import { createSymbolsBg } from './symbols-bg.js?v=20261217b';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ==================== DATA ====================
const DRINKS = [
  {
    id: 'cappuccino',
    name: 'Капучино',
    badge: 'Классика',
    price: 250,
    volume: '250 мл',
    desc: 'Эспрессо на свежеобжаренной арабике, тёплое молоко и плотная бархатная пенка.',
    liquidStyle: 'rosetta',
    cupScale: { xz: 1.0, y: 1.0 },
    ingredients: [
      { kind: 'bean', name: 'Зерно', amount: '18 г' },
      { kind: 'milk', name: 'Молоко', amount: '150 мл' },
      { kind: 'foam', name: 'Молочная пенка', amount: '60 мл' }
    ]
  },
  {
    id: 'espresso',
    name: 'Эспрессо',
    badge: 'Плотный',
    price: 150,
    volume: '40 мл',
    desc: 'Чистый шот собственной обжарки с орехово-шоколадным послевкусием и стаканом воды.',
    liquidStyle: 'espresso',
    cupScale: { xz: 0.72, y: 0.72 },
    ingredients: [
      { kind: 'beans2', name: 'Двойное зерно', amount: '19 г' },
      { kind: 'water', name: 'Вода', amount: '40 мл' }
    ]
  },
  {
    id: 'americano',
    name: 'Американо',
    badge: 'Лёгкий',
    price: 170,
    volume: '220 мл',
    desc: 'Двойной эспрессо, смягчённый горячей фильтрованной водой. Можно со льдом.',
    liquidStyle: 'americano',
    cupScale: { xz: 0.94, y: 0.98 },
    ingredients: [
      { kind: 'bean', name: 'Зерно', amount: '18 г' },
      { kind: 'water', name: 'Горячая вода', amount: '180 мл' }
    ]
  },
  {
    id: 'flatwhite',
    name: 'Флэт уайт',
    badge: 'Баланс',
    price: 290,
    volume: '200 мл',
    desc: 'Двойная порция эспрессо и тонкое шёлковое молоко без лишней пены.',
    liquidStyle: 'tulip',
    cupScale: { xz: 0.90, y: 0.84 },
    ingredients: [
      { kind: 'beans2', name: 'Двойной шот эспрессо', amount: '36 мл' },
      { kind: 'milk', name: 'Молоко', amount: '140 мл' },
      { kind: 'foam', name: 'Молочная пенка', amount: '24 мл' }
    ]
  },
  {
    id: 'latte',
    name: 'Латте',
    badge: 'Мягкий',
    price: 280,
    volume: '320 мл',
    desc: 'Большой сливочный напиток для неспешных разговоров и мягкой карамельной ноты.',
    liquidStyle: 'heart',
    cupScale: { xz: 1.06, y: 1.26 },
    ingredients: [
      { kind: 'bean', name: 'Шот эспрессо', amount: '18 г' },
      { kind: 'milkTall', name: 'Тёплое молоко', amount: '240 мл' },
      { kind: 'caramel', name: 'Карамель', amount: '10 г' }
    ]
  },
  {
    id: 'lavender-raf',
    name: 'Раф с лавандой',
    badge: 'Фирменный',
    price: 350,
    volume: '280 мл',
    desc: 'Взбитые сливки, эспрессо и домашний сироп, который мы варим из настоящих цветов лаванды.',
    liquidStyle: 'lavender',
    cupScale: { xz: 1.10, y: 1.14 },
    ingredients: [
      { kind: 'bean', name: 'Шот эспрессо', amount: '18 г' },
      { kind: 'cream', name: 'Сливки', amount: '180 мл' },
      { kind: 'lavender', name: 'Лаванда', amount: 'сироп' }
    ]
  },
  {
    id: 'cocoa',
    name: 'Какао',
    badge: 'Без кофеина',
    price: 240,
    volume: '260 мл',
    desc: 'Густой тёмный какао на цельном молоке с мягким маршмеллоу сверху.',
    liquidStyle: 'cocoa',
    cupScale: { xz: 1.04, y: 1.06 },
    ingredients: [
      { kind: 'cocoa', name: 'Какао-бобы', amount: '25 г' },
      { kind: 'milk', name: 'Молоко', amount: '210 мл' },
      { kind: 'marshmallow', name: 'Маршмеллоу', amount: '20 г' }
    ]
  }
];

const MILK_OPTIONS = [
  { id: 'regular', label: 'Обычное', pill: 'Молоко', extra: 0 },
  { id: 'lactose-free', label: 'Безлактозное', pill: 'Безлактозное молоко', extra: 40 },
  { id: 'oat', label: 'Овсяное', pill: 'Овсяное молоко', extra: 50 },
  { id: 'almond', label: 'Миндальное', pill: 'Миндальное молоко', extra: 60 },
  { id: 'coconut', label: 'Кокосовое', pill: 'Кокосовое молоко', extra: 60 }
];

const DESSERTS = [
  {
    id: 'chocolate_cake',
    name: 'Шоколадный бенто-торт',
    price: 260,
    sugar: '18 г',
    weight: '135 г',
    kcal: '390 ккал',
    desc: 'Компактный бисквитный бенто-торт с тёмным шоколадным ганашем и кремовой окантовкой.'
  },
  {
    id: 'tiramisu',
    name: 'Тирамису',
    price: 240,
    sugar: '13 г',
    weight: '125 г',
    kcal: '310 ккал',
    desc: 'Савоярди, пропитанные нашим утренним эспрессо, крем маскарпоне и какао.'
  },
  {
    id: 'croissant',
    name: 'Круассан',
    price: 190,
    sugar: '9 г',
    weight: '85 г',
    kcal: '320 ккал',
    desc: 'Воздушное слоёное тесто на фермерском сливочном масле с хрустящей золотистой корочкой.'
  }
];

const CORNERS = [
  {
    img: 'img/photo-kitchen.jpg',
    alt: 'Открытая кухня и выпечка в Доме Кофе',
    caption: 'Открытая кухня — здесь каждое утро выпекаем круассаны и бенто-торты.'
  },
  {
    img: 'img/photo-armchair.jpg',
    alt: 'Деревянные столы и тёплая внутренняя обстановка зала',
    caption: 'Внутренняя обстановка — живые деревянные столы, мягкий свет и тишина для бесед.'
  },
  {
    img: 'img/photo-roaster.jpg',
    alt: 'Свежеобжаренное зерно сыплется из ростера',
    caption: 'Наш ростер: обжариваем зерно небольшими партиями прямо в зале.'
  },
  {
    img: 'img/photo-facade.jpg',
    alt: 'Вид снаружи на фасад кофейни Дом Кофе',
    caption: 'Вид снаружи на Пушкина, 12 — тёплая витрина и аромат свежего кофе с улицы.'
  }
];

const REVIEWS = [
  {
    author: 'Анна К.',
    tag: 'постоянный гость',
    order: 'Капучино + Круассан',
    quote: 'Пришла за капучино, осталась на два часа. Хрустящий круассан, тёплый зал, тишина — домой с неохотой собиралась.'
  },
  {
    author: 'Дмитрий',
    tag: 'ценитель обжарки',
    order: 'Раф с лавандой',
    quote: 'Лучший раф с лавандой в городе. Спорить не буду — просто приходите и пробуйте.'
  },
  {
    author: 'Марина и Олег',
    tag: 'кофе-брейк на свадьбу',
    order: 'Выездной бар на 45 гостей',
    quote: 'Заказывали кофе-брейк на праздник. Гости до сих пор спрашивают, кто варил кофе — торт почти не ели.'
  },
  {
    author: 'Ольга П.',
    tag: 'пишет в тетрадь второй раз',
    order: 'Эспрессо + Тирамису',
    quote: 'Живая кофейня — слышно, как зерно обжаривается, и этот звук стоит дороже любой вывески.'
  },
  {
    author: 'Кирилл С.',
    tag: 'утренний гость',
    order: 'Флэт уайт',
    quote: 'Работаю рядом, захожу к восьми. У них уже пахнет свежей обжаркой — так и начинается мой день.'
  },
  {
    author: 'Наташа',
    tag: 'приходит с мамой',
    order: 'Латте + Бенто-торт',
    quote: 'Шоколадный бенто-торт просто тает во рту, а ещё по утрам здесь пекут свежие круассаны.'
  }
];

// ==================== INITIALIZE 3D & SYMBOLS ====================
const coffee3D = createCoffee3D({
  canvas: document.getElementById('coffee-canvas'),
  labelsContainer: document.getElementById('ingredient-labels'),
  prefersReducedMotion
});

const symbolsBg3 = createSymbolsBg(document.getElementById('symbols-canvas-3'), prefersReducedMotion);
const symbolsBg4 = createSymbolsBg(document.getElementById('symbols-canvas-4'), prefersReducedMotion);

// ==================== SCENE CONTROLLER ====================
const TOTAL_SCENES = 5;
let currentScene = 0;
let isTransitioning = false;
let activeDrinkIdx = 0;
let activeDessertIdx = 0;

const backdropEl = document.getElementById('backdrop-layer');
const sheetStackEl = document.getElementById('sheet-stack');
const sceneDotsNavEl = document.getElementById('scene-dots');
const sceneEls = Array.from({ length: TOTAL_SCENES }, (_, i) => document.getElementById(`scene-${i}`));
const dotEls = Array.from(document.querySelectorAll('.scene-dot'));
const heroTitleWrap = document.getElementById('hero-title-wrap');
const sceneHideTimers = new Array(TOTAL_SCENES).fill(null);

// Gate initial handwritten SVG draw on Marck Script font readiness (with 600ms timeout fallback) to prevent cursive FOUT jump
let heroDrawnOnce = false;
function triggerHeroDraw() {
  if (heroDrawnOnce) return;
  heroDrawnOnce = true;
  requestAnimationFrame(() => {
    heroTitleWrap?.classList.add('is-drawn');
  });
}
if (document.fonts && document.fonts.ready) {
  Promise.race([
    document.fonts.ready,
    new Promise((resolve) => setTimeout(resolve, 600))
  ]).then(triggerHeroDraw);
} else {
  triggerHeroDraw();
}

function updateSceneUI(next, prev) {
  // Backdrop & adaptive step-dots tone
  const isWarmScene = next === 1 || next === 2;
  backdropEl?.classList.toggle('is-warm', isWarmScene);
  backdropEl?.classList.toggle('is-sweet', next === 2);
  sceneDotsNavEl?.classList.toggle('is-warm', isWarmScene);
  sceneDotsNavEl?.classList.toggle('is-light', next >= 3);

  // Sheet stack pointer-events
  if (sheetStackEl) {
    sheetStackEl.setAttribute('aria-hidden', String(next < 3));
  }

  sceneEls.forEach((el, idx) => {
    if (!el) return;
    if (sceneHideTimers[idx]) {
      clearTimeout(sceneHideTimers[idx]);
      sceneHideTimers[idx] = null;
    }

    if (idx < 3) {
      if (idx === next) {
        el.hidden = false;
        requestAnimationFrame(() => el.classList.add('is-active'));
      } else {
        el.classList.remove('is-active');
        sceneHideTimers[idx] = setTimeout(() => {
          sceneHideTimers[idx] = null;
          if (currentScene !== idx) el.hidden = true;
        }, 480);
      }
    } else {
      // Overlapping sheets (Scenes 3 & 4)
      if (next >= idx) {
        el.hidden = false;
        requestAnimationFrame(() => {
          el.classList.add('is-active');
          el.classList.toggle('is-under', next > idx);
        });
      } else {
        el.classList.remove('is-active', 'is-under');
        sceneHideTimers[idx] = setTimeout(() => {
          sceneHideTimers[idx] = null;
          if (currentScene < idx) el.hidden = true;
        }, 680);
      }
    }
  });

  dotEls.forEach((dot, idx) => {
    const active = idx === next;
    dot.classList.toggle('active', active);
    if (active) dot.setAttribute('aria-current', 'step');
    else dot.removeAttribute('aria-current');
  });

  // Update theme-color meta
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', next === 1 || next === 2 ? '#2B1E16' : '#FFFFFF');
  }

  // Activate roulettes, symbol canvases, and floating reviews ONLY on their active scenes
  coffeeRoulette?.setActive(next === 1);
  dessertRoulette?.setActive(next === 2);
  symbolsBg3.setActive(next === 3);
  symbolsBg4.setActive(next === 4);
  if (next === 3) {
    symbolsBg3.resize();
    startFloatingReviewsLoop();
  } else {
    stopFloatingReviewsLoop();
  }
  if (next === 4) symbolsBg4.resize();

  // Re-trigger handwritten animation cleanly on reverse to Scene 0
  if (next === 0 && prev > 0 && heroTitleWrap && !prefersReducedMotion) {
    heroTitleWrap.classList.remove('is-drawn');
    void heroTitleWrap.offsetWidth;
    heroTitleWrap.classList.add('is-drawn');
  }
}

function goToScene(targetIdx) {
  const clamped = Math.max(0, Math.min(TOTAL_SCENES - 1, targetIdx));
  if (clamped === currentScene || isTransitioning) return;

  const prev = currentScene;
  currentScene = clamped;
  isTransitioning = true;

  coffee3D.setScene(clamped, prev, getDrinkWithMilk(DRINKS[activeDrinkIdx]));
  updateSceneUI(clamped, prev);

  setTimeout(() => {
    isTransitioning = false;
  }, prefersReducedMotion ? 160 : 620);
}

// Dots & Scroll Cue
dotEls.forEach((dot) => {
  dot.addEventListener('click', () => {
    goToScene(Number(dot.dataset.goto || '0'));
  });
});

document.getElementById('scroll-cue')?.addEventListener('click', () => goToScene(1));
document.getElementById('back-to-start')?.addEventListener('click', () => goToScene(0));

function canScrollSheet(sheetEl, deltaY) {
  if (!sheetEl || sheetEl.scrollHeight <= sheetEl.clientHeight + 4) return false;
  if (deltaY > 0 && sheetEl.scrollTop + sheetEl.clientHeight < sheetEl.scrollHeight - 4) return true;
  if (deltaY < 0 && sheetEl.scrollTop > 4) return true;
  return false;
}

// Wheel / Touch / Keyboard Navigation
let wheelLockUntil = 0;
let lastWheelPacketAt = 0;
window.addEventListener('wheel', (e) => {
  // Ignore wheel if inside modal or over roulette
  if (!reviewModal.hidden || !orderModal.hidden) return;
  if (e.target.closest('.roulette-dock')) return;

  // In Scenes 3 & 4, allow internal scroll if overflowing on short screens
  if ((currentScene === 3 || currentScene === 4) && canScrollSheet(sceneEls[currentScene], e.deltaY)) {
    return;
  }

  const now = performance.now();
  const gapSincePacket = now - lastWheelPacketAt;
  lastWheelPacketAt = now;

  if (isTransitioning || now < wheelLockUntil || Math.abs(e.deltaY) < 18) return;
  // Prevent a continuous trackpad inertia tail from firing a second transition right after lock expires
  if (gapSincePacket < 140 && now < wheelLockUntil + 320) return;
  wheelLockUntil = now + 860;

  if (e.deltaY > 0) goToScene(currentScene + 1);
  else goToScene(currentScene - 1);
}, { passive: true });

let touchStartY = 0;
let touchStartX = 0;
let touchTracking = false;
window.addEventListener('touchstart', (e) => {
  if (e.touches.length !== 1 || e.target.closest('.roulette-dock, .guests-range, .milk-chips, .mobile-reviews-rail, select, input')) {
    touchTracking = false;
    return;
  }
  touchTracking = true;
  touchStartY = e.changedTouches[0]?.clientY || 0;
  touchStartX = e.changedTouches[0]?.clientX || 0;
}, { passive: true });

window.addEventListener('touchend', (e) => {
  if (!touchTracking) return;
  touchTracking = false;
  if (!reviewModal.hidden || !orderModal.hidden) return;
  if (e.target.closest('.roulette-dock, .guests-range, .milk-chips, .mobile-reviews-rail, select, input')) return;
  const dy = (e.changedTouches[0]?.clientY || 0) - touchStartY;
  const dx = (e.changedTouches[0]?.clientX || 0) - touchStartX;
  if (Math.abs(dy) < 48 || Math.abs(dy) < Math.abs(dx)) return;

  if ((currentScene === 3 || currentScene === 4) && canScrollSheet(sceneEls[currentScene], -dy)) {
    return;
  }

  if (dy < 0) goToScene(currentScene + 1);
  else goToScene(currentScene - 1);
}, { passive: true });

window.addEventListener('touchcancel', () => {
  touchTracking = false;
}, { passive: true });

window.addEventListener('keydown', (e) => {
  if (!reviewModal.hidden || !orderModal.hidden) return;
  if (e.target.closest('input, select, textarea, [role="listbox"], [role="radiogroup"]')) return;
  if (e.key === 'ArrowDown' || e.key === 'PageDown') {
    e.preventDefault();
    goToScene(currentScene + 1);
  } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
    e.preventDefault();
    goToScene(currentScene - 1);
  }
});

// ==================== INTERACTIVE INFINITE CURVED RULER ROULETTES ====================
function createRoulette({ container, itemsEl, items, side, onSelect }) {
  const n = items.length;
  const needleEl = container.querySelector('.roulette-needle');
  let virtualIndex = 0; // Unbounded continuous position
  let targetIndex = 0;  // Unbounded continuous target
  let velocity = 0;     // Spring velocity
  let selectedIndex = 0;
  let isActive = false;
  let rafId = null;

  let isPointerDown = false;
  let isDragging = false;
  let activePointerId = null;
  let dragStartPos = 0;
  let dragStartTarget = 0;
  let lastDragPos = 0;
  let lastDragTime = 0;
  let dragVel = 0;
  let suppressClickUntil = 0;
  let lastWheelAt = 0;
  let detentTimer = null;

  // Populate 72 radial graduated tick marks on the curved SVG ruler
  const ticksGroup = container.querySelector('[data-ruler-ticks]');
  if (ticksGroup) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const totalTicks = 72;
    for (let i = 0; i < totalTicks; i++) {
      const deg = (i / totalTicks) * 360;
      const rad = (deg * Math.PI) / 180;
      const isMajor = i % 6 === 0;
      const isMed = !isMajor && i % 3 === 0;
      const rOuter = 196;
      const rInner = isMajor ? 178 : isMed ? 184 : 190;
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', (Math.cos(rad) * rInner).toFixed(2));
      line.setAttribute('y1', (Math.sin(rad) * rInner).toFixed(2));
      line.setAttribute('x2', (Math.cos(rad) * rOuter).toFixed(2));
      line.setAttribute('y2', (Math.sin(rad) * rOuter).toFixed(2));
      line.setAttribute('class', isMajor ? 'ruler-tick is-major' : isMed ? 'ruler-tick is-medium' : 'ruler-tick');
      ticksGroup.appendChild(line);
    }
  }

  function pulseNeedleDetent() {
    if (!needleEl || prefersReducedMotion) return;
    needleEl.classList.add('is-detent');
    clearTimeout(detentTimer);
    detentTimer = setTimeout(() => {
      needleEl.classList.remove('is-detent');
    }, 210);
  }

  const buttons = items.map((item, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'roulette-item';
    btn.setAttribute('role', 'option');
    btn.innerHTML = `<span>${item.name}</span><span class="roulette-item-price">${item.price} ₽</span>`;
    btn.addEventListener('click', () => {
      if (performance.now() < suppressClickUntil) return;
      let d = ((idx - selectedIndex) % n + n) % n;
      if (d > n / 2) d -= n;
      setTarget(Math.round(targetIndex) + d);
    });
    itemsEl.appendChild(btn);
    return btn;
  });

  function updateSelectionClasses() {
    buttons.forEach((b, i) => {
      const active = i === selectedIndex;
      b.classList.toggle('is-selected', active);
      b.setAttribute('aria-selected', String(active));
    });
  }

  function layoutFrame() {
    const isMobile = window.innerWidth < 768;

    if (ticksGroup) {
      const rotDeg = isMobile
        ? -virtualIndex * 24
        : (side === 'left' ? -1 : 1) * virtualIndex * 25.2;
      ticksGroup.setAttribute('transform', `rotate(${rotDeg.toFixed(2)})`);
    }

    const mobileSpacing = n <= 4 ? 196 : 178;

    buttons.forEach((btn, i) => {
      let diff = ((i - virtualIndex) % n + n) % n;
      if (diff > n / 2) diff -= n;

      if (Math.abs(diff) > 2.65) {
        btn.style.opacity = '0';
        btn.style.pointerEvents = 'none';
        return;
      }

      btn.style.pointerEvents = 'auto';
      const fade = Math.max(0, 1 - Math.abs(diff) * 0.34);
      btn.style.opacity = fade.toFixed(3);

      if (isMobile) {
        const x = diff * mobileSpacing;
        const y = Math.pow(Math.abs(diff), 1.5) * 12;
        const scale = 1 - Math.abs(diff) * 0.14;
        const tiltDeg = diff * 5.2;
        btn.style.zIndex = Math.abs(diff) < 0.35 ? '3' : '1';
        btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${tiltDeg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      } else {
        const ang = diff * 0.44;
        const r = 196;
        const xOffset = (Math.cos(ang) * r) - 118;
        const y = Math.sin(ang) * r;
        const scale = 1 - Math.abs(diff) * 0.09;
        const x = side === 'left' ? Math.max(20, xOffset) : -Math.max(20, xOffset);
        const tiltDeg = (side === 'left' ? 1 : -1) * (ang * 180 / Math.PI) * 0.38;
        btn.style.zIndex = Math.abs(diff) < 0.35 ? '3' : '1';
        btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translateY(-50%) rotate(${tiltDeg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      }
    });
  }

  let lastTime = 0;
  function render(now) {
    rafId = null;
    if (!isActive || document.hidden) return;

    const dt = lastTime ? Math.max(0, Math.min((now - lastTime) / 1000, 0.05)) : 1 / 60;
    lastTime = now;

    if (isDragging) {
      virtualIndex += (targetIndex - virtualIndex) * 0.36;
      velocity = 0;
    } else if (prefersReducedMotion) {
      virtualIndex = targetIndex;
      velocity = 0;
    } else {
      // Critically damped spring toward unbounded targetIndex
      const accel = (targetIndex - virtualIndex) * 150 - velocity * 23;
      velocity += accel * dt;
      virtualIndex += velocity * dt;
    }

    layoutFrame();

    const settled = !isDragging
      && Math.abs(targetIndex - virtualIndex) < 0.0008
      && Math.abs(velocity) < 0.0008;

    if (settled) {
      virtualIndex = targetIndex;
      velocity = 0;
      layoutFrame();
    } else {
      rafId = requestAnimationFrame(render);
    }
  }

  function wakeLoop() {
    if (!isActive || document.hidden || rafId !== null) return;
    lastTime = 0;
    rafId = requestAnimationFrame(render);
  }

  function setTarget(nextUnbounded) {
    targetIndex = nextUnbounded;
    const wrapped = ((Math.round(targetIndex) % n) + n) % n;
    if (wrapped !== selectedIndex) {
      selectedIndex = wrapped;
      pulseNeedleDetent();
      onSelect(items[wrapped], wrapped);
    }
    updateSelectionClasses();
    if (isActive) wakeLoop();
    else {
      virtualIndex = targetIndex;
      layoutFrame();
    }
  }

  container.addEventListener('pointerdown', (e) => {
    if (activePointerId !== null || e.button > 0) return;
    isPointerDown = true;
    isDragging = false;
    activePointerId = e.pointerId;
    const isMobile = window.innerWidth < 768;
    dragStartPos = isMobile ? e.clientX : e.clientY;
    lastDragPos = dragStartPos;
    lastDragTime = performance.now();
    dragVel = 0;
    dragStartTarget = targetIndex;
  });

  container.addEventListener('pointermove', (e) => {
    if (!isPointerDown || e.pointerId !== activePointerId) return;
    const isMobile = window.innerWidth < 768;
    const pos = isMobile ? e.clientX : e.clientY;
    const delta = pos - dragStartPos;

    if (!isDragging && Math.abs(delta) >= 6) {
      isDragging = true;
      try { container.setPointerCapture(e.pointerId); } catch {}
      wakeLoop();
    }

    if (isDragging) {
      const now = performance.now();
      const dtMs = Math.max(8, now - lastDragTime);
      const instVel = (pos - lastDragPos) / dtMs; // px/ms
      dragVel = dragVel * 0.65 + instVel * 0.35;
      lastDragPos = pos;
      lastDragTime = now;
      targetIndex = dragStartTarget - delta / (isMobile ? 74 : 64);
      wakeLoop();
    }
  });

  function finishDrag(e, cancelled = false) {
    if (!isPointerDown || (e && activePointerId !== null && e.pointerId !== activePointerId)) return;
    const wasDragging = isDragging;
    isPointerDown = false;
    isDragging = false;
    if (activePointerId !== null) {
      try {
        if (container.hasPointerCapture?.(activePointerId)) {
          container.releasePointerCapture(activePointerId);
        }
      } catch {}
    }
    activePointerId = null;

    if (wasDragging) {
      suppressClickUntil = performance.now() + 180;
      const flickSteps = cancelled ? 0 : Math.max(-2, Math.min(2, Math.round(-dragVel * 1.4)));
      setTarget(Math.round(targetIndex) + flickSteps);
    }
  }

  container.addEventListener('pointerup', (e) => finishDrag(e, false));
  container.addEventListener('pointercancel', (e) => finishDrag(e, true));
  container.addEventListener('lostpointercapture', () => finishDrag(null, true));

  container.addEventListener('wheel', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const now = performance.now();
    if (now - lastWheelAt < 85 || Math.abs(e.deltaY) < 6) return;
    lastWheelAt = now;
    setTarget(Math.round(targetIndex) + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  // Full keyboard navigation for ARIA listbox (prevents window scene-jump hijack)
  container.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopPropagation();
      setTarget(Math.round(targetIndex) + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      e.stopPropagation();
      setTarget(Math.round(targetIndex) - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      e.stopPropagation();
      let d = ((0 - selectedIndex) % n + n) % n;
      if (d > n / 2) d -= n;
      setTarget(Math.round(targetIndex) + d);
    } else if (e.key === 'End') {
      e.preventDefault();
      e.stopPropagation();
      let d = (((n - 1) - selectedIndex) % n + n) % n;
      if (d > n / 2) d -= n;
      setTarget(Math.round(targetIndex) + d);
    }
  });

  window.addEventListener('resize', () => {
    layoutFrame();
  });

  updateSelectionClasses();
  layoutFrame();

  return {
    step(delta) {
      setTarget(Math.round(targetIndex) + delta);
    },
    setActive(active) {
      isActive = active;
      if (isActive) {
        layoutFrame();
        wakeLoop();
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  };
}

// Coffee Roulette & Milk Picker
const coffeeCardEl = document.getElementById('coffee-card');
const coffeeNameEl = document.getElementById('coffee-name');
const coffeeBadgeEl = document.getElementById('coffee-badge');
const coffeeVolumeEl = document.getElementById('coffee-volume');
const coffeePriceEl = document.getElementById('coffee-price');
const coffeeDescEl = document.getElementById('coffee-desc');
const dessertPairingEl = document.getElementById('dessert-pairing');
const milkPickerEl = document.getElementById('milk-picker');
const milkChipsEl = document.getElementById('milk-chips');

let activeMilkIdx = 0;

function drinkUsesMilk(drink) {
  return Boolean(drink?.ingredients?.some((i) => i.kind === 'milk' || i.kind === 'milkTall'));
}

function getDrinkWithMilk(drink) {
  const milk = MILK_OPTIONS[activeMilkIdx] || MILK_OPTIONS[0];
  if (!drinkUsesMilk(drink)) return drink;
  return {
    ...drink,
    ingredients: drink.ingredients.map((ing) => (
      ing.kind === 'milk' || ing.kind === 'milkTall'
        ? { ...ing, name: milk.pill }
        : ing
    ))
  };
}

function getEffectiveDrinkPrice(drink) {
  const milk = MILK_OPTIONS[activeMilkIdx] || MILK_OPTIONS[0];
  return drink.price + (drinkUsesMilk(drink) ? milk.extra : 0);
}

function syncMilkPickerUI(drink) {
  const usesMilk = drinkUsesMilk(drink);
  if (milkPickerEl) milkPickerEl.hidden = !usesMilk;
  if (!milkChipsEl) return;
  Array.from(milkChipsEl.children).forEach((btn, idx) => {
    const active = idx === activeMilkIdx;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });
}

const dessertPairTotalEl = document.getElementById('dessert-pair-total');

function updatePairTotalDisplay() {
  if (!dessertPairTotalEl) return;
  const drinkPrice = getEffectiveDrinkPrice(DRINKS[activeDrinkIdx]);
  const dessertPrice = DESSERTS[activeDessertIdx]?.price || 0;
  dessertPairTotalEl.textContent = `Пара: ${drinkPrice + dessertPrice} ₽`;
}

if (milkChipsEl) {
  function selectMilk(idx) {
    activeMilkIdx = idx;
    const drink = DRINKS[activeDrinkIdx];
    syncMilkPickerUI(drink);
    if (coffeePriceEl) coffeePriceEl.textContent = `${getEffectiveDrinkPrice(drink)} ₽`;
    coffee3D.updateIngredientName(['milk', 'milkTall'], MILK_OPTIONS[idx].pill);
    updatePairTotalDisplay();
  }

  MILK_OPTIONS.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'milk-chip';
    btn.setAttribute('role', 'radio');
    btn.textContent = opt.extra > 0 ? `${opt.label} +${opt.extra} ₽` : opt.label;
    btn.addEventListener('click', () => selectMilk(idx));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        const next = (idx + 1) % MILK_OPTIONS.length;
        selectMilk(next);
        milkChipsEl.children[next]?.focus();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        const prev = (idx - 1 + MILK_OPTIONS.length) % MILK_OPTIONS.length;
        selectMilk(prev);
        milkChipsEl.children[prev]?.focus();
      }
    });
    milkChipsEl.appendChild(btn);
  });
  syncMilkPickerUI(DRINKS[activeDrinkIdx]);
}

function swapCardText(cardEl, applyFn) {
  if (!cardEl || prefersReducedMotion) {
    applyFn();
    return;
  }
  cardEl.classList.add('is-switching');
  clearTimeout(cardEl._swapTimer);
  cardEl._swapTimer = setTimeout(() => {
    applyFn();
    cardEl.classList.remove('is-switching');
  }, 135);
}

const coffeeRoulette = createRoulette({
  container: document.getElementById('coffee-roulette'),
  itemsEl: document.getElementById('coffee-roulette-items'),
  items: DRINKS,
  side: 'left',
  onSelect(drink, idx) {
    activeDrinkIdx = idx;
    swapCardText(coffeeCardEl, () => {
      if (coffeeNameEl) coffeeNameEl.textContent = drink.name;
      if (coffeeBadgeEl) coffeeBadgeEl.textContent = drink.badge;
      if (coffeeVolumeEl) coffeeVolumeEl.textContent = drink.volume;
      if (coffeePriceEl) coffeePriceEl.textContent = `${getEffectiveDrinkPrice(drink)} ₽`;
      if (coffeeDescEl) coffeeDescEl.textContent = drink.desc;
      if (dessertPairingEl) dessertPairingEl.textContent = `Пара к: ${drink.name}`;
      syncMilkPickerUI(drink);
      updatePairTotalDisplay();
    });
    coffee3D.triggerDrinkSwitch(getDrinkWithMilk(drink));
    updateCateringPreview();
  }
});

// Dessert Roulette
const dessertCardEl = document.getElementById('dessert-card');
const dessertNameEl = document.getElementById('dessert-name');
const dessertPriceEl = document.getElementById('dessert-price');
const dessertDescEl = document.getElementById('dessert-desc');
const dessertSugarEl = document.getElementById('dessert-sugar');
const dessertWeightEl = document.getElementById('dessert-weight');
const dessertKcalEl = document.getElementById('dessert-kcal');

const dessertRoulette = createRoulette({
  container: document.getElementById('dessert-roulette'),
  itemsEl: document.getElementById('dessert-roulette-items'),
  items: DESSERTS,
  side: 'right',
  onSelect(dessert, idx) {
    activeDessertIdx = idx;
    swapCardText(dessertCardEl, () => {
      if (dessertNameEl) dessertNameEl.textContent = dessert.name;
      if (dessertPriceEl) dessertPriceEl.textContent = `${dessert.price} ₽`;
      if (dessertDescEl) dessertDescEl.textContent = dessert.desc;
      if (dessertSugarEl) dessertSugarEl.textContent = dessert.sugar;
      if (dessertWeightEl) dessertWeightEl.textContent = dessert.weight;
      if (dessertKcalEl) dessertKcalEl.textContent = dessert.kcal;
      updatePairTotalDisplay();
    });
    coffee3D.setDessert(dessert.id);
    updateCateringPreview();
  }
});
updatePairTotalDisplay();

document.querySelector('[data-roulette-prev="coffee"]')?.addEventListener('click', () => coffeeRoulette.step(-1));
document.querySelector('[data-roulette-next="coffee"]')?.addEventListener('click', () => coffeeRoulette.step(1));
document.querySelector('[data-roulette-prev="dessert"]')?.addEventListener('click', () => dessertRoulette.step(-1));
document.querySelector('[data-roulette-next="dessert"]')?.addEventListener('click', () => dessertRoulette.step(1));

// ==================== SCENE 3: CORNERS & FLOATING REVIEWS ====================
const cornerImgEl = document.getElementById('corner-img');
const cornerCaptionEl = document.getElementById('corner-caption');
const cornerTabs = Array.from(document.querySelectorAll('.corner-tab'));
let cornerSwapTimer = null;

cornerTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const idx = Number(tab.dataset.corner || '0');
    const item = CORNERS[idx];
    if (!item) return;

    cornerTabs.forEach((t, i) => {
      const active = i === idx;
      t.classList.toggle('active', active);
      t.setAttribute('aria-pressed', String(active));
    });

    if (cornerImgEl) {
      clearTimeout(cornerSwapTimer);
      cornerImgEl.classList.add('is-swapping');
      cornerSwapTimer = setTimeout(() => {
        cornerImgEl.src = item.img;
        cornerImgEl.alt = item.alt;
        cornerImgEl.classList.remove('is-swapping');
      }, 150);
    }
    if (cornerCaptionEl) cornerCaptionEl.textContent = item.caption;
  });
});

// Floating Reviews in Background of Scene 3 (Desktop >= 1220px) + Mobile/Tablet Snap Rail
const floatingContainer = document.getElementById('floating-reviews');
const mobileReviewsRail = document.getElementById('mobile-reviews-rail');
const reviewCards = [];
const anchors = [
  { side: 'left', ry: 0.13 },
  { side: 'right', ry: 0.13 },
  { side: 'left', ry: 0.44 },
  { side: 'right', ry: 0.44 },
  { side: 'left', ry: 0.75 },
  { side: 'right', ry: 0.75 }
];

REVIEWS.forEach((rev, idx) => {
  const cardMarkup = `
    <p class="review-float-text">«${rev.quote}»</p>
    <div class="review-float-meta">
      <span class="review-float-author">${rev.author}</span>
      <span>${rev.order}</span>
    </div>
  `;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'review-float';
  btn.setAttribute('aria-label', `Отзыв от ${rev.author}. Нажмите, чтобы прочитать полностью`);
  btn.innerHTML = cardMarkup;
  btn.addEventListener('click', () => openReviewModal(idx));
  floatingContainer?.appendChild(btn);

  const mBtn = document.createElement('button');
  mBtn.type = 'button';
  mBtn.className = 'mobile-review-card';
  mBtn.setAttribute('aria-label', `Отзыв от ${rev.author}. Нажмите, чтобы прочитать полностью`);
  mBtn.innerHTML = cardMarkup;
  mBtn.addEventListener('click', () => openReviewModal(idx));
  mobileReviewsRail?.appendChild(mBtn);

  reviewCards.push({
    el: btn,
    anchor: anchors[idx % anchors.length],
    phase: idx * 1.15,
    driftTime: 0,
    speed: 1,
    paused: false
  });

  btn.addEventListener('pointerenter', () => { reviewCards[idx].paused = true; });
  btn.addEventListener('pointerleave', () => { reviewCards[idx].paused = false; });
});

let reviewsRafId = null;
let lastReviewsNow = 0;

function layoutFloatingReviews(dt) {
  if (!floatingContainer || window.innerWidth < 1220) return;

  const w = window.innerWidth;
  const h = window.innerHeight;
  const cardW = 248;
  const centerHalf = 324; // half of 600px .corners-stage + 24px visual buffer
  const leftZoneMax = Math.max(20, (w * 0.5) - centerHalf - cardW);
  const rightZoneMin = Math.min(w - cardW - 20, (w * 0.5) + centerHalf);

  reviewCards.forEach((c, idx) => {
    const targetSpeed = (prefersReducedMotion || c.paused) ? 0 : 1;
    c.speed += (targetSpeed - c.speed) * Math.min(1, dt * 8);
    c.driftTime += dt * 0.55 * c.speed;

    const baseX = c.anchor.side === 'left'
      ? Math.min(leftZoneMax, 24 + (idx % 3) * 10)
      : Math.max(rightZoneMin, w - cardW - 24 - (idx % 3) * 10);
    const baseY = Math.max(46, Math.min(h - 156, c.anchor.ry * (h - 130)));
    const dx = prefersReducedMotion ? 0 : Math.sin(c.driftTime + c.phase) * 12;
    const dy = prefersReducedMotion ? 0 : Math.cos(c.driftTime * 0.85 + c.phase) * 11;
    const clampedX = c.anchor.side === 'left'
      ? Math.max(14, Math.min(leftZoneMax, baseX + dx))
      : Math.max(rightZoneMin, Math.min(w - cardW - 14, baseX + dx));
    const clampedY = Math.max(42, Math.min(h - 152, baseY + dy));
    const tilt = prefersReducedMotion ? 0 : Math.sin(c.driftTime * 0.6 + idx) * 1.4;
    c.el.style.transform = `translate3d(${Math.round(clampedX)}px, ${Math.round(clampedY)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
  });
}

function animateFloatingReviews(now) {
  if (currentScene !== 3 || document.hidden) {
    reviewsRafId = null;
    return;
  }
  const dt = lastReviewsNow ? Math.max(0, Math.min((now - lastReviewsNow) / 1000, 0.05)) : 1 / 60;
  lastReviewsNow = now;
  layoutFloatingReviews(dt);
  if (prefersReducedMotion) {
    reviewsRafId = null;
    return;
  }
  reviewsRafId = requestAnimationFrame(animateFloatingReviews);
}

function startFloatingReviewsLoop() {
  if (!floatingContainer || currentScene !== 3) return;
  layoutFloatingReviews(0);
  if (prefersReducedMotion || document.hidden || reviewsRafId !== null) return;
  lastReviewsNow = 0;
  reviewsRafId = requestAnimationFrame(animateFloatingReviews);
}

function stopFloatingReviewsLoop() {
  if (reviewsRafId !== null) {
    cancelAnimationFrame(reviewsRafId);
    reviewsRafId = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopFloatingReviewsLoop();
  else if (currentScene === 3) startFloatingReviewsLoop();
});

window.addEventListener('resize', () => {
  if (currentScene === 3) layoutFloatingReviews(0);
});

// Shared WCAG 2.2 Focus Trap Helper for Modals
const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function trapModalFocus(modalEl, e) {
  if (e.key !== 'Tab' || !modalEl || modalEl.hidden) return;
  const focusables = Array.from(modalEl.querySelectorAll(FOCUSABLE_SELECTOR))
    .filter((el) => el.offsetParent !== null && !el.closest('[hidden]'));
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey) {
    if (document.activeElement === first || !modalEl.contains(document.activeElement)) {
      e.preventDefault();
      last.focus();
    }
  } else if (document.activeElement === last || !modalEl.contains(document.activeElement)) {
    e.preventDefault();
    first.focus();
  }
}

// Review Modal (Focus trap, Escape, Prev/Next)
const reviewModal = document.getElementById('review-modal');
const modalClose = document.getElementById('modal-close');
const modalOrder = document.getElementById('modal-order');
const modalQuote = document.getElementById('modal-quote');
const modalAuthor = document.getElementById('modal-author');
const modalTag = document.getElementById('modal-tag');
const modalPrev = document.getElementById('modal-prev');
const modalNext = document.getElementById('modal-next');

let activeReviewIdx = 0;
let lastFocusBeforeModal = null;
let reviewCloseTimer = null;

function renderModalReview() {
  const rev = REVIEWS[activeReviewIdx];
  if (!rev) return;
  if (modalOrder) modalOrder.textContent = rev.order;
  if (modalQuote) modalQuote.textContent = `«${rev.quote}»`;
  if (modalAuthor) modalAuthor.textContent = rev.author;
  if (modalTag) modalTag.textContent = rev.tag;
}

function openReviewModal(idx) {
  clearTimeout(reviewCloseTimer);
  activeReviewIdx = idx;
  lastFocusBeforeModal = document.activeElement;
  renderModalReview();
  reviewModal.hidden = false;
  requestAnimationFrame(() => {
    reviewModal.classList.add('is-open');
    modalClose?.focus({ preventScroll: true });
  });
}

function closeReviewModal() {
  if (reviewModal.hidden) return;
  reviewModal.classList.remove('is-open');
  clearTimeout(reviewCloseTimer);
  reviewCloseTimer = setTimeout(() => {
    reviewModal.hidden = true;
    lastFocusBeforeModal?.focus?.({ preventScroll: true });
  }, 180);
}

modalClose?.addEventListener('click', closeReviewModal);
modalPrev?.addEventListener('click', () => {
  activeReviewIdx = (activeReviewIdx - 1 + REVIEWS.length) % REVIEWS.length;
  renderModalReview();
});
modalNext?.addEventListener('click', () => {
  activeReviewIdx = (activeReviewIdx + 1) % REVIEWS.length;
  renderModalReview();
});
reviewModal?.addEventListener('click', (e) => {
  if (e.target === reviewModal) closeReviewModal();
});
document.addEventListener('keydown', (e) => {
  if (reviewModal.hidden) return;
  trapModalFocus(reviewModal, e);
  if (e.key === 'Escape') closeReviewModal();
  if (e.key === 'ArrowLeft') modalPrev?.click();
  if (e.key === 'ArrowRight') modalNext?.click();
});

// ==================== SCENE 4: LIVE STATUS + CATERING BUILDER ====================
function updateOpenStatus() {
  const dot = document.getElementById('open-dot');
  const txt = document.getElementById('open-status-text');
  if (!dot || !txt) return;
  const now = new Date();
  const h = now.getHours() + now.getMinutes() / 60;
  const isOpen = h >= 8 && h < 22;
  dot.classList.toggle('is-closed', !isOpen);
  txt.textContent = isOpen
    ? 'Сейчас открыто, 8:00 — 22:00'
    : 'Закрыто, откроемся в 8:00';
}
updateOpenStatus();

const giftDrinkSelect = document.getElementById('gift-drink-select');
const giftDessertSelect = document.getElementById('gift-dessert-select');
let giftDrinkName = DRINKS[0].name;
let giftDessertName = DESSERTS[0].name;
let giftManuallyPicked = false;

if (giftDrinkSelect) {
  DRINKS.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d.name;
    opt.textContent = d.name;
    giftDrinkSelect.appendChild(opt);
  });
  giftDrinkSelect.value = giftDrinkName;
  giftDrinkSelect.addEventListener('change', () => {
    giftDrinkName = giftDrinkSelect.value;
    giftManuallyPicked = true;
    updateCateringPreview();
  });
}

if (giftDessertSelect) {
  DESSERTS.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d.name;
    opt.textContent = d.name;
    giftDessertSelect.appendChild(opt);
  });
  giftDessertSelect.value = giftDessertName;
  giftDessertSelect.addEventListener('change', () => {
    giftDessertName = giftDessertSelect.value;
    giftManuallyPicked = true;
    updateCateringPreview();
  });
}

const eventBtns = Array.from(document.querySelectorAll('.chip-btn[data-event]'));
const guestsRange = document.getElementById('guests-range');
const guestsValEl = document.getElementById('guests-val');
const cateringPreviewEl = document.getElementById('catering-preview');
const cateringTgBtn = document.getElementById('catering-tg-btn');
const cateringCopyBtn = document.getElementById('catering-copy-btn');
const toastEl = document.getElementById('toast');

let selectedEvent = 'Офис';
let guestCount = 25;

function buildCateringMessage() {
  return `Здравствуйте! Хотим заказать выездной кофе-брейк («${selectedEvent}») примерно на ${guestCount} гостей. Бесплатный набор на дегустацию к заказу: ${giftDrinkName} + ${giftDessertName}. Подскажите по свободным датам и расчёту?`;
}

function updateCateringPreview() {
  if (!giftManuallyPicked) {
    giftDrinkName = DRINKS[activeDrinkIdx].name;
    giftDessertName = DESSERTS[activeDessertIdx].name;
    if (giftDrinkSelect) giftDrinkSelect.value = giftDrinkName;
    if (giftDessertSelect) giftDessertSelect.value = giftDessertName;
  }
  const msg = buildCateringMessage();
  if (guestsValEl) guestsValEl.textContent = `${guestCount} человек`;
  if (cateringPreviewEl) cateringPreviewEl.textContent = `«${msg}»`;
  if (cateringTgBtn) {
    cateringTgBtn.href = `https://t.me/phant0mnight?text=${encodeURIComponent(msg)}`;
  }
}

eventBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedEvent = btn.dataset.event || 'Офис';
    eventBtns.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    updateCateringPreview();
  });
});

guestsRange?.addEventListener('input', () => {
  guestCount = Number(guestsRange.value || '25');
  updateCateringPreview();
});

let toastTimer = null;
let toastHideTimer = null;
function showToast(text) {
  if (!toastEl) return;
  clearTimeout(toastTimer);
  clearTimeout(toastHideTimer);
  toastEl.textContent = text;
  toastEl.hidden = false;
  requestAnimationFrame(() => toastEl.classList.add('is-show'));
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('is-show');
    toastHideTimer = setTimeout(() => { toastEl.hidden = true; }, 200);
  }, 2200);
}

cateringCopyBtn?.addEventListener('click', async () => {
  const msg = buildCateringMessage();
  try {
    await navigator.clipboard.writeText(msg);
    showToast('Текст заявки скопирован');
  } catch {
    showToast('Скопируйте текст заявки из поля выше');
  }
});

updateCateringPreview();

// ==================== SCENE 4: ONLINE ORDER MODAL ====================
const orderModal = document.getElementById('order-modal');
const openOrderModalBtn = document.getElementById('open-order-modal');
const orderModalCloseBtn = document.getElementById('order-modal-close');
const orderDeliveryBtns = Array.from(document.querySelectorAll('.chip-btn[data-delivery]'));
const orderDrinkSelect = document.getElementById('order-drink-select');
const orderMilkWrap = document.getElementById('order-milk-wrap');
const orderMilkSelect = document.getElementById('order-milk-select');
const orderDrinkMinus = document.getElementById('order-drink-minus');
const orderDrinkPlus = document.getElementById('order-drink-plus');
const orderDrinkQtyEl = document.getElementById('order-drink-qty');
const orderDessertSelect = document.getElementById('order-dessert-select');
const orderDessertMinus = document.getElementById('order-dessert-minus');
const orderDessertPlus = document.getElementById('order-dessert-plus');
const orderDessertQtyEl = document.getElementById('order-dessert-qty');
const orderAddressWrap = document.getElementById('order-address-wrap');
const orderAddressInput = document.getElementById('order-address');
const orderCommentInput = document.getElementById('order-comment');
const orderTotalEl = document.getElementById('order-total');
const orderPreviewEl = document.getElementById('order-preview');
const orderTgBtn = document.getElementById('order-tg-btn');
const orderCopyBtn = document.getElementById('order-copy-btn');

let orderDeliveryMode = 'pickup';
let orderDrinkQty = 1;
let orderDessertQty = 1;
let lastFocusBeforeOrderModal = null;

if (orderDrinkSelect) {
  DRINKS.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = `${d.name} (${d.price} ₽)`;
    orderDrinkSelect.appendChild(opt);
  });
}

if (orderMilkSelect) {
  MILK_OPTIONS.forEach((m) => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.extra > 0 ? `${m.label} (+${m.extra} ₽)` : m.label;
    orderMilkSelect.appendChild(opt);
  });
}

if (orderDessertSelect) {
  const noneOpt = document.createElement('option');
  noneOpt.value = 'none';
  noneOpt.textContent = 'Без десерта';
  orderDessertSelect.appendChild(noneOpt);
  DESSERTS.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = `${d.name} (${d.price} ₽)`;
    orderDessertSelect.appendChild(opt);
  });
}

function getOrderState() {
  const drink = DRINKS.find((d) => d.id === orderDrinkSelect?.value) || DRINKS[0];
  const usesMilk = drinkUsesMilk(drink);
  const milk = usesMilk
    ? (MILK_OPTIONS.find((m) => m.id === orderMilkSelect?.value) || MILK_OPTIONS[0])
    : MILK_OPTIONS[0];
  const dessert = orderDessertSelect?.value === 'none'
    ? null
    : (DESSERTS.find((d) => d.id === orderDessertSelect?.value) || DESSERTS[0]);
  const drinkUnit = drink.price + (usesMilk ? milk.extra : 0);
  const dessertUnit = dessert ? dessert.price : 0;
  const total = drinkUnit * orderDrinkQty + dessertUnit * (dessert ? orderDessertQty : 0);
  return { drink, usesMilk, milk, dessert, total };
}

function buildOrderMessage() {
  const { drink, usesMilk, milk, dessert, total } = getOrderState();
  const modeStr = orderDeliveryMode === 'pickup'
    ? 'Самовывоз (Пушкина, 12)'
    : `Доставка (${orderAddressInput?.value.trim() || 'уточнить адрес'})`;
  const drinkStr = `${drink.name}${usesMilk ? ` (${milk.label.toLowerCase()} молоко)` : ''} × ${orderDrinkQty}`;
  const dessertStr = dessert ? `, ${dessert.name} × ${orderDessertQty}` : '';
  const comment = orderCommentInput?.value.trim();
  const commentStr = comment ? ` Комментарий: ${comment}.` : '';
  return `Здравствуйте! Онлайн-заказ: ${drinkStr}${dessertStr}. ${modeStr}. Итого: ${total} ₽.${commentStr}`;
}

function updateOrderPreview() {
  const { usesMilk, dessert, total } = getOrderState();
  if (orderMilkWrap) orderMilkWrap.hidden = !usesMilk;
  if (orderAddressWrap) orderAddressWrap.hidden = orderDeliveryMode !== 'delivery';
  if (orderDrinkQtyEl) orderDrinkQtyEl.textContent = String(orderDrinkQty);
  if (orderDessertQtyEl) orderDessertQtyEl.textContent = dessert ? String(orderDessertQty) : '0';
  if (orderDessertMinus) orderDessertMinus.disabled = !dessert || orderDessertQty <= 1;
  if (orderDessertPlus) orderDessertPlus.disabled = !dessert;
  if (orderDrinkMinus) orderDrinkMinus.disabled = orderDrinkQty <= 1;
  if (orderTotalEl) orderTotalEl.textContent = `${total} ₽`;

  const msg = buildOrderMessage();
  if (orderPreviewEl) orderPreviewEl.textContent = `«${msg}»`;
  if (orderTgBtn) {
    orderTgBtn.href = `https://t.me/phant0mnight?text=${encodeURIComponent(msg)}`;
  }
}

let orderCloseTimer = null;
function openOrderModal(mode = 'pair') {
  if (!orderModal) return;
  clearTimeout(orderCloseTimer);
  lastFocusBeforeOrderModal = document.activeElement;
  if (orderDrinkSelect) orderDrinkSelect.value = DRINKS[activeDrinkIdx].id;
  if (orderMilkSelect) orderMilkSelect.value = (MILK_OPTIONS[activeMilkIdx] || MILK_OPTIONS[0]).id;
  if (orderDessertSelect) {
    orderDessertSelect.value = mode === 'drink' ? 'none' : DESSERTS[activeDessertIdx].id;
  }
  orderDrinkQty = 1;
  orderDessertQty = 1;
  updateOrderPreview();
  orderModal.hidden = false;
  requestAnimationFrame(() => {
    orderModal.classList.add('is-open');
    orderModalCloseBtn?.focus({ preventScroll: true });
  });
}

function closeOrderModal() {
  if (!orderModal || orderModal.hidden) return;
  orderModal.classList.remove('is-open');
  clearTimeout(orderCloseTimer);
  orderCloseTimer = setTimeout(() => {
    orderModal.hidden = true;
    lastFocusBeforeOrderModal?.focus?.({ preventScroll: true });
  }, 180);
}

openOrderModalBtn?.addEventListener('click', () => openOrderModal('pair'));
document.querySelectorAll('[data-quick-order]').forEach((btn) => {
  btn.addEventListener('click', () => {
    openOrderModal(btn.dataset.quickOrder === 'drink' ? 'drink' : 'pair');
  });
});
orderModalCloseBtn?.addEventListener('click', closeOrderModal);
orderModal?.addEventListener('click', (e) => {
  if (e.target === orderModal) closeOrderModal();
});
document.addEventListener('keydown', (e) => {
  if (!orderModal || orderModal.hidden) return;
  trapModalFocus(orderModal, e);
  if (e.key === 'Escape') closeOrderModal();
});

orderDeliveryBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    orderDeliveryMode = btn.dataset.delivery || 'pickup';
    orderDeliveryBtns.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    updateOrderPreview();
  });
});

orderDrinkSelect?.addEventListener('change', updateOrderPreview);
orderMilkSelect?.addEventListener('change', updateOrderPreview);
orderDessertSelect?.addEventListener('change', updateOrderPreview);
orderAddressInput?.addEventListener('input', updateOrderPreview);
orderCommentInput?.addEventListener('input', updateOrderPreview);

orderDrinkMinus?.addEventListener('click', () => {
  if (orderDrinkQty > 1) {
    orderDrinkQty -= 1;
    updateOrderPreview();
  }
});
orderDrinkPlus?.addEventListener('click', () => {
  if (orderDrinkQty < 12) {
    orderDrinkQty += 1;
    updateOrderPreview();
  }
});
orderDessertMinus?.addEventListener('click', () => {
  if (orderDessertQty > 1) {
    orderDessertQty -= 1;
    updateOrderPreview();
  }
});
orderDessertPlus?.addEventListener('click', () => {
  if (orderDessertQty < 12) {
    orderDessertQty += 1;
    updateOrderPreview();
  }
});

orderCopyBtn?.addEventListener('click', async () => {
  const msg = buildOrderMessage();
  try {
    await navigator.clipboard.writeText(msg);
    showToast('Заказ скопирован');
  } catch {
    showToast('Скопируйте текст заказа из поля выше');
  }
});

// Support ?scene=N for direct linking / QA verification
const params = new URLSearchParams(window.location.search);
const initialSceneParam = Number(params.get('scene'));
if (!Number.isNaN(initialSceneParam) && initialSceneParam >= 1 && initialSceneParam < TOTAL_SCENES) {
  setTimeout(() => goToScene(initialSceneParam), 80);
}
