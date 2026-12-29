// =========================================================================
// 360° Open Field Martial Arts Stage (Sifu Third-Person Mode)
// Sunlit Meadow Clearing | Autumn Maples & Bamboo | Torii Gates | Pickups
// =========================================================================
import * as THREE from 'three';
import { SIFU_ARENA_RADIUS, SIFU_WEAPONS } from '../config/sifuConfig.js';

function seededRand(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function makeCanvasTexture(w, h, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const cvs = document.createElement('canvas');
  cvs.width = w;
  cvs.height = h;
  const ctx = cvs.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export const OPEN_FIELD_THEME = {
  sky: 0x9ecdf2,
  skyTop: 0x4c90d6,
  skyHorizon: 0xf7dfc0,
  fog: 0xe6d7c3,
  hemiSky: 0xfff0d4,
  hemiGround: 0x5d7a47,
  dirLight: 0xfff2d2,
  lampA: 0xffd18a,
  lampB: 0xcfe8ff
};

export function createOpenFieldStage(scene) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const box1 = new THREE.BoxGeometry(1, 1, 1);
  const cyl1 = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);

  // -----------------------------------------------------------------------
  // 1. 360° Golden-Hour Sky Dome + Sun
  // -----------------------------------------------------------------------
  const skyTex = makeCanvasTexture(16, 128, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#3a78c2');
    grad.addColorStop(0.36, '#7cb7e8');
    grad.addColorStop(0.54, '#f7d8b5');
    grad.addColorStop(0.62, '#d4b898');
    grad.addColorStop(1.0, '#6a7c58');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(108, 20, 14),
    new THREE.MeshBasicMaterial({
      color: skyTex ? 0xffffff : 0x8bc2eb,
      map: skyTex || null,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false
    })
  );
  skyDome.renderOrder = -10;
  root.add(skyDome);

  const sunGroup = new THREE.Group();
  const sunCore = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 18),
    new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false, depthWrite: false })
  );
  const sunHalo = new THREE.Mesh(
    new THREE.CircleGeometry(9.0, 18),
    new THREE.MeshBasicMaterial({
      color: 0xffd68a,
      transparent: true,
      opacity: 0.36,
      fog: false,
      depthWrite: false
    })
  );
  sunHalo.position.z = -0.15;
  sunGroup.add(sunHalo);
  sunGroup.add(sunCore);
  sunGroup.position.set(42, 34, -74);
  sunGroup.lookAt(0, 2, 0);
  root.add(sunGroup);

  // -----------------------------------------------------------------------
  // 2. Open Field Meadow Ground & Central Martial Arts Clearing
  // -----------------------------------------------------------------------
  const grassTex = makeCanvasTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#5c8a47';
    ctx.fillRect(0, 0, w, h);
    const tones = ['#527d3f', '#66964e', '#4c7539', '#73a355'];
    for (let i = 0; i < 380; i++) {
      ctx.fillStyle = tones[i % tones.length];
      const px = Math.floor(seededRand(i * 3.1) * w);
      const py = Math.floor(seededRand(i * 5.7 + 11) * h);
      ctx.fillRect(px, py, 2, 2);
    }
    // Tiny sunlit clover & golden petals
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#e3a857' : '#d65a47';
      const px = Math.floor(seededRand(i * 13.7 + 91) * w);
      const py = Math.floor(seededRand(i * 17.3 + 41) * h);
      ctx.fillRect(px, py, 1, 1);
    }
  }, 24, 24);

  const meadowGround = new THREE.Mesh(
    new THREE.CircleGeometry(102, 40),
    new THREE.MeshLambertMaterial({
      color: grassTex ? 0xffffff : 0x5c8a47,
      map: grassTex || null
    })
  );
  meadowGround.rotation.x = -Math.PI / 2;
  meadowGround.receiveShadow = true;
  root.add(meadowGround);

  // Central worn martial arts earth clearing
  const dirtTex = makeCanvasTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#b49269';
    ctx.fillRect(0, 0, w, h);
    const tones = ['#a4825b', '#c2a077', '#997954', '#c9ac82'];
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = tones[i % tones.length];
      const px = Math.floor(seededRand(i * 7.1 + 3) * w);
      const py = Math.floor(seededRand(i * 11.3 + 19) * h);
      ctx.fillRect(px, py, 2, 2);
    }
  }, 6, 6);

  const clearingMesh = new THREE.Mesh(
    new THREE.CircleGeometry(13.5, 32),
    new THREE.MeshLambertMaterial({
      color: dirtTex ? 0xffffff : 0xb49269,
      map: dirtTex || null,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    })
  );
  clearingMesh.rotation.x = -Math.PI / 2;
  clearingMesh.position.y = 0.012;
  clearingMesh.receiveShadow = true;
  root.add(clearingMesh);

  // Inner weathered stone dojo ring (visual center landmark)
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x8c8a84 });
  const darkStoneMat = new THREE.MeshLambertMaterial({ color: 0x676661 });
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(13.2, 14.0, 40),
    new THREE.MeshLambertMaterial({
      color: 0x99958c,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.018;
  outerRing.receiveShadow = true;
  root.add(outerRing);

  // Subtle natural boundary stone markers at SIFU_ARENA_RADIUS
  const boundaryCount = 32;
  for (let i = 0; i < boundaryCount; i++) {
    const a = (i / boundaryCount) * Math.PI * 2;
    const r = SIFU_ARENA_RADIUS + 0.7;
    const post = new THREE.Mesh(box1, i % 2 === 0 ? stoneMat : darkStoneMat);
    const h = i % 4 === 0 ? 0.95 : 0.42;
    post.scale.set(0.38, h, 0.38);
    post.position.set(Math.sin(a) * r, h * 0.5, Math.cos(a) * r);
    post.rotation.y = a;
    post.castShadow = true;
    post.receiveShadow = true;
    root.add(post);
  }

  // Flagstone cross-paths radiating from center
  const flagstoneGeo = new THREE.BoxGeometry(1.15, 0.04, 0.9);
  for (let d = 0; d < 4; d++) {
    const ang = d * (Math.PI / 2);
    for (let s = 2; s <= 24; s += 2.2) {
      const st = new THREE.Mesh(flagstoneGeo, s % 4 < 2 ? stoneMat : darkStoneMat);
      st.position.set(
        Math.sin(ang) * s + (seededRand(d * 50 + s) - 0.5) * 0.2,
        0.02,
        Math.cos(ang) * s + (seededRand(d * 70 + s) - 0.5) * 0.2
      );
      st.rotation.y = ang + (seededRand(d * 30 + s) - 0.5) * 0.14;
      st.receiveShadow = true;
      root.add(st);
    }
  }

  // -----------------------------------------------------------------------
  // 3. Cardinal Torii / Dojo Archways & Stone Lanterns (Outside fighting zone)
  // -----------------------------------------------------------------------
  const crimsonWoodMat = new THREE.MeshLambertMaterial({ color: 0xa82e24 });
  const darkWoodMat = new THREE.MeshLambertMaterial({ color: 0x3b2a22 });
  const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });

  function buildToriiGate(angle, dist) {
    const g = new THREE.Group();
    const pillarGeo = new THREE.CylinderGeometry(0.24, 0.28, 5.4, 8);
    const pL = new THREE.Mesh(pillarGeo, crimsonWoodMat);
    pL.position.set(-2.2, 2.7, 0);
    pL.castShadow = true;
    g.add(pL);
    const pR = new THREE.Mesh(pillarGeo, crimsonWoodMat);
    pR.position.set(2.2, 2.7, 0);
    pR.castShadow = true;
    g.add(pR);

    const beamLower = new THREE.Mesh(box1, crimsonWoodMat);
    beamLower.scale.set(5.8, 0.34, 0.36);
    beamLower.position.set(0, 4.4, 0);
    beamLower.castShadow = true;
    g.add(beamLower);

    const beamTop = new THREE.Mesh(box1, darkWoodMat);
    beamTop.scale.set(6.8, 0.44, 0.56);
    beamTop.position.set(0, 5.45, 0);
    beamTop.castShadow = true;
    g.add(beamTop);

    const plaque = new THREE.Mesh(box1, darkWoodMat);
    plaque.scale.set(0.85, 0.95, 0.18);
    plaque.position.set(0, 4.92, 0);
    g.add(plaque);

    g.position.set(Math.sin(angle) * dist, 0, Math.cos(angle) * dist);
    g.rotation.y = angle;
    root.add(g);
  }

  function buildStoneLantern(x, z) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(box1, darkStoneMat);
    base.scale.set(0.85, 0.35, 0.85);
    base.position.y = 0.175;
    g.add(base);

    const shaft = new THREE.Mesh(cyl1, stoneMat);
    shaft.scale.set(0.32, 1.35, 0.32);
    shaft.position.y = 1.0;
    shaft.castShadow = true;
    g.add(shaft);

    const lamp = new THREE.Mesh(box1, lanternGlowMat);
    lamp.scale.set(0.46, 0.46, 0.46);
    lamp.position.y = 1.88;
    g.add(lamp);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.45, 4), darkStoneMat);
    roof.position.y = 2.32;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);

    g.position.set(x, 0, z);
    root.add(g);
  }

  for (let d = 0; d < 4; d++) {
    const ang = d * (Math.PI / 2);
    buildToriiGate(ang, SIFU_ARENA_RADIUS + 2.6);
    // Pair of lanterns flanking each archway
    const lx = Math.sin(ang) * (SIFU_ARENA_RADIUS + 1.2) + Math.cos(ang) * 3.6;
    const lz = Math.cos(ang) * (SIFU_ARENA_RADIUS + 1.2) - Math.sin(ang) * 3.6;
    const rx = Math.sin(ang) * (SIFU_ARENA_RADIUS + 1.2) - Math.cos(ang) * 3.6;
    const rz = Math.cos(ang) * (SIFU_ARENA_RADIUS + 1.2) + Math.sin(ang) * 3.6;
    buildStoneLantern(lx, lz);
    buildStoneLantern(rx, rz);
  }

  // -----------------------------------------------------------------------
  // 4. Autumn Maple Trees, Bamboo Groves & Distant Misty Mountains
  // -----------------------------------------------------------------------
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5a3e2b });
  const mapleMats = [
    new THREE.MeshLambertMaterial({ color: 0xc93b2b }),
    new THREE.MeshLambertMaterial({ color: 0xdf6a2c }),
    new THREE.MeshLambertMaterial({ color: 0xe3a832 }),
    new THREE.MeshLambertMaterial({ color: 0x457d3e })
  ];
  const bambooMat = new THREE.MeshLambertMaterial({ color: 0x5c9646 });
  const bambooLeafMat = new THREE.MeshLambertMaterial({ color: 0x6eaf50 });
  const swayers = [];

  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + (seededRand(i * 19 + 4) - 0.5) * 0.14;
    // Keep clear of cardinal Torii walkways
    const nearCardinal = Math.abs(Math.sin(a * 2)) < 0.16;
    const dist = (nearCardinal ? 33.5 : 29.0) + seededRand(i * 23 + 7) * 16.0;
    const x = Math.sin(a) * dist;
    const z = Math.cos(a) * dist;

    if (i % 3 === 0) {
      // Bamboo stalk cluster
      const cluster = new THREE.Group();
      for (let b = 0; b < 5; b++) {
        const h = 4.5 + seededRand(i * 31 + b * 7) * 3.4;
        const stalk = new THREE.Mesh(cyl1, bambooMat);
        stalk.scale.set(0.14, h, 0.14);
        stalk.position.set(
          (seededRand(i * 11 + b) - 0.5) * 1.4,
          h * 0.5,
          (seededRand(i * 17 + b) - 0.5) * 1.4
        );
        stalk.castShadow = true;
        cluster.add(stalk);

        const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), bambooLeafMat);
        tuft.position.set(stalk.position.x, h - 0.4, stalk.position.z);
        cluster.add(tuft);
      }
      cluster.position.set(x, 0, z);
      root.add(cluster);
      swayers.push({ obj: cluster, speed: 1.1 + seededRand(i) * 0.6, phase: i * 1.3, amp: 0.035 });
    } else {
      // Autumn Maple / Meadow Tree
      const tree = new THREE.Group();
      const h = 2.6 + seededRand(i * 41) * 1.8;
      const trunk = new THREE.Mesh(cyl1, trunkMat);
      trunk.scale.set(0.45, h, 0.45);
      trunk.position.y = h * 0.5;
      trunk.castShadow = true;
      tree.add(trunk);

      const leafMat = mapleMats[i % mapleMats.length];
      const crownOffsets = [
        [0, h + 1.0, 0, 2.0],
        [-1.1, h + 0.5, 0.5, 1.45],
        [1.1, h + 0.6, -0.4, 1.5],
        [0.1, h + 1.8, -0.2, 1.35]
      ];
      crownOffsets.forEach(([cx, cy, cz, cr]) => {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 0), leafMat);
        puff.position.set(cx, cy, cz);
        puff.castShadow = true;
        tree.add(puff);
      });

      tree.position.set(x, 0, z);
      root.add(tree);
      swayers.push({ obj: tree, speed: 0.8 + seededRand(i + 5) * 0.5, phase: i * 0.9, amp: 0.02 });
    }
  }

  // Encircling Distant Mountain Ridge (360° horizon)
  const mountainMatFar = new THREE.MeshLambertMaterial({ color: 0x7b93a3 });
  const mountainMatMid = new THREE.MeshLambertMaterial({ color: 0x627c6a });
  for (let m = 0; m < 22; m++) {
    const a = (m / 22) * Math.PI * 2;
    const dist = 68 + seededRand(m * 13) * 18;
    const peakH = 14 + seededRand(m * 17 + 3) * 18;
    const peakR = 11 + seededRand(m * 29 + 5) * 10;
    const peak = new THREE.Mesh(
      new THREE.ConeGeometry(peakR, peakH, 6),
      m % 2 === 0 ? mountainMatFar : mountainMatMid
    );
    peak.position.set(Math.sin(a) * dist, peakH * 0.46, Math.cos(a) * dist);
    peak.rotation.y = seededRand(m * 7) * Math.PI;
    root.add(peak);
  }

  // Drifting Autumn Maple Leaves across the open field
  const leafGeo = new THREE.PlaneGeometry(0.18, 0.14);
  const leafMats = [
    new THREE.MeshBasicMaterial({ color: 0xd9432b, side: THREE.DoubleSide }),
    new THREE.MeshBasicMaterial({ color: 0xf09d30, side: THREE.DoubleSide })
  ];
  const driftingLeaves = [];
  for (let i = 0; i < 42; i++) {
    const mesh = new THREE.Mesh(leafGeo, leafMats[i % 2]);
    const a = seededRand(i * 43 + 1) * Math.PI * 2;
    const r = 2 + seededRand(i * 47 + 2) * 26;
    const y = 0.6 + seededRand(i * 53 + 3) * 6.5;
    mesh.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    root.add(mesh);
    driftingLeaves.push({
      mesh,
      vx: 0.7 + seededRand(i * 61) * 0.9,
      vz: 0.3 + seededRand(i * 67) * 0.7,
      vy: -(0.35 + seededRand(i * 71) * 0.45),
      phase: seededRand(i * 73) * Math.PI * 2
    });
  }

  // -----------------------------------------------------------------------
  // 5. Diegetic Target Lock Ring & Staggered Takedown Ring
  // -----------------------------------------------------------------------
  const lockRingMat = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const lockRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 20), lockRingMat);
  lockRing.rotation.x = -Math.PI / 2;
  lockRing.position.y = 0.06;
  lockRing.visible = false;
  root.add(lockRing);

  const staggerRingMat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const staggerRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.98, 22), staggerRingMat);
  staggerRing.rotation.x = -Math.PI / 2;
  staggerRing.position.y = 0.08;
  staggerRing.visible = false;
  root.add(staggerRing);

  // -----------------------------------------------------------------------
  // 6. Improvised Ground Weapon Pickups (Bo Staff, Bamboo Bat, Iron Pipe)
  // -----------------------------------------------------------------------
  const fieldWeapons = [];

  function clearWeapons() {
    while (fieldWeapons.length > 0) {
      const w = fieldWeapons.pop();
      root.remove(w.group);
    }
  }

  function spawnWeaponPickup(weaponKey, x, z) {
    const def = SIFU_WEAPONS[weaponKey];
    if (!def) return null;
    const g = new THREE.Group();
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(def.radius, def.radius * 1.1, def.length, 8),
      new THREE.MeshLambertMaterial({ color: def.color })
    );
    rod.rotation.z = Math.PI / 2;
    rod.position.y = 0.35;
    rod.castShadow = true;
    g.add(rod);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 16),
      new THREE.MeshBasicMaterial({
        color: 0xffe07d,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    g.add(ring);

    g.position.set(x, 0, z);
    root.add(g);
    const item = {
      key: weaponKey,
      def,
      pos: new THREE.Vector3(x, 0, z),
      group: g,
      rod,
      ring,
      phase: Math.random() * Math.PI * 2
    };
    fieldWeapons.push(item);
    return item;
  }

  function spawnInitialWeapons() {
    clearWeapons();
    const placements = [
      { key: 'staff', angle: 0.4, dist: 7.5 },
      { key: 'bat',   angle: 2.1, dist: 8.8 },
      { key: 'pipe',  angle: -1.3, dist: 9.2 },
      { key: 'staff', angle: -2.6, dist: 12.2 },
      { key: 'bat',   angle: 1.15, dist: 13.5 }
    ];
    placements.forEach((p) => {
      spawnWeaponPickup(p.key, Math.sin(p.angle) * p.dist, Math.cos(p.angle) * p.dist);
    });
  }

  function findNearbyWeapon(pos, maxDist = 2.0) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < fieldWeapons.length; i++) {
      const w = fieldWeapons[i];
      const d = Math.hypot(w.pos.x - pos.x, w.pos.z - pos.z);
      if (d < bestD) {
        bestD = d;
        best = w;
      }
    }
    return best;
  }

  function takeWeapon(item) {
    const idx = fieldWeapons.indexOf(item);
    if (idx === -1) return null;
    fieldWeapons.splice(idx, 1);
    root.remove(item.group);
    return { ...item.def, durabilityLeft: item.def.durability };
  }

  function setVisible(visible) {
    root.visible = !!visible;
  }

  function update(dt, timeSec, { lockedTarget = null, staggeredTarget = null } = {}) {
    if (!root.visible) return;

    // Gentle tree & bamboo wind sway
    for (let i = 0; i < swayers.length; i++) {
      const s = swayers[i];
      s.obj.rotation.z = Math.sin(timeSec * s.speed + s.phase) * s.amp;
    }

    // Drifting autumn maple leaves
    for (let i = 0; i < driftingLeaves.length; i++) {
      const l = driftingLeaves[i];
      l.mesh.position.x += (l.vx + Math.sin(timeSec * 1.4 + l.phase) * 0.4) * dt;
      l.mesh.position.z += l.vz * dt;
      l.mesh.position.y += l.vy * dt;
      l.mesh.rotation.x += dt * 2.1;
      l.mesh.rotation.y += dt * 1.7;
      if (l.mesh.position.y < 0.08) {
        l.mesh.position.y = 6.2 + (i % 5) * 0.5;
        l.mesh.position.x -= 8.0;
        l.mesh.position.z -= 4.0;
      }
      if (l.mesh.position.x > 30) l.mesh.position.x = -30;
      if (l.mesh.position.z > 30) l.mesh.position.z = -30;
    }

    // Bobbing ground weapon pickups
    for (let i = 0; i < fieldWeapons.length; i++) {
      const w = fieldWeapons[i];
      w.rod.position.y = 0.36 + Math.sin(timeSec * 3.0 + w.phase) * 0.08;
      w.rod.rotation.y = timeSec * 1.1 + w.phase;
      w.ring.material.opacity = 0.42 + 0.35 * Math.sin(timeSec * 4.5 + w.phase);
    }

    // Lock-on ring under targeted enemy
    if (lockedTarget && lockedTarget.state !== 'DEAD') {
      lockRing.visible = true;
      lockRing.position.set(lockedTarget.pos.x, 0.06, lockedTarget.pos.z);
      const pulse = 1.0 + Math.sin(timeSec * 7.0) * 0.08;
      lockRing.scale.setScalar(pulse * (lockedTarget.scale || 1));
    } else {
      lockRing.visible = false;
    }

    // Golden Takedown ring under staggered enemy
    if (staggeredTarget && staggeredTarget.state === 'STAGGERED') {
      staggerRing.visible = true;
      staggerRing.position.set(staggeredTarget.pos.x, 0.08, staggeredTarget.pos.z);
      const pulse = 1.05 + Math.sin(timeSec * 12.0) * 0.14;
      staggerRing.scale.setScalar(pulse * (staggeredTarget.scale || 1));
    } else {
      staggerRing.visible = false;
    }
  }

  return {
    root,
    setVisible,
    update,
    spawnInitialWeapons,
    spawnWeaponPickup,
    findNearbyWeapon,
    takeWeapon,
    clearWeapons,
    getFieldWeapons: () => fieldWeapons
  };
}
