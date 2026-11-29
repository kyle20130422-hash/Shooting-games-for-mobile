/*
 * ODYSSEY weapon factory
 * Original procedural weapon meshes for the ODYSSEY FPS project.
 * Visual language: rugged military hard-surface + alien energy technology.
 * No third-party game meshes, textures, names, or ripped assets are used.
 */
(function (global) {
  'use strict';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function makeDecalTexture(THREE, weapon) {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.scale(.5,.5);
    const seedText = String(weapon.id || 'ODYSSEY');
    let seed = 0;
    for (let i = 0; i < seedText.length; i++) seed = (seed * 31 + seedText.charCodeAt(i)) >>> 0;
    const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    ctx.fillStyle = '#202a30'; ctx.fillRect(0, 0, 512, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#53636a'); grad.addColorStop(.36, '#27373e'); grad.addColorStop(1, '#111a20');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 900; i++) {
      const v = random();
      ctx.fillStyle = v > .5 ? `rgba(220,240,235,${random() * .12})` : `rgba(0,0,0,${random() * .18})`;
      const x = random() * 512, y = random() * 256;
      ctx.fillRect(x, y, .5 + random() * 2.8, .5 + random() * 1.8);
    }
    ctx.fillStyle = '#0a1217'; ctx.fillRect(20, 17, 472, 222);
    ctx.strokeStyle = '#71848a'; ctx.lineWidth = 2; ctx.strokeRect(25, 22, 462, 212);
    ctx.fillStyle = '#111c22'; ctx.fillRect(33, 30, 446, 196);
    const tint = `#${(weapon.color || 0x73e2d4).toString(16).padStart(6, '0')}`;
    ctx.fillStyle = tint; ctx.fillRect(42, 40, 7, 176);
    ctx.fillStyle = '#d9e6e2'; ctx.font = 'bold 27px Arial, sans-serif';
    ctx.fillText('ODYSSEY', 66, 82);
    ctx.fillStyle = tint; ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText('DEFENSE SYSTEMS  /  ARMORY', 68, 111);
    ctx.fillStyle = '#9aaeb0'; ctx.font = 'bold 22px Consolas, monospace';
    ctx.fillText(seedText.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 17), 68, 161);
    ctx.fillStyle = '#e7d6a6'; ctx.font = '11px Consolas, monospace';
    ctx.fillText(`SERIES ${String((seed % 98) + 1).padStart(2, '0')}  //  FIELD ISSUE`, 68, 190);
    // Small serial bars and caution stripe.
    for (let i = 0; i < 29; i++) {
      const w = 1 + random() * 4;
      ctx.fillStyle = i % 4 === 0 ? tint : '#a7b4b3';
      ctx.fillRect(350 + i * 4, 183, w, 25);
    }
    ctx.save(); ctx.translate(425, 50); ctx.rotate(-.28);
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#1a2428' : '#d7b56e'; ctx.fillRect(i * 8, 0, 5, 25); }
    ctx.restore();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 2;
    return texture;
  }

  // Collapse non-animated weapon details into one draw call per material.
  // Reload part, bolt, muzzle flash and lights remain separate for animation.
  function mergeStaticWeaponMeshes(THREE, root, dynamicRoots) {
    if (!THREE.BufferGeometry || !THREE.Float32BufferAttribute) return { before: 0, after: 0 };
    root.updateMatrixWorld(true);
    const isDynamic = node => {
      for (let p=node; p && p!==root; p=p.parent) if (dynamicRoots.includes(p)) return true;
      return false;
    };
    const byMaterial = new Map(), originals=[];
    root.traverse(node => {
      if (!node.isMesh || !node.geometry || !node.material || Array.isArray(node.material) || isDynamic(node)) return;
      node.updateMatrixWorld(true);
      let geo=node.geometry.clone();
      geo.applyMatrix4(node.matrixWorld);
      if (geo.index) { const flat=geo.toNonIndexed(); geo.dispose(); geo=flat; }
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const pos=geo.attributes.position, normal=geo.attributes.normal, uv=geo.attributes.uv;
      if (!pos) { geo.dispose(); return; }
      let batch=byMaterial.get(node.material);
      if (!batch) { batch={material:node.material,positions:[],normals:[],uvs:[]}; byMaterial.set(node.material,batch); }
      batch.positions.push(...pos.array);
      if (normal) batch.normals.push(...normal.array); else batch.normals.push(...new Array(pos.count*3).fill(0));
      if (uv) batch.uvs.push(...uv.array); else batch.uvs.push(...new Array(pos.count*2).fill(0));
      geo.dispose(); originals.push(node);
    });
    for (const node of originals) { node.parent.remove(node); if(node.geometry)node.geometry.dispose(); }
    let after=0;
    for (const batch of byMaterial.values()) {
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(batch.positions,3));
      geometry.setAttribute('normal',new THREE.Float32BufferAttribute(batch.normals,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(batch.uvs,2));
      geometry.computeBoundingSphere();
      const mesh=new THREE.Mesh(geometry,batch.material);
      mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=true;
      mesh.userData.weaponStaticBatch=true;root.add(mesh);after++;
    }
    return {before:originals.length,after};
  }

  function build(THREE, weapon) {
    const root = new THREE.Group();
    root.name = `ODYSSEY_${weapon.id || 'weapon'}`;
    const type = weapon.model || 'rifle';
    const id = weapon.id || 'assault';
    const color = weapon.color || 0x75e5d6;
    const surface = makeDecalTexture(THREE, weapon);

    const body = new THREE.MeshPhysicalMaterial({
      color: 0xb6c2c0, map: surface, metalness: .82, roughness: .31,
      clearcoat: .38, clearcoatRoughness: .34
    });
    const shell = new THREE.MeshStandardMaterial({ color: 0x34434a, metalness: .88, roughness: .3 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0c151b, metalness: .75, roughness: .42 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x10181a, metalness: .18, roughness: .91 });
    const titanium = new THREE.MeshStandardMaterial({ color: 0x8e9d9d, metalness: .94, roughness: .23 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xc3a66c, metalness: .82, roughness: .28 });
    const glow = new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 2.1, metalness: .34, roughness: .19, clearcoat: .8 });
    const glowSoft = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.1, metalness: .23, roughness: .28, transparent: true, opacity: .82 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x9eefff, emissive: 0x184b65, emissiveIntensity: .5, metalness: .16, roughness: .08, transmission: .34, transparent: true, opacity: .82, clearcoat: 1 });
    // Dedicated scope lens: deliberately almost invisible so the world remains
    // readable through the optic when the player aims down sights.
    const scopeGlass = new THREE.MeshBasicMaterial({ color: 0x9eefff, transparent: true, opacity: .075, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const mats = [body, shell, dark, rubber, titanium, brass, glow, glowSoft, glass, scopeGlass];

    function box(parent, w, h, d, mat, x = 0, y = 0, z = 0, bevel = 0) {
      let geometry;
      if (bevel > 0 && THREE.Shape && THREE.ExtrudeGeometry && Math.min(w,h,d) > bevel * 2.8) {
        const b=Math.min(bevel,Math.min(w,h,d)*.2),halfW=w/2-b,halfH=h/2-b,r=b*.42;
        const shape=new THREE.Shape();
        shape.moveTo(-halfW+r,-halfH);shape.lineTo(halfW-r,-halfH);shape.quadraticCurveTo(halfW,-halfH,halfW,-halfH+r);
        shape.lineTo(halfW,halfH-r);shape.quadraticCurveTo(halfW,halfH,halfW-r,halfH);
        shape.lineTo(-halfW+r,halfH);shape.quadraticCurveTo(-halfW,halfH,-halfW,halfH-r);
        shape.lineTo(-halfW,-halfH+r);shape.quadraticCurveTo(-halfW,-halfH,-halfW+r,-halfH);
        geometry=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.02,d-2*b),steps:1,bevelEnabled:true,bevelThickness:b,bevelSize:b*.48,bevelSegments:2,curveSegments:3});
        geometry.translate(0,0,-d/2+b);
      } else geometry=new THREE.BoxGeometry(w,h,d);
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.position.set(x, y, z); mesh.castShadow = false; mesh.receiveShadow = false; parent.add(mesh);
      return mesh;
    }
    function bevelBox(parent,w,h,d,mat,x=0,y=0,z=0){return box(parent,w,h,d,mat,x,y,z,Math.min(.045,Math.min(w,h,d)*.14));}
    function cylinderZ(parent, radius, length, mat, x, y, z, radial = 16, radiusBack = radius) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radiusBack, length, radial, 1), mat);
      mesh.rotation.x = Math.PI / 2; mesh.position.set(x, y, z); mesh.castShadow = false; parent.add(mesh); return mesh;
    }
    function cylinderX(parent, radius, length, mat, x, y, z, radial = 12) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, radial), mat);
      mesh.rotation.z = Math.PI / 2; mesh.position.set(x, y, z); mesh.castShadow = false; parent.add(mesh); return mesh;
    }
    function sphere(parent, radius, mat, x, y, z, detail = 2) {
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, detail), mat);
      mesh.position.set(x, y, z); mesh.castShadow = false; parent.add(mesh); return mesh;
    }
    function torusZ(parent, radius, tube, mat, x, y, z, segments = 24) {
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, segments), mat);
      mesh.position.set(x, y, z); parent.add(mesh); return mesh;
    }
    function plate(parent, w, h, mat, x, y, z, side = -1) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(x, y, z); mesh.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2; parent.add(mesh); return mesh;
    }
    function rail(parent, length, x, y, z, width = .09, mat = titanium, teeth = 9) {
      box(parent, width, .055, length, dark, x, y, z);
      box(parent, width * .42, .025, length * .96, mat, x, y + .035, z);
      for (let i = 0; i < teeth; i++) box(parent, width * 1.12, .035, .035, mat, x, y + .055, z - length * .45 + i * length * .9 / Math.max(1, teeth - 1));
    }
    function vents(parent, count, x, y, z, step, mat = dark, width = .19) {
      for (let i = 0; i < count; i++) {
        box(parent, width, .018, .055, mat, x, y, z + i * step);
      }
    }
    function fasteners(parent, points, radius = .026, mat = titanium) {
      for (const p of points) sphere(parent, radius, mat, p[0], p[1], p[2], 1);
    }
    function muzzle(parent, z, r = .075, barrels = 1) {
      const spread = barrels > 1 ? .16 : 0;
      for (let i = 0; i < barrels; i++) {
        const x = (i - (barrels - 1) / 2) * spread;
        cylinderZ(parent, r * 1.28, .16, shell, x, .025, z, 18);
        cylinderZ(parent, r, .27, dark, x, .025, z - .18, 18);
        cylinderZ(parent, r * .66, .018, glow, x, .025, z - .322, 18);
        cylinderZ(parent, r * .4, .02, dark, x, .025, z - .338, 14);
      }
    }
    function grip(parent, x = 0, y = -.22, z = .2, scale = 1) {
      const g = box(parent, .18 * scale, .36 * scale, .22 * scale, rubber, x, y, z);
      g.rotation.x = -.2;
      box(parent, .195 * scale, .055, .24 * scale, shell, x, y + .13 * scale, z);
      box(parent, .13 * scale, .035, .19 * scale, dark, x, y - .08 * scale, z + .015);
      for (let i = 0; i < 4; i++) box(parent, .19 * scale, .018, .025, titanium, x, y - .12 * scale + i * .07 * scale, z + .112 * scale);
    }
    function magazine(parent, x = 0, y = -.22, z = .08, width = .18, height = .34, mat = shell, drum = false) {
      if (drum) {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(height * .53, height * .53, width, 18), mat);
        d.rotation.z = Math.PI / 2; d.position.set(x, y, z); d.castShadow = false; parent.add(d);
        cylinderX(parent, height * .23, width + .045, dark, x, y, z, 12);
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4; const r = height * .4;
          box(parent, .025, .045, .035, brass, x + Math.cos(a) * r, y + Math.sin(a) * r, z - width * .55);
        }
      } else {
        const m = box(parent, width, height, .24, mat, x, y, z); m.rotation.x = -.12;
        box(parent, width * .78, height * .62, .018, dark, x, y, z - .13);
        for (let i = 0; i < 3; i++) box(parent, width * .74, .022, .018, titanium, x, y - height * .28 + i * height * .2, z - .142);
      }
    }
    function optic(parent, x, y, z, size = 1, scope = false) {
      box(parent, .24 * size, .06, .33 * size, dark, x, y - .06 * size, z);
      box(parent, .08 * size, .13 * size, .08 * size, titanium, x, y + .015 * size, z);
      if (scope) {
        cylinderZ(parent, .105 * size, .48 * size, shell, x, y + .13 * size, z - .02, 18);
        cylinderZ(parent, .13 * size, .06, dark, x, y + .13 * size, z - .275 * size, 20);
        cylinderZ(parent, .09 * size, .018, scopeGlass, x, y + .13 * size, z - .311 * size, 20);
        torusZ(parent, .13 * size, .018, titanium, x, y + .13 * size, z - .31 * size, 20);
      } else {
        box(parent, .22 * size, .11 * size, .17 * size, shell, x, y + .08 * size, z);
        box(parent, .14 * size, .055 * size, .105 * size, glass, x, y + .09 * size, z - .012);
      }
    }
    function stock(parent, length = .48) {
      box(parent, .26, .2, length, shell, 0, -.025, .48 + length * .45);
      box(parent, .3, .08, .15, dark, 0, -.04, .48 + length * .92);
      box(parent, .25, .035, length * .58, titanium, 0, .105, .48 + length * .35);
      box(parent, .28, .24, .07, rubber, 0, -.04, .49 + length * .94);
    }
    function energyCell(parent, x, y, z, scale = 1) {
      const shellMesh = new THREE.Mesh(new THREE.CapsuleGeometry(.075 * scale, .25 * scale, 4, 8), shell);
      shellMesh.rotation.z = Math.PI / 2; shellMesh.position.set(x, y, z); shellMesh.castShadow = false; parent.add(shellMesh);
      const core = sphere(parent, .075 * scale, glow, x, y, z - .01, 2);
      torusZ(parent, .093 * scale, .016 * scale, glowSoft, x, y, z - .105 * scale, 14);
      return core;
    }
    function blade(parent, x, y, z, length, width, mat = glow) {
      const geo = new THREE.ConeGeometry(width, length, 6, 1);
      const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z - length * .46); m.castShadow = false; parent.add(m);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(width * .34, length * .9, 5, 1), new THREE.MeshBasicMaterial({ color: 0xe8ffff, transparent: true, opacity: .84 }));
      inner.rotation.x = -Math.PI / 2; inner.position.set(x, y, z - length * .47); parent.add(inner);
      return m;
    }
    function triggerGuard(parent, x, y, z) {
      const guard = new THREE.Mesh(new THREE.TorusGeometry(.105, .018, 7, 18, Math.PI), titanium);
      guard.rotation.z = Math.PI; guard.position.set(x, y, z); parent.add(guard);
    }
    function attachDecal() {
      const decalMat = new THREE.MeshBasicMaterial({ map: surface, transparent: false, side: THREE.DoubleSide, toneMapped: false });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(.38, .19), decalMat);
      panel.position.set(-.17, .085, -.03); panel.rotation.y = -Math.PI / 2; root.add(panel);
      return decalMat;
    }

    // The underlying family establishes the silhouette; ID-specific fittings
    // then make every catalog weapon immediately distinguishable in first person.
    let muzzleZ = -1.02;
    let reloadPart = new THREE.Group();
    let reloadBase = new THREE.Vector3(0, -.19, .12);
    let bolt = null;

    if (type === 'rifle' || type === 'smg') {
      const compact = type === 'smg';
      const L = compact ? .68 : .9;
      bevelBox(root, .34, .23, L, body, 0, 0, .02);
      bevelBox(root, .29, .07, L * .79, dark, 0, .14, -.02);
      box(root, .28, .11, .34, shell, 0, .16, .12);
      box(root, .23, .16, .32, rubber, 0, -.09, .45);
      stock(root, id === 'battle' ? .35 : compact ? .26 : .56);
      const barrelLen = id === 'dmr' ? 1.15 : compact ? .63 : .94;
      cylinderZ(root, compact ? .065 : .058, barrelLen, shell, 0, .015, -.55 - barrelLen * .38, 16);
      muzzleZ = -.55 - barrelLen * .86;
      muzzle(root, muzzleZ, .069, id === 'smg' ? 2 : 1);
      box(root, .26, .12, .52, shell, 0, -.035, -.43);
      for (let side of [-1, 1]) {
        box(root, .07, .23, .44, dark, side * .19, -.015, -.45);
        box(root, .035, .1, .32, titanium, side * .228, .045, -.46);
        vents(root, compact ? 5 : 7, side * .229, .015, -.58, .085, dark, .15);
        for (let i = 0; i < 4; i++) sphere(root, .022, brass, side * .184, .09, -.25 + i * .16, 1);
      }
      rail(root, compact ? .55 : .78, 0, .22, -.35, .13, titanium, compact ? 7 : 10);
      grip(root, .01, -.24, .23, compact ? .88 : 1);
      triggerGuard(root, 0, -.14, .03);
      if (id === 'smg') {
        magazine(root, 0, -.34, .02, .22, .42, shell, true);
        box(root, .15, .22, .28, dark, .26, -.01, -.3);
        box(root, .11, .08, .52, brass, 0, .01, -.52);
        optic(root, 0, .28, -.24, .78, false);
      } else {
        magazine(root, 0, -.3, .05, id === 'saw' ? .24 : .19, id === 'saw' ? .3 : .39, shell, id === 'saw');
        if (id === 'battle') { optic(root, 0, .29, -.28, .95, false); box(root, .22, .08, .32, titanium, 0, .24, -.21); }
        else if (id === 'dmr' || id === 'carbine') optic(root, 0, .29, -.3, .88, true);
        else optic(root, 0, .27, -.25, .78, false);
        if (id === 'assault') {
          box(root, .22, .08, .26, brass, 0, .19, .15); box(root, .15, .28, .16, dark, 0, -.2, -.45);
        }
        if (id === 'spiker') {
          for (let s of [-1, 1]) for (let i = 0; i < 3; i++) {
            const spike = new THREE.Mesh(new THREE.ConeGeometry(.055, .38, 5), brass);
            spike.rotation.x = -Math.PI / 2; spike.rotation.z = s * .2;
            spike.position.set(s * (.17 + i * .025), .12, -.45 + i * .22); root.add(spike);
          }
        }
        if (id === 'saw') {
          box(root, .38, .07, .7, dark, 0, .22, -.35);
          for (let i = 0; i < 11; i++) box(root, .035, .08, .065, titanium, -.19 + i * .038, .255, -.68 + (i % 2) * .08);
          box(root, .22, .26, .24, shell, 0, -.3, -.05);
        }
      }
      if (id === 'battle') {
        for (let i = 0; i < 3; i++) box(root, .1, .025, .04, brass, -.2 + i * .1, .18, -.15);
      }
      if (id === 'carbine') {
        for (let s of [-1, 1]) { blade(root, s * .18, .04, -.2, .55, .075, glowSoft); energyCell(root, s * .21, .14, .12, .75); }
      }
      if (id === 'pulseCarbine') {
        for (let s of [-1, 1]) { cylinderZ(root, .065, .46, glow, s * .13, .02, -.75, 12); torusZ(root, .09, .018, titanium, s * .13, .02, -1, 16); }
      }
    } else if (type === 'pistol') {
      bevelBox(root, .29, .2, .49, body, 0, .08, -.08);
      box(root, .25, .065, .44, shell, 0, .19, -.1);
      box(root, .19, .075, .32, dark, 0, .235, -.11);
      cylinderZ(root, .052, id === 'magnum' ? .54 : .42, titanium, 0, .07, -.48, 16);
      muzzleZ = id === 'magnum' ? -.78 : -.69; muzzle(root, muzzleZ, .06, 1);
      box(root, .17, .35, .2, rubber, 0, -.2, .13).rotation.x = -.18;
      box(root, .19, .045, .21, shell, 0, -.06, .16);
      magazine(root, 0, -.28, .12, .16, .32, shell, false);
      grip(root, 0, -.25, .16, .75);
      triggerGuard(root, 0, -.105, -.05);
      optic(root, 0, .27, -.18, id === 'magnum' ? .8 : .65, false);
      for (let s of [-1, 1]) {
        box(root, .025, .08, .27, titanium, s * .15, .12, -.18);
        vents(root, id === 'magnum' ? 4 : 2, s * .16, .11, -.3, .095, dark, .1);
      }
      if (id === 'magnum') {
        cylinderZ(root, .086, .12, brass, 0, .05, -.69, 18);
        box(root, .31, .09, .13, dark, 0, .25, -.03);
      }
      if (id === 'sidekick') { box(root, .19, .07, .18, glow, 0, .2, -.25); box(root, .1, .08, .22, titanium, 0, .14, -.44); }
      if (id === 'boltshot') { energyCell(root, .13, .18, -.06, .72); torusZ(root, .1, .025, glow, 0, .05, -.75, 20); }
      if (id === 'plasmaPistol') { sphere(root, .095, glow, 0, .12, -.16, 2); for (let s of [-1, 1]) box(root, .05, .2, .25, glowSoft, s * .17, .03, -.06); }
    } else if (type === 'sniper') {
      const railgun = id === 'railgun';
      bevelBox(root, .36, .24, 1.0, body, 0, .01, .15);
      box(root, .42, .11, .56, shell, 0, .13, -.1);
      box(root, .27, .18, .6, dark, 0, -.04, .45);
      stock(root, railgun ? .72 : .9);
      const barrelLength = id === 'sniper' || id === 'beamRifle' ? 1.82 : 1.42;
      cylinderZ(root, railgun ? .102 : .071, barrelLength, railgun ? titanium : shell, 0, .045, -.72 - barrelLength * .38, 20);
      muzzleZ = -.72 - barrelLength * .86; muzzle(root, muzzleZ, .088, 1);
      optic(root, 0, .31, -.14, railgun ? 1.3 : 1.15, true);
      box(root, .28, .08, .42, dark, 0, .21, .15);
      // Bipod, cheek rest and bolt handle.
      for (let s of [-1, 1]) {
        const leg = box(root, .045, .34, .045, titanium, s * .16, -.25, -.62); leg.rotation.x = -.16;
        sphere(root, .052, dark, s * .16, -.42, -.66, 1);
        box(root, .06, .26, .28, rubber, s * .18, .13, .38);
      }
      cylinderX(root, .055, .23, brass, -.22, .03, .25, 10);
      sphere(root, .055, dark, -.34, .03, .25, 1);
      for (let i = 0; i < 7; i++) box(root, .37, .025, .027, titanium, 0, .16, -.95 + i * .14);
      if (railgun) {
        for (let i = 0; i < 5; i++) { torusZ(root, .15, .03, glow, 0, .04, -.4 - i * .2, 20); }
        energyCell(root, .2, -.03, .28, 1.35);
        box(root, .52, .08, .62, dark, 0, .25, -.38);
      }
      if (id === 'beamRifle') { for (let s of [-1, 1]) blade(root, s * .18, -.01, -.25, .66, .055, glowSoft); }
      if (id === 'dmr') { box(root, .14, .16, .19, brass, 0, -.2, -.22); }
    } else if (type === 'shotgun') {
      bevelBox(root, .4, .27, .84, body, 0, 0, .13);
      box(root, .37, .12, .45, shell, 0, .12, -.24);
      stock(root, id === 'flak' ? .3 : .55);
      const barrels = id === 'shotgun' || id === 'scattershot' ? 2 : 1;
      for (let s = 0; s < barrels; s++) {
        const x = barrels === 1 ? 0 : (s - .5) * .17;
        cylinderZ(root, .078, 1.18, shell, x, .035, -.69, 18);
        muzzleZ = Math.min(muzzleZ, -.69 - .69);
        box(root, .12, .13, .33, dark, x, -.07, -.62);
      }
      muzzle(root, muzzleZ, .083, barrels);
      box(root, .3, .1, .54, rubber, 0, -.1, -.38);
      for (let s of [-1, 1]) for (let i = 0; i < 4; i++) cylinderZ(root, .036, .22, brass, s * .2, .08, .2 + i * .13, 10);
      magazine(root, 0, -.28, .12, .24, id === 'bulldog' ? .26 : .34, shell, id === 'bulldog');
      grip(root, 0, -.24, .32, .9); triggerGuard(root, 0, -.11, .04);
      optic(root, 0, .26, -.22, .72, false);
      if (id === 'flak') { for (let s of [-1, 1]) blade(root, s * .23, .04, -.37, .52, .08, brass); }
      if (id === 'scattershot') { for (let i = 0; i < 4; i++) torusZ(root, .12 + i * .035, .014, glow, 0, .04, -.45 - i * .17, 16); }
    } else if (type === 'rocket' || type === 'launcher') {
      const tubes = id === 'rocket' ? 2 : id === 'hydra' ? 4 : id === 'grenadeLauncher' ? 1 : id === 'fuelRod' ? 1 : id === 'incinerator' ? 2 : id === 'plasmaCaster' ? 1 : 3;
      const r = id === 'rocket' ? .15 : id === 'fuelRod' ? .18 : .105;
      const length = id === 'rocket' ? 1.6 : id === 'fuelRod' ? 1.42 : 1.12;
      for (let i = 0; i < tubes; i++) {
        const cols = tubes === 4 ? 2 : tubes === 2 ? 2 : tubes;
        const rows = tubes === 4 ? 2 : 1;
        const x = tubes === 1 ? 0 : (i % cols - (cols - 1) / 2) * .27;
        const y = rows === 2 ? .04 + (Math.floor(i / 2) - .5) * .25 : .04;
        cylinderZ(root, r * 1.23, length, body, x, y, -.4, 20);
        cylinderZ(root, r * 1.4, .14, titanium, x, y, -.4 - length * .5, 20);
        cylinderZ(root, r * .84, .025, dark, x, y, -.4 - length * .5 - .08, 18);
        torusZ(root, r * 1.17, .025, glow, x, y, -.4 - length * .25, 18);
        torusZ(root, r * 1.17, .02, brass, x, y, -.4 + length * .26, 18);
      }
      muzzleZ = -.4 - length * .5 - .1;
      bevelBox(root, .48, .34, .62, shell, 0, -.17, .24);
      box(root, .23, .08, .6, dark, 0, .22, -.18);
      grip(root, 0, -.36, .38, 1.1); triggerGuard(root, 0, -.2, .12);
      stock(root, .36);
      optic(root, 0, .3, -.22, .86, false);
      for (let s of [-1, 1]) { box(root, .075, .28, .68, dark, s * .26, .02, -.2); vents(root, 5, s * .302, .02, -.51, .12, titanium, .19); }
      if (id === 'fuelRod') { for (let i = 0; i < 5; i++) { const fin = box(root, .36, .035, .19, glowSoft, 0, .12 + i * .055, -.52 + i * .18); fin.rotation.z = (i - 2) * .035; } energyCell(root, .22, .02, .28, 1.5); }
      if (id === 'incinerator' || id === 'plasmaCaster') {
        sphere(root, .2, glow, 0, .08, -.08, 2); torusZ(root, .27, .035, glowSoft, 0, .08, -.08, 28); torusZ(root, .34, .018, titanium, 0, .08, -.08, 28);
        for (let s of [-1, 1]) blade(root, s * .3, .06, -.3, .58, .08, glowSoft);
      }
      if (id === 'bruteShot') { for (let s of [-1, 1]) blade(root, s * .24, .08, -.45, .7, .095, brass); }
      if (id === 'flamethrower') {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(.2, .24, .75, 16), shell); tank.rotation.z = Math.PI / 2; tank.position.set(.27, -.1, .33); root.add(tank);
        for (let s of [-1, 1]) torusZ(root, .13, .025, brass, .27, -.1, .33 + s * .29, 18);
        box(root, .25, .18, .42, dark, .24, -.2, -.13);
      }
    } else if (type === 'plasma') {
      // Sculpted alien receiver, paired capacitor pods and visible plasma chamber.
      const organic = new THREE.MeshPhysicalMaterial({ color: 0x304c68, metalness: .63, roughness: .2, clearcoat: 1, emissive: new THREE.Color(color).multiplyScalar(.08) });
      mats.push(organic);
      box(root, .36, .28, .82, organic, 0, 0, .02);
      const crown = new THREE.Mesh(new THREE.CapsuleGeometry(.16, .42, 5, 8), organic); crown.rotation.x = Math.PI / 2; crown.position.set(0, .13, -.08); root.add(crown);
      for (let s of [-1, 1]) {
        const pod = new THREE.Mesh(new THREE.CapsuleGeometry(.11, .47, 4, 8), shell); pod.rotation.x = Math.PI / 2; pod.rotation.z = s * .12; pod.position.set(s * .2, .015, -.31); root.add(pod);
        energyCell(root, s * .2, .08, -.27, .94);
        blade(root, s * .24, .03, .15, .48, .07, glowSoft);
        vents(root, 5, s * .21, -.08, -.52, .1, dark, .12);
      }
      sphere(root, id === 'plasmaPistol' ? .13 : .18, glow, 0, .16, -.47, 2);
      torusZ(root, .23, .035, titanium, 0, .16, -.47, 24);
      box(root, .21, .28, .23, rubber, 0, -.23, .2).rotation.x = -.18;
      box(root, .44, .07, .25, shell, 0, -.12, .3);
      muzzleZ = id === 'plasmaPistol' || id === 'boltshot' ? -.88 : -1.06;
      muzzle(root, muzzleZ, .095, id === 'storm' ? 2 : 1);
      if (id === 'suppressor') { for (let s of [-1, 1]) cylinderZ(root, .08, .58, glow, s * .16, .02, -.85, 14); }
      if (id === 'storm') { for (let i = 0; i < 4; i++) box(root, .52, .035, .055, titanium, 0, .22, -.55 + i * .18); }
    } else if (type === 'needler') {
      const shellAlien = new THREE.MeshPhysicalMaterial({ color: 0x4a3656, metalness: .55, roughness: .18, clearcoat: 1, emissive: new THREE.Color(color).multiplyScalar(.13) }); mats.push(shellAlien);
      bevelBox(root, .38, .29, .86, shellAlien, 0, 0, .02);
      const spine = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .48, 4, 8), shellAlien); spine.rotation.x = Math.PI / 2; spine.position.set(0, .18, -.25); root.add(spine);
      for (let s of [-1, 1]) {
        for (let i = 0; i < 4; i++) blade(root, s * (.17 + (i % 2) * .035), .18 + (i % 2) * .08, -.32 + i * .18, .48 + (i % 2) * .09, .062, glow);
        energyCell(root, s * .18, -.015, .2, .82);
      }
      box(root, .22, .22, .26, rubber, 0, -.2, .27);
      muzzleZ = -1.04; muzzle(root, muzzleZ, .09, 1);
      if (id === 'needleRifle') optic(root, 0, .34, -.15, .72, true);
      for (let i = 0; i < 3; i++) torusZ(root, .2 + i * .045, .018, glowSoft, 0, .1, -.28 - i * .22, 20);
    } else if (type === 'beam') {
      bevelBox(root, .36, .27, .9, body, 0, 0, .04);
      box(root, .28, .1, .54, shell, 0, .16, -.18);
      stock(root, .26);
      for (let i = 0; i < 7; i++) {
        const z = -.28 - i * .19;
        torusZ(root, .14 - i * .006, .035, i % 2 ? titanium : glow, 0, .04, z, 20);
        box(root, .045, .16, .16, dark, .16, .04, z);
        box(root, .045, .16, .16, dark, -.16, .04, z);
      }
      cylinderZ(root, .1, 1.06, glow, 0, .04, -.82, 18);
      sphere(root, .16, glow, 0, .04, -1.38, 2);
      torusZ(root, .19, .035, titanium, 0, .04, -1.38, 24);
      muzzleZ = -1.55; muzzle(root, muzzleZ, .105, 1);
      energyCell(root, .22, .14, .25, 1.3);
      if (id === 'laser') { for (let s of [-1, 1]) { blade(root, s * .22, .08, -.4, .7, .06, glowSoft); } }
    } else if (type === 'sword') {
      grip(root, 0, -.18, .24, 1.05);
      box(root, .47, .075, .11, titanium, 0, .02, .02);
      for (let s of [-1, 1]) {
        blade(root, s * .105, .06, -.13, 1.88, .12, glow);
        blade(root, s * .105, .06, -.14, 1.72, .052, new THREE.MeshBasicMaterial({ color: 0xf0ffff }));
        torusZ(root, .1, .024, glowSoft, s * .105, .05, -.2, 16);
      }
      sphere(root, .12, glow, 0, .04, -.05, 2);
      muzzleZ = -1.45;
    } else if (type === 'hammer') {
      const handle = cylinderZ(root, .058, 1.05, dark, 0, -.03, .23, 12); handle.rotation.x = Math.PI / 2;
      for (let i = 0; i < 5; i++) box(root, .15, .035, .07, rubber, 0, -.02 - i * .13, .56);
      bevelBox(root, .9, .48, .48, shell, 0, .18, -.58);
      box(root, .98, .12, .52, dark, 0, .46, -.58);
      box(root, .92, .09, .56, titanium, 0, -.1, -.58);
      for (let s of [-1, 1]) {
        box(root, .16, .62, .56, body, s * .39, .19, -.58);
        sphere(root, .18, glow, s * .48, .18, -.58, 2);
        torusZ(root, .2, .04, glowSoft, s * .48, .18, -.58, 20);
      }
      const core = new THREE.Mesh(new THREE.DodecahedronGeometry(.21, 1), glow); core.position.set(0, .19, -.84); root.add(core);
      for (let i = 0; i < 4; i++) box(root, .06, .05, .42, brass, -.33 + i * .22, .18, -.58);
      muzzleZ = -.88;
    } else {
      // Safe fallback: a compact modular carbine.
      box(root, .32, .24, .82, body, 0, 0, 0); cylinderZ(root, .06, .8, shell, 0, .03, -.7, 16);
      muzzleZ = -1.18; muzzle(root, muzzleZ, .07, 1); grip(root);
    }

    // Shared hard-surface language: receiver plates, hardware, warning labels,
    // ventilation, serial markings and luminous status details.
    box(root, .37, .035, .46, dark, 0, .19, .05);
    box(root, .3, .018, .3, titanium, 0, .215, .06);
    for (let s of [-1, 1]) {
      box(root, .026, .13, .48, titanium, s * .19, .025, -.03);
      fasteners(root, [[s * .16, .13, -.18], [s * .16, -.08, .2], [s * .16, .13, .23]], .022, brass);
    }
    // Raised ID plaque, serial slats and a glowing status cell make each design read as a manufactured weapon.
    box(root, .2, .04, .16, dark, -.06, .25, .15);
    box(root, .12, .025, .09, glow, -.06, .274, .15);
    for (let i = 0; i < 4; i++) box(root, .018, .06, .1, titanium, .09 + i * .035, .18, .13);
    const decalMaterial = new THREE.MeshBasicMaterial({ map: surface, side: THREE.DoubleSide, toneMapped: false });
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(.36, .18), decalMaterial);
    decal.position.set(-.205, .035, .02); decal.rotation.y = -Math.PI / 2; root.add(decal);

    // Family-specific removable ammunition/energy component for the reload motion.
    if (type === 'pistol') {
      reloadBase.set(0, -.29, .14); box(reloadPart, .13, .28, .17, shell, 0, 0, 0); box(reloadPart, .1, .035, .13, brass, 0, -.13, -.01);
    } else if (type === 'sniper' || type === 'shotgun') {
      reloadBase.set(0, -.19, .24); box(reloadPart, .22, .24, .26, shell, 0, 0, 0); box(reloadPart, .16, .045, .19, brass, 0, -.12, -.02);
      if (type === 'shotgun') for (let i = 0; i < 4; i++) cylinderZ(reloadPart, .035, .14, brass, -.12 + i * .08, .1, .04, 8);
    } else if (type === 'rocket' || type === 'launcher') {
      reloadBase.set(0, .015, -.35); cylinderZ(reloadPart, .12, .67, brass, 0, 0, 0, 16); cylinderZ(reloadPart, .095, .16, glow, 0, 0, -.39, 12);
    } else if (type === 'sword' || type === 'hammer') {
      reloadBase.set(0, -.08, .24); cylinderZ(reloadPart, .08, .34, glow, 0, 0, 0, 12);
    } else {
      reloadBase.set(-.015, -.22, -.08); box(reloadPart, .2, .31, .24, shell, 0, 0, 0); box(reloadPart, .15, .035, .17, rubber, 0, -.14, 0);
      for (let i = 0; i < 4; i++) box(reloadPart, .16, .018, .025, titanium, 0, -.08 + i * .05, -.13);
    }
    reloadPart.position.copy(reloadBase); root.add(reloadPart);

    bolt = box(root, .14, .045, .19, titanium, 0, .17, -.17);
    const boltBase = bolt.position.clone();

    // Layered muzzle effect: a hot central emitter, containment rings and short prongs.
    const muzzleFx = new THREE.Group(); muzzleFx.name = 'weaponMuzzleFx'; muzzleFx.position.set(0, .025, muzzleZ - .13); muzzleFx.visible = false;
    const flashCore = new THREE.Mesh(new THREE.SphereGeometry(.105, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff1c6, transparent: true, opacity: .96, depthWrite: false }));
    flashCore.scale.set(1, .85, 1.65); muzzleFx.add(flashCore);
    const flashOuter = new THREE.Mesh(new THREE.ConeGeometry(.16, .54, 9), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .78, depthWrite: false }));
    flashOuter.rotation.x = -Math.PI / 2; flashOuter.position.z = -.23; muzzleFx.add(flashOuter);
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.13 + i * .075, .017, 6, 18), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .88, depthWrite: false }));
      ring.position.z = -.06 - i * .1; muzzleFx.add(ring);
    }
    for (let i = 0; i < 4; i++) {
      const spark = new THREE.Mesh(new THREE.ConeGeometry(.027, .18 + (i % 2) * .1, 5), new THREE.MeshBasicMaterial({ color: i % 2 ? color : 0xffffff, transparent: true, opacity: .85, depthWrite: false }));
      spark.rotation.x = -Math.PI / 2; spark.position.set(Math.cos(i * Math.PI / 2) * .11, Math.sin(i * Math.PI / 2) * .11, -.22); muzzleFx.add(spark);
    }
    root.add(muzzleFx);

    const muzzleLamp = null;
    const batchStats = mergeStaticWeaponMeshes(THREE, root, [reloadPart, bolt, muzzleFx]);
    root.userData.batchStats = batchStats;
    root.userData.animParts = { reloadPart, reloadBase: reloadBase.clone(), bolt, boltBase };
    root.userData.muzzleZ = muzzleZ;
    root.userData.muzzleFx = muzzleFx;
    root.userData.muzzleLamp = muzzleLamp;
    root.userData.weaponModel = type;
    root.userData.weaponId = id;
    root.userData.materials = mats;
    root.userData.texture = surface;
    return root;
  }

  function dispose(root) {
    if (!root) return;
    const geometries = new Set(), materials = new Set(), textures = new Set();
    root.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      if (node.material) {
        const list = Array.isArray(node.material) ? node.material : [node.material];
        for (const material of list) {
          materials.add(material);
          for (const key of ['map', 'alphaMap', 'aoMap', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (material[key] && material[key].isTexture) textures.add(material[key]);
        }
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    for (const texture of textures) texture.dispose();
  }

  global.ODYSSEYWeaponFactory = Object.freeze({ build, dispose, version: '2.1.1-optics' });
})(window);
