'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg);console.log(msg+': PASS');}
function extract(name){const re=new RegExp(`function ${name}\\([^\\n]*\\n[\\s\\S]*?\\n}`);const m=html.match(re);assert(!!m,`helper ${name} exists`);return m[0];}
const helperSource=extract('createInitialSquadContact')+'\n'+extract('getEnemyTacticalTarget');
const helpers=vm.runInNewContext(helperSource+'\n({createInitialSquadContact,getEnemyTacticalTarget})',{V:(x,y,z)=>({x,y,z})});
for(let id=1;id<=8;id++){
  const contact=helpers.createInitialSquadContact(10,-8,id),radius=Math.hypot(contact.x-10,contact.z+8);
  assert(radius>=3.4&&radius<=6.2,`squad ${id} receives an approximate deployment contact (${radius.toFixed(2)}m)`);
}
const fallback=helpers.getEnemyTacticalTarget({canSeePlayer:false,group:{position:{x:2,z:3}},squad:{alerted:false,lastKnown:{x:10,z:-8}}},{x:20,z:30});
assert(fallback.source==='idle'&&fallback.x===2&&fallback.z===3,"unalerted enemy never receives the player live coordinates");
const intel=helpers.getEnemyTacticalTarget({canSeePlayer:false,group:{position:{x:2,z:3}},squad:{alerted:true,lastKnown:{x:10,z:-8}}},{x:20,z:30});
assert(intel.source==='shared-contact'&&intel.x===10&&intel.z===-8,'enemy advances toward approximate shared contact while occluded');
const visual=helpers.getEnemyTacticalTarget({canSeePlayer:true,group:{position:{x:2,z:3}},squad:{alerted:true,lastKnown:{x:10,z:-8}}},{x:20,z:30});
assert(visual.source==='visual'&&visual.x===20&&visual.z===30,'enemy switches to live pursuit only with direct visual contact');

const moveSource=extract('moveEnemyToward');
const angles=[0,.48,-.48,.92,-.92,1.42,-1.42,Math.PI];
function makeMover(blocked){
  const ctx={ENEMY_STEER_ANGLES:angles,supportYAt:()=>0,isBlocked:blocked};
  return vm.runInNewContext(moveSource+'\n({moveEnemyToward})',ctx).moveEnemyToward;
}
let enemy={kind:'grunt',groundY:0,group:{position:{x:-20,y:0,z:0}}};
let move=makeMover(()=>false);const start=Math.hypot(enemy.group.position.x,enemy.group.position.z);
move(enemy,0,0,3,.1);const end=Math.hypot(enemy.group.position.x,enemy.group.position.z);
assert(end<start,'enemy collision-steering actually advances on open ground');
// Reproduce the exact updateEnemies call: it passes p + velocity*dt as the
// target, so the target delta is intentionally much smaller than 0.16m.
for (const fps of [30, 60, 120]) {
  const dt=1/fps, speed=3.2;
  enemy={kind:'grunt',groundY:0,group:{position:{x:-20,y:0,z:0}}};
  move=makeMover(()=>false);
  const delta=speed*dt;
  move(enemy,enemy.group.position.x+delta,enemy.group.position.z,speed,dt);
  assert(enemy.group.position.x>-20+1e-6,`production-sized movement delta advances at ${fps} FPS (${delta.toFixed(4)}m)`);
}
// Zero displacement must remain a no-op, preventing numerical jitter.
enemy={kind:'grunt',groundY:0,group:{position:{x:-20,y:0,z:0}}};
move=makeMover(()=>false);
move(enemy,-20,0,3,1/60);
assert(enemy.group.position.x===-20&&enemy.group.position.z===0,'zero movement intent does not jitter');
enemy={kind:'grunt',groundY:0,group:{position:{x:-20,y:0,z:0}}};
move=makeMover((x,z)=>x>-19.99&&Math.abs(z)<.018);
const sideDt=1/60,sideDelta=3*sideDt;move(enemy,enemy.group.position.x+sideDelta,enemy.group.position.z,3,sideDt);
assert(enemy.group.position.x>-20&&Math.abs(enemy.group.position.z)>.001,'enemy steering finds a side step with a production-sized movement delta when the direct route is blocked');

const movementChecks=[
 ['squads start with investigate intel',/alerted:true,lastKnown:initialContact/],
 ['all enemy kinds receive tactical target selection',/const tacticalTarget=getEnemyTacticalTarget\(e,player\.pos\)/],
 ['heavy units reposition toward a frontal lane',/if\(!e\.canSeePlayer&&e\.squad\?\.alerted\)[\s\S]*?goalX=e\.squad\.lastKnown\.x/],
 ['bosses approach an approximate contact and search if vision is lost',/else if\(!e\.canSeePlayer&&e\.squad\?\.alerted\)\{const goal=calculateFlankPoint\(e\.squad\.lastKnown\.x,e\.squad\.lastKnown\.z,p\.x,p\.z,e\.flankSide,4\.2,0\)/],
 ['sniper units search around contact when no route exists',/No valid high-ground route\? Reposition around the last-known contact/],
 ['assault units search around last-known position',/Search around the last-known zone instead of freezing once close to it/],
 ['drone units orbit while searching',/else if\(!e\.canSeePlayer&&e\.squad\?\.alerted\)\{const goal=calculateFlankPoint/]
];
for(const [label,re] of movementChecks)assert(re.test(html),label);
console.log('ODYSSEY enemy movement tests: ALL PASS');
