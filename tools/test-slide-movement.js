'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
function assert(ok, message) {
  if (!ok) throw new Error(message);
  console.log(`${message}: PASS`);
}

const helperMatch = html.match(/function getMovementAction\([^\n]*\n[\s\S]*?\n}/);
assert(!!helperMatch, 'movement action helper exists');
const getMovementAction = vm.runInNewContext(`${helperMatch[0]};getMovementAction`);
assert(getMovementAction(true, true, false, true, 0) === 'slide', 'Shift + C while moving requests a slide');
assert(getMovementAction(true, true, true, false, 0) === 'slide', 'Shift + Ctrl while moving requests a slide');
assert(getMovementAction(true, false, false, true, 0) === 'move', 'slide cannot start without movement input');
assert(getMovementAction(false, true, false, true, 0) === 'move', 'C without sprint remains available for dash');
assert(getMovementAction(false, true, true, false, 0) === 'crouch', 'Ctrl without sprint remains crouch');
assert(getMovementAction(true, true, true, false, .5) === 'sliding', 'active slide cannot retrigger while its timer is running');

assert(/const slideTriggerKey=\['KeyC','ControlLeft','ControlRight','ShiftLeft','ShiftRight','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'\]\.includes\(e\.code\)/.test(html), 'slide input is edge-triggered from key transitions');
assert(/const queuedSlide=slideRequested;slideRequested=false;\s*if\(queuedSlide&&!player\.slideTime\)beginSlide\(wish\)/.test(html), 'queued slide request is consumed once, preventing hold-to-repeat');
assert(/if\(e\.code==='KeyC'\)return/.test(html), 'C key does not also fire dash when used to slide');
assert(/function beginSlide\(direction\)[\s\S]*?player\.slideTime=\.92;player\.slideCooldown=\.78;player\.slideVelocity[\s\S]*?15\.8/.test(html), 'slide uses visible duration and stronger sprint momentum');
assert(/player\.eye=Math\.min\(player\.eye,1\.06\)/.test(html), 'player collision/camera height drops immediately on slide start');
assert(/player\.slideVelocity\.multiplyScalar\(Math\.exp\(-1\.42\*dt\)\)/.test(html), 'slide momentum decays gradually');
assert(/if\(player\.slideTime>0\)[\s\S]*?player\.dashVelocity\.addScaledVector\(slideDir,Math\.min\(5\.2,2\.8\+carrySpeed\*\.14\)\)[\s\S]*?soundSlideJump\(\)/.test(html), 'slide jump carries momentum into the jump');
assert(/function soundSlideJump\(/.test(html), 'slide jump has its own synthesized sound');
assert(/Shift \+ C/.test(html), 'in-game help documents the primary slide input');

// Verify expected ground-slide travel using the same exponential drag profile used in movePlayer.
const speed = 15.8, drag = 1.42, duration = .92;
const travel = speed / drag * (1 - Math.exp(-drag * duration));
assert(travel > 7.5 && travel < 9.0, `slide travel remains readable (${travel.toFixed(2)}m)`);
console.log('ODYSSEY slide movement tests: ALL PASS');
