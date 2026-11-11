/* Constelación Canvas 2D y capas 3D del portal original, con ciclo de vida acotado. */
(function () {
  'use strict';
  const canvas = document.querySelector('#hero-canvas');
  const intro = document.querySelector('#portal-intro');
  const grid = document.querySelector('#tool-list');
  const toggle = document.querySelector('#motion-toggle');
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const { icon } = window.PortalIcons;
  const KEY = 'cesfam-portal-motion-paused';
  let paused = false;
  try { paused = localStorage.getItem(KEY) === 'true'; } catch (_) { /* Preferencia opcional. */ }
  let inView = true;
  let frame = 0;
  let previous = 0;
  let w = 0; let h = 0;
  const ctx = canvas.getContext('2d');
  const pointer = { x: 0, y: 0 };
  const styles = getComputedStyle(root);
  const gold = styles.getPropertyValue('--gold').trim();
  const lineColor = styles.getPropertyValue('--text-primary').trim();
  const maxTilt = parseFloat(getComputedStyle(grid).getPropertyValue('--card-tilt')) || 7;
  const SHADOW = 12; // px que se corre la sombra en el borde de la tarjeta
  const TILT_PROPS = ['--rx', '--ry', '--gx', '--gy', '--sx', '--sy'];
  const clearTilt = (card) => TILT_PROPS.forEach((name) => card.style.removeProperty(name));
  const nodes = Array.from({ length: 54 }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * .00035, vy: (Math.random() - .5) * .00035, r: .7 + Math.random() * 1.6, gold: Math.random() < .22 }));
  const pulses = [0, 1, 2].map((i) => ({ t: i / 3, y: .25 + i * .25 }));
  const active = () => Boolean(ctx) && !paused && !reduced.matches && inView && !document.hidden;

  function draw(step = 0) {
    if (!ctx || !w || !h) return;
    ctx.clearRect(0, 0, w, h); ctx.lineWidth = 1;
    const ox = pointer.x * 26; const oy = pointer.y * 16;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i]; a.x += a.vx * step; a.y += a.vy * step;
      if (a.x < 0 || a.x > 1) a.vx *= -1;
      if (a.y < 0 || a.y > 1) a.vy *= -1;
      const ax = a.x * w + ox * (a.gold ? 1.8 : 1); const ay = a.y * h + oy;
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j]; const bx = b.x * w + ox; const by = b.y * h + oy;
        const distance = Math.hypot(ax - bx, ay - by);
        if (distance < 150) {
          ctx.strokeStyle = `rgba(255,255,255,${.16 * (1 - distance / 150)})`;
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        }
      }
      ctx.globalAlpha = a.gold ? .85 : .35; ctx.fillStyle = a.gold ? gold : lineColor;
      ctx.beginPath(); ctx.arc(ax, ay, a.r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
    // Se conserva el pulso ámbar original. No agrega fondos CSS ni nuevas tramas.
    pulses.forEach((pulse) => {
      pulse.t += .0018 * step; if (pulse.t > 1.15) pulse.t = -.15;
      const px = pulse.t * w + ox; const py = pulse.y * h + oy;
      const glow = ctx.createRadialGradient(px, py, 0, px, py, 90);
      glow.addColorStop(0, 'rgba(245,185,66,.26)'); glow.addColorStop(1, 'rgba(245,185,66,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py, 90, 0, Math.PI * 2); ctx.fill();
    });
  }

  function animate(now) {
    frame = 0;
    if (!active()) { canvas.dataset.running = 'false'; return; }
    if (now - previous >= 1000 / 30) {
      const delta = previous ? Math.min(now - previous, 50) / 16.667 : 1;
      previous = now; draw(delta);
    }
    frame = requestAnimationFrame(animate);
  }

  function clearGlow() {
    for (const card of grid.children) { card.style.removeProperty('--lx'); card.style.removeProperty('--ly'); }
  }

  function resetTilt() {
    grid.querySelectorAll('.tool-card[style]').forEach(clearTilt);
    clearGlow();
  }

  function sync() {
    const disabled = paused || reduced.matches;
    root.dataset.motion = disabled ? 'off' : 'on';
    toggle.setAttribute('aria-pressed', String(disabled));
    toggle.disabled = reduced.matches;
    const label = reduced.matches ? 'Efectos reducidos por la preferencia del sistema' : paused ? 'Activar efectos' : 'Pausar efectos';
    toggle.setAttribute('aria-label', label); toggle.title = label; toggle.innerHTML = icon(disabled ? 'play' : 'pause');
    if (!active()) {
      cancelAnimationFrame(frame); frame = 0; previous = 0; canvas.dataset.running = 'false';
      if (disabled) { resetTilt(); dialogs.forEach(resetDialog); pointer.x = 0; pointer.y = 0; }
      draw();
    } else if (!frame) { canvas.dataset.running = 'true'; previous = 0; frame = requestAnimationFrame(animate); }
  }

  function resize() {
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect(); w = rect.width; h = rect.height;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr)); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(intro); else window.addEventListener('resize', resize);
  // data-hero detiene en CSS los latidos de la cabecera cuando queda fuera de vista.
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; root.dataset.hero = inView ? 'in' : 'out'; sync(); }, { threshold: 0 }).observe(intro);
  intro.addEventListener('pointermove', (event) => {
    if (!active() || !fine.matches) return;
    const rect = intro.getBoundingClientRect(); pointer.x = (event.clientX - rect.left) / rect.width - .5; pointer.y = (event.clientY - rect.top) / rect.height - .5;
  }, { passive: true });
  intro.addEventListener('pointerleave', () => { pointer.x = 0; pointer.y = 0; });
  let tiltFrame = 0; let pending = null;
  grid.addEventListener('pointermove', (event) => {
    if (paused || reduced.matches || !fine.matches || grid.dataset.view === 'list') return;
    const card = event.target.closest('.tool-card');
    if (!card) return;
    // Sobre un botón o enlace la tarjeta se endereza: el objetivo queda quieto
    // y de frente justo cuando se va a hacer clic.
    pending = { card, x: event.clientX, y: event.clientY, flat: Boolean(event.target.closest('button,a')) };
    if (!tiltFrame) tiltFrame = requestAnimationFrame(() => {
      tiltFrame = 0;
      if (!pending || !pending.card.isConnected || paused || reduced.matches) return;
      const { card: target, x, y, flat } = pending; const rect = target.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (x - rect.left) / rect.width)); const py = Math.min(1, Math.max(0, (y - rect.top) / rect.height));
      const k = flat ? 0 : 1;
      target.style.setProperty('--ry', `${((px - .5) * 2 * maxTilt * k).toFixed(2)}deg`);
      target.style.setProperty('--rx', `${((.5 - py) * 2 * maxTilt * k).toFixed(2)}deg`);
      target.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      target.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      target.style.setProperty('--sx', `${((.5 - px) * 2 * SHADOW * k).toFixed(1)}px`);
      target.style.setProperty('--sy', `${((.5 - py) * 2 * SHADOW * k).toFixed(1)}px`);
    });
  }, { passive: true });
  grid.addEventListener('pointerout', (event) => {
    const card = event.target.closest('.tool-card'); if (!card || card.contains(event.relatedTarget)) return;
    if (pending && pending.card === card) pending = null;
    clearTilt(card);
  });
  // Foco de luz sobre la grilla: el filo de cada tarjeta se enciende según su distancia
  // al puntero, así que también responden las vecinas. Cada tarjeta recibe la posición
  // del puntero en sus propias coordenadas (offsetLeft/Top ignoran la inclinación).
  let glowFrame = 0; let glowPoint = null;
  grid.addEventListener('pointermove', (event) => {
    if (paused || reduced.matches || !fine.matches) return;
    glowPoint = { x: event.clientX, y: event.clientY };
    if (!glowFrame) glowFrame = requestAnimationFrame(() => {
      glowFrame = 0;
      if (!glowPoint || paused || reduced.matches) return;
      const origin = grid.getBoundingClientRect();
      const x = glowPoint.x - origin.left; const y = glowPoint.y - origin.top;
      for (const card of grid.children) {
        card.style.setProperty('--lx', `${Math.round(x - card.offsetLeft)}px`);
        card.style.setProperty('--ly', `${Math.round(y - card.offsetTop)}px`);
      }
    });
  }, { passive: true });
  grid.addEventListener('pointerleave', () => { glowPoint = null; clearGlow(); });
  // Modales: una inclinación mínima y una luz siguen al puntero. Las variables
  // vuelven a cero al salir, al cerrar o al pausar los efectos.
  const DIALOG_PROPS = ['--px', '--py', '--mx', '--my'];
  const dialogs = [...document.querySelectorAll('dialog')];
  const resetDialog = (dialog) => DIALOG_PROPS.forEach((name) => dialog.style.removeProperty(name));
  dialogs.forEach((dialog) => {
    let dialogFrame = 0; let point = null;
    dialog.addEventListener('pointermove', (event) => {
      if (paused || reduced.matches || !fine.matches) return;
      point = { x: event.clientX, y: event.clientY };
      if (!dialogFrame) dialogFrame = requestAnimationFrame(() => {
        dialogFrame = 0;
        if (!point || !dialog.open || paused || reduced.matches) return;
        const rect = dialog.getBoundingClientRect();
        const px = Math.min(1, Math.max(0, (point.x - rect.left) / rect.width)); const py = Math.min(1, Math.max(0, (point.y - rect.top) / rect.height));
        dialog.style.setProperty('--px', (px - .5).toFixed(3)); dialog.style.setProperty('--py', (py - .5).toFixed(3));
        dialog.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`); dialog.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      });
    }, { passive: true });
    dialog.addEventListener('pointerleave', () => { point = null; resetDialog(dialog); });
    dialog.addEventListener('close', () => { point = null; resetDialog(dialog); });
  });
  toggle.addEventListener('click', () => { paused = !paused; try { localStorage.setItem(KEY, String(paused)); } catch (_) { /* La preferencia sigue activa en esta página. */ } sync(); });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  window.addEventListener('storage', (event) => { if (event.key === KEY || event.key === null) { paused = event.newValue === 'true'; sync(); } });
  window.addEventListener('pagehide', () => { cancelAnimationFrame(frame); cancelAnimationFrame(tiltFrame); frame = 0; });
  window.addEventListener('pageshow', sync);
  resize(); sync();
}());
