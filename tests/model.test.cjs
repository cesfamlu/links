'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const model = require('../model.js');
const source = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/tools.json'), 'utf8'));
const tools = model.prepareTools(source);
const quiet = () => {};

test('conserva todas las herramientas, destinos y etiquetas del catálogo compartido', () => {
  assert.equal(tools.length, source.length);
  source.forEach((item, index) => {
    const expected = item.type === 'multi' ? item.links : [{ label: item.title, url: item.url }];
    assert.deepEqual(tools[index].links.map(({ label, url }) => ({ label, url })), expected.map(({ label, url }) => ({ label: label.trim(), url: url.trim() })));
  });
});

test('los identificadores repetidos en origen no mezclan herramientas ni favoritos', () => {
  assert.equal(new Set(tools.map((tool) => tool.key)).size, tools.length);
  // El gestor puede volver a repetir un id: se simula con dos herramientas reales.
  const repeated = model.prepareTools(source.map((item) => (['MIDAS', 'Kratos'].includes(item.title) ? { ...item, id: 'repetido' } : item))).filter((tool) => tool.sourceId === 'repetido');
  assert.equal(repeated.length, 2);
  const favorites = new Set([repeated[0].key]);
  assert.deepEqual(model.filterTools(tools, { favoritesOnly: true, favorites }).map((tool) => tool.key), [repeated[0].key]);
  assert.equal(model.prepareTools([...source].reverse()).find((tool) => tool.title === repeated[0].title).key, repeated[0].key);
});

test('la búsqueda ignora acentos y mayúsculas y combina palabras de enlaces secundarios', () => {
  assert.ok(model.filterTools(tools, { query: 'EXAMENES' }).some((tool) => tool.sourceId === 'visor'));
  assert.deepEqual(model.filterTools(tools, { query: 'ras contingencia' }).map((tool) => tool.sourceId), ['ras']);
  assert.deepEqual(model.filterTools(tools, { query: 'hlu 04-08-2026' }).map((tool) => tool.sourceId), ['visor']);
  assert.deepEqual(model.filterTools(tools, { query: '10.8.102.74' }).map((tool) => tool.sourceId), ['ras']);
  assert.equal(model.filterTools(tools, { query: 'un-termino-inexistente' }).length, 0);
});

test('búsqueda, categoría y favoritos se intersectan', () => {
  const favorites = new Set(tools.filter((tool) => ['ras', 'biblioteca'].includes(tool.sourceId)).map((tool) => tool.key));
  assert.deepEqual(model.filterTools(tools, { category: 'clinico', favoritesOnly: true, favorites }).map((tool) => tool.sourceId), ['ras']);
  assert.equal(model.filterTools(tools, { category: 'support', query: 'ras' }).length, 0);
  assert.equal(model.filterTools(tools, { favoritesOnly: true }).length, 0);
});

test('etiqueta redes privadas sin confundir dominios o IP públicas', () => {
  ['https://10.4.59.192:8445/login', 'http://172.16.0.1', 'http://172.31.255.255', 'http://192.168.1.1'].forEach((url) => assert.equal(model.internalUrl(url), true));
  ['https://10.example.org', 'http://172.15.0.1', 'http://172.32.0.1', 'http://192.169.1.1', 'https://www.rasvaldivia.cl', 'no-url'].forEach((url) => assert.equal(model.internalUrl(url), false));
  assert.ok(tools.find((tool) => tool.sourceId === 'visor').internal);
  assert.equal(tools.find((tool) => tool.sourceId === 'ras').internal, false);
});

test('rechaza esquemas ejecutables y catálogos incompletos', () => {
  ['javascript:alert(1)', 'data:text/html,test', 'file:///etc/passwd', '/ruta', 'https://user:pass@example.org'].forEach((url) => assert.equal(model.safeUrl(url), null));
  assert.equal(model.safeUrl(' https://example.org/a '), 'https://example.org/a');
  assert.throws(() => model.prepareTools([]));
  assert.throws(() => model.prepareTools([{ ...source[0], links: [] }], quiet));
  assert.throws(() => model.prepareTools([{ ...source[0], links: [{ label: 'Prueba', url: 'javascript:alert(1)' }] }], quiet));
  assert.throws(() => model.prepareTools([{ ...source[0], category: 'desconocida' }], quiet));
});

test('el almacenamiento dañado o de otro tipo no impide usar el portal', () => {
  ['{', 'null', '{}', '123', null].forEach((value) => assert.equal(model.parseFavorites(value).size, 0));
  assert.deepEqual([...model.parseFavorites('["ras",1,null,"ras"]')], ['ras']);
});

test('una entrada defectuosa se omite sin tumbar el resto del directorio', () => {
  const skipped = [];
  const broken = [
    { id: 'x1', title: 'Categoría rara', desc: 'd', category: 'desconocida', type: 'single', url: 'https://example.org' },
    { id: 'x2', title: 'Sin enlace', desc: 'd', category: 'clinico', type: 'single' },
    null,
    { ...source[0] },
  ];
  const result = model.prepareTools([...source, ...broken], (name, reason) => skipped.push([name, reason]));
  assert.deepEqual(result.map((tool) => tool.key), tools.map((tool) => tool.key));
  assert.deepEqual(skipped.map(([name]) => name), ['Categoría rara', 'Sin enlace', `entrada ${source.length + 3}`, source[0].title]);
});

test('insignias y destacados salen del catálogo, no del código', () => {
  source.forEach((item, index) => {
    assert.equal(tools[index].badge, item.badge || '');
    assert.equal(tools[index].highlight, item.highlight === true);
    assert.equal(tools[index].title, item.title.trim());
  });
  assert.ok(model.filterTools(tools, { query: 'nuevo' }).some((tool) => tool.badge === 'NUEVO'));
});

test('el catálogo no contiene textos de plantilla y una plantilla futura no se muestra', () => {
  assert.ok(source.every((tool) => !tool.desc.startsWith('Ingresa una descripción')));
  assert.equal(new Set(source.map((tool) => tool.id)).size, source.length);
  assert.equal(model.prepareTools([{ ...source[0], desc: 'Ingresa una descripción para el nuevo servicio' }])[0].description, `Acceso a ${source[0].title}.`);
  assert.ok(tools.every((tool) => !tool.description.startsWith('Ingresa una descripción')));
  assert.equal(tools.find((tool) => tool.title === 'Mercado Público').links[0].url.endsWith(' '), false);
});

test('la paleta tiene una fila por destino: sin grupos invisibles ni índices fantasma', () => {
  const entries = model.commandEntries(tools);
  assert.equal(entries.length, source.reduce((n, tool) => n + (tool.type === 'multi' ? tool.links.length : 1), 0));
  assert.equal(new Set(entries.map(({ tool, link }) => tool.key + '|' + link.url)).size, entries.length);
  for (const entry of entries) assert.ok(entry.tool.links.includes(entry.link));
});

test('la paleta filtra el enlace específico de contingencia y conserva sus fechas', () => {
  const ras = model.commandEntries(tools, 'ras contingencia');
  assert.equal(ras.length, 1);
  assert.equal(ras[0].link.label, 'Contingencia');
  const hlu = model.commandEntries(tools, 'hlu 04-08-2026');
  assert.equal(hlu.length, 1);
  assert.equal(hlu[0].link.url, 'https://10.4.59.192:8445/login');
  assert.equal(model.commandEntries(tools, 'acceso-imposible-zz').length, 0);
});
