'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const htmlPath = path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
if (scripts.length < 2) throw new Error('找不到預期的內嵌 JavaScript 區塊');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'odyssey-validate-'));
try {
  scripts.forEach((code, i) => {
    const file = path.join(tmp, `inline-${i}.js`);
    fs.writeFileSync(file, code, 'utf8');
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (result.status !== 0) throw new Error(`JavaScript 區塊 ${i} 語法錯誤：\n${result.stderr}`);
  });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
const duplicates = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
if (duplicates.length) throw new Error(`HTML ID 重複：${duplicates.join(', ')}`);
const catalog = [...html.matchAll(/\{id:'(frontier|ashen|orbital|verdant|frostline)'/g)].map(m => m[1]);
if (catalog.length !== 5 || catalog[0] !== 'frontier') throw new Error(`地圖目錄不正確：${catalog.join(', ')}`);
for (const id of ['ashen', 'orbital', 'verdant', 'frostline']) {
  if (!html.includes(`id==='${id}'`)) throw new Error(`缺少 ${id} 地圖生成分支`);
}
for (const marker of ['id="mapCatalog"', 'function activateBattleMap', 'function captureActiveMapSnapshot', 'function restoreMapSnapshot', 'resetPickups();buildColliderGrid()']) {
  if (!html.includes(marker)) throw new Error(`缺少地圖系統元件：${marker}`);
}
const mapBuilder = html.match(/function buildAlternativeMap\(id\)\{([\s\S]*?)\n\}\nfunction activateBattleMap/);
if (!mapBuilder) throw new Error('找不到 buildAlternativeMap 地圖生成函式');
const outOfRoot = mapBuilder[1].split('\n').some(line => /scene\.add\(/.test(line) && !/worldRoot/.test(line));
if (outOfRoot) throw new Error('地圖生成函式中有物件直接加入 scene，未納入可切換地圖根節點');
const mapsJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'maps', 'map-catalog.json'), 'utf8'));
if (mapsJson.maps.length !== 5) throw new Error('地圖 JSON 需包含 5 張地圖');
const versionText = fs.readFileSync(path.join(__dirname, '..', 'VERSION.txt'), 'utf8').split(/\r?\n/)[0];
console.log(versionText + ' 靜態驗證通過');
console.log('- JavaScript inline blocks:', scripts.length);
console.log('- Duplicate HTML IDs: none');
console.log('- Selectable PvE maps:', catalog.join(', '));
console.log('- Map snapshots / collision grid / pickup points: present');
