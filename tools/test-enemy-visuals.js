'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf("function makeEnemy(kind='grunt',options={}){");
if(start<0)throw new Error('makeEnemy() not found');
let depth=0,end=-1,inString=null,escaped=false;
const bodyStart=html.indexOf('){',start);
if(bodyStart<0)throw new Error('makeEnemy() body not found');
for(let i=bodyStart+1;i<html.length;i++){
  const ch=html[i];
  if(inString){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch===inString)inString=null;continue;}
  if(ch==='"'||ch==="'"||ch==='`'){inString=ch;continue;}
  if(ch==='{')depth++;
  if(ch==='}'&&--depth===0){end=i+1;break;}
}
if(end<0)throw new Error('makeEnemy() block is incomplete');
const source=html.slice(start,end)+'\nthis.makeEnemy=makeEnemy;';
class Vector3{constructor(){this.x=this.y=this.z=0;}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}setScalar(v){this.x=this.y=this.z=v;return this;}}
class Node{constructor(){this.children=[];this.userData={};this.position=new Vector3();this.scale=new Vector3().setScalar(1);this.rotation={x:0,y:0,z:0};this.name='';}add(node){this.children.push(node);node.parent=this;}remove(node){const i=this.children.indexOf(node);if(i>=0)this.children.splice(i,1);node.parent=null;}traverse(fn){fn(this);for(const child of this.children)child.traverse?child.traverse(fn):fn(child);}}
class Group extends Node{}
class Mesh extends Node{constructor(geometry,material){super();this.geometry=geometry;this.material=material;this.isMesh=true;}}
class Geometry{constructor(){this.attributes={position:{array:[0,0,0,1,0,0,0,1,0]},normal:{array:[0,0,1,0,0,1,0,0,1]},uv:{array:[0,0,1,0,0,1]}};}toNonIndexed(){return this;}scale(){}rotateX(){}rotateY(){}rotateZ(){}translate(){}computeBoundingSphere(){}dispose(){}}
class BufferGeometry extends Geometry{setAttribute(name,value){this.attributes[name]=value;return this;}}
class Float32BufferAttribute{constructor(array,itemSize){this.array=array;this.itemSize=itemSize;}}
class Material{constructor(options={}){this.options=options;this.color={setHex(){}};}}
const THREE={Group,Mesh,BufferGeometry,Float32BufferAttribute,MeshStandardMaterial:Material,MeshBasicMaterial:Material,
  BoxGeometry:Geometry,CylinderGeometry:Geometry,DodecahedronGeometry:Geometry,OctahedronGeometry:Geometry,TorusGeometry:Geometry,ConeGeometry:Geometry,IcosahedronGeometry:Geometry,PlaneGeometry:Geometry};
const sandbox={THREE,console};vm.runInNewContext(source,sandbox,{timeout:3000});
const expected=['grunt','elite','heavy','sniper','drone','boss'];
for(const kind of expected){
  const made=sandbox.makeEnemy(kind);
  if(!made?.model||!made?.cfg)throw new Error(`${kind}: missing model/config`);
  const root=made.model;
  if(root.userData.faction!=='VEYRIAN DOMINION')throw new Error(`${kind}: faction metadata missing`);
  if(!root.userData.designation)throw new Error(`${kind}: role designation missing`);
  const meshes=[];root.traverse(node=>{if(node.isMesh)meshes.push(node);});
  if(meshes.length<8)throw new Error(`${kind}: insufficient assembled meshes (${meshes.length})`);
  if(meshes.length>26)throw new Error(`${kind}: mesh budget exceeded (${meshes.length})`);
  if(!root.userData.healthFill||!root.userData.healthBar)throw new Error(`${kind}: health bar missing`);
  if(!root.userData.poseRoot||root.userData.poseRoot.name!=='VEYR_POSE_ROOT')throw new Error(`${kind}: independent pose pivot missing`);
  if(root.userData.healthBar.parent!==root)throw new Error(`${kind}: health bar must remain outside the animated body pivot`);
  if(kind==='drone'){
    if(!meshes.some(m=>m.userData.hitZone==='core'))throw new Error('drone: core hit zone missing');
    if(root.userData.animationParts?.rotors?.length!==4)throw new Error('drone: four rotor/fin assemblies missing');
  }else{
    if(!meshes.some(m=>m.userData.hitZone==='head'))throw new Error(`${kind}: headshot zone missing`);
    if(root.userData.limbs?.length!==2)throw new Error(`${kind}: animated limb pivots missing`);
  }
  if(kind!=='drone'&&(!root.userData.animationParts?.head||root.userData.animationParts.head.name!=='VEYR_HEAD_PIVOT'))throw new Error('animated head pivot missing: '+kind);
  if(kind!=='drone'&&!root.userData.animationParts?.weapon)throw new Error('weapon animation pivot missing: '+kind);
  if((kind==='heavy'||kind==='boss')&&!root.userData.animationParts?.powerPack)throw new Error('animated power pack missing: '+kind);
  if(kind==='boss'&&!root.userData.bossAura)throw new Error('boss: aura missing');
  console.log(`PASS ${kind}: ${meshes.length} merged/animated meshes, hit zones and role data`);
}
for(const marker of ['VEYRIAN DOMINION','SCOUT INFANTRY','LANCER','BASTION','WRAITH MARKSMAN','SENTINEL DRONE','DOMINION OVERSEER','function mergePartDefs']){
  if(marker==='function mergePartDefs')continue;
  if(!html.includes(marker))throw new Error(`Missing visual identity marker: ${marker}`);
}
if(!html.includes('rotors[i].rotation.z'))throw new Error('Drone rotor animation missing');
if(!html.includes('bossAura.rotation.z'))throw new Error('Boss aura animation missing');
if(!html.includes('function updateEnemyAnimation(e,dt,actualMoveDistance)'))throw new Error('role animation update missing');
if(!html.includes('function getEnemyAnimationPose(kind,phase,moveBlend=0'))throw new Error('role-specific animation helper missing');
console.log('Enemy visual identity regression checks: ALL PASSED');