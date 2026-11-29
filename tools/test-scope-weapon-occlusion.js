'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg);console.log(msg+': PASS');}
const helper=html.match(/function shouldHideWeaponForScope\([^\n]*\n[\s\S]*?\n}/);
assert(!!helper,'scope weapon visibility helper exists');
const fn=vm.runInNewContext(helper[0]+';shouldHideWeaponForScope');
assert(fn(false,{scope:true})===false,'unscoped camera keeps scoped weapon model visible');
assert(fn(true,{scope:false})===false,'non-scoped ADS keeps weapon model visible');
assert(fn(true,{scope:true})===true,'scoped ADS hides first-person rifle model');
assert(fn(true,null)===false,'missing weapon does not break visibility state');
const equip=html.match(/function equip\([^\n]*\n[\s\S]*?\n}/);
const aim=html.match(/function applyAim\([^\n]*\n[\s\S]*?\n}/);
assert(!!equip&&equip[0].includes('weaponModel.visible=!shouldHideWeaponForScope(aiming,WEAPONS[weaponIndex])'),'weapon equip applies scope visibility immediately');
assert(!!aim&&aim[0].includes('weaponModel.visible=!shouldHideWeaponForScope(aiming,w)'),'aim toggle restores/hides weapon model correctly');
assert(/#scope:before\{[^}]*radial-gradient\(circle at center,rgba\(1,5,8,0\)/.test(html),'scope center aperture remains transparent');
console.log('ODYSSEY scoped weapon occlusion tests: ALL PASS');
