'use strict';
// Embed the shared weapon factory into HTML pages so they also work when
// launched directly with file:// (for example from a ZIP preview extraction).
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const factoryPath = path.join(root, 'js', 'weapon-factory.js');
const factory = fs.readFileSync(factoryPath, 'utf8').trim();
if (/<\/script/i.test(factory)) throw new Error('Factory contains a closing script tag and cannot be embedded safely.');
const marker = '<script data-odyssey-weapon-factory>';
const block = `${marker}\n${factory}\n</script>`;
for (const name of ['index.html', 'weapon-preview.html']) {
  const file = path.join(root, name);
  let html = fs.readFileSync(file, 'utf8');
  const inlinePattern = /<script data-odyssey-weapon-factory>[\s\S]*?<\/script>/;
  const externalPattern = /<script src=["']js\/weapon-factory\.js["']><\/script>/;
  if (inlinePattern.test(html)) html = html.replace(inlinePattern, block);
  else if (externalPattern.test(html)) html = html.replace(externalPattern, block);
  else throw new Error(`${name}: no weapon factory include point found.`);
  fs.writeFileSync(file, html, 'utf8');
  console.log(`${name}: embedded weapon factory (${Buffer.byteLength(factory)} bytes)`);
}
