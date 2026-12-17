// БРИТВА — интерактивная архитектура стрижки, расчёт услуг, умные комплексы,
// оптические фото-слоты (без стоковых лиц) и локальный конструктор записи в Telegram.

(() => {
  const OPEN_HOUR = 10;
  const CLOSE_HOUR = 21;
  const TG_BASE = 'https://t.me/phant0mnight';
  const RUB_FORMATTER = new Intl.NumberFormat('ru-RU');

  // ---------- 1. Чистые расчётные функции (тестируются в Node) ----------
  function formatRub(num) {
    const safe = Number.isFinite(Number(num)) ? Math.max(0, Math.round(Number(num))) : 0;
    return `${RUB_FORMATTER.format(safe)}\u00A0₽`;
  }

  function formatDuration(mins) {
    const safe = Number.isFinite(Number(mins)) ? Math.max(0, Math.round(Number(mins))) : 0;
    if (safe === 0) return '—';
    if (safe < 60) return `${safe}\u00A0мин`;
    const hours = Math.floor(safe / 60);
    const rem = safe % 60;
    return rem === 0 ? `${hours}\u00A0ч` : `${hours}\u00A0ч ${rem}\u00A0мин`;
  }

  function pluralServices(count) {
    const safe = Math.max(0, Math.floor(Number(count) || 0));
    const mod100 = safe % 100;
    const mod10 = safe % 10;
    if (mod100 >= 11 && mod100 <= 14) return `${safe}\u00A0услуг`;
    if (mod10 === 1) return `${safe}\u00A0услуга`;
    if (mod10 >= 2 && mod10 <= 4) return `${safe}\u00A0услуги`;
    return `${safe}\u00A0услуг`;
  }

  function getOpenStatus(now = new Date()) {
    const hour = now.getHours() + now.getMinutes() / 60;
    if (hour >= OPEN_HOUR && hour < CLOSE_HOUR) {
      return { isOpen: true, text: `Сейчас открыто до ${CLOSE_HOUR}:00` };
    }
    if (hour < OPEN_HOUR) {
      return { isOpen: false, text: `Откроемся сегодня в ${OPEN_HOUR}:00` };
    }
    return { isOpen: false, text: `Закрыто — откроемся завтра в ${OPEN_HOUR}:00` };
  }

  function evaluateComboState(selectedIds) {
    const ids = selectedIds instanceof Set ? selectedIds : new Set(selectedIds);
    const hasHaircut = ids.has('haircut');
    const hasBeard = ids.has('beard');
    const hasCombo = ids.has('combo');

    if (hasCombo && (hasHaircut || hasBeard)) {
      return {
        mode: 'overlap',
        text: 'Комплекс «Стрижка + борода» уже включает выбранные позиции — дубль можно убрать в один клик.',
        actionLabel: 'Убрать дубль',
      };
    }

    if (!hasCombo && hasHaircut && hasBeard) {
      return {
        mode: 'savings',
        text: 'Комплекс «Стрижка + борода» стоит 1\u00A0800\u00A0₽ вместо 2\u00A0100\u00A0₽ — экономия 300\u00A0₽.',
        actionLabel: 'Заменить на комплекс',
      };
    }

    return null;
  }

  function buildBookingState(chosenItems, selectedMaster = 'Любой мастер', selectedTime = 'сегодня ближе к вечеру') {
    const list = Array.isArray(chosenItems) ? chosenItems : [];
    const count = list.length;

    if (count === 0) {
      const text = `Привет! Хочу записаться в «Бритву» на консультацию и подбор стрижки (${selectedMaster}, ${selectedTime}). Стоимость уточним на месте.`;
      return {
        count: 0,
        total: 0,
        mins: 0,
        countLabel: '0\u00A0услуг',
        durLabel: '—',
        totalLabel: 'Уточним',
        ledgerSummary: 'Услуги не выбраны',
        text,
        tgUrl: `${TG_BASE}?text=${encodeURIComponent(text)}`,
      };
    }

    const total = list.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
    const mins = list.reduce((sum, item) => sum + (Number(item.min) || 0), 0);
    const names = list.map((item) => item.service).join(', ');
    const totalLabel = formatRub(total);
    const durLabel = formatDuration(mins);
    const countLabel = pluralServices(count);
    const text = `Привет! Хочу записаться в «Бритву»: ${names} (${selectedMaster}, ${selectedTime}). Ориентир ${totalLabel}, ~${durLabel}.`;

    return {
      count,
      total,
      mins,
      countLabel,
      durLabel,
      totalLabel,
      ledgerSummary: `${countLabel} · ${durLabel}`,
      text,
      tgUrl: `${TG_BASE}?text=${encodeURIComponent(text)}`,
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      formatRub,
      formatDuration,
      pluralServices,
      getOpenStatus,
      evaluateComboState,
      buildBookingState,
    };
  }

  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  // ---------- 2. Утилиты движения и скролла ----------
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  function prefersReducedMotion() {
    return reducedMotionQuery.matches;
  }

  function scrollToElement(target) {
    if (!target) return;
    target.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  document.querySelector('.logo')?.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  });

  // ---------- 3. Мобильное меню ----------
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');
  const desktopNavQuery = window.matchMedia('(min-width: 900px)');

  function closeMenu(returnFocus = false) {
    if (!nav || !burger || !nav.classList.contains('open')) return;
    nav.classList.remove('open');
    burger.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    if (returnFocus) {
      burger.focus({ preventScroll: true });
    }
  }

  burger?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = nav.classList.toggle('open');
    burger.classList.toggle('open', isOpen);
    burger.setAttribute('aria-expanded', String(isOpen));
  });

  nav?.addEventListener('click', (e) => {
    if (e.target.closest('a')) closeMenu(false);
  });

  document.addEventListener('click', (e) => {
    if (nav?.classList.contains('open') && !nav.contains(e.target) && !burger?.contains(e.target)) {
      closeMenu(false);
    }
  });

  const handleDesktopResize = (mq) => {
    if (mq.matches) closeMenu(false);
  };
  if (desktopNavQuery.addEventListener) {
    desktopNavQuery.addEventListener('change', handleDesktopResize);
  }

  // ---------- 4. Живой статус работы (10:00–21:00) ----------
  function renderOpenStatus() {
    const el = document.getElementById('open-status');
    if (!el) return;
    const status = getOpenStatus(new Date());
    el.classList.toggle('closed', !status.isOpen);
    el.textContent = status.text;
  }
  renderOpenStatus();
  setInterval(renderOpenStatus, 60 * 1000);

  // ---------- 5. Главный видоискатель (3 архитектурных слота без лиц) ----------
  const HERO_PLATES = {
    hall: {
      code: 'FRAME 01 / 35MM / 4:3',
      caption: 'Главный кадр зала · 4:3',
      title: 'Главный кадр зала',
      ratio: '4:3 · 35MM',
      info: 'Сюда встаёт ваш главный горизонтальный снимок — общий план зала, рабочие кресла или свет над зеркалами. Без чужих стоковых лиц: гость с первой секунды видит реальную атмосферу вашего барбершопа.',
      tip: 'Лучше всего работает кадр при естественном или тёплом студийном свете с глубиной зала — горизонтальная композиция 4:3.',
    },
    chair: {
      code: 'FRAME 02 / 50MM / 4:3',
      caption: 'Рабочее кресло и свет · 4:3',
      title: 'Рабочее кресло крупным планом',
      ratio: '4:3 · 50MM',
      info: 'Деталь кресла, зеркала и рабочей зоны барбера. Показывает уровень комфорта и чистоту станции без постановочных моделей.',
      tip: 'Снимайте с высоты груди на 50 мм под углом 3/4 к креслу, чтобы читались фактура кожи, хром и свет зеркала.',
    },
    tools: {
      code: 'FRAME 03 / 85MM / 4:3',
      caption: 'Инструмент и стайлинг · 4:3',
      title: 'Инструмент мастера и косметика',
      ratio: '4:3 · 85MM',
      info: 'Макро-кадр ножниц, опасной бритвы, машинок и полки со стайлингом. Подчёркивает ремесленный подход и культуру ухода.',
      tip: 'Разложите инструмент на тёмном камне или дереве с мягким боковым светом — металлический блик задаст нужный контраст.',
    },
  };

  const heroVfStage = document.getElementById('hero-vf-stage');
  const heroVfCode = document.getElementById('hero-vf-code');
  const heroVfCaption = document.getElementById('hero-vf-caption');
  const heroVfTabs = Array.from(document.querySelectorAll('[data-vf-plate]'));
  const heroVfPlates = Array.from(document.querySelectorAll('#hero-vf-plates [data-plate]'));

  function setHeroPlate(plateKey) {
    const spec = HERO_PLATES[plateKey];
    if (!spec) return;

    heroVfTabs.forEach((tab) => {
      const active = tab.dataset.vfPlate === plateKey;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    heroVfPlates.forEach((svg) => {
      svg.classList.toggle('is-active', svg.dataset.plate === plateKey);
    });

    if (heroVfCode) heroVfCode.textContent = spec.code;
    if (heroVfCaption) heroVfCaption.textContent = spec.caption;
    if (heroVfStage) {
      heroVfStage.dataset.slotTitle = spec.title;
      heroVfStage.dataset.slotRatio = spec.ratio;
      heroVfStage.dataset.slotInfo = spec.info;
      heroVfStage.dataset.slotTip = spec.tip;
    }
  }

  heroVfTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => setHeroPlate(tab.dataset.vfPlate));
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + heroVfTabs.length) % heroVfTabs.length;
      heroVfTabs[nextIdx].focus();
      setHeroPlate(heroVfTabs[nextIdx].dataset.vfPlate);
    });
  });

  // ---------- 6. Интерактивная «Архитектура стрижки» (#craft) ----------
  const CRAFT_PROFILES = {
    'low-fade': {
      code: 'SPEC FADE-01 · 0.0 → 3.0 ММ',
      name: 'Low Fade — чистый низкий переход',
      tools: 'Шейвер · Ножницы',
      duration: '45\u00A0мин',
      linkedId: 'haircut',
      linkedMeta: 'Мужская стрижка — 1\u00A0200\u00A0₽',
      axis: ['0.0 ММ', 'ЗОНА СВЕДЕНИЯ', 'НОЖНИЦЫ'],
      areaD: 'M20 108 L110 104 C170 102 210 72 280 42 C340 24 395 22 440 22 L440 108 Z',
      lineD: 'M20 108 L110 104 C170 102 210 72 280 42 C340 24 395 22 440 22',
      nodes: [
        [110, 104],
        [230, 64],
        [350, 25],
      ],
      zones: [
        { label: 'Окантовка и висок', val: '0.0\u00A0мм', ratio: 0.14, note: 'Шейвер в ноль с чистой линией за ухом' },
        { label: 'Нижний переход', val: '0.5–1.5\u00A0мм', ratio: 0.38, note: 'Плавная растушёвка без ступеней' },
        { label: 'Зона сведения', val: '3.0\u00A0мм', ratio: 0.66, note: 'Ножницы над расчёской для ровного силуэта' },
        { label: 'Топ и текстура', val: 'Ножницы', ratio: 0.92, note: 'Поинт-кат под естественную укладку' },
      ],
      steps: [
        { title: 'Диагностика формы и роста волос', desc: 'Смотрим вихры, плотность и как вы носите укладку каждый день — без шаблонных решений.' },
        { title: 'Построение базы и низкого фейда', desc: 'Выводим симметричную линию перехода от 0.0\u00A0мм с мягким сведением в затылочную зону.' },
        { title: 'Текстура ножницами и чистый контур', desc: 'Прорабатываем длину на топе, убираем лишний вес и правим контур триммером.' },
        { title: 'Мойка, сушка и матовый стайлинг', desc: 'Смываем состриженный волос, сушим по форме и фиксируем лёгкой пастой без глянца.' },
      ],
    },
    'mid-taper': {
      code: 'SPEC TAPER-02 · 0.5 → 6.0 ММ',
      name: 'Mid Taper — мягкий срез висков и шеи',
      tools: 'Машинка · Филировка',
      duration: '45\u00A0мин',
      linkedId: 'haircut',
      linkedMeta: 'Мужская стрижка — 1\u00A0200\u00A0₽',
      axis: ['0.5 ММ', 'ПЕРЕХОД ВИСКА', 'ТЕКСТУРА'],
      areaD: 'M20 100 L96 92 C164 82 222 58 296 38 C350 28 398 26 440 26 L440 108 L20 108 Z',
      lineD: 'M20 100 L96 92 C164 82 222 58 296 38 C350 28 398 26 440 26',
      nodes: [
        [96, 92],
        [226, 58],
        [356, 28],
      ],
      zones: [
        { label: 'Кромка виска и затылка', val: '0.5–1.0\u00A0мм', ratio: 0.22, note: 'Чистое сведение только в локальных зонах' },
        { label: 'Средний тейпер', val: '2.0–4.5\u00A0мм', ratio: 0.52, note: 'Сохраняем плотность над ухом для аккуратного отрастания' },
        { label: 'Боковая плоскость', val: '6.0\u00A0мм', ratio: 0.74, note: 'Естественная форма без оголения боков' },
        { label: 'Объём топа', val: '50–70\u00A0мм', ratio: 0.94, note: 'Подвижная текстура под пальцы или брашинг' },
      ],
      steps: [
        { title: 'Разметка баланса боков и длины', desc: 'Оставляем нужный вес на височных зонах, чтобы форма держалась 4–5 недель.' },
        { title: 'Локальный тейпер висков и шеи', desc: 'Мягко уводим край роста волос в плавный градиент без высокого выбривания.' },
        { title: 'Сведение и проработка объёма', desc: 'Соединяем бока с топом техникой ножниц над расчёской, задаём направление прядей.' },
        { title: 'Мойка и сушка по направлению роста', desc: 'Проверяем силуэт на сухих волосах и наносим морскую соль или матовую глину.' },
      ],
    },
    classic: {
      code: 'SPEC CLASSIC-03 · 6.0 → 9.0 ММ',
      name: 'Классика — полная архитектура ножницами',
      tools: 'Японские ножницы · Брашинг',
      duration: '45\u00A0мин',
      linkedId: 'haircut',
      linkedMeta: 'Мужская стрижка — 1\u00A0200\u00A0₽',
      axis: ['6.0 ММ', 'ПЛОСКОСТЬ БОКОВ', 'ПРОБОР'],
      areaD: 'M20 76 C120 72 200 58 290 42 C355 32 400 28 440 28 L440 108 L20 108 Z',
      lineD: 'M20 76 C120 72 200 58 290 42 C355 32 400 28 440 28',
      nodes: [
        [108, 70],
        [235, 52],
        [360, 32],
      ],
      zones: [
        { label: 'Контур ушей и шеи', val: 'Триммер', ratio: 0.30, note: 'Естественная чистая линия без резкой ступеньки' },
        { label: 'Боковые и затылочные зоны', val: '6.0–9.0\u00A0мм', ratio: 0.58, note: 'Выстраиваются ножницами по геометрии головы' },
        { label: 'Переход на пробор', val: 'Сведение', ratio: 0.78, note: 'Контроль массы волос, чтобы форма не топорщилась' },
        { label: 'Верхняя длина', val: '60–90\u00A0мм', ratio: 0.96, note: 'Укладывается на бок или назад за одну минуту' },
      ],
      steps: [
        { title: 'Мытьё до стрижки и разбор пробора', desc: 'Работаем с чистым пластичным волосом, чтобы точно увидеть естественный распад.' },
        { title: 'Построение силуэта ножницами', desc: 'Задаём плотные аккуратные бока и сбалансированный затылок без следов машинки.' },
        { title: 'Смягчение срезов и персонализация', desc: 'Дорабатываем форму на сухих волосах: убираем лишний объём в зоне вихров.' },
        { title: 'Укладка брашингом и финиш', desc: 'Показываем, как быстро повторять форму дома без сложного стайлинга.' },
      ],
    },
    'royal-shave': {
      code: 'SPEC SHAVE-04 · 48°C → 6°C',
      name: 'Королевское бритьё — термальный ритуал',
      tools: 'Опасная бритва 30° · Пар',
      duration: '45\u00A0мин',
      linkedId: 'shave',
      linkedMeta: 'Королевское бритьё — 1\u00A0500\u00A0₽',
      axis: ['ПАР 48°C', 'ЛЕЗВИЕ 30°', 'ХОЛОД 6°C'],
      areaD: 'M20 44 C110 28 190 36 250 62 C310 88 375 96 440 96 L440 108 L20 108 Z',
      lineD: 'M20 44 C110 28 190 36 250 62 C310 88 375 96 440 96',
      nodes: [
        [105, 32],
        [242, 58],
        [368, 94],
      ],
      zones: [
        { label: 'Горячий компресс I', val: '48°C · 4\u00A0мин', ratio: 0.92, note: 'Распаривание и раскрытие пор с эфирным маслом' },
        { label: 'Пре-шейв и тёплая пена', val: 'Помазок', ratio: 0.68, note: 'Защитный слой масла и густая взбитая пена' },
        { label: 'Проход опасной бритвой', val: 'Угол 30°', ratio: 0.46, note: 'Сменное стерильное лезвие, проход по росту и доводка' },
        { label: 'Холодный компресс', val: '6°C + квасцы', ratio: 0.24, note: 'Закрытие пор, снятие покраснения и успокаивающий бальзам' },
      ],
      steps: [
        { title: 'Двойное распаривание горячим полотенцем', desc: 'Смягчаем жёсткую щетину и расслабляем кожу перед касанием лезвия.' },
        { title: 'Масло пре-шейв и густая тёплая пена', desc: 'Обеспечиваем чистое скольжение опасной бритвы без раздражения.' },
        { title: 'Два прохода опасным лезвием', desc: 'Первый проход строго по росту волос, второй — контрольный для идеальной гладкости.' },
        { title: 'Холодное полотенце и тоник-бальзам', desc: 'Контрастный компресс 6°C закрывает поры и оставляет ощущение свежести.' },
      ],
    },
  };

  const craftTabsWrap = document.getElementById('craft-tabs');
  const craftIndicator = document.getElementById('craft-tab-indicator');
  const craftTabs = Array.from(document.querySelectorAll('[data-craft]'));
  const craftPanel = document.getElementById('craft-panel');
  const craftCodeEl = document.getElementById('craft-code');
  const craftNameEl = document.getElementById('craft-name');
  const craftToolsEl = document.getElementById('craft-tools');
  const craftDurationEl = document.getElementById('craft-duration');
  const craftServiceMetaEl = document.getElementById('craft-service-meta');
  const craftAddBtn = document.getElementById('craft-add-btn');
  const craftCurveArea = document.getElementById('craft-curve-area');
  const craftCurveLine = document.getElementById('craft-curve-line');
  const craftNodes = [
    document.getElementById('craft-node-1'),
    document.getElementById('craft-node-2'),
    document.getElementById('craft-node-3'),
  ];
  const craftAxisLeft = document.getElementById('craft-axis-left');
  const craftAxisMid = document.getElementById('craft-axis-mid');
  const craftAxisRight = document.getElementById('craft-axis-right');
  const craftZoneEls = Array.from(document.querySelectorAll('#craft-zones .bp-zone'));
  const craftStepsList = document.getElementById('craft-steps');

  let activeCraftKey = 'low-fade';
  let craftSwitchTimer = null;

  function updateCraftIndicator() {
    if (!craftTabsWrap || !craftIndicator) return;
    const activeTab = craftTabs.find((t) => t.dataset.craft === activeCraftKey);
    if (!activeTab) return;
    const pad = 5;
    const innerWidth = Math.max(1, craftTabsWrap.clientWidth - pad * 2);
    const left = Math.max(0, activeTab.offsetLeft - pad);
    const right = Math.max(0, innerWidth - (left + activeTab.offsetWidth));
    craftIndicator.style.clipPath = `inset(0 ${right.toFixed(1)}px 0 ${left.toFixed(1)}px round 4px)`;
  }

  function applyCraftData(key) {
    const data = CRAFT_PROFILES[key];
    if (!data) return;

    if (craftCodeEl) craftCodeEl.textContent = data.code;
    if (craftNameEl) craftNameEl.textContent = data.name;
    if (craftToolsEl) craftToolsEl.textContent = data.tools;
    if (craftDurationEl) craftDurationEl.textContent = data.duration;
    if (craftServiceMetaEl) craftServiceMetaEl.textContent = data.linkedMeta;
    if (craftAddBtn) craftAddBtn.dataset.linkedService = data.linkedId;

    if (craftCurveArea) craftCurveArea.setAttribute('d', data.areaD);
    if (craftCurveLine) craftCurveLine.setAttribute('d', data.lineD);
    data.nodes.forEach(([cx, cy], i) => {
      craftNodes[i]?.setAttribute('cx', String(cx));
      craftNodes[i]?.setAttribute('cy', String(cy));
    });
    if (craftAxisLeft) craftAxisLeft.textContent = data.axis[0];
    if (craftAxisMid) craftAxisMid.textContent = data.axis[1];
    if (craftAxisRight) craftAxisRight.textContent = data.axis[2];

    craftZoneEls.forEach((zoneEl, i) => {
      const z = data.zones[i];
      if (!z) return;
      const lbl = zoneEl.querySelector('.bp-zone-label');
      const val = zoneEl.querySelector('.bp-zone-val');
      const fill = zoneEl.querySelector('.bp-bar-fill');
      const note = zoneEl.querySelector('.bp-zone-note');
      if (lbl) lbl.textContent = z.label;
      if (val) val.textContent = z.val;
      if (fill) fill.style.transform = `scaleX(${z.ratio})`;
      if (note) note.textContent = z.note;
    });

    if (craftStepsList) {
      const items = Array.from(craftStepsList.querySelectorAll('li'));
      data.steps.forEach((st, i) => {
        const li = items[i];
        if (!li) return;
        const h = li.querySelector('strong');
        const p = li.querySelector('p');
        if (h) h.textContent = st.title;
        if (p) p.textContent = st.desc;
      });
    }

    syncCraftAddButton();
  }

  function setCraftProfile(key) {
    if (!CRAFT_PROFILES[key]) return;
    activeCraftKey = key;

    craftTabs.forEach((tab) => {
      const active = tab.dataset.craft === key;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    updateCraftIndicator();
    clearTimeout(craftSwitchTimer);

    if (prefersReducedMotion() || !craftPanel) {
      applyCraftData(key);
      return;
    }

    craftPanel.classList.add('is-switching');
    craftSwitchTimer = setTimeout(() => {
      applyCraftData(key);
      craftPanel.classList.remove('is-switching');
    }, 110);
  }

  craftTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => setCraftProfile(tab.dataset.craft));
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + craftTabs.length) % craftTabs.length;
      craftTabs[nextIdx].focus();
      setCraftProfile(craftTabs[nextIdx].dataset.craft);
    });
  });

  window.addEventListener('resize', updateCraftIndicator);
  if (document.fonts?.ready) {
    document.fonts.ready.then(updateCraftIndicator);
  }
  requestAnimationFrame(updateCraftIndicator);

  // ---------- 7. Прайс, умные комплексы, мастера и бланк записи ----------
  const catBtns = Array.from(document.querySelectorAll('.cat-btn'));
  const priceItems = Array.from(document.querySelectorAll('#price-list li'));
  const serviceRows = Array.from(document.querySelectorAll('.service-row'));
  const masterBtns = Array.from(document.querySelectorAll('[data-master]'));
  const timeBtns = Array.from(document.querySelectorAll('[data-time]'));
  const barberCards = Array.from(document.querySelectorAll('[data-barber-card]'));
  const barberPickBtns = Array.from(document.querySelectorAll('[data-pick-master]'));

  const headerCtaTotal = document.getElementById('header-cta-total');
  const ledgerSummaryItems = document.getElementById('ledger-summary-items');
  const ledgerSummaryTotal = document.getElementById('ledger-summary-total');
  const selectedWrap = document.getElementById('selected-services-wrap');

  const servicesComboAlert = document.getElementById('services-combo-alert');
  const servicesComboText = document.getElementById('services-combo-text');
  const servicesComboAction = document.getElementById('services-combo-action');
  const bookingComboAlert = document.getElementById('booking-combo-alert');
  const bookingComboText = document.getElementById('booking-combo-text');
  const bookingComboAction = document.getElementById('booking-combo-action');

  const summaryCountEl = document.getElementById('summary-count');
  const summaryDurationEl = document.getElementById('summary-duration');
  const summaryTotalEl = document.getElementById('summary-total');
  const bookingPreviewEl = document.getElementById('booking-preview');
  const bookingTgEl = document.getElementById('booking-tg');
  const bookingCopyEl = document.getElementById('booking-copy');
  const bookingCopyLabelEl = document.getElementById('booking-copy-label');
  const toastEl = document.getElementById('toast');

  let selectedMaster = 'Любой мастер';
  let selectedTime = 'сегодня ближе к вечеру';

  function getRowById(id) {
    return serviceRows.find((r) => r.dataset.id === id) || null;
  }

  function setServiceSelected(id, shouldSelect) {
    const row = getRowById(id);
    if (!row) return;
    row.classList.toggle('is-selected', shouldSelect);
    row.setAttribute('aria-pressed', String(shouldSelect));
  }

  function getChosenItems() {
    return serviceRows
      .filter((row) => row.classList.contains('is-selected'))
      .map((row) => ({
        id: row.dataset.id || '',
        service: row.dataset.service || '',
        price: Number(row.dataset.price || 0),
        min: Number(row.dataset.min || 0),
      }));
  }

  function syncCraftAddButton() {
    if (!craftAddBtn) return;
    const linkedId = craftAddBtn.dataset.linkedService || 'haircut';
    const isAdded = getRowById(linkedId)?.classList.contains('is-selected') || false;
    craftAddBtn.setAttribute('aria-pressed', String(isAdded));
    craftAddBtn.textContent = isAdded ? 'В записи ✓' : 'Добавить в запись';
  }

  function applyComboOptimization() {
    setServiceSelected('haircut', false);
    setServiceSelected('beard', false);
    setServiceSelected('combo', true);
    syncAllBookingUI();
    showToast('Применён комплекс «Стрижка + борода» — экономия 300\u00A0₽');
  }

  function renderComboBanner(bannerEl, textEl, actionEl, state) {
    if (!bannerEl || !textEl || !actionEl) return;
    if (!state) {
      bannerEl.hidden = true;
      return;
    }
    textEl.textContent = state.text;
    actionEl.textContent = state.actionLabel;
    bannerEl.hidden = false;
  }

  function renderSelectedChips(chosen) {
    if (!selectedWrap) return;
    selectedWrap.innerHTML = '';

    if (chosen.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'selected-empty';

      const msg = document.createElement('span');
      msg.textContent = 'Услуги не выбраны — отправим запрос на консультацию.';

      const pickLink = document.createElement('a');
      pickLink.className = 'btn btn-ghost btn-compact';
      pickLink.href = '#services';
      pickLink.textContent = 'Выбрать услугу';

      empty.append(msg, pickLink);
      selectedWrap.appendChild(empty);
      return;
    }

    chosen.forEach((item) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'selected-chip';
      chip.setAttribute('aria-label', `Убрать услугу «${item.service}» из записи`);

      const label = document.createElement('span');
      label.textContent = `${item.service} · ${formatRub(item.price)}`;

      const x = document.createElement('span');
      x.className = 'selected-chip-x';
      x.setAttribute('aria-hidden', 'true');
      x.textContent = '×';

      chip.append(label, x);
      chip.addEventListener('click', () => {
        setServiceSelected(item.id, false);
        syncAllBookingUI();
      });

      selectedWrap.appendChild(chip);
    });
  }

  function syncMasterSelectionUI() {
    masterBtns.forEach((btn) => {
      const active = btn.dataset.master === selectedMaster;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    barberCards.forEach((card) => {
      const isPicked = card.dataset.barberCard === selectedMaster;
      card.classList.toggle('is-picked', isPicked);
    });

    barberPickBtns.forEach((btn) => {
      const isPicked = btn.dataset.pickMaster === selectedMaster;
      btn.classList.toggle('is-picked', isPicked);
      btn.setAttribute('aria-pressed', String(isPicked));
      btn.textContent = isPicked ? 'Выбран в записи ✓' : 'Выбрать мастера';
    });
  }

  function syncAllBookingUI() {
    const chosen = getChosenItems();
    const selectedIds = new Set(chosen.map((item) => item.id));
    const comboState = evaluateComboState(selectedIds);
    const booking = buildBookingState(chosen, selectedMaster, selectedTime);

    if (headerCtaTotal) {
      headerCtaTotal.hidden = booking.count === 0;
      headerCtaTotal.textContent = booking.totalLabel;
    }

    if (ledgerSummaryItems) ledgerSummaryItems.textContent = booking.ledgerSummary;
    if (ledgerSummaryTotal) ledgerSummaryTotal.textContent = booking.totalLabel;

    if (summaryCountEl) summaryCountEl.textContent = booking.countLabel;
    if (summaryDurationEl) summaryDurationEl.textContent = booking.durLabel;
    if (summaryTotalEl) summaryTotalEl.textContent = booking.totalLabel;
    if (bookingPreviewEl) bookingPreviewEl.textContent = booking.text;
    if (bookingTgEl) bookingTgEl.href = booking.tgUrl;

    renderComboBanner(servicesComboAlert, servicesComboText, servicesComboAction, comboState);
    renderComboBanner(bookingComboAlert, bookingComboText, bookingComboAction, comboState);
    renderSelectedChips(chosen);
    syncMasterSelectionUI();
    syncCraftAddButton();
  }

  servicesComboAction?.addEventListener('click', applyComboOptimization);
  bookingComboAction?.addEventListener('click', applyComboOptimization);

  craftAddBtn?.addEventListener('click', () => {
    const linkedId = craftAddBtn.dataset.linkedService || 'haircut';
    const row = getRowById(linkedId);
    if (!row) return;
    const next = !row.classList.contains('is-selected');
    setServiceSelected(linkedId, next);
    syncAllBookingUI();
    showToast(next ? `Добавлено: ${row.dataset.service}` : `Убрано: ${row.dataset.service}`);
  });

  catBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.cat || 'all';
      catBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      priceItems.forEach((li) => {
        li.hidden = cat !== 'all' && li.dataset.cat !== cat;
      });
    });
  });

  serviceRows.forEach((row) => {
    row.addEventListener('click', () => {
      const next = !row.classList.contains('is-selected');
      row.classList.toggle('is-selected', next);
      row.setAttribute('aria-pressed', String(next));
      syncAllBookingUI();
    });
  });

  masterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMaster = btn.dataset.master || 'Любой мастер';
      syncAllBookingUI();
    });
  });

  barberPickBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const masterName = btn.dataset.pickMaster || 'Любой мастер';
      selectedMaster = masterName;
      syncAllBookingUI();
      showToast(`Мастер выбран: ${masterName}`);
      scrollToElement(document.getElementById('booking'));
    });
  });

  timeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedTime = btn.dataset.time || 'сегодня ближе к вечеру';
      timeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      syncAllBookingUI();
    });
  });

  // ---------- 8. Тост и копирование с надёжным фоллбэком ----------
  let toastHideTimer = null;
  let toastHiddenTimer = null;

  function showToast(text) {
    if (!toastEl) return;
    clearTimeout(toastHideTimer);
    clearTimeout(toastHiddenTimer);
    toastEl.textContent = text;
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    toastHideTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      toastHiddenTimer = setTimeout(() => {
        toastEl.hidden = true;
      }, 240);
    }, 2300);
  }

  function fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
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

  let copyFeedbackTimer = null;
  bookingCopyEl?.addEventListener('click', async () => {
    const info = buildBookingState(getChosenItems(), selectedMaster, selectedTime);
    let copied = false;

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(info.text);
        copied = true;
      } catch {
        copied = fallbackCopyText(info.text);
      }
    } else {
      copied = fallbackCopyText(info.text);
    }

    if (copied) {
      clearTimeout(copyFeedbackTimer);
      bookingCopyEl.classList.add('is-copied');
      if (bookingCopyLabelEl) bookingCopyLabelEl.textContent = 'Скопировано';
      showToast('Текст записи скопирован');
      copyFeedbackTimer = setTimeout(() => {
        bookingCopyEl.classList.remove('is-copied');
        if (bookingCopyLabelEl) bookingCopyLabelEl.textContent = 'Скопировать текст';
      }, 1800);
    } else {
      showToast('Выделите и скопируйте текст записи выше');
    }
  });

  // ---------- 9. Доступное модальное окно фото-слота (focus trap + lock) ----------
  const slotModal = document.getElementById('slot-modal');
  const slotModalClose = document.getElementById('slot-modal-close');
  const slotModalTitle = document.getElementById('slot-modal-title');
  const slotModalRatio = document.getElementById('slot-modal-ratio');
  const slotModalDesc = document.getElementById('slot-modal-desc');
  const slotModalTip = document.getElementById('slot-modal-tip');

  let lastFocus = null;
  let modalCloseTimer = null;

  function getModalFocusables() {
    if (!slotModal) return [];
    return Array.from(
      slotModal.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
    );
  }

  function openSlotModal(trigger) {
    if (!slotModal || !trigger) return;
    clearTimeout(modalCloseTimer);
    lastFocus = trigger;

    if (slotModalTitle) slotModalTitle.textContent = trigger.dataset.slotTitle || 'Ваше фото будет тут';
    if (slotModalRatio) slotModalRatio.textContent = trigger.dataset.slotRatio || '4:3';
    if (slotModalDesc) {
      slotModalDesc.textContent = trigger.dataset.slotInfo || 'Здесь размещаются реальные фотографии вашего барбершопа.';
    }
    if (slotModalTip) {
      slotModalTip.textContent = trigger.dataset.slotTip || 'Подставляем ваши реальные снимки без стоковых лиц.';
    }

    document.body.classList.add('modal-open');
    slotModal.hidden = false;
    requestAnimationFrame(() => {
      slotModal.classList.add('open');
      slotModalClose?.focus({ preventScroll: true });
    });
  }

  function closeSlotModal() {
    if (!slotModal || slotModal.hidden) return;
    clearTimeout(modalCloseTimer);
    slotModal.classList.remove('open');
    modalCloseTimer = setTimeout(() => {
      slotModal.hidden = true;
      document.body.classList.remove('modal-open');
      lastFocus?.focus?.({ preventScroll: true });
      lastFocus = null;
    }, 200);
  }

  document.querySelectorAll('[data-slot-info]').forEach((btn) => {
    btn.addEventListener('click', () => openSlotModal(btn));
  });

  slotModalClose?.addEventListener('click', closeSlotModal);
  slotModal?.addEventListener('click', (e) => {
    if (e.target === slotModal) closeSlotModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (slotModal && !slotModal.hidden) {
        closeSlotModal();
      } else if (nav?.classList.contains('open')) {
        closeMenu(true);
      }
      return;
    }

    if (e.key === 'Tab' && slotModal && !slotModal.hidden) {
      const focusables = getModalFocusables();
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (focusables.length === 1) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Инициализация
  syncAllBookingUI();

  const secParam = new URLSearchParams(window.location.search).get('section');
  if (secParam) {
    document.getElementById(secParam)?.scrollIntoView({ behavior: 'auto', block: 'start' });
  }
})();
