// Pre-rendered blurred coffeehouse symbols with dt-normalized spring wave & warm caramel ripple echo

export function createSymbolsBg(canvas, prefersReducedMotion = false) {
  if (!canvas || !canvas.getContext) {
    return { setActive() {}, resize() {} };
  }

  const ctx = canvas.getContext('2d');
  const hostSheet = canvas.closest('.sheet') || window;
  let width = 0;
  let height = 0;
  let cachedRect = { left: 0, top: 0 };
  let rafId = null;
  let isActive = false;
  let lastNow = 0;

  const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
  const ripples = [];
  const sprites = [];

  // Pre-render 6 blurred coffeehouse symbols onto offscreen sprites once
  function buildSprites() {
    sprites.length = 0;
    const size = 96;
    const drawFns = [
      // 0: Coffee bean
      (c) => {
        c.save();
        c.translate(48, 48);
        c.rotate(-0.4);
        c.beginPath();
        c.ellipse(0, 0, 18, 26, 0, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.moveTo(0, -24);
        c.bezierCurveTo(6, -8, -6, 8, 0, 24);
        c.stroke();
        c.restore();
      },
      // 1: Cup outline
      (c) => {
        c.save();
        c.translate(48, 48);
        c.beginPath();
        c.moveTo(-20, -10);
        c.lineTo(14, -10);
        c.lineTo(10, 16);
        c.quadraticCurveTo(-3, 22, -16, 16);
        c.closePath();
        c.stroke();
        c.beginPath();
        c.arc(16, 2, 7, -Math.PI * 0.5, Math.PI * 0.5);
        c.stroke();
        c.restore();
      },
      // 2: Aroma curl
      (c) => {
        c.save();
        c.translate(48, 48);
        c.beginPath();
        c.moveTo(-6, 22);
        c.bezierCurveTo(-14, 6, 8, -4, -4, -22);
        c.moveTo(8, 18);
        c.bezierCurveTo(2, 4, 18, -6, 8, -20);
        c.stroke();
        c.restore();
      },
      // 3: Croissant crescent
      (c) => {
        c.save();
        c.translate(48, 48);
        c.beginPath();
        c.moveTo(-24, 6);
        c.quadraticCurveTo(0, -24, 24, 6);
        c.quadraticCurveTo(0, -8, -24, 6);
        c.stroke();
        c.beginPath();
        c.moveTo(-10, -7);
        c.lineTo(-6, -1);
        c.moveTo(10, -7);
        c.lineTo(6, -1);
        c.stroke();
        c.restore();
      },
      // 4: Star anise / spice
      (c) => {
        c.save();
        c.translate(48, 48);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
          c.stroke();
        }
        c.restore();
      },
      // 5: Botanical leaf
      (c) => {
        c.save();
        c.translate(48, 48);
        c.rotate(0.35);
        c.beginPath();
        c.moveTo(0, -24);
        c.quadraticCurveTo(20, -4, 0, 24);
        c.quadraticCurveTo(-20, -4, 0, -24);
        c.stroke();
        c.beginPath();
        c.moveTo(0, -18);
        c.lineTo(0, 22);
        c.stroke();
        c.restore();
      }
    ];

    for (const draw of drawFns) {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const octx = off.getContext('2d');
      octx.filter = 'blur(4px)';
      octx.strokeStyle = 'rgba(43, 30, 22, 0.135)';
      octx.lineWidth = 3.2;
      octx.lineCap = 'round';
      octx.lineJoin = 'round';
      draw(octx);
      sprites.push(off);
    }
  }

  let nodes = [];

  function buildGrid() {
    nodes = [];
    const step = width < 640 ? 116 : 138;
    const cols = Math.ceil(width / step) + 1;
    const rows = Math.ceil(height / step) + 1;
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const jitterX = (((idx * 73) % 41) - 20) * 1.1;
        const jitterY = (((idx * 137) % 41) - 20) * 1.1;
        const hx = c * step + (r % 2 ? step * 0.45 : 0) + jitterX;
        const hy = r * step + jitterY;
        nodes.push({
          hx,
          hy,
          x: hx,
          y: hy,
          vx: 0,
          vy: 0,
          scale: 0.65 + ((idx * 19) % 35) / 100,
          rot: ((idx * 53) % 360) * (Math.PI / 180),
          spriteIdx: idx % sprites.length,
          phase: idx * 0.6
        });
        idx++;
      }
    }
  }

  function refreshRect() {
    const r = canvas.getBoundingClientRect();
    cachedRect = {
      left: r.width > 0 ? r.left : 0,
      top: r.height > 0 ? r.top : 0
    };
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    refreshRect();
    buildGrid();
    drawStatic();
  }

  function drawStatic() {
    ctx.clearRect(0, 0, width, height);
    for (const n of nodes) {
      const sp = sprites[n.spriteIdx];
      if (!sp) continue;
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.rotate(n.rot);
      ctx.scale(n.scale, n.scale);
      ctx.drawImage(sp, -48, -48);
      ctx.restore();
    }
  }

  function step(now) {
    if (!isActive || document.hidden) {
      rafId = null;
      return;
    }

    const dt = lastNow ? Math.max(0, Math.min((now - lastNow) / 1000, 0.05)) : 1 / 60;
    lastNow = now;
    const stepScale = dt * 60;
    const t = now * 0.001;
    const stiffness = 0.065;
    const damping = Math.pow(0.84, stepScale);
    const waveRadius = 185;

    // Update active click/tap ripples + subtle caramel echo rings
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.radius += 10.5 * stepScale;
      rp.strength *= Math.pow(0.93, stepScale);
      rp.ringAlpha *= Math.pow(0.915, stepScale);
      if (rp.strength < 0.20 || rp.radius > Math.max(width, height) * 0.92) {
        ripples.splice(i, 1);
      }
    }

    ctx.clearRect(0, 0, width, height);

    // Draw warm translucent caramel echo rings on tap/click
    for (const rp of ripples) {
      if (rp.ringAlpha < 0.01) continue;
      ctx.save();
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(197, 139, 75, ${rp.ringAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      if (rp.radius > 28) {
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius * 0.72, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(197, 139, 75, ${(rp.ringAlpha * 0.48).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const n of nodes) {
      // Gentle ambient breathing
      const ambX = Math.sin(t * 0.7 + n.phase) * 3;
      const ambY = Math.cos(t * 0.55 + n.phase) * 3;
      const targetX = n.hx + ambX;
      const targetY = n.hy + ambY;

      // Spring back toward home
      n.vx += (targetX - n.x) * stiffness * stepScale;
      n.vy += (targetY - n.y) * stiffness * stepScale;

      // Pointer move wave displacement
      if (pointer.active) {
        const dx = n.x - pointer.x;
        const dy = n.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < waveRadius) {
          const falloff = 1 - dist / waveRadius;
          const force = falloff * falloff * 2.35 * stepScale;
          n.vx += (dx / dist) * force + pointer.vx * 0.05 * falloff;
          n.vy += (dy / dist) * force + pointer.vy * 0.05 * falloff;
        }
      }

      // Click/tap shockwave ripples
      for (const rp of ripples) {
        const dx = n.x - rp.x;
        const dy = n.y - rp.y;
        const dist = Math.hypot(dx, dy);
        const band = Math.abs(dist - rp.radius);
        if (dist > 1 && band < 68) {
          const push = (1 - band / 68) * rp.strength * stepScale;
          n.vx += (dx / dist) * push;
          n.vy += (dy / dist) * push;
        }
      }

      n.vx *= damping;
      n.vy *= damping;
      n.x += n.vx * stepScale;
      n.y += n.vy * stepScale;

      const sp = sprites[n.spriteIdx];
      if (!sp) continue;
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.rotate(n.rot + n.vx * 0.015);
      ctx.scale(n.scale, n.scale);
      ctx.drawImage(sp, -48, -48);
      ctx.restore();
    }

    const pDamp = Math.pow(0.8, stepScale);
    pointer.vx *= pDamp;
    pointer.vy *= pDamp;

    rafId = requestAnimationFrame(step);
  }

  function startLoop() {
    if (!isActive || prefersReducedMotion || document.hidden || rafId) return;
    lastNow = 0;
    rafId = requestAnimationFrame(step);
  }

  function handlePointerMove(e) {
    if (!isActive) return;
    const nx = e.clientX - cachedRect.left;
    const ny = e.clientY - cachedRect.top;
    if (pointer.active) {
      pointer.vx = Math.max(-24, Math.min(24, nx - pointer.x));
      pointer.vy = Math.max(-24, Math.min(24, ny - pointer.y));
    } else {
      pointer.vx = 0;
      pointer.vy = 0;
    }
    pointer.x = nx;
    pointer.y = ny;
    pointer.active = true;
  }

  function handlePointerDown(e) {
    if (!isActive) return;
    const x = e.clientX - cachedRect.left;
    const y = e.clientY - cachedRect.top;
    if (ripples.length > 6) ripples.shift();
    ripples.push({
      x,
      y,
      radius: 14,
      strength: 7.4,
      ringAlpha: 0.24
    });
  }

  function handlePointerLeave() {
    pointer.active = false;
  }

  function handleVisibilityChange() {
    if (!document.hidden && isActive) {
      startLoop();
    }
  }

  buildSprites();
  resize();

  if (!prefersReducedMotion) {
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    hostSheet.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  return {
    resize,
    setActive(active) {
      isActive = active;
      if (isActive) {
        refreshRect();
        pointer.active = false;
        if (prefersReducedMotion) {
          drawStatic();
        } else {
          startLoop();
        }
      } else {
        pointer.active = false;
        ripples.length = 0;
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }
    }
  };
}
