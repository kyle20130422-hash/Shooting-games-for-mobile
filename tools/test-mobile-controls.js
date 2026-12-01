'use strict';
const fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const checks={
  'mobile edition identifies 2.11.0':/<title>ODYSSEY MOBILE｜COMBAT EVOLVED 2\.11\.0<\/title>/.test(html),
  'all 12 mobile touch actions exist':(html.match(/data-touch-action=/g)||[]).length===12,
  'joystick and drag-look controls exist':html.includes('id="mobileJoystick"')&&html.includes('id="mobileLookPad"'),
  'mobile controls show only during active touch combat':html.includes('function syncMobileBattleUI()')&&html.includes('syncMobileBattleUI();'),
  'portrait controls remain playable':/@media \(orientation:portrait\) and \(pointer:coarse\)[\s\S]*?#mobileActionCluster[\s\S]*?grid-template-columns:repeat\(3,/.test(html),
  'portrait joystick uses compact layout':/orientation:portrait\) and \(pointer:coarse\)[\s\S]*?#mobileJoystick\{[^}]*width:104px/.test(html),
  'landscape touch layout is retained':/@media \(max-height:430px\) and \(orientation:landscape\)/.test(html),
  'mobile quality preset is capped for performance':/QUALITY_PRESETS\.performance\.base=\.72/.test(html)&&/QUALITY_PRESETS\.performance\.min=\.48/.test(html),
  'touch deployment does not request mouse pointer lock':/if\(!isTouchDevice\)canvas\.requestPointerLock\?\.\(\);/.test(html),
  'orientation changes resize the renderer':/visualViewport\?\.addEventListener\('resize',handleViewportResize/.test(html)&&/orientationchange/.test(html),
  'no blocking rotation prompt remains':!/<div id="rotatePrompt"/.test(html)&&!/#rotatePrompt\{/.test(html),
  'no forced screen orientation lock remains':!/screen\.orientation\?\.lock|orientation\.lock\(/.test(html),
  'new enemy personal shields are present':html.includes('function rollEnemyPersonalShield(')&&html.includes('function updateEnemyShield(e,dt)'),
  'enemy adaptive armory and jetpacks are present':html.includes('const ENEMY_WEAPON_POOLS=')&&html.includes('function getEnemyJetpackHeight('),
  'enemy barrier and frag grenades are present':html.includes('function throwEnemyBarrier(e)')&&html.includes('function throwEnemyFragGrenade(e)'),
  'enemy weapon-dependent combat AI is present':html.includes('function getEnemyWeaponEngagementRange(')&&html.includes('const weaponRange=getEnemyWeaponEngagementRange(e.weaponDef,e.kind)')
};
for(const [label,ok] of Object.entries(checks)){console.log((ok?'PASS ':'FAIL ')+label);if(!ok)process.exitCode=1;}
if(!process.exitCode)console.log('ODYSSEY MOBILE 2.11.0 controls and combat checks: ALL PASSED');
