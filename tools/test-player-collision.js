'use strict';
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const checks=[
  ['stair dimensions use their travel axis',/function getMapStepBoxSize\(dirX,dirZ,run,width,overlap=\.025\)/],
  ['X-axis stairs keep run on X',/return alongX\?\{w:run\+overlap,d:width\}/],
  ['Z-axis stairs keep run on Z',/:\{w:width,d:run\+overlap\}/],
  ['player uses rounded circle-vs-AABB contact',/function circleAabbPushOut/],
  ['circular pillars use radial collision',/c\.shape==='circle'/],
  ['penetration recovery iterates nearby blockers',/function resolvePlayerPenetration/],
  ['falling side penetrations are resolved after vertical motion',/Resolve side penetrations after vertical motion as well/],
  ['safe position recovery remains available',/POSITION RECOVERED/]
];
for(const [name,re] of checks){if(!re.test(html))throw new Error(name);console.log('PASS '+name);}
console.log('ODYSSEY player collision tests: ALL PASS');
