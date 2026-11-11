'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(base, name), 'utf8');
function tokens(css) {
  const values = new Map();
  for (const block of css.matchAll(/^\s*:root\s*\{([^}]+)\}/gm)) {
    for (const [, name, value] of block[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) values.set(name, value.trim());
  }
  return values;
}

test('preserva todos los tokens de paleta, tipos, geometría, escalas y motion de producción', () => {
  const original = tokens(read('css/styles.css'));
  const proposed = tokens(read('design-tokens.css'));
  for (const key of ['--bg-body', '--gold', '--font', '--chamfer-18', '--tilt-max', '--depth-icon', '--sp-16', '--t-base']) assert.ok(original.has(key), `Debe incluirse el bloque que define ${key}`);
  assert.deepEqual(proposed, original);
  for (const [name, value] of tokens(read('styles.css'))) {
    if (original.has(name)) assert.equal(value, original.get(name), `No se debe redefinir ${name}`);
  }
});

test('mantiene el stack nativo, las familias tipográficas y el motor de velocidad original', () => {
  const html = read('index.html');
  assert.match(html, /data-theme="dark"/);
  assert.match(html, /family=IBM\+Plex\+Sans/);
  assert.match(html, /family=Quantico/);
  assert.match(html, /src="motion\.js(?:\?[^"]+)?"/);
  assert.match(read('app.js'), /script\.src = 'js\/speedtest-widget\.js'/);
  assert.doesNotMatch(html, /react|vue|cdn\.tailwindcss/);
});
