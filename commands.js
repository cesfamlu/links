/* Paleta nativa: cada fila visible representa exactamente un destino. */
(function () {
  'use strict';
  const { state, escape, icon, openDialog } = window.CesfamPortal;
  const { commandEntries } = window.PortalModel;
  const dialog = document.querySelector('#command-dialog');
  const input = document.querySelector('#command-search');
  const list = document.querySelector('#command-results');
  const count = document.querySelector('#command-count');

  function render() {
    const entries = commandEntries(state.tools, input.value);
    count.textContent = entries.length ? `${entries.length} ${entries.length === 1 ? 'acceso' : 'accesos'}` : state.loading ? 'Cargando catálogo…' : state.error ? 'El catálogo no está disponible. Reintenta desde la página principal.' : 'Sin resultados. Prueba otro nombre o una contingencia.';
    list.innerHTML = entries.map(({ tool, link }) => `<li><a href="${escape(link.url)}" target="_blank" rel="noopener noreferrer">${icon(tool.icon)}<span><strong>${escape(tool.title)}${link.internal ? ' · Red interna' : ''}</strong><small>${escape(tool.links.length > 1 ? link.label : tool.description)}</small></span>${icon('externalLink')}<span class="sr-only"> (nueva pestaña)</span></a></li>`).join('');
  }

  function open(trigger) {
    if (dialog.open) { input.focus(); input.select(); return; }
    if (document.querySelector('dialog[open]')) return;
    input.value = ''; render(); openDialog(dialog, trigger); input.focus();
  }
  document.querySelectorAll('[data-command-open]').forEach((button) => button.addEventListener('click', () => open(button)));
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault(); open(document.activeElement);
    }
  });
  input.addEventListener('input', render);
  input.addEventListener('keydown', (event) => {
    const links = [...list.querySelectorAll('a')];
    if (!links.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); links[event.key === 'ArrowDown' ? 0 : links.length - 1].focus(); }
    if (event.key === 'Enter') { event.preventDefault(); links[0].click(); }
  });
  list.addEventListener('keydown', (event) => {
    const links = [...list.querySelectorAll('a')];
    const index = links.indexOf(event.target.closest('a'));
    if (index < 0) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); links[(index + 1) % links.length].focus(); }
    if (event.key === 'ArrowUp') { event.preventDefault(); if (!index) input.focus(); else links[index - 1].focus(); }
    if (event.key === 'Home') { event.preventDefault(); links[0].focus(); }
    if (event.key === 'End') { event.preventDefault(); links[links.length - 1].focus(); }
  });
  list.addEventListener('click', (event) => { if (event.target.closest('a')) dialog.close(); });
  document.addEventListener('portal:tools', () => { if (dialog.open) render(); });
}());
