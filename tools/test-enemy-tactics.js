'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg);console.log(msg+': PASS');}
const required=[
 ['cover pockets are built from each map collider',/function rebuildTacticalNodes\([\s\S]*?tacticalCoverNodes\.push/],
 ['cover candidates are screened by collision and geometry',/isBlocked\(x,z,\.43,0,1\.82\)/],
 ['cover selection requires the blocker to intersect incoming line',/function moveEnemyToCover[\s\S]*?segmentIntersectsAabb3D\(playerFrom,target,node\.cover\)/],
 ['damage suppression triggers cover search',/e\.suppressedUntil=clock\.elapsedTime\+2\.8[\s\S]*?moveEnemyToCover/],
 ['squad deployment creates coordinated groups with an initial search contact',/function registerEnemySquads[\s\S]*?alerted:true,lastKnown:initialContact/],
 ['initial enemy squad contact is deliberately approximate',/function createInitialSquadContact[\s\S]*?radius=3\.4\+\(squadId%3\)\*\.9/],
 ['enemy movement target prefers visual contact, then shared last-known intel',/function getEnemyTacticalTarget[\s\S]*?source:'shared-contact'/],
 ['squad spotters share the last known player position',/function updateSquadCoordination[\s\S]*?squad\.lastKnown\.set\(player\.pos\.x,0,player\.pos\.z\)/],
 ['flankers receive opposite side assignments',/e\.flankSide=\(index%2===0\?1:-1\)\*squad\.flankBias/],
 ['flank positions orbit around shared player location',/function calculateFlankPoint[\s\S]*?sideDistance=9\.5/],
 ['heavy gunners maintain a weapon-dependent suppression lane',/const desired=Math\.max\(e\.weaponDef\?\.model==='shotgun'\?5\.6:8\.2,Math\.min\(weaponRange,dist\)\)/],
 ['heavy suppressive fire honours assigned weapon pellet and burst profiles',/const count=Math\.max\(1,Math\.min\(8,weapon\.pellets\|\|weapon\.burst\|\|\(e\.kind==='heavy'&&weapon\.damage<=18\?2:1\)\)\)/],
 ['heavy gunners reposition to re-establish a frontal firing lane',/if\(!e\.canSeePlayer&&e\.squad\?\.alerted\)[\s\S]*?goalX=e\.squad\.lastKnown\.x/],
 ['snipers route through elevated navigation surfaces',/function findSniperHighGroundRoute[\s\S]*?tacticalHighGroundNodes/],
 ['snipers periodically recalculate elevated positions',/if\(e\.kind==='sniper'&&e\.sniperRouteTimer<=0\)chooseSniperRoute/],
 ['enemy navigation uses collision-tested steering',/function moveEnemyToward[\s\S]*?isBlocked\(nx,nz,radius,candidateY,body\)/],
 ['open-path steering exits after the optimal straight candidate',/if\(a===0&&bestScore>-Infinity\)break/],
 ['enemies update at grounded elevation',/supportYAt\(p\.x,p\.z,\(e\.groundY\|\|0\)\+\.16,0/],
 ['boss health thresholds create three distinct phases',/function getBossPhase\(hp,maxHp\)[\s\S]*?return ratio>\.66\?1:ratio>\.33\?2:3/],
 ['boss phase two uses radial energy volleys',/e\.bossPhase===2[\s\S]*?j<8/],
 ['boss final phase telegraphs and charges',/if\(e\.bossWindup>0\)[\s\S]*?e\.bossChargeTime=\.68/],
 ['boss final phase enters a visible windup before charging',/e\.attackTimer<=0&&dist<34&&e\.canSeePlayer[\s\S]*?e\.bossWindup=\.82[\s\S]*?軍閥蓄力/],
 ['boss charge telegraph cancels when direct sight is lost',/if\(e\.bossWindup>0\)\{if\(!e\.canSeePlayer\)\{e\.bossWindup=0;e\.bossChargeTime=0/],
 ['boss final slam adds close-range melee damage only with direct sight',/if\(dist<5\.4&&e\.canSeePlayer\)damagePlayer\(26,p\.clone\(\)\)/],
 ['line of sight gates enemy ranged attacks',/e\.stagger<=0&&e\.attackTimer<=0&&dist<42&&e\.canSeePlayer/],
 ['squad awareness is not granted by proximity through walls',/Proximity alone never gives every enemy the player's exact coordinates through walls/],
 ['enemy movement resolves a visual or shared-contact target instead of freezing at its own position',/const tacticalTarget=getEnemyTacticalTarget\(e,player\.pos\)/],
 ['assault units search around a last-known position when LOS is lost',/Search around the last-known zone instead of freezing once close to it/],
 ['snipers reposition around contact if no high-ground route exists',/No valid high-ground route\? Reposition around the last-known contact/],
 ['drones orbit the last-known contact while searching',/else if\(!e\.canSeePlayer&&e\.squad\?\.alerted\)\{const goal=calculateFlankPoint/],
 ['grunt melee requires direct visual contact and true player range',/e\.kind==='grunt'&&actualDist<=2\.15&&e\.canSeePlayer/],
 ['squad coordination updates before individual enemy behavior',/function updateEnemies\(dt\)\{\s*updateSquadCoordination\(dt\)/],
 ['tactical nodes rebuild after collision grid updates',/buildColliderGrid\(\);\s*rebuildTacticalNodes\(\)/],
 ['reset clears stale enemy squad records',/function resetGame\(\)[\s\S]*?enemySquads\.clear\(\)/]
];
for(const [label,re] of required)assert(re.test(html),label);
function extract(name){const re=new RegExp(`function ${name}\\([^\\n]*\\n[\\s\\S]*?\\n}`);const m=html.match(re);assert(!!m,`pure helper ${name} exists`);return m[0];}
const helpers=['segmentIntersectsAabb3D','hasClearShot','moveEnemyToCover','findSniperHighGroundRoute','getBossPhase','calculateFlankPoint','createInitialSquadContact','getEnemyTacticalTarget'].map(extract).join('\n');
const api=vm.runInNewContext(helpers+';({segmentIntersectsAabb3D,hasClearShot,moveEnemyToCover,findSniperHighGroundRoute,getBossPhase,calculateFlankPoint})');
const cover={minX:-1,maxX:1,minY:0,maxY:2.2,minZ:-1,maxZ:1};
assert(api.segmentIntersectsAabb3D({x:-5,y:1.2,z:0},{x:5,y:1.2,z:0},cover),'ray through chest-high cover is blocked');
assert(!api.segmentIntersectsAabb3D({x:-5,y:3,z:0},{x:5,y:3,z:0},cover),'ray above cover remains clear');
assert(!api.segmentIntersectsAabb3D({x:-5,y:1.2,z:3},{x:5,y:1.2,z:3},cover),'ray around cover remains clear');
assert(api.getBossPhase(800,900)===1,'boss starts in phase one');
assert(api.getBossPhase(590,900)===2,'boss enters phase two below 66 percent');
assert(api.getBossPhase(280,900)===3,'boss enters final phase below 33 percent');
const left=api.calculateFlankPoint(0,0,0,10,1),right=api.calculateFlankPoint(0,0,0,10,-1);
assert(left.x*right.x<0&&Math.abs(Math.abs(left.x)-Math.abs(right.x))<.001,'left and right flank paths mirror each other');
assert(Math.abs(Math.hypot(left.x,left.z)-Math.hypot(right.x,right.z))<.001,'both flank paths use the same engagement radius');


// Exercise actual squad role assignment and shared contact propagation with a small isolated VM.
function testVector(x=0,y=0,z=0){return {x,y,z,set(nx,ny,nz){this.x=nx;this.y=ny;this.z=nz;return this;},clone(){return testVector(this.x,this.y,this.z);},add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this;},sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this;},normalize(){const n=Math.hypot(this.x,this.y,this.z)||1;this.x/=n;this.y/=n;this.z/=n;return this;},applyAxisAngle(axis,a){const x=this.x,z=this.z,c=Math.cos(a),s=Math.sin(a);this.x=x*c+z*s;this.z=-x*s+z*c;return this;}};}
const squadMembers=[{kind:'heavy',canSeePlayer:false},{kind:'sniper',canSeePlayer:false},{kind:'elite',canSeePlayer:false},{kind:'drone',canSeePlayer:false}];
const squadCtx={enemySquads:new Map(),nextEnemySquadId:1,player:{pos:{x:12,z:-7}},clock:{elapsedTime:20},enemies:squadMembers,lastSquadCalloutTime:-99,toast:()=>{},V:testVector};
const squadApi=vm.runInNewContext(extract('createInitialSquadContact')+'\n'+extract('registerEnemySquads')+'\n'+extract('updateSquadCoordination')+'\n({registerEnemySquads,updateSquadCoordination})',squadCtx);
squadApi.registerEnemySquads(squadMembers);
const activeSquad=[...squadCtx.enemySquads.values()][0];
assert(squadMembers.map(e=>e.squadRole).join(',')==='suppress,overwatch,flank,harass','squad roles assign heavy suppression, sniper overwatch, elite flank and drone harassment');
activeSquad.thinkTimer=0;squadApi.updateSquadCoordination(.1);
assert(activeSquad.alerted,'newly deployed squad starts with an investigate order so distant enemies do not remain idle');
assert(Math.hypot(activeSquad.lastKnown.x-12,activeSquad.lastKnown.z+7)>3&&Math.hypot(activeSquad.lastKnown.x-12,activeSquad.lastKnown.z+7)<6.2,'deployment contact is an approximate zone rather than the exact player position');
squadMembers[1].canSeePlayer=true;activeSquad.thinkTimer=0;squadApi.updateSquadCoordination(.1);
assert(activeSquad.alerted&&activeSquad.lastKnown.x===12&&activeSquad.lastKnown.z===-7&&activeSquad.lastKnownConfidence==='visual','visible sniper updates shared contact to the exact visual position');
const targetApi=vm.runInNewContext(extract('getEnemyTacticalTarget')+';({getEnemyTacticalTarget})');
const idleEnemy={canSeePlayer:false,group:{position:{x:4,z:5}},squad:null};
assert(targetApi.getEnemyTacticalTarget(idleEnemy,{x:12,z:-7}).source==='idle','enemy without contact does not receive live player coordinates');
assert(targetApi.getEnemyTacticalTarget({canSeePlayer:false,group:{position:{x:4,z:5}},squad:activeSquad},{x:12,z:-7}).source==='shared-contact','enemy without direct sight follows the squad investigation target');
assert(targetApi.getEnemyTacticalTarget({canSeePlayer:true,group:{position:{x:4,z:5}},squad:activeSquad},{x:12,z:-7}).source==='visual','enemy with direct sight tracks the live player position');

// Exercise phase volleys and the final close-range slam rather than relying only on source patterns.
const bossShots=[];const bossDamage=[];
const bossCtx={V:testVector,player:{pos:{x:0,z:10}},camera:{position:{y:1.7}},getPlayerCombatTarget:()=>testVector(0,1.7,10),fireEnemyProjectile:(enemy,dir,opts)=>bossShots.push({dir,opts}),damagePlayer:(amount,source)=>bossDamage.push({amount,source})};
const bossApi=vm.runInNewContext(extract('fireBossPhaseAttack')+'\n({fireBossPhaseAttack})',bossCtx);
const boss={bossPhase:1,attackDamage:30,canSeePlayer:true,group:{position:testVector(0,0,0)}};
bossApi.fireBossPhaseAttack(boss,12,0,1);assert(bossShots.length===5,'boss phase one fires five-shot aimed fan');
bossShots.length=0;boss.bossPhase=2;bossApi.fireBossPhaseAttack(boss,12,0,1);assert(bossShots.length===9,'boss phase two fires eight-way ring plus aimed shot');
bossShots.length=0;boss.bossPhase=3;bossApi.fireBossPhaseAttack(boss,4.5,0,1);assert(bossShots.length===10&&bossDamage.length===1&&bossDamage[0].amount===26,'boss phase three fires ten-way ring and close-range slam when visible');
bossDamage.length=0;boss.canSeePlayer=false;bossApi.fireBossPhaseAttack(boss,4.5,0,1);assert(bossDamage.length===0,'boss final melee slam cannot hit through cover without direct sight');

const blockedCtx={colliders:[cover],segmentIntersectsAabb3D:api.segmentIntersectsAabb3D};
const blockedApi=vm.runInNewContext(extract('hasClearShot')+';({hasClearShot})',blockedCtx);
assert(!blockedApi.hasClearShot({x:-5,y:1.2,z:0},{x:5,y:1.2,z:0}),'world line-of-sight rejects a blocker');
assert(blockedApi.hasClearShot({x:-5,y:3,z:0},{x:5,y:3,z:0}),'world line-of-sight allows clear overhead path');
const gridBuckets=new Map([['-1,-1',[cover]],['-1,0',[cover]],['0,-1',[cover]],['0,0',[cover]]]);
const gridCtx={colliderGrid:gridBuckets,COLLIDER_CELL_SIZE:8,colliderCellKey:(x,z)=>`${x},${z}`,tacticalLosQueryStamp:0,segmentIntersectsAabb3D:api.segmentIntersectsAabb3D};
const gridApi=vm.runInNewContext(extract('hasClearShot')+';({hasClearShot})',gridCtx);
assert(!gridApi.hasClearShot({x:-5,y:1.2,z:0},{x:5,y:1.2,z:0}),'spatial-grid line-of-sight still detects blockers across cell boundaries');
assert(gridApi.hasClearShot({x:-5,y:3,z:0},{x:5,y:3,z:0}),'spatial-grid line-of-sight allows overhead clear paths');
assert(cover._odysseyLosStamp===2,'spatial-grid LOS deduplicates colliders that occupy multiple cells');
const coverCtx={tacticalCoverNodes:[{x:2,z:0,cover}],segmentIntersectsAabb3D:api.segmentIntersectsAabb3D,isBlocked:()=>false,V:(x,y,z)=>({x,y,z}),player:{pos:{x:-5,z:0}}};
const coverApi=vm.runInNewContext(extract('moveEnemyToCover')+';({moveEnemyToCover})',coverCtx);
const selectedCover=coverApi.moveEnemyToCover({group:{position:{x:3,z:0}}},{x:-5,y:1.2,z:0});
assert(!!selectedCover&&selectedCover.x===2,'cover evaluator selects a position behind an actual blocker');
const n0={x:0,y:.3,z:0,edges:[]},n1={x:2,y:.6,z:0,edges:[]},n2={x:4,y:2.2,z:0,edges:[]},n3={x:-4,y:3,z:0,edges:[]};
n0.edges.push({to:1,cost:2});n1.edges.push({to:0,cost:2},{to:2,cost:2});n2.edges.push({to:1,cost:2});
const navCtx={tacticalNavNodes:[n0,n1,n2,n3],tacticalHighGroundNodes:[n2,n3],player:{pos:{x:16,z:0}},camera:{position:{y:1.7}},V:(x,y,z)=>({x,y,z}),hasClearShot:(from,to)=>from.x>0};
const navApi=vm.runInNewContext(extract('findSniperHighGroundRoute')+';({findSniperHighGroundRoute})',navCtx);
const route=navApi.findSniperHighGroundRoute({group:{position:{x:0,z:0}},groundY:0});
assert(!!route&&route.length===2&&route[0]===n1&&route[1]===n2,'sniper route follows connected stairs to a clear elevated firing point');
const disconnected=[{x:0,y:.3,z:0,edges:[]},{x:4,y:3,z:0,edges:[]}];
navCtx.tacticalNavNodes=disconnected;navCtx.tacticalHighGroundNodes=[disconnected[1]];
const noRouteApi=vm.runInNewContext(extract('findSniperHighGroundRoute')+';({findSniperHighGroundRoute})',navCtx);
assert(noRouteApi.findSniperHighGroundRoute({group:{position:{x:0,z:0}},groundY:0})===null,'sniper never teleports to a disconnected high platform');

console.log('ODYSSEY enemy tactics tests: ALL PASS');
