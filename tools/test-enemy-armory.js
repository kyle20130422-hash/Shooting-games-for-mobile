'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg);console.log(msg+': PASS');}
const catalogMatch=html.match(/const WEAPON_CATALOG=(\[[\s\S]*?\n\]);/);
assert(!!catalogMatch,'Player weapon catalog can be isolated');
const catalog=vm.runInNewContext(catalogMatch[1]);
assert(catalog.length===36,'Enemy and player share the complete 36-weapon catalog');
const helperStart=html.indexOf('const ENEMY_WEAPON_POOLS=');
const helperEnd=html.indexOf("function makeEnemy(",helperStart);
assert(helperStart>=0&&helperEnd>helperStart,'Enemy armory helpers can be isolated');
const helperSource=html.slice(helperStart,helperEnd);
const api=vm.runInNewContext(helperSource+'\n({getEnemyWeaponPool,chooseEnemyWeapon,rollEnemyJetpack,rollEnemyBarrierGrenade,rollEnemyFragGrenade,rollEnemyPersonalShield,getEnemyWeaponEngagementRange,getEnemyJetpackHeight})',{WEAPON_CATALOG:catalog,Math});
const kinds=['grunt','elite','heavy','sniper','drone','boss'];
for(const kind of kinds){
 const pool=api.getEnemyWeaponPool(kind);
 assert(pool.length>=5,kind+' has a varied weapon pool');
 assert(new Set(pool.map(w=>w.id)).size===pool.length,kind+' weapon pool has no duplicates');
 assert(pool.every(w=>catalog.some(c=>c.id===w.id)),kind+' weapons all come from the player armory');
 assert(api.chooseEnemyWeapon(kind,()=>0).id===pool[0].id,kind+' deterministic first weapon selection');
 assert(api.chooseEnemyWeapon(kind,()=>.999999).id===pool[pool.length-1].id,kind+' deterministic last weapon selection');
}
assert(api.getEnemyJetpackHeight(0,3)===0&&Math.abs(api.getEnemyJetpackHeight(.5,3)-3)<1e-8&&Math.abs(api.getEnemyJetpackHeight(1,3))<1e-8,'Jetpack movement follows a bounded takeoff-and-landing arc');
assert(api.rollEnemyJetpack('drone',()=>0)===false,'Drones keep their native flight and do not get humanoid jetpacks');
assert(api.rollEnemyBarrierGrenade('boss',()=>.999)===true,'Boss barrier-grenade capability is guaranteed');
assert(api.rollEnemyFragGrenade('drone',()=>0)===false,'Drones do not use infantry frag grenades');
assert(api.rollEnemyPersonalShield('elite',()=>.999)>0,'Elite units always receive a personal shield');
assert(api.rollEnemyPersonalShield('drone',()=>0)===0,'Drones keep their native defence profile');
assert(api.getEnemyWeaponEngagementRange({model:'shotgun'},'elite')<api.getEnemyWeaponEngagementRange({model:'sniper'},'elite'),'Shotguns prefer closer engagement distances than sniper rifles');
for(const marker of [
 'window.ODYSSEYWeaponFactory.build(THREE,weaponDef)',
 'VEYRIAN_PLAYER_CATALOG_WEAPON_',
 'function fireEnemyWeapon(e)',
 'weapon.pellets||weapon.burst',
 'weapon.projectile',
 'homing:!!weapon.homing',
 'function throwEnemyBarrier(e)',
 'function deployEnemyBarrier(position,owner=null)',
 'function damageEnemyBarrier(barrier,amount)',
 'function updateEnemyBarrierSystems(dt)',
 'barrierHitList=raycaster.intersectObjects(enemyBubbleShields.map(b=>b.group),true)',
 'damageEnemyBarrier(barrier,(p.damage||20)*.7)',
 'if(p.homing&&list===enemyShots)',
 'function getEnemyJetpackHeight(phase,peak=2.8)',
 'e.jetpackTime=e.jetpackDuration',
 'function throwEnemyFragGrenade(e)',
 'function updateEnemyFragGrenades(dt)',
 'function updateEnemyShield(e,dt)',
 'resolveEnemyShieldDamageLayers(e.shield,e.maxShield,amount,weapon)',
 'e.shieldRegenAt=clock.elapsedTime+5.2',
 'if(dist<weaponRange-2.2&&e.canSeePlayer)'
])assert(html.includes(marker),'Runtime integration: '+marker);
console.log('ODYSSEY adaptive enemy armory tests: ALL PASSED');
