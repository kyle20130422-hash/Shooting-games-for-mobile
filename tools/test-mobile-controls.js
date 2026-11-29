'use strict';
const fs=require('fs');
const path=require('path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const checks={
  'touch controls root':/id="mobileControls"/.test(html),
  'mobile pause button':/id="mobilePauseBtn"/.test(html)&&/mobilePauseBtn'.*pauseGame/.test(html),
  'virtual joystick':/id="mobileJoystick"/.test(html)&&/mobileUpdateJoystick/.test(html),
  'drag look area':/id="mobileLookPad"/.test(html)&&/mobileApplyLook/.test(html),
  'shoot hold input':/fire:\{down\(\)\{mouseFireHeld=true;fire\(\);\},up\(\)\{mouseFireHeld=false;\}\}/.test(html),
  'aim hold input':/aim:\{down\(\)\{setAim\(true\);\},up\(\)\{setAim\(false\);\}\}/.test(html),
  'jump and sprint hold':/jump:\{down\(\)\{keys\.Space=true;\},up\(\)\{keys\.Space=false;\}\}/.test(html)&&/sprint:\{down\(\)\{keys\.ShiftLeft=true;\},up\(\)\{keys\.ShiftLeft=false;\}\}/.test(html),
  'all 12 touch actions':(html.match(/data-touch-action=/g)||[]).length===12,
  'slide action queues real slide':/case 'slide':if\(hasMovementKeyDown\(\).*slideRequested=true/.test(html),
  'mobile perf preset':/QUALITY_PRESETS\.performance\.base=\.72/.test(html),
  'landscape guidance':/請將手機旋轉至橫向/.test(html),
  'no pointer lock on touch':/if\(!isTouchDevice\)canvas\.requestPointerLock/.test(html),
  'touch layout responsive':/@media \(pointer:coarse\)/.test(html)&&/@media \(orientation:portrait\)/.test(html)
};
for(const [name,ok] of Object.entries(checks)){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)process.exitCode=1;}
if(!process.exitCode)console.log('Mobile controls regression checks: ALL PASSED');
