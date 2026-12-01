'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg);console.log(msg+': PASS');}
const start=html.indexOf('const MAP_BOSS_DEFS=Object.freeze({'),end=html.indexOf('\nfunction getBossPhase',start);
assert(start>=0&&end>start,'Map boss definitions and pure helpers can be isolated');
const api=vm.runInNewContext(html.slice(start,end)+'\n({MAP_BOSS_DEFS,getMapBossDefinition,getMapBossDamageMultiplier,getMapBossAttackProfile})',{Object,Math});
const ids=['frontier','ashen','orbital','verdant','frostline'];
const expected=['ironwarden','magma_burrower','forge_mother','shade_stalker','aurora_prism'];
for(let i=0;i<ids.length;i++){const def=api.getMapBossDefinition(ids[i]);assert(def&&def.id===expected[i],ids[i]+' resolves to its dedicated boss');assert(def.hp>=1900&&def.shield>=450,ids[i]+' has heavyweight boss durability');const p1=api.getMapBossAttackProfile(ids[i],1),p3=api.getMapBossAttackProfile(ids[i],3);assert(p1&&p3&&p1.style!==api.getMapBossAttackProfile(ids[(i+1)%5],1).style,ids[i]+' has a unique signature attack');assert(p3.count>p1.count,ids[i]+' escalates attack pattern in phase three');}
assert(api.getMapBossDamageMultiplier('frontier',null,false)<api.getMapBossDamageMultiplier('frontier',null,true),'Armoured body is harder to damage outside the exposure window');
assert(api.getMapBossDamageMultiplier('frontier','bossCore',true)>api.getMapBossDamageMultiplier('frontier','bossCore',false),'Exposed core takes increased damage');
assert(api.getMapBossDamageMultiplier('unknown','bossCore',true)===1,'Ordinary enemies keep their normal damage profile');
for(const marker of ['function fireMapBossAttack(e)','function updateMapBoss(e,dt,dist,dirX,dirZ)','root.userData.mapBossCore=core','userData.hitZone=hitZone','function getMapBossDefinition(mapId)','kind===\'boss\'&&wave===5?activeMapId:null','mapBossCooldown:mapBossDef?2.8:0','damageEnemy(target,damage.core,w,\'bossCore\')','const mapBossMove=updateMapBoss','e.group.visible=false','fireMapBossAttack(e);'])assert(html.includes(marker),'Runtime integration: '+marker);
const waveStart=html.indexOf('function spawnWave(){'),waveEnd=html.indexOf('\nconst MAP_BOSS_DEFS',waveStart);
const waveSource=html.slice(waveStart,waveEnd);
assert(waveSource.includes('let spawnedMapBossName=null;'),'Wave stores map boss announcement state outside the enemy loop');
assert(waveSource.includes('if(mapBossDef)spawnedMapBossName=mapBossDef.name;'),'Map boss name is captured inside the spawn loop');
assert(waveSource.includes("toast(spawnedMapBossName?'地圖專屬 Boss // '+spawnedMapBossName"),'Boss notification reads the outer-scope name');
const loopClose=waveSource.lastIndexOf('\n  registerEnemySquads');
assert(loopClose>0&&!waveSource.slice(loopClose).includes('mapBossDef'),'No block-scoped mapBossDef reference escapes the loop');
assert(html.includes("else if(e.kind==='boss')"),'Regular Dominion Overseer boss remains available');
console.log('ODYSSEY map-specific boss tests: ALL PASSED');
