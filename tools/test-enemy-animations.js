'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function assert(ok,msg){if(!ok)throw new Error(msg);console.log(msg+': PASS');}
function extract(marker){
  const start=html.indexOf(marker);if(start<0)throw new Error('Missing '+marker);
  let depth=0,end=-1,q=null,esc=false;
  for(let i=html.indexOf('{',start);i<html.length;i++){
    const c=html[i];
    if(q){if(esc)esc=false;else if(c==='\\')esc=true;else if(c===q)q=null;continue;}
    if(c==='"'||c==="'"||c===String.fromCharCode(96)){q=c;continue;}
    if(c==='{')depth++;
    if(c==='}'&&--depth===0){end=i+1;break;}
  }
  if(end<0)throw new Error('Incomplete '+marker);
  return html.slice(start,end);
}
const api=vm.runInNewContext(extract('function getEnemyFacingYaw(')+'\n'+extract('function getEnemyAnimationPose(')+'\n'+extract('function updateEnemyAnimation(e,dt,actualMoveDistance){')+';({getEnemyFacingYaw,getEnemyAnimationPose,updateEnemyAnimation})');
const walk=api.getEnemyAnimationPose('grunt',Math.PI/2,1,0,0,0,0,1);
const idle=api.getEnemyAnimationPose('grunt',Math.PI/2,0,0,0,0,0,1);
assert(Math.abs(walk.leftLeg)>Math.abs(idle.leftLeg),'Scout gait stops when idle and swings while moving');
const heavy=api.getEnemyAnimationPose('heavy',Math.PI/2,1,0,0,0,0,1);
assert(Math.abs(heavy.leftLeg)<Math.abs(walk.leftLeg),'Bastion heavy has a planted slower gait');
const aimed=api.getEnemyAnimationPose('elite',Math.PI/2,1,1,0,0,0,1);
const movingElite=api.getEnemyAnimationPose('elite',Math.PI/2,1,0,0,0,0,1);
assert(Math.abs(aimed.leftArm)<Math.abs(movingElite.leftArm)+.35,'Lancer stabilises arms when aiming');
const fired=api.getEnemyAnimationPose('sniper',1,0,1,1,0,0,1);
assert(fired.recoil>0&&fired.weaponPitch>0,'Wraith marksman gets scoped firing recoil');
const staggered=api.getEnemyAnimationPose('heavy',1,1,0,0,1,0,1);
assert(Math.abs(staggered.leftLeg)<Math.abs(heavy.leftLeg)&&Math.abs(staggered.bodyRoll)>0,'Bastion hit reaction breaks its stance');
const charging=api.getEnemyAnimationPose('boss',1,0,0,0,0,1,3);
const idleBoss=api.getEnemyAnimationPose('boss',1,0,0,0,0,0,1);
assert(charging.bodyPitch>idleBoss.bodyPitch,'Overseer telegraphs a forward charge posture');
assert(charging.auraRate>idleBoss.auraRate,'Overseer phase three increases aura animation speed');
const drone=api.getEnemyAnimationPose('drone',1,1,0,1,0,0,1);
assert(drone.droneBank!==0&&drone.recoil>0,'Sentinel banks and recoils during attack');
for(const marker of ['updateEnemyAnimation(e,dt,Math.hypot(p.x-animStartX,p.z-animStartZ))','e.attackPose=Math.max','e.hitPose=Math.max','anim.head.rotation.x=pose.headPitch','anim.weapon.rotation.x=-.04+pose.weaponPitch']){
  assert(html.includes(marker),'runtime animation integration: '+marker);
}
function vec(x=0,y=0,z=0){return {x,y,z,set(a,b,c){this.x=a;this.y=b;this.z=c;return this;},setScalar(v){this.x=this.y=this.z=v;return this;}};}
const heavyEnemy={
 kind:'heavy',speed:1.48,moveBlend:0,aimBlend:0,attackPose:.8,hitPose:.2,cyclePose:0,walk:0,canSeePlayer:true,stagger:0,groundY:0,bossPhase:1,
 group:{position:vec(0,0,0),rotation:{x:0,y:1.1,z:0},userData:{poseRoot:{rotation:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z;}}},
  limbs:[{side:-1,leg:{rotation:{x:0}},arm:{rotation:{x:0,z:0}}},{side:1,leg:{rotation:{x:0}},arm:{rotation:{x:0,z:0}}}],
  animationParts:{weapon:{rotation:{x:0,y:0},position:vec(.58,1.12,-.36),userData:{basePosition:{x:.58,y:1.12,z:-.36}}},head:{rotation:{x:0,y:0}},powerPack:{scale:vec(1.25,1.25,.9)}},
  bossAura:null
 }}
};
api.updateEnemyAnimation(heavyEnemy,1/60,.025);
assert(Number.isFinite(heavyEnemy.group.position.y)&&Number.isFinite(heavyEnemy.group.userData.poseRoot.rotation.x),'runtime animation applies finite body transforms to pose pivot');
assert(heavyEnemy.group.rotation.x===0&&heavyEnemy.group.rotation.z===0&&heavyEnemy.group.rotation.y===1.1,'body animation cannot tilt or overwrite actor yaw root');
assert(Number.isFinite(heavyEnemy.group.userData.poseRoot.rotation.z),'body pitch/roll remains on independent pose pivot');
const northTurn=api.getEnemyFacingYaw(0,1,0,1/60,8),sameDirection=api.getEnemyFacingYaw(0,0,-1,1/60,8);
assert(northTurn<0&&sameDirection===0,'enemy yaw follows target heading and remains stable when already aligned');
const wrapTurn=api.getEnemyFacingYaw(Math.PI-.02,-.01,1,1/60,8);
assert(wrapTurn>Math.PI-.02,'enemy yaw interpolation uses shortest path across the PI seam');
assert(Math.abs(heavyEnemy.group.userData.limbs[0].leg.rotation.x)>0,'runtime animation drives articulated leg pivots');
assert(heavyEnemy.group.userData.animationParts.weapon.position.y>1.12,'runtime recoil preserves heavy weapon mount height');
assert(heavyEnemy.group.userData.animationParts.powerPack.scale.x>1.25,'runtime attack pulse animates heavy power pack');
console.log('Enemy role animation tests: ALL PASSED');
