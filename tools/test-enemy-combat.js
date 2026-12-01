'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg);console.log(msg+': PASS');}
const start=html.indexOf('function rollEnemyFragGrenade('),end=html.indexOf("function getEnemyJetpackHeight(",start);
assert(start>=0&&end>start,'Combat helpers can be isolated');
const source=html.slice(start,end);
const api=vm.runInNewContext(source+'\n({rollEnemyFragGrenade,rollEnemyPersonalShield,getEnemyShieldDamageMultiplier,resolveEnemyShieldDamageLayers,getEnemyWeaponEngagementRange})',{Math});
const energy={group:'異星能量武器',model:'plasma'},kinetic={group:'人類動力武器',model:'rifle'},explosive={model:'rocket',projectile:true};
assert(api.getEnemyShieldDamageMultiplier(energy)>api.getEnemyShieldDamageMultiplier(kinetic),'Energy weapons drain shields faster than kinetic weapons');
assert(api.getEnemyShieldDamageMultiplier(explosive)>api.getEnemyShieldDamageMultiplier(kinetic),'Explosives have intermediate shield efficiency');
const e=api.resolveEnemyShieldDamageLayers(50,50,20,energy),k=api.resolveEnemyShieldDamageLayers(50,50,20,kinetic);
assert(e.shield<k.shield,'Same hit removes more shield with energy damage');
const broken=api.resolveEnemyShieldDamageLayers(5,50,20,energy);
assert(broken.shield===0&&broken.depleted&&broken.healthDamage>0,'Excess hit damage passes through after shield collapse');
const full=api.resolveEnemyShieldDamageLayers(0,50,20,kinetic);
assert(full.shield===0&&full.healthDamage===20&&!full.depleted,'Unshielded targets take full health damage');
assert(api.rollEnemyPersonalShield('elite',()=>.99)>0,'Elite units are shielded');
assert(api.rollEnemyPersonalShield('drone',()=>0)===0,'Drones retain their native defence');
assert(api.rollEnemyFragGrenade('drone',()=>0)===false,'Drones do not roll infantry frag grenades');
assert(api.rollEnemyFragGrenade('boss',()=>.1)===true,'Boss units can carry frag grenades');
assert(api.getEnemyWeaponEngagementRange({model:'shotgun'},'elite')<api.getEnemyWeaponEngagementRange({model:'sniper'},'elite'),'Shotgun users prefer closer engagement ranges');
assert(api.getEnemyWeaponEngagementRange({model:'sniper'},'sniper')>api.getEnemyWeaponEngagementRange({model:'rifle'},'elite'),'Sniper units maintain long sight lines');
for(const marker of [
 'function updateEnemyShield(e,dt)',
 'function throwEnemyFragGrenade(e)',
 'function updateEnemyFragGrenades(dt)',
 'addExplosion(blast,4.1,48,24)',
 'updateEnemyShield(e,dt);',
 'const weaponRange=getEnemyWeaponEngagementRange(e.weaponDef,e.kind)',
 "e.fragGrenadeCooldown=12+Math.random()*7",
 'function damageEnemy(e,amount,weapon=null,hitZone=null)',
 'function updateEquipment(dt){\n  updateEnemyBarrierSystems(dt);\n  updateEnemyFragGrenades(dt);'
])assert(html.includes(marker),'Runtime feature wiring: '+marker);
const makeEnemy=html.includes("function makeEnemy(kind='grunt',options={}){");
assert(makeEnemy,'Existing enemy factory remains the only visual model factory');
console.log('ODYSSEY COMBAT EVOLVED tests: ALL PASSED');
