/* Modelo compartido por el navegador y las pruebas de Node. Sin dependencias. */
(function (root, factory) {
  'use strict';
  const model = factory();
  if (typeof module === 'object' && module.exports) module.exports = model;
  else root.PortalModel = model;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const categories = { clinico: 'Clínico', admin: 'CESFAM', support: 'Soporte' };
  const normalize = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  function safeUrl(value) {
    if (typeof value !== 'string') return null;
    try {
      const url = new URL(value.trim());
      return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? value.trim() : null;
    } catch (_) { return null; }
  }

  function internalUrl(value) {
    try {
      const host = new URL(value).hostname;
      const parts = host.split('.').map(Number);
      if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
      return parts[0] === 10 || (parts[0] === 192 && parts[1] === 168) || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31);
    } catch (_) { return false; }
  }

  // Una entrada defectuosa se omite y se avisa en consola: el resto del
  // directorio sigue disponible. Solo falla si no queda ninguna herramienta válida.
  function prepareTools(data, onSkip) {
    if (!Array.isArray(data) || !data.length) throw new Error('El directorio está vacío o no es válido.');
    const seen = new Set();
    const tools = [];
    data.forEach((source, index) => {
      try { tools.push(prepareTool(source, seen)); }
      catch (error) {
        const name = source && typeof source.title === 'string' && source.title.trim() ? source.title.trim() : `entrada ${index + 1}`;
        if (typeof onSkip === 'function') onSkip(name, error.message);
        else if (typeof console !== 'undefined') console.warn(`[CESFAM] Se omitió «${name}»: ${error.message}`);
      }
    });
    if (!tools.length) throw new Error('El directorio no contiene herramientas válidas.');
    return tools;
  }

  function prepareTool(source, seen) {
      if (!source || typeof source.title !== 'string' || !source.title.trim() || !categories[source.category]) throw new Error('Herramienta incompleta.');
      if (!['single', 'multi'].includes(source.type)) throw new Error('Tipo de herramienta no válido.');
      const rawLinks = source.type === 'multi' ? source.links : [{ label: source.title, url: source.url }];
      if (!Array.isArray(rawLinks) || !rawLinks.length) throw new Error('Herramienta sin accesos.');
      const links = rawLinks.map((link) => {
        const url = safeUrl(link && link.url);
        if (!url || typeof link.label !== 'string' || !link.label.trim()) throw new Error('Enlace no válido.');
        return { label: link.label.trim(), url, internal: internalUrl(url) };
      });
      const originalTitle = normalize(source.title);
      const title = source.title.trim();
      // El texto de plantilla del gestor nunca se muestra, aunque llegue en una herramienta nueva.
      const rawDescription = String(source.desc || '').trim();
      const description = !rawDescription || normalize(rawDescription).startsWith('ingresa una descripcion') ? `Acceso a ${title}.` : rawDescription;
      // No se usa source.id como identidad: el gestor puede repetir identificadores.
      const key = `${originalTitle}|${links[0].url}`;
      if (seen.has(key)) throw new Error('Herramienta duplicada.');
      seen.add(key);
      const badge = typeof source.badge === 'string' ? source.badge.trim() : '';
      const searchText = normalize([title, description, badge, categories[source.category], ...links.flatMap((link) => [link.label, link.url, link.internal ? 'red interna institucional' : ''])].join(' '));
      return { key, sourceId: source.id, title, description, category: source.category, icon: source.icon, badge, highlight: source.highlight === true, links, searchText, internal: links.every((link) => link.internal) };
  }

  function filterTools(tools, { query = '', category = 'all', favoritesOnly = false, favorites = new Set() } = {}) {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    return tools.filter((tool) => (category === 'all' || tool.category === category)
      && (!favoritesOnly || favorites.has(tool.key)) && words.every((word) => tool.searchText.includes(word)));
  }

  function parseFavorites(value) {
    try {
      const data = JSON.parse(value || '[]');
      return new Set(Array.isArray(data) ? data.filter((item) => typeof item === 'string') : []);
    } catch (_) { return new Set(); }
  }

  function commandEntries(tools, query = '') {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    return tools.flatMap((tool) => tool.links.map((link) => ({ tool, link }))).filter(({ tool, link }) => {
      const text = normalize([tool.title, tool.description, categories[tool.category], link.label, link.url].join(' '));
      return words.every((word) => text.includes(word));
    });
  }

  return { categories, normalize, safeUrl, internalUrl, prepareTools, filterTools, parseFavorites, commandEntries };
}));
