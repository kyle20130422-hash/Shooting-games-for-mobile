'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.resolve(__dirname, '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'weapon-catalog.json'), 'utf8'));

class Vec3 { constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;} set(x,y,z){this.x=x;this.y=y;this.z=z;return this;} clone(){return new Vec3(this.x,this.y,this.z);} copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this;} setScalar(v){this.x=this.y=this.z=v;return this;} }
class Quaternion { setFromUnitVectors(){return this;} }
class Node {
  constructor(geometry=null, material=null){this.geometry=geometry;this.material=material;this.isMesh=!!geometry;this.children=[];this.parent=null;this.matrixWorld={};this.position=new Vec3();this.rotation={x:0,y:0,z:0};this.quaternion=new Quaternion();this.scale=new Vec3(1,1,1);this.userData={};this.visible=true;this.castShadow=false;}
  add(...nodes){for(const n of nodes){if(n.parent&&n.parent.remove)n.parent.remove(n);n.parent=this;this.children.push(n);}return this;}
  remove(node){const i=this.children.indexOf(node);if(i>=0){this.children.splice(i,1);node.parent=null;}return this;}
  updateMatrixWorld(){for(const c of this.children)c.updateMatrixWorld();}
  traverse(fn){fn(this);for(const c of [...this.children])c.traverse(fn);}
}
class Geometry { constructor(...args){this.args=args;this.disposed=false;this.attributes={position:{array:new Float32Array(9),count:3},normal:{array:new Float32Array(9),count:3},uv:{array:new Float32Array(6),count:3}};this.index=null;} dispose(){this.disposed=true;} translate(){return this;} clone(){const g=new Geometry(...this.args);g.attributes=this.attributes;return g;} applyMatrix4(){return this;} toNonIndexed(){return this;} computeVertexNormals(){} computeBoundingSphere(){} setAttribute(k,v){this.attributes[k]=v;} }
class Shape { moveTo(){} lineTo(){} quadraticCurveTo(){} }
class Material { constructor(args={}){Object.assign(this,args);this.userData={};this.disposed=false;} dispose(){this.disposed=true;} }
class Float32BufferAttribute {constructor(array,itemSize){this.array=Float32Array.from(array);this.itemSize=itemSize;this.count=this.array.length/itemSize;}}
class Color { constructor(v){this.value=v;} multiplyScalar(){return this;} }
class CanvasTexture { constructor(canvas){this.image=canvas;this.isTexture=true;this.disposed=false;} dispose(){this.disposed=true;} }
const THREE={
  Vector3:Vec3, Group:class extends Node{}, Mesh:class extends Node{constructor(g,m){super(g,m);}}, PointLight:class extends Node{constructor(c,i,d,decay){super(null,null);this.color=c;this.intensity=i;this.distance=d;this.decay=decay;}}, BufferGeometry:Geometry,Float32BufferAttribute,
  BoxGeometry:Geometry,Shape,ExtrudeGeometry:Geometry,CylinderGeometry:Geometry,SphereGeometry:Geometry,TorusGeometry:Geometry,PlaneGeometry:Geometry,ConeGeometry:Geometry,OctahedronGeometry:Geometry,DodecahedronGeometry:Geometry,IcosahedronGeometry:Geometry,CapsuleGeometry:Geometry,
  MeshPhysicalMaterial:Material,MeshStandardMaterial:Material,MeshBasicMaterial:Material,CanvasTexture,Color,
  DoubleSide:2,SRGBColorSpace:'srgb'
};
const ctx={scale(){},fillRect(){},strokeRect(){},fillText(){},save(){},restore(){},translate(){},rotate(){},createLinearGradient(){return {addColorStop(){}};}};
const sandbox={window:{},THREE,document:{createElement(){return {width:0,height:0,getContext(){return ctx;}};}},Math,console};
sandbox.window=sandbox.window;vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root,'js','weapon-factory.js'),'utf8'),sandbox,{filename:'weapon-factory.js'});
const factory=sandbox.window.ODYSSEYWeaponFactory;
if(!factory||factory.version!=='2.1.1-optics')throw new Error('Weapon factory API not available');
let totalMeshes=0,minMeshes=Infinity,maxMeshes=0;
for(const weapon of catalog){
  const model=factory.build(THREE,weapon);
  if(!model||!model.userData.animParts||!model.userData.muzzleFx||!('muzzleLamp' in model.userData)||!model.userData.batchStats)throw new Error(`Incomplete model: ${weapon.id}`);
  let count=0;model.traverse(n=>{if(n.geometry)count++;});totalMeshes+=count;minMeshes=Math.min(minMeshes,count);maxMeshes=Math.max(maxMeshes,count);
  if(count<5)throw new Error(`Model has too few render parts after batching: ${weapon.id} has ${count}`);
  factory.dispose(model);
}
console.log(`Weapon factory execution: PASS (${catalog.length} models built and disposed)`);
console.log(`Merged mesh count: total=${totalMeshes}, min=${minMeshes}, max=${maxMeshes}`);
