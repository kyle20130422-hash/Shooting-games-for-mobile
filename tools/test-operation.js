'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function assert(value,message){if(!value)throw new Error(message);console.log(message+': PASS');}
function extract(marker){
  const start=html.indexOf(marker);if(start<0)throw new Error('Missing '+marker);
  let depth=0,end=-1,q=null,esc=false;
  const bodyOpen=html.indexOf('){',start);
  if(bodyOpen<0)throw new Error('Function body not found: '+marker);
  for(let i=bodyOpen+1;i<html.length;i++){
    const c=html[i];
    if(q){if(esc)esc=false;else if(c==='\\')esc=true;else if(c===q)q=null;continue;}
    if(c==='"'||c==="'"||c==='\x60'){q=c;continue;}
    if(c==='{')depth++;
    if(c==='}'&&--depth===0){end=i+1;break;}
  }
  if(end<0)throw new Error('Incomplete '+marker);
  return html.slice(start,end);
}
const api=vm.runInNewContext(
  extract('function getNextOperationStage(')+'\n'+
  extract('function getVehicleSteeringYaw(')+'\n'+
  extract('function getVehicleFootprintSamples(')+
  ';({getNextOperationStage,getVehicleSteeringYaw,getVehicleFootprintSamples})'
);
assert(api.getNextOperationStage('secure',{wave:1,enemiesRemaining:0})==='relay','Clear first wave unlocks relay objective');
assert(api.getNextOperationStage('secure',{wave:1,enemiesRemaining:2})==='secure','Relay remains locked while hostiles survive');
assert(api.getNextOperationStage('relay',{relayHealth:0})==='hold','Destroying relay begins 35-second defence');
assert(api.getNextOperationStage('hold',{holdRemaining:0})==='extract','Successful defence activates extraction');
assert(api.getNextOperationStage('extract',{atExtraction:true})==='extract','Extraction requires explicit interaction');
assert(api.getNextOperationStage('complete',{})==='complete','Completed operation cannot regress');
const right=api.getVehicleSteeringYaw(0,1,10,.1),left=api.getVehicleSteeringYaw(0,-1,10,.1);
assert(right<0&&left>0,'D turns right and A turns left on local -Z forward axis');
assert(api.getVehicleSteeringYaw(0,1,-10,.1)>0,'Reverse steering inverts heading response');
assert(api.getVehicleSteeringYaw(.4,1,.2,.1)===.4,'Low-speed steering avoids twitching while stopped');
const forward=api.getVehicleFootprintSamples(0,0,0),turned=api.getVehicleFootprintSamples(0,0,Math.PI/2);
assert(forward.length===5&&turned.length===5,'Chassis collision checks centre and four corners');
assert(forward[1].z<0&&forward[2].z<0,'Front corners align with local -Z');
assert(turned[1].x<0&&turned[2].x<0&&turned[1].z>0&&turned[2].z<0,'Front corners rotate with the vehicle yaw');
for(const marker of ['ODYSSEY_VEYR_COMMS_RELAY','ODYSSEY_EXTRACTION_BEACON','function damageMissionRelay(amount)','function completeOperation()','if(operationState.stage===\'extract\'&&missionExtraction)']){
  assert(html.includes(marker),'Operation runtime integration: '+marker);
}
console.log('BLACKOUT mission / vehicle handling tests: ALL PASSED');
