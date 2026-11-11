(function () {
  'use strict';
  const { categories, prepareTools, filterTools, parseFavorites } = window.PortalModel;
  const { icon } = window.PortalIcons;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const FAVORITES_KEY = 'cesfam-portal-v2-favorites';
  const VIEW_KEY = 'cesfam-portal-v3-view';
  const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  function read(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); return true; } catch (_) { return false; } }
  const state = { tools: [], query: '', category: 'all', favoritesOnly: false, favorites: parseFavorites(read(FAVORITES_KEY)), loading: false, error: false, view: read(VIEW_KEY) === 'list' ? 'list' : 'grid' };
  const triggers = new WeakMap();
  let toastTimer;
  let speedLoading;

  function toast(message) {
    clearTimeout(toastTimer); $('#toast').textContent = message; $('#toast').classList.add('visible');
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3200);
  }

  function openDialog(dialog, trigger) {
    const source = trigger || document.activeElement;
    triggers.set(dialog, source);
    // La página retrocede alrededor del centro de lo que se está viendo.
    document.documentElement.style.setProperty('--view-y', `${window.scrollY}px`);
    // El modal nace en el control que lo abrió y vuelve a él al cerrar. Un modal
    // queda centrado en la ventana, así que basta la distancia entre ambos centros.
    // Si el control quedó fuera de la vista, el recorrido se limita al borde de la ventana.
    const rect = source && source !== document.body && source.getClientRects().length ? source.getBoundingClientRect() : null;
    const offset = (center, size) => Math.round(Math.max(-size / 2, Math.min(size / 2, center - size / 2)));
    dialog.style.setProperty('--from-x', `${rect ? offset(rect.left + rect.width / 2, window.innerWidth) : 0}px`);
    dialog.style.setProperty('--from-y', `${rect ? offset(rect.top + rect.height / 2, window.innerHeight) : 0}px`);
    dialog.showModal();
  }

  // Cascada de entrada de las tarjetas. Se activa antes de pintar; escribir en el buscador la cancela.
  let enterTimer;
  function playEntrance() {
    $('#tool-list').classList.add('is-entering');
    clearTimeout(enterTimer); enterTimer = setTimeout(() => $('#tool-list').classList.remove('is-entering'), 1300);
  }

  function favoriteButton(tool) {
    const selected = state.favorites.has(tool.key);
    return `<button class="favorite-button" type="button" data-favorite="${escape(tool.key)}" aria-pressed="${selected}" aria-label="${selected ? 'Quitar' : 'Guardar'} ${escape(tool.title)} ${selected ? 'de' : 'en'} favoritos" title="${selected ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${icon('star')}</button>`;
  }

  function cardActions(tool) {
    // Los resultados de laboratorio requieren escoger plataforma según fecha.
    if (tool.sourceId === 'visor') return `<button class="card-open" type="button" data-open="${escape(tool.key)}" aria-label="Ver los ${tool.links.length} accesos de ${escape(tool.title)}">Elegir acceso <span>${tool.links.length} ${icon('chevronDown')}</span></button>`;
    const primary = tool.links[0];
    const label = tool.links.length > 1 ? primary.label : 'Abrir herramienta';
    const link = `<a class="card-open" href="${escape(primary.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir ${escape(tool.title)}${tool.links.length > 1 ? ': ' + escape(primary.label) : ''} en una nueva pestaña${primary.internal ? '. Requiere red interna' : ''}">${escape(label)}${icon('externalLink')}</a>`;
    const options = tool.links.length > 1 ? `<button class="card-alternatives" type="button" data-open="${escape(tool.key)}" aria-label="Ver los ${tool.links.length} accesos de ${escape(tool.title)}" title="Ver todos los accesos y contingencias">${tool.links.length}${icon('chevronDown')}</button>` : '';
    return link + options;
  }

  function toolCard(tool, index) {
    return `<li class="tool-card" data-category="${tool.category}" data-priority="${tool.highlight}" style="--i:${index}"><span class="card-surface" aria-hidden="true"></span>
      <div class="card-heading"><span class="tool-icon">${icon(tool.icon)}</span><h3 class="card-title">${escape(tool.title)}${tool.badge ? ` <span class="card-badge">${escape(tool.badge)}</span>` : ''}</h3></div>
      <p class="card-description">${escape(tool.description)}</p>
      <div class="card-meta"><span class="category-label">${categories[tool.category]}</span>${tool.internal ? `<span class="network-label">${icon('network')} Red interna</span>` : ''}</div>
      <div class="card-actions">${cardActions(tool)}</div>${favoriteButton(tool)}</li>`;
  }

  function render() {
    const filtered = filterTools(state.tools, state);
    const countBase = filterTools(state.tools, { ...state, category: 'all' });
    const favoritesCount = state.tools.filter((tool) => state.favorites.has(tool.key)).length;
    $('#tool-list').innerHTML = filtered.map(toolCard).join('');
    $('#tool-list').dataset.view = state.view;
    $('#stack-scene').dataset.active = state.category;
    $$('.stack-layer').forEach((layer) => layer.classList.toggle('is-active', layer.dataset.layer === state.category));
    $$('[data-view]').filter((el) => el.tagName === 'BUTTON').forEach((button) => {
      const active = button.dataset.view === state.view; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active));
    });
    $('#catalog-size').textContent = state.error ? 'Directorio no disponible' : state.loading ? 'Cargando directorio' : `${state.tools.length} herramientas · ${state.tools.reduce((count, tool) => count + tool.links.length, 0)} accesos`;
    $('#favorite-count').textContent = favoritesCount;
    $('#directory-title').textContent = state.favoritesOnly ? 'MIS FAVORITOS' : state.query.trim() ? 'RESULTADOS' : 'ACCESOS DEL SISTEMA';
    $('#result-count').textContent = state.error ? 'No disponible' : state.loading ? 'Cargando…' : `${filtered.length} ${filtered.length === 1 ? 'herramienta' : 'herramientas'}`;
    $('#directory').setAttribute('aria-busy', String(state.loading));
    $$('[data-count]').forEach((el) => { el.textContent = state.loading || state.error ? '—' : el.dataset.count === 'all' ? countBase.length : countBase.filter((tool) => tool.category === el.dataset.count).length; });
    $$('[data-category]').filter((el) => el.tagName === 'BUTTON').forEach((button) => { const active = button.dataset.category === state.category; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
    $('#favorites-filter').setAttribute('aria-pressed', String(state.favoritesOnly));
    $('#clear-search').hidden = !state.query;
    $('#active-search').hidden = !state.query.trim() && state.category === 'all';
    $('#search-summary').textContent = [state.query.trim() ? `Búsqueda: «${state.query.trim()}»` : '', state.category !== 'all' ? categories[state.category] : '', state.favoritesOnly ? 'En tus favoritos' : ''].filter(Boolean).join(' · ');
    $('#empty-state').hidden = state.loading || state.error || filtered.length > 0;
    const noFavorites = state.favoritesOnly && !favoritesCount;
    $('#empty-title').textContent = noFavorites ? 'TUS ACCESOS, A MANO' : 'SIN RESULTADOS';
    $('#empty-description').textContent = noFavorites ? 'Marca la estrella de una herramienta para encontrarla aquí. Tus favoritos se guardan en este navegador.' : 'Prueba otra búsqueda o restablece los filtros para ver el directorio completo.';
    $('#empty-icon').innerHTML = icon(noFavorites ? 'star' : 'search');
    $('#load-error').hidden = !state.error;
  }

  function resetFilters() {
    state.query = ''; state.category = 'all'; state.favoritesOnly = false;
    $('#tool-search').value = ''; playEntrance(); render(); $('#tool-search').focus({ preventScroll: true });
  }

  function openAccess(tool, trigger) {
    $('#dialog-title').textContent = tool.title;
    $('#dialog-description').textContent = tool.description;
    $('#dialog-icon').innerHTML = `<i class="icon-echo"></i>${icon(tool.icon)}`;
    $('#exam-help').hidden = tool.sourceId !== 'visor';
    // El primer acceso es el principal, salvo en el visor, donde se elige según la fecha.
    $('#access-list').toggleAttribute('data-primary', tool.sourceId !== 'visor');
    $('#access-list').innerHTML = tool.links.map((link, index) => `<li style="--i:${index}"><a class="access-link" href="${escape(link.url)}" target="_blank" rel="noopener noreferrer"${index < 9 ? ` aria-keyshortcuts="${index + 1}"` : ''}><span class="access-index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><span class="access-body"><span class="access-label">${escape(link.label)}</span><span class="access-detail">${link.internal ? `<span class="network-label">${icon('network')} Red interna</span><span aria-hidden="true">·</span>` : ''}${escape(new URL(link.url).host)}</span></span>${index < 9 ? `<kbd class="access-key" aria-hidden="true">${index + 1}</kbd>` : ''}<span data-icon="externalLink">${icon('externalLink')}</span><span class="sr-only"> (nueva pestaña)</span></a></li>`).join('');
    openDialog($('#access-dialog'), trigger);
  }

  // Vista explosionada de la cabecera: cada placa muestra las herramientas de su área.
  function renderStack() {
    $$('.stack-layer').forEach((layer) => {
      const tools = state.tools.filter((tool) => tool.category === layer.dataset.layer).slice(0, 16);
      layer.querySelector('.stack-tiles').innerHTML = tools.map((tool, index) => `<span class="stack-tile" style="--t:${index}">${icon(tool.icon)}</span>`).join('');
    });
  }

  function focusStack(name) {
    const scene = $('#stack-scene');
    if (name) scene.dataset.focus = name; else delete scene.dataset.focus;
    $$('.stack-layer').forEach((layer) => layer.classList.toggle('is-focus', layer.dataset.layer === name));
    $$('.stack-key').forEach((key) => key.classList.toggle('is-focus', key.dataset.category === name));
  }

  function setMenu(open) {
    $('#services-nav').classList.toggle('is-open', open);
    $('#menu-toggle').setAttribute('aria-expanded', String(open));
    $('#menu-toggle').setAttribute('aria-label', open ? 'Cerrar navegación' : 'Abrir navegación');
    $('#menu-toggle').innerHTML = icon(open ? 'x' : 'menu');
  }

  async function loadTools() {
    if (state.loading) return;
    state.loading = true; state.error = false; render(); $('#retry-load').disabled = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch('data/tools.json', { cache: 'no-cache', signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      state.tools = prepareTools(await response.json());
    } catch (error) { state.error = true; console.warn('[CESFAM] No se pudo cargar el directorio.', error.message); }
    finally { clearTimeout(timeout); state.loading = false; $('#retry-load').disabled = false; playEntrance(); render(); renderStack(); document.dispatchEvent(new Event('portal:tools')); }
  }

  function loadSpeedWidget() {
    const existing = document.querySelector('.speed-widget');
    if (existing) return Promise.resolve(existing);
    if (!speedLoading) {
      speedLoading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'js/speedtest-widget.js';
        script.onload = () => {
          const widget = document.querySelector('.speed-widget');
          if (widget) resolve(widget); else reject(new Error('Widget no disponible'));
        };
        script.onerror = () => { script.remove(); reject(new Error('No se pudo cargar el test')); };
        document.body.appendChild(script);
      }).catch((error) => { speedLoading = null; throw error; });
    }
    return speedLoading;
  }

  document.addEventListener('click', (event) => {
    const favorite = event.target.closest('[data-favorite]');
    if (favorite) {
      const key = favorite.dataset.favorite;
      const tool = state.tools.find((item) => item.key === key); if (!tool) return;
      const buttons = [...$('#tool-list').querySelectorAll('[data-favorite]')];
      const position = buttons.indexOf(favorite);
      const adding = !state.favorites.has(key);
      if (adding) state.favorites.add(key); else state.favorites.delete(key);
      const saved = save(FAVORITES_KEY, JSON.stringify([...state.favorites]));
      render();
      const after = [...$('#tool-list').querySelectorAll('[data-favorite]')];
      const next = after.find((button) => button.dataset.favorite === key) || after[Math.min(position, after.length - 1)];
      (next || $('#favorites-filter')).focus({ preventScroll: true });
      toast(saved ? `${tool.title}: ${adding ? 'guardado en' : 'quitado de'} favoritos` : 'Preferencia aplicada en esta pestaña. El navegador no permite guardarla.');
      return;
    }
    const opener = event.target.closest('[data-open], [data-tool-id]');
    if (opener) {
      const tool = state.tools.find((item) => opener.dataset.open ? item.key === opener.dataset.open : item.sourceId === opener.dataset.toolId);
      if (tool) openAccess(tool, opener); else toast('El directorio todavía no está disponible.');
    }
    const close = event.target.closest('[data-close-dialog]');
    if (close) close.closest('dialog').close();
  });

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const targets = [...dialog.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), iframe, [tabindex="0"]')].filter((el) => el.getClientRects().length);
      const first = targets[0]; const last = targets[targets.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    dialog.addEventListener('click', (event) => {
      const rect = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
    });
    dialog.addEventListener('close', () => {
      // El visor se retira al terminar la salida del modal, salvo que se haya reabierto.
      if (dialog.id === 'cupos-dialog') setTimeout(() => { if (!dialog.open) $('#cupos-frame-mount').replaceChildren(); }, 360);
      const trigger = triggers.get(dialog);
      if (trigger && trigger.isConnected && trigger.getClientRects().length) trigger.focus({ preventScroll: true });
      else if (dialog.id === 'cupos-dialog') $('#menu-toggle').focus({ preventScroll: true });
    });
  });

  // En el modal de accesos, el número de cada fila la abre.
  $('#access-dialog').addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !/^[1-9]$/.test(event.key)) return;
    const link = $('#access-list').querySelectorAll('.access-link')[Number(event.key) - 1];
    if (link) { event.preventDefault(); link.focus(); link.click(); }
  });

  // Vista explosionada: apuntar o enfocar un área la destaca; pulsar una placa equivale a su botón.
  const scene = $('#stack-scene');
  scene.addEventListener('pointerover', (event) => {
    const target = event.target.closest('.stack-layer, .stack-key');
    focusStack(target ? target.dataset.layer || target.dataset.category : '');
  });
  scene.addEventListener('pointerleave', () => focusStack(''));
  scene.addEventListener('focusin', (event) => { const key = event.target.closest('.stack-key'); if (key) focusStack(key.dataset.category); });
  scene.addEventListener('focusout', () => focusStack(''));
  scene.addEventListener('click', (event) => {
    const layer = event.target.closest('.stack-layer');
    if (layer) scene.querySelector(`.stack-key[data-category="${layer.dataset.layer}"]`).click();
  });

  $('#tool-search').addEventListener('input', (event) => { state.query = event.target.value; $('#tool-list').classList.remove('is-entering'); render(); });
  $('#clear-search').addEventListener('click', () => { state.query = ''; $('#tool-search').value = ''; render(); $('#tool-search').focus(); });
  $('#tool-search').addEventListener('keydown', (event) => { if (event.key === 'Escape' && state.query) { event.preventDefault(); state.query = ''; event.target.value = ''; render(); } });
  $$('button[data-category]').forEach((button) => button.addEventListener('click', () => {
    // Desde la vista explosionada, repetir el área activa vuelve a «Todas» y la página baja al directorio.
    const fromStack = button.classList.contains('stack-key');
    state.category = fromStack && state.category === button.dataset.category ? 'all' : button.dataset.category;
    playEntrance(); render();
    if (fromStack) $('#directory').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }));
  $$('button[data-view]').forEach((button) => button.addEventListener('click', () => { state.view = button.dataset.view; save(VIEW_KEY, state.view); playEntrance(); render(); }));
  $('#favorites-filter').addEventListener('click', () => { state.favoritesOnly = !state.favoritesOnly; playEntrance(); render(); });
  $('#reset-filters').addEventListener('click', resetFilters);
  $('#empty-reset').addEventListener('click', resetFilters);
  $('#retry-load').addEventListener('click', loadTools);
  $('#menu-toggle').addEventListener('click', () => setMenu($('#menu-toggle').getAttribute('aria-expanded') !== 'true'));
  $$('[data-cupos-open]').forEach((button) => button.addEventListener('click', (event) => {
    const frame = document.createElement('iframe'); frame.className = 'cupos-frame'; frame.title = 'Disponibilidad de cupos CESFAM'; frame.src = 'https://www.cesfamtic.com/cupos-cesfam/widget-frame.php?v=8';
    $('#cupos-frame-mount').replaceChildren(frame); setMenu(false); openDialog($('#cupos-dialog'), event.currentTarget);
  }));
  $('#speed-open').addEventListener('click', async (event) => {
    openDialog($('#speed-dialog'), event.currentTarget);
    $('#speed-load-status').hidden = false; $('#speed-load-status').textContent = 'Preparando el test…';
    try {
      const widget = await loadSpeedWidget(); $('#speed-mount').appendChild(widget);
      if (widget.querySelector('.speed-widget__panel').hidden) widget.querySelector('.speed-widget__toggle').click();
      $('#speed-load-status').hidden = true;
    } catch (_) { $('#speed-load-status').textContent = 'No se pudo cargar el test. Puedes volver a abrirlo o usar Cloudflare.'; }
  });
  document.addEventListener('keydown', (event) => {
    if ($('dialog[open]')) return;
    const typing = event.target.matches('input, textarea, select, [contenteditable="true"]');
    if (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) { event.preventDefault(); $('#tool-search').focus(); $('#tool-search').select(); }
    if (event.key === 'Escape' && $('#services-nav').classList.contains('is-open')) { setMenu(false); $('#menu-toggle').focus(); }
  });
  window.addEventListener('storage', (event) => {
    if (event.key === FAVORITES_KEY || event.key === null) { state.favorites = parseFavorites(event.newValue); render(); }
    if (event.key === VIEW_KEY || event.key === null) { state.view = event.newValue === 'list' ? 'list' : 'grid'; render(); }
  });

  const dateFormatter = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', weekday: 'long', day: 'numeric', month: 'long' });
  const clockFormatter = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  function tick() {
    if (document.hidden) return;
    const now = new Date();
    $('#today').textContent = dateFormatter.format(now); $('#today').dateTime = now.toISOString();
    $('#clock-time').textContent = clockFormatter.format(now); $('#clock-time').dateTime = now.toISOString();
    $('#year').textContent = new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', year: 'numeric' }).format(now);
  }
  $$('[data-icon]').forEach((element) => { element.innerHTML = icon(element.dataset.icon); });
  window.CesfamPortal = { state, escape, icon, openDialog };
  tick(); setInterval(tick, 1000); loadTools();
}());
