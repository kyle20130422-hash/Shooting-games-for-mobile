'use strict';
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
function assert(ok, message) { if (!ok) throw new Error(message); console.log(message + ': PASS'); }
assert(/odyssey\.loadout\.v1/.test(html) && /odyssey\.lastWeapon\.v1/.test(html), 'Loadout and last-used weapon have separate persistent keys');
assert(/function safeStorageGet\(key\)\{try\{return window\.localStorage\.getItem\(key\);\}catch/.test(html), 'Storage reads are protected when local storage is unavailable');
assert(/function loadRememberedLoadout\(\)[\s\S]*?parsed\.length!==2[\s\S]*?WEAPON_CATALOG\.some/.test(html), 'Saved loadout validates exactly two existing distinct weapon IDs');
assert(/saveRememberedLoadout\(\);\s*renderLoadout\(\);/.test(html), 'Changes in the armory are persisted');
assert(/weaponIndex=rememberedWeaponIndex\(WEAPONS\)/.test(html), 'Deployment restores the last-used weapon when still equipped');
assert(/function equip\(index,remember=true\)[\s\S]*?ODYSSEY_STORAGE_KEYS\.lastWeapon/.test(html), 'Weapon changes persist the active weapon ID');
assert(/equip\(0,false\);\s*renderLoadout\(\);/.test(html), 'Boot-time default equip does not overwrite remembered weapon');
assert(/let weaponReloadStates=\[null,null\]/.test(html), 'Reload state is tracked independently per weapon slot');
assert(/weaponReloadStates\[weaponIndex\]=\{remaining:w\.reload,duration:w\.reload\}/.test(html), 'Reload begins in the active weapon slot');
assert(/function changeWeapon\(i\)\{if\(WEAPONS\.length!==2\)return;equip\(\(i\+2\)%2\);\}/.test(html), 'Switching weapons no longer cancels reload');
assert(/for\(let i=0;i<weaponReloadStates\.length;i\+\+\)[\s\S]*?finishReload\(i\)/.test(html), 'Both weapon reload timers continue while switching');
assert(/function finishReload\(index=weaponIndex\)[\s\S]*?ammo\[index\][\s\S]*?weaponReloadStates\[index\]=null/.test(html), 'Reload completion updates the correct weapon magazine');
assert(/weaponReloadStates=WEAPONS\.map\(\(\)=>null\)/.test(html), 'New loadouts and match resets clear stale reload timers');
console.log('Weapon memory and reload regression checks: ALL PASS');
