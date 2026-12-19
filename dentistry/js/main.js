import { createDental3D } from './dental3d.js';

/* ==========================================================================
   Data & Clinical Catalog
   ========================================================================== */

const VITA_SHADES = {
  BL1: 'BL1 — фарфоровый ультра-белый',
  BL3: 'BL3 — яркий естественный',
  A1: 'A1 — светлый природный',
  A2: 'A2 — тёплая классическая эмаль'
};

const SERVICES = [
  // Диагностика и гигиена
  {
    id: 'diag-ct',
    category: 'diagnostics',
    name: 'Первичная консультация и 3D-КТ обеих челюстей',
    duration: 40,
    price: 3200,
    taxCode: '01',
    included: 'Включено: 3D-томография за 40 секунд, разбор каждого зуба на экране, письменный план и фиксированная смета'
  },
  {
    id: 'diag-airflow',
    category: 'diagnostics',
    name: 'Профгигиена AirFlow Prophylaxis (протокол GBT)',
    duration: 60,
    price: 6900,
    taxCode: '01',
    included: 'Включено: индикация налёта, тёплая вода 40 °C, порошок эритритол 14 мкм, ультразвук и полировка'
  },
  {
    id: 'diag-remin',
    category: 'diagnostics',
    name: 'Глубокая реминерализация и фторирование эмали',
    duration: 30,
    price: 3400,
    taxCode: '01',
    included: 'Включено: бережная полировка, кальций-фосфатная аппликация, подбор домашнего ухода для чувствительных зубов'
  },

  // Лечение под микроскопом
  {
    id: 'micro-caries',
    category: 'microscope',
    name: 'Лечение кариеса под микроскопом ZEISS ×25',
    duration: 60,
    price: 9800,
    taxCode: '01',
    included: 'Включено: двухэтапная анестезия, коффердам, микроскоп ×25, послойная реставрация эмали, контрольный снимок'
  },
  {
    id: 'micro-endo',
    category: 'microscope',
    name: 'Эндодонтическое лечение каналов под микроскопом',
    duration: 90,
    price: 18500,
    taxCode: '01',
    included: 'Включено: анестезия, коффердам, микроскоп ×25, машинная обработка, 3D-пломбировка каналов и снимок'
  },
  {
    id: 'micro-retreat',
    category: 'microscope',
    name: 'Перелечивание сложного канала под микроскопом',
    duration: 110,
    price: 24900,
    taxCode: '01',
    included: 'Включено: проверка на микротрещины ×25, ультразвуковая распломбировка, герметизация и контроль КТ'
  },

  // Имплантация
  {
    id: 'implant-osstem',
    category: 'implant',
    name: 'Имплантация Osstem под ключ (титан Grade 4)',
    duration: 60,
    price: 64000,
    taxCode: '02',
    included: 'Включено: 3D-шаблон, анестезия, имплантат Osstem, формирователь десны, абатмент, коронка из циркония и КТ'
  },
  {
    id: 'implant-straumann',
    category: 'implant',
    name: 'Имплантация Straumann SLActive под ключ',
    duration: 60,
    price: 98000,
    taxCode: '02',
    included: 'Включено: швейцарский имплантат, навигационный 3D-шаблон, индивидуальный абатмент, циркониевая коронка и осмотры'
  },
  {
    id: 'implant-remove',
    category: 'implant',
    name: 'Атравматичное удаление зуба с сохранением лунки',
    duration: 45,
    price: 7500,
    taxCode: '01',
    included: 'Включено: анестезия, пьезотом, аккуратное ушивание лунки, контрольный снимок и план восстановления'
  },

  // Виниры и коронки
  {
    id: 'veneer-emax',
    category: 'veneers',
    name: 'Керамический винир E.max (1 зуб)',
    duration: 75,
    price: 42000,
    taxCode: '01',
    included: 'Включено: цифровое 3D-сканирование, подбор оттенка VITA, примерка макета и фиксация под микроскопом'
  },
  {
    id: 'crown-zirconia',
    category: 'veneers',
    name: 'Коронка из диоксида циркония с керамикой',
    duration: 60,
    price: 34500,
    taxCode: '01',
    included: 'Включено: 3D-сканирование без слепков, временная коронка, подбор цвета по VITA и фиксация'
  },
  {
    id: 'inlay-ceramic',
    category: 'veneers',
    name: 'Керамическая вкладка E.max (альтернатива большой пломбе)',
    duration: 60,
    price: 26500,
    taxCode: '01',
    included: 'Включено: обработка под микроскопом ×25, цифровой скан, лабораторное изготовление и адгезивная фиксация'
  },

  // Элайнеры
  {
    id: 'aligners-scan',
    category: 'aligners',
    name: '3D-сканирование и цифровой план улыбки на элайнерах',
    duration: 45,
    price: 9500,
    taxCode: '01',
    included: 'Включено: внутриротовой 3D-скан обеих челюстей, видеопрогноз перемещения зубов и расчёт сроков'
  },
  {
    id: 'aligners-light',
    category: 'aligners',
    name: 'Курс прозрачных элайнеров (коррекция до 14 кап)',
    duration: 45,
    price: 135000,
    taxCode: '01',
    included: 'Включено: комплект индивидуальных кап, установка аттачментов, плановые осмотры ортодонта и ретейнеры'
  },
  {
    id: 'aligners-full',
    category: 'aligners',
    name: 'Полный ортодонтический курс элайнеров (обе челюсти)',
    duration: 60,
    price: 225000,
    taxCode: '01',
    included: 'Включено: полная диагностика, все этапы кап, контрольные 3D-сканы и фиксация результата'
  }
];

const SERVICES_BY_ID = new Map(SERVICES.map((s) => [s.id, s]));

const STAGE_MODES = {
  enamel: {
    title: 'Анатомия эмали и 3D-диагностика',
    metric: 'КТ · 40 сек',
    desc: 'Оцениваем плотность эмали, состояние дентина и корневых каналов на 3D-томографе до начала лечения.',
    comfort: 'Безболезненный осмотр · снимок и письменный план лечения выдаются на руки',
    serviceId: 'diag-ct'
  },
  microscope: {
    title: 'Лечение кариеса и каналов под микроскопом',
    metric: 'ZEISS ×25 · 0.02 мм',
    desc: 'Убираем только поражённые ткани с 25-кратным увеличением и находим скрытые ответвления корневых каналов.',
    comfort: 'Двухэтапная анестезия и коффердам · работаем спокойно, с паузами по вашему сигналу',
    serviceId: 'micro-caries',
    noteLabel: 'Оптика ZEISS EXTARO 300',
    noteText: 'Коаксиальный свет и увеличение ×25 выявляют скрытые микротрещины без лишнего сверления',
    noteBadge: '0.02 мм'
  },
  implant: {
    title: 'Титановый имплантат под ключ',
    metric: 'Титан Grade 4',
    desc: 'Трёхуровневая система: имплантат с микрорезьбой, индивидуальный золотой абатмент и коронка из диоксида циркония.',
    comfort: 'Установка по 3D-шаблону под местной анестезией · возврат 13% по коду 02 без лимита',
    serviceId: 'implant-osstem'
  },
  veneer: {
    title: 'Керамический винир E.max',
    metric: 'Толщина 0.3 мм',
    desc: 'Тончайшая стеклокерамическая накладка восстанавливает форму и естественную полупрозрачность эмали с минимальной обработкой.',
    comfort: 'Цифровое сканирование вместо слепков · примерка будущего оттенка по шкале VITA',
    serviceId: 'veneer-emax'
  },
  airflow: {
    title: 'Профгигиена AirFlow Prophylaxis',
    metric: 'Порошок 14 мкм',
    desc: 'Бережное снятие налёта и пигментации тёплой струёй с эритритолом без царапин на эмали и реставрациях.',
    comfort: 'Тёплая вода 40 °C · подходит для чувствительных зубов, виниров и имплантатов',
    serviceId: 'diag-airflow',
    noteLabel: 'Швейцарский протокол GBT · AirFlow',
    noteText: 'Порошок на основе эритритола (14 мкм) и подогретая вода 40 °C бережно полируют эмаль',
    noteBadge: '40 °C'
  }
};

/* Adult 32-Tooth FDI Chart Definitions */
const TOOTH_POSITION_INFO = {
  1: { kind: 'incisor', label: 'центральный резец', short: 'резец', archOffset: 0 },
  2: { kind: 'incisor', label: 'боковой резец', short: 'резец', archOffset: 2 },
  3: { kind: 'canine', label: 'клык', short: 'клык', archOffset: 4 },
  4: { kind: 'premolar', label: 'первый премоляр', short: 'премоляр', archOffset: 7 },
  5: { kind: 'premolar', label: 'второй премоляр', short: 'премоляр', archOffset: 9 },
  6: { kind: 'molar', label: 'первый моляр', short: 'моляр', archOffset: 11 },
  7: { kind: 'molar', label: 'второй моляр', short: 'моляр', archOffset: 13 },
  8: { kind: 'molar', label: 'зуб мудрости', short: 'зуб мудрости', archOffset: 14 }
};

const QUADRANT_INFO = {
  1: { jaw: 'upper', jawShort: 'верхний', side: 'правый' },
  2: { jaw: 'upper', jawShort: 'верхний', side: 'левый' },
  3: { jaw: 'lower', jawShort: 'нижний', side: 'левый' },
  4: { jaw: 'lower', jawShort: 'нижний', side: 'правый' }
};

const UPPER_LEFT_ORDER = [21, 22, 23, 24, 25, 26, 27, 28];
const UPPER_RIGHT_ORDER = [18, 17, 16, 15, 14, 13, 12, 11];
const LOWER_RIGHT_ORDER = [48, 47, 46, 45, 44, 43, 42, 41];
const LOWER_LEFT_ORDER = [31, 32, 33, 34, 35, 36, 37, 38];

const ALL_FDI_TEETH = new Map();
[...UPPER_RIGHT_ORDER, ...UPPER_LEFT_ORDER, ...LOWER_RIGHT_ORDER, ...LOWER_LEFT_ORDER].forEach((code) => {
  const quad = Math.floor(code / 10);
  const pos = code % 10;
  const qInfo = QUADRANT_INFO[quad];
  const pInfo = TOOTH_POSITION_INFO[pos];
  ALL_FDI_TEETH.set(code, {
    code,
    quad,
    pos,
    jaw: qInfo.jaw,
    kind: pInfo.kind,
    archOffset: pInfo.archOffset,
    shortLabel: `${qInfo.jawShort} ${pInfo.short}`,
    fullLabel: `${qInfo.jawShort} ${qInfo.side} ${pInfo.label}`
  });
});

/* ==========================================================================
   Application State
   ========================================================================== */

const appState = {
  mode: 'enamel',
  xray: false,
  implantExploded: true,
  vitaShade: 'BL3',
  activePart: null,
  activeCategory: 'diagnostics',
  selectedTeeth: new Set(),
  unknownTooth: false,
  selectedServices: new Set(),
  patientName: '',
  selectedDoctor: 'Любой свободный врач',
  selectedSlot: 'Утро 09:00–13:00',
  gentleCare: false
};

let dental3D = null;
let copyResetTimer = null;
let highlightTimer = null;

/* ==========================================================================
   Helpers & Formatting
   ========================================================================== */

function formatRub(amount) {
  return `${Math.round(amount).toLocaleString('ru-RU').replace(/,/g, ' ')} ₽`;
}

function formatDuration(minutes) {
  if (minutes < 60) return `${minutes} мин`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} ч` : `${h} ч ${m} мин`;
}

function calculateTaxDeduction(serviceIds) {
  let standardSum = 0;
  let costlySum = 0;
  for (const id of serviceIds) {
    const svc = SERVICES_BY_ID.get(id);
    if (!svc) continue;
    if (svc.taxCode === '02') {
      costlySum += svc.price;
    } else {
      standardSum += svc.price;
    }
  }
  const standardCap = 150000;
  const standardRefund = Math.round(Math.min(standardSum, standardCap) * 0.13);
  const costlyRefund = Math.round(costlySum * 0.13);
  return {
    standardSum,
    costlySum,
    totalRefund: standardRefund + costlyRefund,
    hasCostly: costlySum > 0,
    hitStandardCap: standardSum > standardCap
  };
}

function getToothCrownSvg(kind, isLower) {
  const flip = isLower ? ' transform="scale(1,-1) translate(0,-24)"' : '';
  if (kind === 'molar') {
    return `<svg class="tooth-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><g${flip}><path d="M5.5 7.5C5.5 5.4 7.2 4 9.2 4C10.5 4 11.3 4.8 12 4.8C12.7 4.8 13.5 4 14.8 4C16.8 4 18.5 5.4 18.5 7.5C18.5 10.6 17.4 13.1 16.8 16.5C16.4 18.7 15.8 20 14.7 20C13.6 20 13.2 17.6 12.6 15.7C12.4 15 11.6 15 11.4 15.7C10.8 17.6 10.4 20 9.3 20C8.2 20 7.6 18.7 7.2 16.5C6.6 13.1 5.5 10.6 5.5 7.5Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M9.5 8.5C10.4 9.3 13.6 9.3 14.5 8.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></g></svg>`;
  }
  if (kind === 'premolar') {
    return `<svg class="tooth-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><g${flip}><path d="M7.2 7.5C7.2 5.3 8.8 4 10.6 4C11.4 4 11.7 4.5 12 4.5C12.3 4.5 12.6 4 13.4 4C15.2 4 16.8 5.3 16.8 7.5C16.8 10.7 15.7 13.8 14.8 18.2C14.5 19.4 13.8 20 13 20C12.3 20 12.1 17.5 12 16.5C11.9 17.5 11.7 20 11 20C10.2 20 9.5 19.4 9.2 18.2C8.3 13.8 7.2 10.7 7.2 7.5Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/></g></svg>`;
  }
  if (kind === 'canine') {
    return `<svg class="tooth-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><g${flip}><path d="M12 3.8C14.5 5.4 16.2 7.4 16.2 10C16.2 12.8 14.7 16.2 13.3 19.3C12.9 20.1 11.1 20.1 10.7 19.3C9.3 16.2 7.8 12.8 7.8 10C7.8 7.4 9.5 5.4 12 3.8Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/></g></svg>`;
  }
  // incisor
  return `<svg class="tooth-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><g${flip}><path d="M8 5.2C8 4.5 9.2 4.2 12 4.2C14.8 4.2 16 4.5 16 5.2C16.4 8.2 15.8 11.5 14.7 15.2C14 17.6 13.1 20 12 20C10.9 20 10 17.6 9.3 15.2C8.2 11.5 7.6 8.2 8 5.2Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/></g></svg>`;
}

/* ==========================================================================
   1. Dynamic Clinic Open Status (Honest Local Hours)
   ========================================================================== */

function updateOpenStatus() {
  const pill = document.getElementById('open-status');
  const pillText = document.getElementById('open-status-text');
  const drawerStatus = document.getElementById('drawer-status');
  const drawerText = document.getElementById('drawer-status-text');
  if (!pill || !pillText) return;

  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 1..6 = Mon..Sat
  const mins = now.getHours() * 60 + now.getMinutes();

  const isSunday = day === 0;
  const openMin = isSunday ? 10 * 60 : 9 * 60;
  const closeMin = isSunday ? 17 * 60 : 20 * 60;
  const isOpen = mins >= openMin && mins < closeMin;

  pill.classList.toggle('is-open', isOpen);
  if (drawerStatus) drawerStatus.classList.toggle('is-open', isOpen);

  if (isOpen) {
    const closeStr = isSunday ? '17:00' : '20:00';
    pillText.innerHTML = `Открыто <span class="status-until">до <span class="mono">${closeStr}</span></span>`;
    if (drawerText) drawerText.textContent = `Сейчас открыто до ${closeStr} · Пн–Сб 09:00–20:00, Вс 10:00–17:00`;
  } else {
    const nextOpenStr = (day === 6 && mins >= closeMin) || (isSunday && mins < openMin) ? '10:00' : '09:00';
    pillText.innerHTML = `Закрыто <span class="status-until">· с <span class="mono">${nextOpenStr}</span></span>`;
    if (drawerText) drawerText.textContent = `Сейчас закрыто · откроемся в ${nextOpenStr} (Пн–Сб 09:00–20:00, Вс 10:00–17:00)`;
  }
}

/* ==========================================================================
   2. Mobile Drawer Navigation
   ========================================================================== */

function initMobileDrawer() {
  const burger = document.getElementById('burger');
  const drawer = document.getElementById('mobile-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  const closeBtn = document.getElementById('drawer-close');
  if (!burger || !drawer || !backdrop || !closeBtn) return;

  let isOpen = false;
  let hideTimer = null;

  function openDrawer() {
    if (isOpen) return;
    isOpen = true;
    clearTimeout(hideTimer);
    backdrop.hidden = false;
    drawer.hidden = false;
    document.body.classList.add('drawer-open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    requestAnimationFrame(() => {
      backdrop.classList.add('is-open');
      drawer.classList.add('is-open');
      closeBtn.focus();
    });
  }

  function closeDrawer(restoreFocus = false) {
    if (!isOpen) return;
    isOpen = false;
    backdrop.classList.remove('is-open');
    drawer.classList.remove('is-open');
    document.body.classList.remove('drawer-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!isOpen) {
        backdrop.hidden = true;
        drawer.hidden = true;
      }
    }, 260);
    if (restoreFocus) burger.focus();
  }

  burger.addEventListener('click', () => {
    if (isOpen) closeDrawer(true);
    else openDrawer();
  });

  closeBtn.addEventListener('click', () => closeDrawer(true));
  backdrop.addEventListener('click', () => closeDrawer(true));

  drawer.querySelectorAll('[data-drawer-link]').forEach((link) => {
    link.addEventListener('click', () => closeDrawer(false));
  });

  const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

  document.addEventListener('keydown', (ev) => {
    if (!isOpen) return;

    if (ev.key === 'Escape') {
      ev.preventDefault();
      closeDrawer(true);
      return;
    }

    if (ev.key === 'Tab') {
      const focusables = Array.from(drawer.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.hidden && el.offsetParent !== null
      );
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (!drawer.contains(active)) {
        ev.preventDefault();
        (ev.shiftKey ? last : first).focus();
      } else if (ev.shiftKey && active === first) {
        ev.preventDefault();
        last.focus();
      } else if (!ev.shiftKey && active === last) {
        ev.preventDefault();
        first.focus();
      }
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1080 && isOpen) {
      closeDrawer(false);
    }
  });
}

/* ==========================================================================
   3. 3D Diagnostic Studio & Live Readout
   ========================================================================== */

function renderStageContext() {
  const vitaPanel = document.getElementById('vita-control');
  const implantPanel = document.getElementById('implant-control');
  const notePanel = document.getElementById('mode-context-note');
  const noteLabel = document.getElementById('context-note-label');
  const noteText = document.getElementById('context-note-text');
  const noteBadge = document.getElementById('context-note-badge');
  const explodeBtn = document.getElementById('btn-implant-explode');

  const showVita = appState.mode === 'enamel' || appState.mode === 'veneer';
  const showImplant = appState.mode === 'implant';
  const showNote = !showVita && !showImplant;

  if (vitaPanel) vitaPanel.hidden = !showVita;
  if (implantPanel) implantPanel.hidden = !showImplant;
  if (notePanel) notePanel.hidden = !showNote;

  if (showNote) {
    const modeInfo = STAGE_MODES[appState.mode];
    if (noteLabel && modeInfo.noteLabel) noteLabel.textContent = modeInfo.noteLabel;
    if (noteText && modeInfo.noteText) noteText.textContent = modeInfo.noteText;
    if (noteBadge && modeInfo.noteBadge) noteBadge.textContent = modeInfo.noteBadge;
  }

  if (explodeBtn) {
    explodeBtn.setAttribute('aria-pressed', String(appState.implantExploded));
    explodeBtn.textContent = appState.implantExploded ? 'Собрать узел' : 'Разобрать по слоям';
  }
}

function renderStageReadout() {
  const modeInfo = STAGE_MODES[appState.mode] || STAGE_MODES.enamel;
  const linkedService = SERVICES_BY_ID.get(modeInfo.serviceId);
  const titleEl = document.getElementById('readout-title');
  const partTagEl = document.getElementById('readout-part-tag');
  const metricEl = document.getElementById('readout-metric');
  const descEl = document.getElementById('readout-desc');
  const comfortEl = document.getElementById('readout-comfort');
  const durationEl = document.getElementById('readout-duration');
  const priceEl = document.getElementById('readout-price');
  const addBtn = document.getElementById('btn-readout-add');

  if (appState.activePart) {
    if (titleEl) titleEl.textContent = appState.activePart.title || modeInfo.title;
    if (metricEl) metricEl.textContent = appState.activePart.metric || modeInfo.metric;
    if (descEl) descEl.textContent = appState.activePart.desc || modeInfo.desc;
    if (partTagEl) partTagEl.hidden = false;
  } else {
    if (titleEl) titleEl.textContent = modeInfo.title;
    if (metricEl) metricEl.textContent = modeInfo.metric;
    if (descEl) descEl.textContent = modeInfo.desc;
    if (partTagEl) partTagEl.hidden = true;
  }

  if (comfortEl) comfortEl.textContent = modeInfo.comfort;

  if (linkedService) {
    if (durationEl) durationEl.textContent = formatDuration(linkedService.duration);
    if (priceEl) priceEl.textContent = formatRub(linkedService.price);
    if (addBtn) {
      const inPlan = appState.selectedServices.has(linkedService.id);
      addBtn.dataset.serviceId = linkedService.id;
      addBtn.setAttribute('aria-pressed', String(inPlan));
      addBtn.textContent = inPlan ? '✓ В плане' : 'Добавить в план';
      addBtn.classList.toggle('btn-secondary', inPlan);
      addBtn.classList.toggle('btn-primary', !inPlan);
    }
  }
}

function setStageMode(mode) {
  if (!STAGE_MODES[mode]) return;
  appState.mode = mode;
  appState.activePart = null;

  const stageEl = document.getElementById('dental-stage');
  if (stageEl) stageEl.dataset.mode = mode;

  document.querySelectorAll('.mode-tab').forEach((tab) => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  if (dental3D) {
    dental3D.setMode(mode);
    const engineState = dental3D.getState();
    appState.implantExploded = Boolean(engineState.implantExploded);
  }

  renderStageContext();
  renderStageReadout();
}

function initDentalStudio() {
  const canvas = document.getElementById('dental-canvas');
  const labelsContainer = document.getElementById('dental-labels');
  const fallbackEl = document.getElementById('stage-fallback');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (canvas) {
    try {
      dental3D = createDental3D({
        canvas,
        labelsContainer,
        prefersReducedMotion,
        onPartSelect: (partInfo) => {
          if (!partInfo) return;
          appState.activePart = partInfo;
          renderStageReadout();
        }
      });
      window.__dental3D = dental3D;

      const initState = dental3D.getState();
      appState.vitaShade = initState.vitaShade || 'BL3';
      appState.implantExploded = Boolean(initState.implantExploded);

      if (!initState.webglReady && fallbackEl) {
        fallbackEl.hidden = false;
      }
    } catch {
      if (fallbackEl) fallbackEl.hidden = false;
    }
  }

  // Mode tabs (click + keyboard arrow navigation)
  const modeTabs = Array.from(document.querySelectorAll('.mode-tab'));
  modeTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      setStageMode(tab.dataset.mode);
    });
    tab.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      ev.preventDefault();
      const nextIdx = ev.key === 'ArrowRight'
        ? (idx + 1) % modeTabs.length
        : (idx - 1 + modeTabs.length) % modeTabs.length;
      modeTabs[nextIdx].focus();
      setStageMode(modeTabs[nextIdx].dataset.mode);
    });
  });

  // X-ray toggle
  const xrayBtn = document.getElementById('btn-xray');
  const stageEl = document.getElementById('dental-stage');
  if (xrayBtn) {
    xrayBtn.addEventListener('click', () => {
      appState.xray = !appState.xray;
      xrayBtn.setAttribute('aria-pressed', String(appState.xray));
      if (stageEl) stageEl.classList.toggle('is-xray', appState.xray);
      if (dental3D) dental3D.setXray(appState.xray);
    });
  }

  // Implant explode toggle
  const explodeBtn = document.getElementById('btn-implant-explode');
  if (explodeBtn) {
    explodeBtn.addEventListener('click', () => {
      appState.implantExploded = !appState.implantExploded;
      if (dental3D) dental3D.setImplantExploded(appState.implantExploded);
      renderStageContext();
    });
  }

  // VITA shade swatches
  const vitaButtons = document.querySelectorAll('.vita-btn');
  const vitaCaption = document.getElementById('vita-caption');
  vitaButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const code = btn.dataset.vita;
      if (!VITA_SHADES[code]) return;
      appState.vitaShade = code;
      vitaButtons.forEach((b) => {
        const active = b.dataset.vita === code;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (vitaCaption) vitaCaption.textContent = VITA_SHADES[code];
      if (dental3D) dental3D.setVitaShade(code);
    });
  });

  // Readout "Добавить в план" sync button
  const readoutAddBtn = document.getElementById('btn-readout-add');
  if (readoutAddBtn) {
    readoutAddBtn.addEventListener('click', () => {
      const serviceId = readoutAddBtn.dataset.serviceId;
      if (!serviceId) return;
      toggleService(serviceId);
    });
  }

  renderStageContext();
  renderStageReadout();
}

/* ==========================================================================
   4. Interactive 32-Tooth FDI Dental Formula
   ========================================================================== */

function sync3DHighlightFromTeeth() {
  if (!dental3D) return;
  if (appState.unknownTooth || appState.selectedTeeth.size === 0) {
    dental3D.highlightToothZone('all');
    return;
  }

  if (appState.mode === 'implant') {
    dental3D.highlightToothZone('implant');
    return;
  }

  const codes = Array.from(appState.selectedTeeth);
  const lastTooth = ALL_FDI_TEETH.get(codes[codes.length - 1]);
  if (!lastTooth) {
    dental3D.highlightToothZone('all');
    return;
  }

  if (appState.mode === 'veneer' && (lastTooth.kind === 'incisor' || lastTooth.kind === 'canine')) {
    dental3D.highlightToothZone('veneer');
  } else if (lastTooth.kind === 'molar' && (appState.xray || appState.mode === 'microscope')) {
    dental3D.highlightToothZone('roots');
  } else {
    dental3D.highlightToothZone('crown');
  }
}

function buildToothButton(code) {
  const info = ALL_FDI_TEETH.get(code);
  const isLower = info.jaw === 'lower';
  const yOffset = isLower ? -info.archOffset : info.archOffset;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'tooth-btn';
  btn.dataset.tooth = String(code);
  btn.style.setProperty('--arch-y', `${yOffset}px`);
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', `Зуб ${code}, ${info.fullLabel}`);
  btn.innerHTML = `${getToothCrownSvg(info.kind, isLower)}<span class="tooth-num">${code}</span>`;

  btn.addEventListener('click', () => {
    if (appState.unknownTooth) {
      appState.unknownTooth = false;
    }
    if (appState.selectedTeeth.has(code)) {
      appState.selectedTeeth.delete(code);
    } else {
      appState.selectedTeeth.add(code);
    }
    sync3DHighlightFromTeeth();
    renderFdiSelection();
    renderPlanSummary();
    renderBookingComposer();
  });

  return btn;
}

function renderFdiSelection() {
  const bar = document.getElementById('fdi-selection-bar');
  const textEl = document.getElementById('fdi-selection-text');
  const unknownBtn = document.getElementById('btn-unknown-tooth');
  const resetBtn = document.getElementById('btn-reset-teeth');

  document.querySelectorAll('.tooth-btn').forEach((btn) => {
    const code = Number(btn.dataset.tooth);
    btn.setAttribute('aria-pressed', String(appState.selectedTeeth.has(code)));
  });

  if (unknownBtn) {
    unknownBtn.setAttribute('aria-pressed', String(appState.unknownTooth));
  }

  const hasAny = appState.unknownTooth || appState.selectedTeeth.size > 0;
  if (resetBtn) {
    resetBtn.hidden = !hasAny;
    resetBtn.disabled = !hasAny;
  }
  if (bar) bar.classList.toggle('has-selection', hasAny);

  if (!textEl) return;

  if (appState.unknownTooth) {
    textEl.textContent = 'Отмечено: не знаю номер зуба — нужен первичный осмотр и 3D-КТ';
  } else if (appState.selectedTeeth.size === 0) {
    textEl.textContent = 'Отметьте один или несколько зубов на схеме или выберите «Не знаю номер — нужен осмотр»';
  } else {
    const sorted = Array.from(appState.selectedTeeth).sort((a, b) => a - b);
    const items = sorted.map((code) => {
      const t = ALL_FDI_TEETH.get(code);
      return `${code} (${t ? t.shortLabel : 'зуб'})`;
    });
    textEl.textContent = `Выбраны зубы: ${items.join(', ')}`;
  }
}

function initFdiFormula() {
  const upperWrap = document.getElementById('fdi-upper');
  const lowerWrap = document.getElementById('fdi-lower');
  if (!upperWrap || !lowerWrap) return;

  const upperFrag = document.createDocumentFragment();
  UPPER_RIGHT_ORDER.forEach((code) => upperFrag.appendChild(buildToothButton(code)));
  const upperMid = document.createElement('span');
  upperMid.className = 'fdi-midline';
  upperMid.setAttribute('aria-hidden', 'true');
  upperFrag.appendChild(upperMid);
  UPPER_LEFT_ORDER.forEach((code) => upperFrag.appendChild(buildToothButton(code)));
  upperWrap.appendChild(upperFrag);

  const lowerFrag = document.createDocumentFragment();
  LOWER_RIGHT_ORDER.forEach((code) => lowerFrag.appendChild(buildToothButton(code)));
  const lowerMid = document.createElement('span');
  lowerMid.className = 'fdi-midline';
  lowerMid.setAttribute('aria-hidden', 'true');
  lowerFrag.appendChild(lowerMid);
  LOWER_LEFT_ORDER.forEach((code) => lowerFrag.appendChild(buildToothButton(code)));
  lowerWrap.appendChild(lowerFrag);

  // Center horizontally on mobile/tablet so incisors (11|21, 41|31) sit in the middle
  const centerJawsOnCompact = () => {
    if (window.innerWidth > 1080) return;
    ['fdi-upper-scroll', 'fdi-lower-scroll'].forEach((id) => {
      const scroller = document.getElementById(id);
      if (scroller && scroller.scrollWidth > scroller.clientWidth) {
        scroller.scrollLeft = Math.round((scroller.scrollWidth - scroller.clientWidth) / 2);
      }
    });
  };
  requestAnimationFrame(centerJawsOnCompact);

  const unknownBtn = document.getElementById('btn-unknown-tooth');
  if (unknownBtn) {
    unknownBtn.addEventListener('click', () => {
      appState.unknownTooth = !appState.unknownTooth;
      if (appState.unknownTooth) {
        appState.selectedTeeth.clear();
      }
      sync3DHighlightFromTeeth();
      renderFdiSelection();
      renderPlanSummary();
      renderBookingComposer();
    });
  }

  const resetBtn = document.getElementById('btn-reset-teeth');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      appState.selectedTeeth.clear();
      appState.unknownTooth = false;
      sync3DHighlightFromTeeth();
      renderFdiSelection();
      renderPlanSummary();
      renderBookingComposer();
    });
  }

  renderFdiSelection();
}

/* ==========================================================================
   5. Price Ledger & Sticky Plan Summary (+ 13% НДФЛ Calculator)
   ========================================================================== */

function toggleService(serviceId) {
  if (!SERVICES_BY_ID.has(serviceId)) return;
  if (appState.selectedServices.has(serviceId)) {
    appState.selectedServices.delete(serviceId);
  } else {
    appState.selectedServices.add(serviceId);
  }
  renderServiceList();
  renderPlanSummary();
  renderStageReadout();
  renderBookingComposer();
}

function renderServiceList() {
  const listEl = document.getElementById('service-list');
  if (!listEl) return;

  const filtered = SERVICES.filter((s) => s.category === appState.activeCategory);
  listEl.innerHTML = '';

  const frag = document.createDocumentFragment();
  filtered.forEach((svc) => {
    const selected = appState.selectedServices.has(svc.id);
    const row = document.createElement('article');
    row.className = `service-row${selected ? ' is-selected' : ''}`;

    const taxTag = svc.taxCode === '02'
      ? '<span class="service-tax-tag">Код 02 · вычет 13% без лимита</span>'
      : '';

    row.innerHTML = `
      <div class="service-info">
        <div class="service-title-row">
          <h3 class="service-name">${svc.name}</h3>
          ${taxTag}
        </div>
        <p class="service-included">${svc.included}</p>
        <div class="service-meta-inline">
          <span class="mono">${formatDuration(svc.duration)}</span>
          <span>Всё включено в договор</span>
        </div>
      </div>
      <div class="service-action-col">
        <span class="service-price">${formatRub(svc.price)}</span>
        <button type="button" class="service-toggle-btn" data-service-toggle="${svc.id}" aria-pressed="${selected}">
          ${selected ? '✓ В плане' : '+ В план'}
        </button>
      </div>
    `;

    const btn = row.querySelector('[data-service-toggle]');
    if (btn) {
      btn.addEventListener('click', () => toggleService(svc.id));
    }
    frag.appendChild(row);
  });

  listEl.appendChild(frag);
}

function renderPlanSummary() {
  const teethWrap = document.getElementById('plan-teeth-chips');
  const servicesWrap = document.getElementById('plan-services-list');
  const totalsWrap = document.getElementById('plan-totals');
  const clearBtn = document.getElementById('btn-clear-plan');
  if (!teethWrap || !servicesWrap || !totalsWrap) return;

  const hasTeeth = appState.selectedTeeth.size > 0 || appState.unknownTooth;
  const hasServices = appState.selectedServices.size > 0;
  if (clearBtn) clearBtn.hidden = !(hasTeeth || hasServices);

  // Render teeth chips
  teethWrap.innerHTML = '';
  if (appState.unknownTooth) {
    const chip = document.createElement('span');
    chip.className = 'tooth-chip';
    chip.innerHTML = `
      <span>Нужен осмотр (номер зуба неизвестен)</span>
      <button type="button" class="tooth-chip-remove" aria-label="Убрать отметку осмотра">&times;</button>
    `;
    chip.querySelector('button').addEventListener('click', () => {
      appState.unknownTooth = false;
      renderFdiSelection();
      renderPlanSummary();
      renderBookingComposer();
    });
    teethWrap.appendChild(chip);
  } else if (appState.selectedTeeth.size === 0) {
    teethWrap.innerHTML = '<span class="plan-empty-note">Зубы пока не отмечены</span>';
  } else {
    const sorted = Array.from(appState.selectedTeeth).sort((a, b) => a - b);
    sorted.forEach((code) => {
      const info = ALL_FDI_TEETH.get(code);
      const chip = document.createElement('span');
      chip.className = 'tooth-chip';
      chip.innerHTML = `
        <span class="mono">${code}</span>
        <span>${info ? info.shortLabel : 'зуб'}</span>
        <button type="button" class="tooth-chip-remove" aria-label="Убрать зуб ${code}">&times;</button>
      `;
      chip.querySelector('button').addEventListener('click', () => {
        appState.selectedTeeth.delete(code);
        sync3DHighlightFromTeeth();
        renderFdiSelection();
        renderPlanSummary();
        renderBookingComposer();
      });
      teethWrap.appendChild(chip);
    });
  }

  // Render selected service chips
  servicesWrap.innerHTML = '';
  if (!hasServices) {
    servicesWrap.innerHTML = '<p class="plan-empty-note">Добавьте процедуры из списка слева или оставьте выбор врачу на осмотре</p>';
  } else {
    appState.selectedServices.forEach((id) => {
      const svc = SERVICES_BY_ID.get(id);
      if (!svc) return;
      const chip = document.createElement('div');
      chip.className = 'plan-service-chip';
      chip.innerHTML = `
        <div class="plan-service-meta">
          <span class="plan-service-title">${svc.name}</span>
          <span class="plan-service-sub">${formatDuration(svc.duration)} · ${formatRub(svc.price)}</span>
        </div>
        <button type="button" class="plan-service-remove" aria-label="Убрать услугу ${svc.name}">&times;</button>
      `;
      chip.querySelector('button').addEventListener('click', () => toggleService(id));
      servicesWrap.appendChild(chip);
    });
  }

  // Render Totals & 13% НДФЛ — CRITICAL: NEVER display "0 ₽" when 0 services selected!
  if (!hasServices) {
    totalsWrap.innerHTML = `
      <div class="plan-empty-totals">
        <span class="plan-empty-headline">Уточним на первичном осмотре</span>
        <span class="plan-empty-sub">Смета фиксируется после КТ-снимка</span>
      </div>
      <div class="tax-box">
        <span class="tax-box-amount">Налоговый вычет 13% по справке для ФНС</span>
        <span class="tax-box-note">Рассчитаем точную сумму возврата сразу после выбора процедур или КТ-осмотра</span>
      </div>
    `;
    return;
  }

  let totalMinutes = 0;
  let totalPrice = 0;
  appState.selectedServices.forEach((id) => {
    const svc = SERVICES_BY_ID.get(id);
    if (!svc) return;
    totalMinutes += svc.duration;
    totalPrice += svc.price;
  });

  const tax = calculateTaxDeduction(appState.selectedServices);
  let taxNote = 'Код 01: стандартный вычет до 19 500 ₽ в год · выдаём справку для ФНС';
  if (tax.hasCostly && tax.standardSum > 0) {
    taxNote = 'Код 02 (имплантация без лимита) + код 01 · выдаём справку для ФНС';
  } else if (tax.hasCostly) {
    taxNote = 'Код 02 (дорогостоящая имплантация): 13% без лимита · выдаём справку для ФНС';
  } else if (tax.hitStandardCap) {
    taxNote = 'Код 01: применён годовой лимит 19 500 ₽ · выдаём справку для ФНС';
  }

  totalsWrap.innerHTML = `
    <div class="plan-total-row">
      <span>Ориентировочное время</span>
      <span class="mono">${formatDuration(totalMinutes)}</span>
    </div>
    <div class="plan-total-row">
      <span>Предварительная сумма</span>
      <span class="plan-total-sum">${formatRub(totalPrice)}</span>
    </div>
    <div class="tax-box">
      <span class="tax-box-amount">Налоговый вычет 13%: вернётся ≈ <span class="mono">${formatRub(tax.totalRefund)}</span></span>
      <span class="tax-box-note">${taxNote}</span>
    </div>
  `;
}

function initCalculator() {
  const tabs = Array.from(document.querySelectorAll('.cat-tab'));
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const cat = tab.dataset.category;
      if (!cat) return;
      appState.activeCategory = cat;
      tabs.forEach((t) => {
        const active = t.dataset.category === cat;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderServiceList();
    });
  });

  const clearBtn = document.getElementById('btn-clear-plan');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      appState.selectedTeeth.clear();
      appState.unknownTooth = false;
      appState.selectedServices.clear();
      sync3DHighlightFromTeeth();
      renderFdiSelection();
      renderServiceList();
      renderPlanSummary();
      renderStageReadout();
      renderBookingComposer();
    });
  }

  const transferBtn = document.getElementById('btn-transfer-plan');
  if (transferBtn) {
    transferBtn.addEventListener('click', () => {
      scrollToBookingAndHighlight();
    });
  }

  renderServiceList();
  renderPlanSummary();
}

/* ==========================================================================
   6. Doctors -> Booking Sync & FAQ Accordion
   ========================================================================== */

function scrollToBookingAndHighlight() {
  const bookingSection = document.getElementById('booking');
  const composerCard = document.getElementById('booking-composer');
  const nameInput = document.getElementById('patient-name');
  if (bookingSection) {
    bookingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (composerCard) {
    composerCard.classList.add('is-highlighted');
    clearTimeout(highlightTimer);
    highlightTimer = setTimeout(() => {
      composerCard.classList.remove('is-highlighted');
    }, 1600);
  }
  if (nameInput && !appState.patientName) {
    setTimeout(() => nameInput.focus({ preventScroll: true }), 420);
  }
}

function setSelectedDoctor(doctorName) {
  appState.selectedDoctor = doctorName;
  document.querySelectorAll('#doctor-picker .select-pill').forEach((pill) => {
    const active = pill.dataset.doctor === doctorName;
    pill.classList.toggle('is-active', active);
    pill.setAttribute('aria-checked', String(active));
  });
  renderBookingComposer();
}

function initDoctorsAndFaq() {
  document.querySelectorAll('[data-select-doctor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const doctor = btn.dataset.selectDoctor;
      if (!doctor) return;
      setSelectedDoctor(doctor);
      scrollToBookingAndHighlight();
    });
  });

  document.querySelectorAll('.faq-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.closest('.faq-item');
      if (!item) return;
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      trigger.setAttribute('aria-expanded', String(!expanded));
      item.classList.toggle('is-open', !expanded);
    });
  });
}

/* ==========================================================================
   7. Live Booking Composer & Honest Telegram Dispatch
   ========================================================================== */

function buildBookingMessage() {
  const lines = ['Заявка в клинику «ЭМАЛЬ» (демо)'];
  lines.push(`Пациент: ${appState.patientName.trim() || 'Укажу в переписке'}`);
  lines.push(`Врач: ${appState.selectedDoctor}`);
  lines.push(`Удобное время: ${appState.selectedSlot}`);

  if (appState.unknownTooth) {
    lines.push('Зубы (FDI): не знаю номер — нужен осмотр и 3D-КТ');
  } else if (appState.selectedTeeth.size > 0) {
    const sorted = Array.from(appState.selectedTeeth).sort((a, b) => a - b);
    lines.push(`Зубы (FDI): ${sorted.join(', ')}`);
  }

  if (appState.selectedServices.size === 0) {
    lines.push('План процедур: уточним на первичном осмотре после КТ-снимка');
  } else {
    let total = 0;
    let mins = 0;
    const names = [];
    appState.selectedServices.forEach((id) => {
      const svc = SERVICES_BY_ID.get(id);
      if (!svc) return;
      total += svc.price;
      mins += svc.duration;
      names.push(`— ${svc.name} (${formatRub(svc.price)})`);
    });
    const tax = calculateTaxDeduction(appState.selectedServices);
    lines.push('Выбранные услуги:');
    lines.push(...names);
    lines.push(`Предварительно: ${formatRub(total)} · ~${formatDuration(mins)}`);
    lines.push(`Налоговый вычет 13%: ≈ ${formatRub(tax.totalRefund)}`);
  }

  if (appState.gentleCare) {
    lines.push('Пожелание: волнуюсь перед приёмом — нужна максимально бережная анестезия и паузы');
  }

  return lines.join('\n');
}

function renderBookingComposer() {
  const syncEl = document.getElementById('composer-sync');
  const previewEl = document.getElementById('tg-preview');
  const sendBtn = document.getElementById('btn-send-tg');

  if (syncEl) {
    let teethText = 'Осмотр всей полости рта';
    if (appState.unknownTooth) {
      teethText = 'Не знаю номер — нужен осмотр';
    } else if (appState.selectedTeeth.size > 0) {
      const sorted = Array.from(appState.selectedTeeth).sort((a, b) => a - b);
      teethText = `FDI ${sorted.join(', ')}`;
    }

    let planText = 'Уточним на первичном осмотре';
    if (appState.selectedServices.size > 0) {
      let total = 0;
      appState.selectedServices.forEach((id) => {
        const svc = SERVICES_BY_ID.get(id);
        if (svc) total += svc.price;
      });
      const count = appState.selectedServices.size;
      const word = count === 1 ? 'услуга' : (count < 5 ? 'услуги' : 'услуг');
      planText = `${count} ${word} · ${formatRub(total)}`;
    }

    syncEl.innerHTML = `
      <div class="composer-sync-row">
        <span class="composer-sync-label">Зубная формула</span>
        <span class="composer-sync-val">${teethText}</span>
      </div>
      <div class="composer-sync-row">
        <span class="composer-sync-label">План и ориентир</span>
        <span class="composer-sync-val">${planText}</span>
      </div>
      <div class="composer-sync-row">
        <span class="composer-sync-label">Специалист</span>
        <span class="composer-sync-val">${appState.selectedDoctor}</span>
      </div>
      <a class="composer-sync-link" href="#formula">Изменить зубы или услуги</a>
    `;
  }

  const messageText = buildBookingMessage();
  if (previewEl) {
    previewEl.textContent = messageText;
  }
  if (sendBtn) {
    sendBtn.href = `https://t.me/phant0mnight?text=${encodeURIComponent(messageText)}`;
  }
}

async function copyTextSafe(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

function initBookingComposer() {
  const nameInput = document.getElementById('patient-name');
  if (nameInput) {
    nameInput.addEventListener('input', () => {
      appState.patientName = nameInput.value;
      renderBookingComposer();
    });
  }

  const doctorPills = document.querySelectorAll('#doctor-picker .select-pill');
  doctorPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      setSelectedDoctor(pill.dataset.doctor || 'Любой свободный врач');
    });
  });

  const timePills = document.querySelectorAll('#time-picker .select-pill');
  timePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      appState.selectedSlot = pill.dataset.slot || 'Утро 09:00–13:00';
      timePills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-checked', String(active));
      });
      renderBookingComposer();
    });
  });

  const gentleCheck = document.getElementById('gentle-care');
  if (gentleCheck) {
    gentleCheck.addEventListener('change', () => {
      appState.gentleCare = gentleCheck.checked;
      renderBookingComposer();
    });
  }

  const copyBtn = document.getElementById('btn-copy-booking');
  const copyLabel = document.getElementById('copy-btn-label');
  const previewEl = document.getElementById('tg-preview');
  if (copyBtn && copyLabel) {
    copyBtn.addEventListener('click', async () => {
      const ok = await copyTextSafe(buildBookingMessage());
      clearTimeout(copyResetTimer);

      if (ok) {
        copyBtn.classList.remove('is-fallback');
        copyBtn.classList.add('is-copied');
        copyLabel.textContent = 'Заявка скопирована';
        copyResetTimer = setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          copyLabel.textContent = 'Скопировать заявку';
        }, 2200);
        return;
      }

      // Resilient fallback when clipboard APIs are blocked: select preview text and inform user
      if (previewEl && window.getSelection) {
        const range = document.createRange();
        range.selectNodeContents(previewEl);
        const selection = window.getSelection();
        if (selection) {
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
      copyBtn.classList.remove('is-copied');
      copyBtn.classList.add('is-fallback');
      copyLabel.textContent = 'Текст выделен — скопируйте';
      copyResetTimer = setTimeout(() => {
        copyBtn.classList.remove('is-fallback');
        copyLabel.textContent = 'Скопировать заявку';
      }, 2800);
    });
  }

  const form = document.getElementById('booking-form');
  if (form) {
    form.addEventListener('submit', (ev) => ev.preventDefault());
  }

  renderBookingComposer();
}

/* ==========================================================================
   Bootstrap
   ========================================================================== */

function init() {
  updateOpenStatus();
  setInterval(updateOpenStatus, 60000);
  initMobileDrawer();
  initDentalStudio();
  initFdiFormula();
  initCalculator();
  initDoctorsAndFaq();
  initBookingComposer();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
