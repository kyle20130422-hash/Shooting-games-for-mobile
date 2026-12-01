'use strict';
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const checks=[
  ['movement action helper exists',/function getMovementAction\(/],
  ['Shift + C or Ctrl while moving requests a slide',/sprinting&&movingInput&&\(crouchHeld\|\|cKeyHeld\)/],
  ['slide request is edge-triggered',/slideRequested=true/],
  ['slide request is consumed once',/const queuedSlide=slideRequested;slideRequested=false/],
  ['C remains dash when not sprinting',/if\(e\.code==='KeyC'\)return/],
  ['slide uses momentum',/player\.slideVelocity\.copy\(direction\)/],
  ['slide lowers the camera immediately',/player\.eye=Math\.min\(player\.eye,1\.06\)/],
  ['slide jump preserves horizontal momentum',/player\.dashVelocity\.addScaledVector\(slideDir/],
  ['slide jump has its own sound',/function soundSlideJump\(/],
  ['in-game help documents the slide key',/Shift \+ C/]
];
for(const [name,re] of checks){if(!re.test(html))throw new Error(name);console.log('PASS '+name);}
console.log('ODYSSEY slide movement tests: ALL PASS');
