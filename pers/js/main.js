/* Барбершоп Pers (Казань) — Visit Calculator, Kazan Live Status & Zero-Latency Booking Drawer */
(function () {
  "use strict";

  const WA_PHONE = "79047133617";
  const FLAGSHIP_ID = "okhotnikov-plus";

  /* ---------- Pure Helpers (also verifiable in isolation) ---------- */
  function pluralServices(n) {
    const abs = Math.abs(n) % 100;
    const mod10 = abs % 10;
    if (abs > 10 && abs < 20) return `${n} услуг`;
    if (mod10 === 1) return `${n} услуга`;
    if (mod10 >= 2 && mod10 <= 4) return `${n} услуги`;
    return `${n} услуг`;
  }

  function formatDuration(totalMin) {
    if (!totalMin || totalMin <= 0) return "0 мин";
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    if (hours === 0) return `${mins} мин`;
    if (mins === 0) return `${hours} ч`;
    return `${hours} ч ${mins} мин`;
  }

  function formatRub(amount, hasFrom) {
    const formatted = Math.max(0, Math.round(amount))
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
    return `${hasFrom ? "от\u00A0" : ""}${formatted}\u00A0₽`;
  }

  function computeVisitTotals(items) {
    let totalPrice = 0;
    let totalMin = 0;
    let hasFrom = false;
    for (const item of items) {
      totalPrice += Number(item.price) || 0;
      totalMin += Number(item.min) || 0;
      if (item.from) hasFrom = true;
    }
    return {
      count: items.length,
      countLabel: pluralServices(items.length),
      totalPrice,
      totalMin,
      hasFrom,
      durationLabel: formatDuration(totalMin),
      priceLabel: formatRub(totalPrice, hasFrom),
    };
  }

  function computeKazanStatus(date) {
    const parts = new Intl.DateTimeFormat("ru-RU", {
      timeZone: "Europe/Moscow",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const hour = parseInt(parts.find((p) => p.type === "hour")?.value || "12", 10);
    const minute = parseInt(parts.find((p) => p.type === "minute")?.value || "0", 10);
    const minutesOfDay = hour * 60 + minute;

    if (minutesOfDay >= 9 * 60 && minutesOfDay < 20 * 60 + 30) {
      return { state: "open", text: "Открыто сейчас · сегодня до 21:00" };
    }
    if (minutesOfDay >= 20 * 60 + 30 && minutesOfDay < 21 * 60) {
      return { state: "closing", text: "Скоро закрываемся · работаем до 21:00" };
    }
    if (minutesOfDay >= 21 * 60) {
      return { state: "closed", text: "Откроемся завтра в 09:00 · онлайн-запись 24/7" };
    }
    return { state: "closed", text: "Откроемся сегодня в 09:00 · онлайн-запись 24/7" };
  }

  function buildWhatsAppUrl(items, totals, preferredSlot) {
    let msg = "Здравствуйте, Шамсидин! Хочу записаться в барбершоп Pers.";
    if (items.length > 0) {
      const names = items.map((i) => i.name).join(", ");
      msg += `\nУслуги: ${names} (${totals.durationLabel}, ${totals.priceLabel}).`;
    }
    if (preferredSlot) {
      msg += `\nУдобно по времени около ${preferredSlot}.`;
    }
    msg += "\nПодскажите ближайшее свободное окно?";
    return `https://wa.me/${WA_PHONE}?text=${encodeURIComponent(msg)}`;
  }

  // Export pure helpers when loaded inside Node for quick verification
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      pluralServices,
      formatDuration,
      formatRub,
      computeVisitTotals,
      computeKazanStatus,
      buildWhatsAppUrl,
    };
    return;
  }

  /* ---------- DOM Initialization ---------- */
  const serviceCards = Array.from(document.querySelectorAll(".service-card"));
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));
  const heroSlotChips = Array.from(document.querySelectorAll("[data-slot]"));
  const modalSlotChips = Array.from(document.querySelectorAll("[data-modal-slot]"));
  const quickPickBtns = Array.from(document.querySelectorAll("[data-quick-service]"));
  const galleryItems = Array.from(document.querySelectorAll(".gallery-item"));

  const liveStatusEl = document.getElementById("live-status");
  const visitTray = document.getElementById("visit-tray");
  const trayCount = document.getElementById("tray-count");
  const trayDuration = document.getElementById("tray-duration");
  const trayTotal = document.getElementById("tray-total");
  const trayResetBtn = document.getElementById("tray-reset-btn");
  const trayWaLink = document.getElementById("tray-wa-link");

  const bookFlagshipBtn = document.getElementById("book-flagship-btn");
  const toggleFlagshipBtn = document.getElementById("toggle-flagship-calc");

  const lightbox = document.getElementById("photo-lightbox");
  const lightboxStage = document.getElementById("lightbox-stage");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxCounter = document.getElementById("lightbox-counter");
  const lightboxCloseBtn = document.getElementById("lightbox-close-btn");
  const lightboxPrevBtn = document.getElementById("lightbox-prev");
  const lightboxNextBtn = document.getElementById("lightbox-next");
  const copyAddrBtn = document.getElementById("copy-addr-btn");

  const modal = document.getElementById("yclients-modal");
  const modalCloseBtn = document.getElementById("yclients-close-btn");
  const modalSelectedView = document.getElementById("modal-selected-view");
  const modalQuickPickView = document.getElementById("modal-quickpick-view");
  const modalSelectedList = document.getElementById("modal-selected-list");
  const modalReceiptMeta = document.getElementById("modal-receipt-meta");
  const modalReceiptPrice = document.getElementById("modal-receipt-price");
  const modalEditServicesBtn = document.getElementById("modal-edit-services");
  const modalSlotStatus = document.getElementById("modal-slot-status");
  const modalWaLink = document.getElementById("modal-wa-link");

  const burgerBtn = document.getElementById("burger-btn");
  const siteNav = document.getElementById("site-nav");
  const toastRegion = document.getElementById("toast-region");

  const selectedIds = new Set();
  let preferredSlot = null;
  let lastTriggerEl = null;

  function showToast(text) {
    if (!toastRegion) return;
    const toast = document.createElement("div");
    toast.className = "toast-item";
    toast.textContent = text;
    toastRegion.appendChild(toast);
    window.setTimeout(() => {
      toast.remove();
    }, 2800);
  }

  /* ---------- 1. Live Kazan Clock ---------- */
  function updateLiveStatus() {
    if (!liveStatusEl) return;
    try {
      const status = computeKazanStatus(new Date());
      liveStatusEl.dataset.state = status.state;
      const textSpan = liveStatusEl.querySelector(".status-text");
      if (textSpan) textSpan.textContent = status.text;
    } catch (_) {
      // Keep graceful static fallback text if Intl timezone is unavailable
    }
  }
  updateLiveStatus();
  window.setInterval(updateLiveStatus, 60000);

  /* ---------- 2. Service Selection, Visit Tray & Booking Sheet Sync ---------- */
  function getSelectedItems() {
    return serviceCards
      .filter((card) => selectedIds.has(card.dataset.id))
      .map((card) => ({
        id: card.dataset.id,
        name: card.dataset.name,
        price: Number(card.dataset.price),
        min: Number(card.dataset.min),
        from: card.dataset.from === "true",
      }));
  }

  function syncTimeSlotUI() {
    heroSlotChips.forEach((chip) => {
      chip.classList.toggle("is-active", chip.dataset.slot === preferredSlot);
    });
    modalSlotChips.forEach((chip) => {
      const active = chip.dataset.modalSlot === preferredSlot;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
    if (modalSlotStatus) {
      modalSlotStatus.textContent = preferredSlot ? `Около ${preferredSlot}` : "Любое удобное";
    }
  }

  function syncBookingSheet(items, totals, waUrl) {
    if (modalWaLink) modalWaLink.href = waUrl;
    if (!modalSelectedView || !modalQuickPickView || !modalSelectedList) return;

    if (items.length > 0) {
      modalSelectedView.hidden = false;
      modalQuickPickView.hidden = true;
      modalSelectedList.replaceChildren();

      for (const item of items) {
        const li = document.createElement("li");
        li.className = "sheet-receipt-item";

        const nameSpan = document.createElement("span");
        nameSpan.className = "sheet-receipt-name";
        nameSpan.textContent = item.name;

        const metaSpan = document.createElement("span");
        metaSpan.className = "sheet-receipt-item-meta";
        metaSpan.textContent = `${formatDuration(item.min)} · ${formatRub(item.price, item.from)}`;

        li.appendChild(nameSpan);
        li.appendChild(metaSpan);
        modalSelectedList.appendChild(li);
      }

      if (modalReceiptMeta) {
        modalReceiptMeta.textContent = `Итого: ${totals.countLabel} · ${totals.durationLabel}`;
      }
      if (modalReceiptPrice) {
        modalReceiptPrice.textContent = totals.priceLabel;
      }
    } else {
      modalSelectedView.hidden = true;
      modalQuickPickView.hidden = false;
    }
  }

  function syncSelectionUI() {
    for (const card of serviceCards) {
      const isSelected = selectedIds.has(card.dataset.id);
      card.classList.toggle("is-selected", isSelected);
      card.setAttribute("aria-pressed", String(isSelected));
      const hint = card.querySelector(".service-action-hint");
      if (hint) {
        hint.textContent = isSelected ? "В расчёте ✓" : "Добавить в расчёт";
      }
    }

    const flagshipSelected = selectedIds.has(FLAGSHIP_ID);
    if (toggleFlagshipBtn) {
      toggleFlagshipBtn.setAttribute("aria-pressed", String(flagshipSelected));
      toggleFlagshipBtn.textContent = flagshipSelected
        ? "«ОХОТНИКОВ+» в расчёте ✓"
        : "Добавить в расчёт визита";
    }

    const items = getSelectedItems();
    const totals = computeVisitTotals(items);
    const waUrl = buildWhatsAppUrl(items, totals, preferredSlot);

    if (items.length > 0) {
      if (trayCount) trayCount.textContent = totals.countLabel;
      if (trayDuration) trayDuration.textContent = totals.durationLabel;
      if (trayTotal) trayTotal.textContent = totals.priceLabel;
      if (trayWaLink) trayWaLink.href = waUrl;
      if (visitTray) visitTray.hidden = false;
      document.body.classList.add("has-visit-tray");
    } else {
      if (visitTray) visitTray.hidden = true;
      document.body.classList.remove("has-visit-tray");
    }

    syncTimeSlotUI();
    syncBookingSheet(items, totals, waUrl);
  }

  serviceCards.forEach((card) => {
    card.addEventListener("click", () => {
      const id = card.dataset.id;
      if (selectedIds.has(id)) {
        selectedIds.delete(id);
      } else {
        selectedIds.add(id);
      }
      syncSelectionUI();
    });
  });

  quickPickBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.quickService;
      if (id) {
        selectedIds.add(id);
        syncSelectionUI();
      }
    });
  });

  if (trayResetBtn) {
    trayResetBtn.addEventListener("click", () => {
      selectedIds.clear();
      syncSelectionUI();
    });
  }

  if (toggleFlagshipBtn) {
    toggleFlagshipBtn.addEventListener("click", () => {
      if (selectedIds.has(FLAGSHIP_ID)) {
        selectedIds.delete(FLAGSHIP_ID);
      } else {
        selectedIds.add(FLAGSHIP_ID);
      }
      syncSelectionUI();
    });
  }

  if (bookFlagshipBtn) {
    bookFlagshipBtn.addEventListener("click", (e) => {
      selectedIds.add(FLAGSHIP_ID);
      syncSelectionUI();
      openBookingModal(e.currentTarget);
    });
  }

  if (modalEditServicesBtn) {
    modalEditServicesBtn.addEventListener("click", () => {
      closeBookingModal();
      const target = document.getElementById("services");
      if (target) target.scrollIntoView({ behavior: "smooth" });
    });
  }

  /* ---------- 3. Category Filters (preserving hidden selections) ---------- */
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const activeCat = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const match = b === btn;
        b.classList.toggle("is-active", match);
        b.setAttribute("aria-pressed", String(match));
      });

      serviceCards.forEach((card) => {
        if (activeCat === "all") {
          card.hidden = false;
          return;
        }
        const cats = (card.dataset.cats || "").split(/\s+/);
        card.hidden = !cats.includes(activeCat);
      });
    });
  });

  /* ---------- 4. Time Slot Chips (Hero & Modal bidirectional sync) ---------- */
  heroSlotChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      preferredSlot = chip.dataset.slot;
      syncSelectionUI();
      openBookingModal(chip);
    });
  });

  modalSlotChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const val = chip.dataset.modalSlot;
      preferredSlot = preferredSlot === val ? null : val;
      syncSelectionUI();
    });
  });

  /* ---------- 5. Real Photo Gallery & Fullscreen Lightbox ---------- */
  let lightboxIndex = 0;
  let lastLightboxTrigger = null;
  let touchStartX = null;

  function renderLightboxPhoto() {
    const item = galleryItems[lightboxIndex];
    if (!item || !lightboxImg) return;
    lightboxImg.src = item.dataset.full || "";
    const thumbImg = item.querySelector("img");
    lightboxImg.alt = thumbImg ? thumbImg.alt : "";
    if (lightboxCaption) lightboxCaption.textContent = item.dataset.caption || "";
    if (lightboxCounter) lightboxCounter.textContent = `${lightboxIndex + 1} / ${galleryItems.length}`;
  }

  function openLightbox(index, triggerEl) {
    if (!lightbox || galleryItems.length === 0) return;
    closeMobileNav();
    lightboxIndex = (index + galleryItems.length) % galleryItems.length;
    lastLightboxTrigger = triggerEl || document.activeElement;
    renderLightboxPhoto();
    lightbox.hidden = false;
    document.body.classList.add("modal-open");
    if (lightboxCloseBtn) lightboxCloseBtn.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastLightboxTrigger && typeof lastLightboxTrigger.focus === "function") {
      lastLightboxTrigger.focus();
    }
  }

  function stepLightbox(delta) {
    if (galleryItems.length === 0) return;
    lightboxIndex = (lightboxIndex + delta + galleryItems.length) % galleryItems.length;
    renderLightboxPhoto();
  }

  galleryItems.forEach((item, idx) => {
    item.addEventListener("click", (e) => {
      openLightbox(idx, e.currentTarget);
    });
  });

  if (lightboxPrevBtn) lightboxPrevBtn.addEventListener("click", () => stepLightbox(-1));
  if (lightboxNextBtn) lightboxNextBtn.addEventListener("click", () => stepLightbox(1));
  document.querySelectorAll("[data-close-lightbox]").forEach((el) => {
    el.addEventListener("click", closeLightbox);
  });

  if (lightboxStage) {
    lightboxStage.addEventListener("touchstart", (e) => {
      if (e.touches && e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
      }
    }, { passive: true });
    lightboxStage.addEventListener("touchend", (e) => {
      if (touchStartX === null || !e.changedTouches || e.changedTouches.length === 0) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 40) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  /* ---------- 6. Copy Address ---------- */
  if (copyAddrBtn) {
    copyAddrBtn.addEventListener("click", async () => {
      const addr = copyAddrBtn.dataset.copy || "Казань, ул. Натана Рахлина, 5, 3 подъезд";
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(addr);
        } else {
          const tmp = document.createElement("textarea");
          tmp.value = addr;
          tmp.style.position = "fixed";
          tmp.style.opacity = "0";
          document.body.appendChild(tmp);
          tmp.select();
          document.execCommand("copy");
          tmp.remove();
        }
        copyAddrBtn.classList.add("is-copied");
        copyAddrBtn.textContent = "Адрес скопирован ✓";
        showToast("Адрес скопирован: ул. Натана Рахлина, 5, 3 подъезд");
        window.setTimeout(() => {
          copyAddrBtn.classList.remove("is-copied");
          copyAddrBtn.textContent = "Скопировать адрес";
        }, 2600);
      } catch (_) {
        showToast(addr);
      }
    });
  }

  /* ---------- 7. Slide-Over Pre-Booking Drawer ---------- */
  function openBookingModal(triggerEl) {
    if (!modal) return;
    closeMobileNav();
    lastTriggerEl = triggerEl || document.activeElement;
    syncSelectionUI();
    modal.hidden = false;
    document.body.classList.add("modal-open");
    if (modalCloseBtn) modalCloseBtn.focus();
  }

  function closeBookingModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
      lastTriggerEl.focus();
    }
  }

  document.querySelectorAll("[data-open-yclients]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      openBookingModal(e.currentTarget);
    });
  });

  document.querySelectorAll("[data-close-yclients]").forEach((el) => {
    el.addEventListener("click", closeBookingModal);
  });

  /* ---------- 8. Mobile Navigation Drawer ---------- */
  function openMobileNav() {
    if (!siteNav || !burgerBtn) return;
    siteNav.classList.add("is-open");
    burgerBtn.setAttribute("aria-expanded", "true");
    burgerBtn.setAttribute("aria-label", "Закрыть меню");
    document.body.classList.add("nav-open");
  }

  function closeMobileNav() {
    if (!siteNav || !burgerBtn) return;
    siteNav.classList.remove("is-open");
    burgerBtn.setAttribute("aria-expanded", "false");
    burgerBtn.setAttribute("aria-label", "Открыть меню");
    document.body.classList.remove("nav-open");
  }

  if (burgerBtn && siteNav) {
    burgerBtn.addEventListener("click", () => {
      if (siteNav.classList.contains("is-open")) {
        closeMobileNav();
      } else {
        openMobileNav();
      }
    });

    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileNav);
    });
  }

  document.addEventListener("keydown", (e) => {
    if (lightbox && !lightbox.hidden) {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (e.key === "ArrowRight") {
        stepLightbox(1);
      } else if (e.key === "ArrowLeft") {
        stepLightbox(-1);
      }
      return;
    }
    if (e.key === "Escape") {
      if (modal && !modal.hidden) {
        closeBookingModal();
      } else if (siteNav && siteNav.classList.contains("is-open")) {
        closeMobileNav();
        if (burgerBtn) burgerBtn.focus();
      }
    }
  });

  syncSelectionUI();
})();
