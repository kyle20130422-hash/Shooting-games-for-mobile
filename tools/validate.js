'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const preview = fs.readFileSync(path.join(root, 'weapon-preview.html'), 'utf8');
const factory = fs.readFileSync(path.join(root, 'js', 'weapon-factory.js'), 'utf8');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'weapon-catalog.json'), 'utf8'));
const tempFiles = [];
function checkJs(source, label) {
  const temp = path.join(os.tmpdir(), `odyssey-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.js`);
  fs.writeFileSync(temp, source);
  tempFiles.push(temp);
  execFileSync(process.execPath, ['--check', temp], { stdio: 'pipe' });
  console.log(`${label}: syntax PASS`);
}
function checkHtmlIds(source, label) {
  const ids = [...source.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const repeated = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (repeated.length) throw new Error(`${label} duplicate ID(s): ${[...new Set(repeated)].join(', ')}`);
  console.log(`${label} IDs: PASS (${ids.length})`);
}
try {
  const mainScripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
  const previewScripts = [...preview.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
  const mainFactory = html.match(/<script data-odyssey-weapon-factory>([\s\S]*?)<\/script>/);
  const previewFactory = preview.match(/<script data-odyssey-weapon-factory>([\s\S]*?)<\/script>/);
  if (!mainFactory || !previewFactory) throw new Error('Weapon factory must be embedded in both HTML entry points');
  if (mainFactory[1].trim() !== factory.trim() || previewFactory[1].trim() !== factory.trim()) throw new Error('Embedded weapon factory is out of sync with js/weapon-factory.js; run node tools/embed-factory.js');
  const factorySandbox = { window: {}, document: {} };
  vm.runInNewContext(mainFactory[1], factorySandbox, { filename: 'embedded-weapon-factory.js' });
  if (!factorySandbox.window.ODYSSEYWeaponFactory || typeof factorySandbox.window.ODYSSEYWeaponFactory.build !== 'function') throw new Error('Embedded weapon factory API failed to initialize');
  console.log('Embedded weapon factory initialization: PASS');
  checkJs(mainScripts, 'Main game JavaScript');
  checkJs(previewScripts, 'Preview JavaScript');
  checkJs(factory, 'Weapon factory JavaScript');
  checkJs(mainFactory[1], 'Embedded weapon factory JavaScript');
  if (catalog.length !== 36) throw new Error(`Expected 36 weapons, got ${catalog.length}`);
  const ids = catalog.map(w => w.id);
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate weapon ID in catalog');
  for (const w of catalog) {
    for (const key of ['id', 'name', 'model', 'mag', 'reserve', 'damage', 'rate']) if (!(key in w)) throw new Error(`${w.id} missing ${key}`);
  }
  if (!factory.includes('ODYSSEYWeaponFactory')) throw new Error('Weapon factory API missing');
  checkHtmlIds(html, 'Main game');
  checkHtmlIds(preview, 'Weapon preview');
  execFileSync(process.execPath, [path.join(__dirname, 'test-weapon-factory.js')], { stdio: 'inherit' });
  console.log(`Weapon catalog: PASS (${catalog.length} unique weapons)`);
  console.log('ODYSSEY validation: ALL CHECKS PASSED');
} finally {
  for (const file of tempFiles) try { fs.unlinkSync(file); } catch {}
}
