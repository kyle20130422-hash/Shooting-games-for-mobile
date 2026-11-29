'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const factory=fs.readFileSync(path.join(root,'js','weapon-factory.js'),'utf8');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'assets','weapon-catalog.json'),'utf8'));
function assert(ok,msg){if(!ok)throw new Error(msg);console.log(msg+': PASS');}
assert(/const scopeGlass = new THREE\.MeshBasicMaterial\([\s\S]*?transparent: true[\s\S]*?opacity: \.075[\s\S]*?depthWrite: false/.test(factory),'scope lens uses a transparent non-depth-writing optical material');
assert(/cylinderZ\(parent, \.09 \* size, \.018, scopeGlass/.test(factory),'scope front lens uses the dedicated transparent glass');
for(const id of ['dmr','sniper','railgun','carbine','beamRifle']){const w=catalog.find(x=>x.id===id);assert(!!w&&w.scope===true,`${id} optic activates scoped aiming`);}
assert(/const scoped=!!w\.scope;[\s\S]*?scoped\?\.02[\s\S]*?scoped\?-.48/.test(html),'all scoped weapon pivots align the optic with the screen aperture');
assert(/#scope:before\{[^}]*radial-gradient\(circle at center,rgba\(1,5,8,0\) 0 calc\(min\(37vmin,310px\) - 3px\)/.test(html),'scope mask keeps the center aperture transparent');
assert(/#scope:after\{[^}]*border:2px solid/.test(html),'scope ring and reticle stay visible around the transparent aperture');
assert(/sourcePosition:hostile\?pos\.clone\(\):null/.test(html),'hostile projectiles preserve their shooter origin');
assert(/damagePlayer\(p\.damage\|\|9\+wave\*\.45,p\.sourcePosition\|\|p\.mesh\.position\)/.test(html),'projectile impacts use original source position for directional feedback');
assert(/arrow\.style\.left=`calc\(50% \+ \$\{\(bearing\.x\*radius\)\.toFixed\(1\)\}px\)`/.test(html),'damage arrow is positioned in screen space toward attacker');
assert(/arrow\.style\.top=`calc\(50% \+ \$\{\(bearing\.y\*radius\)\.toFixed\(1\)\}px\)`/.test(html),'damage arrow vertical position follows attacker bearing');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(x=>!x.includes('data-odyssey-weapon-factory')).join('\n');
const names=['calculateDamageDirectionIndicator','calculateDamageDirectionAngle'];let code='';
for(const name of names){const m=scripts.match(new RegExp(`function ${name}\\([^\\n]*\\n[\\s\\S]*?\\n}`));assert(!!m,`${name} helper exists`);code+=m[0]+'\n';}
const api=vm.runInNewContext(code+';({calculateDamageDirectionIndicator,calculateDamageDirectionAngle})');
function near(a,b){return Math.abs(a-b)<1e-6;}
const dirs=[
 ['front',0,-10,0,-1],['front-right',10,-10,Math.SQRT1_2,-Math.SQRT1_2],['right',10,0,1,0],['back-right',10,10,Math.SQRT1_2,Math.SQRT1_2],['back',0,10,0,1],['back-left',-10,10,-Math.SQRT1_2,Math.SQRT1_2],['left',-10,0,-1,0],['front-left',-10,-10,-Math.SQRT1_2,-Math.SQRT1_2]
];
for(const [name,x,z,sx,sy] of dirs){const v=api.calculateDamageDirectionIndicator(0,0,0,x,z);assert(near(v.x,sx)&&near(v.y,sy),`${name} bearing points toward source`);}
const yaw=Math.PI/2;
const frontAtYaw=api.calculateDamageDirectionIndicator(0,0,yaw,-10,0);
const rightAtYaw=api.calculateDamageDirectionIndicator(0,0,yaw,0,-10);
const behindAtYaw=api.calculateDamageDirectionIndicator(0,0,yaw,10,0);
assert(near(frontAtYaw.x,0)&&near(frontAtYaw.y,-1),'indicator follows player heading when yaw is 90 degrees');
assert(near(rightAtYaw.x,1)&&near(rightAtYaw.y,0),'screen-right bearing is correct when yaw is 90 degrees');
assert(near(behindAtYaw.x,0)&&near(behindAtYaw.y,1),'screen-back bearing is correct when yaw is 90 degrees');
assert(near(api.calculateDamageDirectionAngle(0,0,0,10,0),90),'legacy angle helper remains compatible');
console.log('ODYSSEY optics / damage-direction tests: ALL PASS');
