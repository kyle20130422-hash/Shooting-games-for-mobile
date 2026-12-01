'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg);console.log(msg+': PASS');}
const required=[
 ['slide state and cooldown',/slideTime:0,slideCooldown:0,slideVelocity/],
 ['RIVALS-style sprint plus C or Ctrl activates slide',/function getMovementAction\([\s\S]*?if\(sprinting&&movingInput&&\(crouchHeld\|\|cKeyHeld\)\)return 'slide'/],
 ['slide request is queued from key transitions',/slideRequested=true;/],
 ['slide request is consumed once in the movement tick',/const queuedSlide=slideRequested;slideRequested=false;\s*if\(queuedSlide&&!player\.slideTime\)beginSlide\(wish\)/],
 ['slide momentum decays smoothly',/slideVelocity\.multiplyScalar\(Math\.exp\(-1\.42\*dt\)\)/],
 ['slide jump preserves horizontal momentum',/slideDir[\s\S]*?dashVelocity\.addScaledVector\(slideDir/],
 ['vault helper checks low obstacle height',/function tryVault\(direction\)[\s\S]*?obstacleHeight>1\.18/],
 ['vault triggers from blocked forward movement',/tryVault\(V\(wish\.x,0,wish\.z\)\)/],
 ['crouch reduces player collision height',/isBlocked\(x,z,\.42,feet,player\.eye\)/],
 ['crouch movement has slower pace',/crouchHeld\?4\.1:sprinting\?10\.8:7\.2/],
 ['auto crouch prevents standing into a ceiling',/blockedStanding=isBlocked\(player\.pos\.x,player\.pos\.z,\.3,currentFeet,1\.72\)/],
 ['enemy head hit zones',/flushBucket\(head,headPivot,'head'\)/],
 ['drone critical core hit zones',/addSingle\(root,new THREE\.IcosahedronGeometry\(\.25,1\),glow,0,0,-\.54,1,1,\.72,'core'\)/],
 ['headshot hit zone influences damage',/getHeadshotMultiplier\(hit\.target\.kind,hit\.hitZone\)/],
 ['headshot-specific feedback and sound',/showHit\(false,anyHeadshot\)[\s\S]*?soundHeadshot\(\)/],
 ['incoming damage shows directional marker',/calculateDamageDirectionIndicator[\s\S]*?damageDirection'\)\.style\.opacity='1'/],
 ['shield break has dedicated event and overlay',/oldShield>0&&player\.shield<=0[\s\S]*?shieldBreakText/],
 ['falling can cause damage on landing',/calculateFallDamage\(fallDistance,impactSpeed\)/],
 ['stepping off a raised platform records fall start height',/player\.grounded=false;player\.vy=0;player\.fallPeakY=player\.groundY/],
 ['melee uses swing animation timer',/meleeSwingLeft=meleeSwingDuration/],
 ['melee swing animates first-person weapon pivot',/targetRotX\+swing[\s\S]*?targetRotY\+swing\*swingSign/],
 ['new combat feedback elements exist',/id="damageDirection"[\s\S]*?id="shieldBreakText"[\s\S]*?id="movementState"/],
];
for(const [label,...patterns] of required){for(const re of patterns)assert(re.test(html),label);}
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(x=>!x.includes('data-odyssey-weapon-factory')).join('\n');
const funcs=['getHeadshotMultiplier','calculateFallDamage','calculateDamageDirectionIndicator','calculateDamageDirectionAngle'];
let extracted='';
for(const name of funcs){const re=new RegExp(`function ${name}\\([^\\n]*\\n[\\s\\S]*?\\n}`);const match=scripts.match(re);assert(!!match,`pure helper ${name} exists`);extracted+=match[0]+'\n';}
const api=vm.runInNewContext(extracted+';({getHeadshotMultiplier,calculateFallDamage,calculateDamageDirectionAngle})');
assert(api.getHeadshotMultiplier('grunt','head')===2,'grunt headshot multiplier = 2.0');
assert(api.getHeadshotMultiplier('heavy','head')===1.65,'heavy headshot resistance is preserved');
assert(api.getHeadshotMultiplier('boss','head')===1.45,'boss headshot resistance is preserved');
assert(api.getHeadshotMultiplier('drone','core')===1.75,'drone core critical multiplier = 1.75');
assert(api.getHeadshotMultiplier('elite',null)===1,'body shots retain base damage');
assert(api.calculateFallDamage(6,16)===0,'safe fall has no damage');
assert(api.calculateFallDamage(10,14)>0&&api.calculateFallDamage(100,40)===75,'fall damage scales and is capped');
const front=api.calculateDamageDirectionAngle(0,0,0,0,-5),right=api.calculateDamageDirectionAngle(0,0,0,5,0),behind=api.calculateDamageDirectionAngle(0,0,0,0,5);
assert(Math.abs(front)<.01&&Math.abs(right-90)<.01&&Math.abs(Math.abs(behind)-180)<.01,'damage direction angles map front/right/back correctly');
console.log('ODYSSEY combat upgrade tests: ALL PASS');