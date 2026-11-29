// Static perf feature assertions; no browser required.
'use strict';
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const factory=fs.readFileSync(path.join(root,'js','weapon-factory.js'),'utf8');
const checks=[
 ['low-cost default profile',/qualityMode='performance'/],
 ['adaptive internal resolution',/updateAdaptiveQuality\(/],
 ['resolution caps for high-DPI screens',/maxWidth:1600,maxHeight:900/],
 ['FPS and draw-call readout',/renderer\.info\.render\.calls/],
 ['static world batching',/mergeStaticWorldMeshes\(/],
 ['spatially chunked world batches',/batchCellSize=32/],
 ['collider grid',/buildColliderGrid\(/],
 ['weapon mesh batching',/mergeStaticWeaponMeshes\(/],
 ['weapon model cache',/weaponModelCache=new Map\(\)/],
 ['effect budget',/MAX_TRANSIENT_EFFECTS/],
 ['throttled minimap',/mapAccumulator/]
];
for(const [label,re] of checks){if(!re.test(html+factory))throw new Error('Missing performance feature: '+label);console.log(label+': PASS');}
console.log('Performance smoke checks: ALL PASS');
