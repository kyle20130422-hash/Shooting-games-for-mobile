'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
function assert(ok, message) {
  if (!ok) throw new Error(message);
  console.log(`${message}: PASS`);
}
function extractFunction(name) {
  const re = new RegExp(`function ${name}\\([^\\n]*\\n[\\s\\S]*?\\n}`);
  const match = html.match(re);
  assert(!!match, `function ${name} exists`);
  return match[0];
}
const names = [
  'getMapStepBoxSize', 'clampToRange', 'overlapsCollider',
  'colliderVerticalOverlap', 'circleAabbPushOut', 'resolveCircleAabbPenetration'
];
const source = names.map(extractFunction).join('\n') +
  '\n;({getMapStepBoxSize,overlapsCollider,colliderVerticalOverlap,resolveCircleAabbPenetration})';
const api = vm.runInNewContext(source, {});

// Stair colliders must align their long axis perpendicular to the step travel direction.
const xSteps = api.getMapStepBoxSize(1, 0, 1.05, 2.8);
const zSteps = api.getMapStepBoxSize(0, 1, 1.05, 2.8);
assert(Math.abs(xSteps.w - 1.075) < 1e-9 && Math.abs(xSteps.d - 2.8) < 1e-9,
  'X-axis stairs use run along X and full stair width along Z');
assert(Math.abs(zSteps.w - 2.8) < 1e-9 && Math.abs(zSteps.d - 1.075) < 1e-9,
  'Z-axis stairs use full stair width along X and run along Z');
assert(xSteps.w < 1.1, 'adjacent X-axis stair boxes no longer overlap by multi-metre widths');
const stairCallSites = (html.match(/addMapSteps\(/g) || []).length - 1;
assert(stairCallSites === 6, 'all six alternate-map stair call sites use the shared oriented helper (ten runtime stair groups)');
assert(/addBox\(px,h\/2,pz,boxSize\.w,h,boxSize\.d,material,true\)/.test(html), 'map stair colliders consume orientation-correct dimensions');

const box = { minX: 0, maxX: 1, minZ: 0, maxZ: 1, minY: 0, maxY: 2 };
// A square-expanded AABB falsely catches this diagonal corner; a circular footprint does not.
assert(!api.overlapsCollider(box, -0.305, -0.305, 0.42),
  'rounded player footprint clears a diagonal box corner');
assert(api.overlapsCollider(box, -0.25, -0.25, 0.42),
  'rounded player footprint still detects a real corner collision');
const pillar = { shape: 'circle', cx: 0, cz: 0, radius: 1, minX: -1, maxX: 1, minZ: -1, maxZ: 1, minY: 0, maxY: 3 };
assert(!api.overlapsCollider(pillar, -1.3, -1.3, 0.42),
  'cylindrical pillars do not use oversized square-corner collision');
assert(api.overlapsCollider(pillar, -1.2, 0, 0.42),
  'cylindrical pillars still block real radial contact');
const pillarPush = api.resolveCircleAabbPenetration(-0.8, 0, 0.42, [pillar], 8, 1, 1.72);
assert(pillarPush.corrected && !pillarPush.unresolved,
  'penetration recovery handles circular pillar colliders');
assert(!api.colliderVerticalOverlap(box, 2, 1.72),
  'standing exactly on a platform top is not treated as side penetration');
assert(api.colliderVerticalOverlap(box, 1.8, 1.72),
  'body intersecting a collider side is detected');

const corner = api.resolveCircleAabbPenetration(-0.15, -0.15, 0.42, [box], 8, 0.8, 1.72);
assert(corner.corrected && !corner.unresolved && !api.overlapsCollider(box, corner.x, corner.z, 0.42),
  'penetration recovery pushes a player out from a box corner');
const inside = api.resolveCircleAabbPenetration(0.5, 0.5, 0.42, [box], 8, 0.8, 1.72);
assert(inside.corrected && !inside.unresolved && !api.overlapsCollider(box, inside.x, inside.z, 0.42),
  'penetration recovery ejects a player embedded inside a rectangular collider');

// A pair of perpendicular rectangular colliders models an L-shaped / jagged corner.
const lShape = [
  { minX: 0, maxX: 4, minZ: 0, maxZ: 1, minY: 0, maxY: 2 },
  { minX: 0, maxX: 1, minZ: 0, maxZ: 4, minY: 0, maxY: 2 }
];
const lResult = api.resolveCircleAabbPenetration(0.15, 0.15, 0.42, lShape, 12, 0.75, 1.72);
assert(lResult.corrected && !lResult.unresolved && lShape.every(c => !api.overlapsCollider(c, lResult.x, lResult.z, 0.42)),
  'L-shaped collider corner can recover instead of trapping the player');

// Falling into a wall-side overlap must resolve horizontally while the body is inside its height.
const fallSide = api.resolveCircleAabbPenetration(0.12, 0.5, 0.42, [box], 8, 0.7, 1.72);
assert(fallSide.corrected && !fallSide.unresolved,
  'falling player intersecting a box side is displaced out safely');
console.log('ODYSSEY player collision tests: ALL PASS');
