// =========================================================================
// Enemy Ranged Projectile System (Slag Demolitionist Fire Flasks)
// Parabolic flight, pulsing ground blast indicator, impact burst & hazard hit
// =========================================================================
import * as THREE from 'three';
import { GRAVITY, LANE_MAX_Z, LANE_MIN_Z } from '../config/constants.js';

export function createEnemyProjectileManager({ scene, sfx, vfx, addCameraShake }) {
  const projectiles = [];
  const puddles = [];

  const flaskBodyGeo = new THREE.CylinderGeometry(0.08, 0.085, 0.22, 8);
  const flaskNeckGeo = new THREE.CylinderGeometry(0.036, 0.055, 0.08, 8);
  const flameGeo = new THREE.BoxGeometry(0.09, 0.11, 0.09);
  const globGeo = new THREE.SphereGeometry(0.16, 8, 7);
  const bubbleGeo = new THREE.SphereGeometry(0.08, 6, 5);

  function spawnToxicPuddle({
    x,
    z,
    radius = 1.45,
    duration = 3.2,
    tickDamage = 6
  }) {
    const group = new THREE.Group();
    const poolMat = new THREE.MeshBasicMaterial({
      color: 0x52e038,
      transparent: true,
      opacity: 0.56,
      depthWrite: false
    });
    const rimMat = new THREE.MeshBasicMaterial({
      color: 0x9bff42,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
      depthWrite: false
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 18), poolMat);
    disc.rotation.x = -Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.RingGeometry(radius - 0.1, radius, 18), rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.005;
    const b1 = new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({ color: 0xb8ff66 }));
    b1.position.set(radius * 0.35, 0.06, -radius * 0.2);
    const b2 = new THREE.Mesh(bubbleGeo, new THREE.MeshBasicMaterial({ color: 0x89ff4a }));
    b2.position.set(-radius * 0.4, 0.05, radius * 0.28);
    b2.scale.setScalar(0.8);
    group.add(disc, rim, b1, b2);
    group.position.set(x, 0.035, z);
    scene.add(group);

    const puddle = {
      kind: 'sludge',
      group,
      poolMat,
      rimMat,
      b1,
      b2,
      x,
      z,
      radius,
      life: duration,
      maxLife: duration,
      tickDamage,
      tickCooldown: 0.15,
      age: 0
    };
    puddles.push(puddle);
    return puddle;
  }

  function spawnFlareZone({
    x,
    z,
    radius = 1.4,
    duration = 3.0,
    tickDamage = 7
  }) {
    const group = new THREE.Group();
    const poolMat = new THREE.MeshBasicMaterial({
      color: 0xff451a,
      transparent: true,
      opacity: 0.44,
      depthWrite: false
    });
    const rimMat = new THREE.MeshBasicMaterial({
      color: 0xffbe0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 18), poolMat);
    disc.rotation.x = -Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.RingGeometry(radius - 0.1, radius, 18), rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.005;
    // Glowing flare tube + pulsing fire core
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.36, 8),
      new THREE.MeshLambertMaterial({ color: 0x9e1e18 })
    );
    tube.rotation.z = Math.PI / 2;
    tube.position.set(0, 0.06, 0);
    const b1 = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    b1.scale.set(2.2, 2.6, 2.2);
    b1.position.set(0.14, 0.18, 0);
    const b2 = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: 0xff451a }));
    b2.scale.set(2.6, 3.0, 2.6);
    b2.position.set(-0.08, 0.2, 0.08);
    group.add(disc, rim, tube, b1, b2);
    group.position.set(x, 0.035, z);
    scene.add(group);

    const zone = {
      kind: 'flare',
      group,
      poolMat,
      rimMat,
      b1,
      b2,
      x,
      z,
      radius,
      life: duration,
      maxLife: duration,
      tickDamage,
      tickCooldown: 0.15,
      age: 0
    };
    puddles.push(zone);
    return zone;
  }

  function spawnRailFlare({
    thrower,
    targetX,
    targetZ,
    damage = 16,
    arenaMinX = -8.5,
    arenaMaxX = 8.5,
    flightTime = 0.78,
    blastRadius = 1.4,
    burnDuration = 3.0
  }) {
    const sx = thrower.pos.x + (thrower.facing || 1) * 0.45;
    const sy = thrower.pos.y + 1.38;
    const sz = thrower.pos.z;

    const tx = Math.max(arenaMinX + 0.5, Math.min(arenaMaxX - 0.5, targetX));
    const tz = Math.max(LANE_MIN_Z + 0.2, Math.min(LANE_MAX_Z - 0.2, targetZ));
    const T = Math.max(0.35, flightTime);

    const vx = (tx - sx) / T;
    const vz = (tz - sz) / T;
    const vy = (0.12 - sy + 0.5 * GRAVITY * T * T) / T;

    const mesh = new THREE.Group();
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.34, 8),
      new THREE.MeshBasicMaterial({ color: 0xff451a })
    );
    const tip = new THREE.Mesh(
      flameGeo,
      new THREE.MeshBasicMaterial({ color: 0xffe066 })
    );
    tip.position.y = 0.2;
    mesh.add(stick, tip);
    mesh.position.set(sx, sy, sz);
    scene.add(mesh);

    const ringGroup = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff451a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(blastRadius - 0.14, blastRadius, 22),
      ringMat
    );
    outerRing.rotation.x = -Math.PI / 2;
    const fillMat = new THREE.MeshBasicMaterial({
      color: 0xff6b21,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.22,
      depthWrite: false
    });
    const innerDisc = new THREE.Mesh(
      new THREE.CircleGeometry(blastRadius - 0.14, 20),
      fillMat
    );
    innerDisc.rotation.x = -Math.PI / 2;
    ringGroup.add(outerRing, innerDisc);
    ringGroup.position.set(tx, 0.04, tz);
    scene.add(ringGroup);

    sfx?.whoosh?.();

    const proj = {
      kind: 'flare',
      mesh,
      ringGroup,
      ringMat,
      fillMat,
      pos: new THREE.Vector3(sx, sy, sz),
      vel: new THREE.Vector3(vx, vy, vz),
      targetX: tx,
      targetZ: tz,
      damage,
      blastRadius,
      burnDuration,
      elapsed: 0,
      flightTime: T
    };
    projectiles.push(proj);
    return proj;
  }

  function spawnSludgeGlob({
    thrower,
    targetX,
    targetZ,
    damage = 16,
    arenaMinX = -8.5,
    arenaMaxX = 8.5,
    flightTime = 0.82,
    blastRadius = 1.45,
    puddleDuration = 3.2
  }) {
    const sx = thrower.pos.x + (thrower.facing || 1) * 0.45;
    const sy = thrower.pos.y + 1.38;
    const sz = thrower.pos.z;

    const tx = Math.max(arenaMinX + 0.5, Math.min(arenaMaxX - 0.5, targetX));
    const tz = Math.max(LANE_MIN_Z + 0.2, Math.min(LANE_MAX_Z - 0.2, targetZ));
    const T = Math.max(0.35, flightTime);

    const vx = (tx - sx) / T;
    const vz = (tz - sz) / T;
    const vy = (0.12 - sy + 0.5 * GRAVITY * T * T) / T;

    const mesh = new THREE.Group();
    const core = new THREE.Mesh(
      globGeo,
      new THREE.MeshBasicMaterial({ color: 0x6bff38 })
    );
    const drip = new THREE.Mesh(
      bubbleGeo,
      new THREE.MeshBasicMaterial({ color: 0xb8ff66 })
    );
    drip.position.set(-0.1, 0.12, 0.05);
    mesh.add(core, drip);
    mesh.position.set(sx, sy, sz);
    scene.add(mesh);

    const ringGroup = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x6bff38,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(blastRadius - 0.14, blastRadius, 22),
      ringMat
    );
    outerRing.rotation.x = -Math.PI / 2;
    const fillMat = new THREE.MeshBasicMaterial({
      color: 0x52e038,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.2,
      depthWrite: false
    });
    const innerDisc = new THREE.Mesh(
      new THREE.CircleGeometry(blastRadius - 0.14, 20),
      fillMat
    );
    innerDisc.rotation.x = -Math.PI / 2;
    ringGroup.add(outerRing, innerDisc);
    ringGroup.position.set(tx, 0.04, tz);
    scene.add(ringGroup);

    sfx?.whoosh?.();

    const proj = {
      kind: 'sludge',
      mesh,
      ringGroup,
      ringMat,
      fillMat,
      pos: new THREE.Vector3(sx, sy, sz),
      vel: new THREE.Vector3(vx, vy, vz),
      targetX: tx,
      targetZ: tz,
      damage,
      blastRadius,
      puddleDuration,
      elapsed: 0,
      flightTime: T
    };
    projectiles.push(proj);
    return proj;
  }

  function spawnFireFlask({
    thrower,
    targetX,
    targetZ,
    damage = 18,
    arenaMinX = -8.5,
    arenaMaxX = 8.5,
    flightTime = 0.85,
    blastRadius = 1.45
  }) {
    const sx = thrower.pos.x + (thrower.facing || 1) * 0.45;
    const sy = thrower.pos.y + 1.38;
    const sz = thrower.pos.z;

    const tx = Math.max(arenaMinX + 0.5, Math.min(arenaMaxX - 0.5, targetX));
    const tz = Math.max(LANE_MIN_Z + 0.2, Math.min(LANE_MAX_Z - 0.2, targetZ));
    const T = Math.max(0.35, flightTime);

    const vx = (tx - sx) / T;
    const vz = (tz - sz) / T;
    const vy = (0.12 - sy + 0.5 * GRAVITY * T * T) / T;

    // 3D Fire Flask group
    const mesh = new THREE.Group();
    const body = new THREE.Mesh(
      flaskBodyGeo,
      new THREE.MeshLambertMaterial({ color: 0xff8c1a, emissive: 0x662200 })
    );
    const neck = new THREE.Mesh(
      flaskNeckGeo,
      new THREE.MeshLambertMaterial({ color: 0x2b241d })
    );
    neck.position.y = 0.14;
    const flame = new THREE.Mesh(
      flameGeo,
      new THREE.MeshBasicMaterial({ color: 0xff451a })
    );
    flame.position.y = 0.22;
    mesh.add(body, neck, flame);
    mesh.position.set(sx, sy, sz);
    scene.add(mesh);

    // Pulsing ground warning target ring
    const ringGroup = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff5a1f,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(blastRadius - 0.14, blastRadius, 22),
      ringMat
    );
    outerRing.rotation.x = -Math.PI / 2;
    const fillMat = new THREE.MeshBasicMaterial({
      color: 0xff451a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.18,
      depthWrite: false
    });
    const innerDisc = new THREE.Mesh(
      new THREE.CircleGeometry(blastRadius - 0.14, 20),
      fillMat
    );
    innerDisc.rotation.x = -Math.PI / 2;
    ringGroup.add(outerRing, innerDisc);
    ringGroup.position.set(tx, 0.04, tz);
    scene.add(ringGroup);

    sfx?.whoosh?.();

    const proj = {
      kind: 'flask',
      mesh,
      ringGroup,
      ringMat,
      fillMat,
      pos: new THREE.Vector3(sx, sy, sz),
      vel: new THREE.Vector3(vx, vy, vz),
      targetX: tx,
      targetZ: tz,
      damage,
      blastRadius,
      elapsed: 0,
      flightTime: T
    };
    projectiles.push(proj);
    return proj;
  }

  function update(dt, { player } = {}) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.elapsed += dt;

      pr.vel.y -= GRAVITY * dt;
      pr.pos.addScaledVector(pr.vel, dt);
      pr.mesh.position.copy(pr.pos);
      pr.mesh.rotation.x += dt * 11.0;
      pr.mesh.rotation.z += dt * 6.5;

      const prog = Math.min(1, pr.elapsed / pr.flightTime);
      const pulse = 0.85 + Math.sin(pr.elapsed * 22) * 0.15;
      pr.ringGroup.scale.setScalar(0.55 + prog * 0.45);
      pr.ringMat.opacity = (0.45 + prog * 0.48) * pulse;
      pr.fillMat.opacity = 0.12 + prog * 0.28;

      if (vfx && Math.random() < 0.65) {
        if (pr.kind === 'sludge') {
          vfx.spawnTrailNode(pr.pos, Math.random() < 0.5 ? 0x6bff38 : 0xb8ff66);
        } else if (pr.kind === 'flare') {
          vfx.spawnTrailNode(pr.pos, Math.random() < 0.5 ? 0xff451a : 0xffd166);
        } else {
          vfx.spawnTrailNode(pr.pos, Math.random() < 0.5 ? 0xff6b1a : 0xffbe0b);
        }
      }

      if (pr.elapsed >= pr.flightTime || pr.pos.y <= 0.12) {
        const impactPos = new THREE.Vector3(pr.targetX, 0.16, pr.targetZ);
        scene.remove(pr.mesh);
        scene.remove(pr.ringGroup);
        projectiles.splice(i, 1);

        if (pr.kind === 'flare') {
          sfx?.potBreak?.();
          addCameraShake?.(0.26);
          vfx?.spawnSparks?.(impactPos, 0xff451a, 24, 8.2);
          vfx?.spawnImpactFlash?.(impactPos, 0xffbe0b, 1.3);
          vfx?.spawnShockwave?.(impactPos, 0xff451a, pr.blastRadius);
          spawnFlareZone({
            x: pr.targetX,
            z: pr.targetZ,
            radius: pr.blastRadius,
            duration: pr.burnDuration || 3.0,
            tickDamage: 7
          });

          if (player && player.state !== 'DEAD') {
            const distXZ = Math.hypot(player.pos.x - pr.targetX, player.pos.z - pr.targetZ);
            if (player.pos.y < 1.35 && distXZ <= pr.blastRadius) {
              player.takeHazardDamage({
                damage: pr.damage,
                dirX: Math.sign(player.pos.x - pr.targetX || 1),
                knockback: 5.0,
                launchY: 3.4,
                heavy: true,
                unblockable: false,
                label: 'FLARE!',
                color: '#ff451a',
                contactPos: impactPos
              });
            }
          }
        } else if (pr.kind === 'sludge') {
          sfx?.trashSplat?.();
          addCameraShake?.(0.24);
          vfx?.spawnSparks?.(impactPos, 0x6bff38, 22, 7.6);
          vfx?.spawnImpactFlash?.(impactPos, 0x89ff4a, 1.25);
          vfx?.spawnShockwave?.(impactPos, 0x52e038, pr.blastRadius);
          spawnToxicPuddle({
            x: pr.targetX,
            z: pr.targetZ,
            radius: pr.blastRadius,
            duration: pr.puddleDuration || 3.2,
            tickDamage: 6
          });

          if (player && player.state !== 'DEAD') {
            const distXZ = Math.hypot(player.pos.x - pr.targetX, player.pos.z - pr.targetZ);
            if (player.pos.y < 1.35 && distXZ <= pr.blastRadius) {
              player.takeHazardDamage({
                damage: pr.damage,
                dirX: Math.sign(player.pos.x - pr.targetX || 1),
                knockback: 4.4,
                launchY: 2.8,
                heavy: false,
                unblockable: false,
                label: 'SLUDGE!',
                color: '#6bff38',
                contactPos: impactPos
              });
              player.applyPoison?.(3.0, 4);
            }
          }
        } else {
          sfx?.potBreak?.();
          addCameraShake?.(0.28);
          vfx?.spawnSparks?.(impactPos, 0xff6b1a, 24, 8.2);
          vfx?.spawnImpactFlash?.(impactPos, 0xffaa22, 1.35);
          vfx?.spawnSmokePlume?.(impactPos, 6, 0x5c534c);
          vfx?.spawnShockwave?.(impactPos, 0xff5a1f, 0.15, pr.blastRadius);

          if (player && player.state !== 'DEAD') {
            const distXZ = Math.hypot(player.pos.x - pr.targetX, player.pos.z - pr.targetZ);
            if (player.pos.y < 1.35 && distXZ <= pr.blastRadius) {
              player.takeHazardDamage({
                damage: pr.damage,
                dirX: Math.sign(player.pos.x - pr.targetX || 1),
                knockback: 5.4,
                launchY: 4.0,
                heavy: true,
                unblockable: false,
                label: 'BURN!',
                color: '#ff6b35',
                contactPos: impactPos
              });
            }
          }
        }
      }
    }

    // Update lingering toxic sludge puddles
    for (let i = puddles.length - 1; i >= 0; i--) {
      const pd = puddles[i];
      pd.age += dt;
      pd.life -= dt;
      const fade = Math.min(1, pd.life / 0.6);
      pd.poolMat.opacity = 0.56 * fade;
      pd.rimMat.opacity = 0.8 * fade;
      pd.b1.position.y = 0.05 + Math.abs(Math.sin(pd.age * 6.5)) * 0.12;
      pd.b2.position.y = 0.04 + Math.abs(Math.cos(pd.age * 5.2)) * 0.1;

      if (pd.tickCooldown > 0) pd.tickCooldown -= dt;
      if (player && player.state !== 'DEAD' && pd.tickCooldown <= 0 && player.pos.y < 0.45) {
        const distXZ = Math.hypot(player.pos.x - pd.x, player.pos.z - pd.z);
        if (distXZ <= pd.radius) {
          pd.tickCooldown = 0.75;
          const isFlare = pd.kind === 'flare';
          player.takeHazardDamage({
            damage: pd.tickDamage,
            dirX: Math.sign(player.pos.x - pd.x || 1),
            knockback: 0.6,
            launchY: 0,
            heavy: false,
            unblockable: true,
            label: isFlare ? 'FLARE BURN!' : 'ACID!',
            color: isFlare ? '#ff451a' : '#6bff38',
            contactPos: new THREE.Vector3(player.pos.x, 0.25, player.pos.z)
          });
          if (!isFlare) player.applyPoison?.(3.0, 4);
        }
      }

      if (pd.life <= 0) {
        scene.remove(pd.group);
        puddles.splice(i, 1);
      }
    }
  }

  function clearNearby(centerPos, radius = 2.8) {
    let cleared = 0;
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      const dist = Math.hypot(pr.pos.x - centerPos.x, pr.pos.z - centerPos.z);
      const targetDist = Math.hypot(pr.targetX - centerPos.x, pr.targetZ - centerPos.z);
      if (dist <= radius || targetDist <= radius * 0.85) {
        vfx?.spawnSparks?.(pr.pos, pr.kind === 'sludge' ? 0x6bff38 : 0xffbe0b, 12, 6.2);
        scene.remove(pr.mesh);
        scene.remove(pr.ringGroup);
        projectiles.splice(i, 1);
        cleared++;
      }
    }
    for (let i = puddles.length - 1; i >= 0; i--) {
      const pd = puddles[i];
      if (Math.hypot(pd.x - centerPos.x, pd.z - centerPos.z) <= radius + pd.radius * 0.4) {
        vfx?.spawnSparks?.(new THREE.Vector3(pd.x, 0.2, pd.z), 0x6bff38, 10, 5.2);
        scene.remove(pd.group);
        puddles.splice(i, 1);
        cleared++;
      }
    }
    return cleared;
  }

  function getProjectiles() {
    return projectiles;
  }

  function getPuddles() {
    return puddles;
  }

  function clearAll() {
    while (projectiles.length > 0) {
      const pr = projectiles.pop();
      scene.remove(pr.mesh);
      scene.remove(pr.ringGroup);
    }
    while (puddles.length > 0) {
      const pd = puddles.pop();
      scene.remove(pd.group);
    }
  }

  return {
    spawnFireFlask,
    spawnSludgeGlob,
    spawnToxicPuddle,
    spawnRailFlare,
    spawnFlareZone,
    update,
    clearNearby,
    getProjectiles,
    getPuddles,
    clearAll
  };
}

// =========================================================================
// Player Chi Wave Projectile Manager (H — Chi Wave & Piercing Wave upgrade)
// =========================================================================
export function createPlayerProjectileManager({ scene, sfx, vfx, addCameraShake }) {
  const projectiles = [];
  const orbGeo = new THREE.SphereGeometry(0.28, 10, 8);
  const haloGeo = new THREE.RingGeometry(0.32, 0.46, 16);

  function spawnChiWave({
    shooter,
    damage = 24,
    piercing = false,
    arenaMinX = -8.5,
    arenaMaxX = 8.5,
    speed = 17.5
  }) {
    const dir = shooter.facing >= 0 ? 1 : -1;
    const sx = shooter.pos.x + dir * 0.72;
    const sy = shooter.pos.y + 1.18;
    const sz = shooter.pos.z;
    const colorHex = piercing ? 0xffbe0b : 0x00f5ff;
    const scale = piercing ? 1.45 : 1.0;

    const mesh = new THREE.Group();
    const orb = new THREE.Mesh(
      orbGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 })
    );
    const core = new THREE.Mesh(
      orbGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    core.scale.setScalar(0.52);
    const halo = new THREE.Mesh(
      haloGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    halo.rotation.y = Math.PI / 2;
    mesh.add(orb, core, halo);
    mesh.scale.setScalar(scale);
    mesh.position.set(sx, sy, sz);
    scene.add(mesh);

    sfx?.ex?.();
    addCameraShake?.(piercing ? 0.22 : 0.12);

    const proj = {
      mesh,
      shooter,
      dir,
      speed,
      damage,
      piercing,
      colorHex,
      hitRangeX: piercing ? 0.95 : 0.65,
      hitRangeZ: piercing ? 0.95 : 0.72,
      minX: arenaMinX - 2.0,
      maxX: arenaMaxX + 2.0,
      life: 1.5,
      hitTargets: new Set(),
      pos: new THREE.Vector3(sx, sy, sz)
    };
    projectiles.push(proj);
    return proj;
  }

  function update(dt, { enemies = [] } = {}) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.life -= dt;
      pr.pos.x += pr.dir * pr.speed * dt;
      pr.mesh.position.copy(pr.pos);
      pr.mesh.rotation.x += dt * 10;

      if (vfx && Math.random() < 0.8) {
        vfx.spawnTrailNode(pr.pos, pr.colorHex);
      }

      let consumed = false;
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (!e || e.state === 'DEAD' || pr.hitTargets.has(e)) continue;
        if (
          Math.abs(e.pos.x - pr.pos.x) <= pr.hitRangeX &&
          Math.abs(e.pos.z - pr.pos.z) <= pr.hitRangeZ &&
          e.pos.y <= pr.pos.y + 0.9
        ) {
          pr.hitTargets.add(e);
          const contactPos = new THREE.Vector3(e.pos.x, pr.pos.y, e.pos.z);
          const prevFacing = pr.shooter.facing;
          pr.shooter.facing = pr.dir;
          e.takeDamage(
            pr.damage,
            pr.shooter,
            {
              name: pr.piercing ? 'PIERCING CHI WAVE' : 'CHI WAVE',
              category: 'punch',
              heavy: true,
              unblockable: pr.piercing,
              knockback: pr.piercing ? 8.2 : 6.2,
              launchY: pr.piercing ? 2.6 : 0,
              trailColor: pr.colorHex
            },
            contactPos
          );
          pr.shooter.facing = prevFacing;
          if (!pr.piercing) {
            consumed = true;
            break;
          }
        }
      }

      if (consumed || pr.life <= 0 || pr.pos.x < pr.minX || pr.pos.x > pr.maxX) {
        vfx?.spawnShockwave?.(pr.pos, pr.colorHex, 1.8);
        scene.remove(pr.mesh);
        projectiles.splice(i, 1);
      }
    }
  }

  function getProjectiles() {
    return projectiles;
  }

  function clearAll() {
    while (projectiles.length > 0) {
      const pr = projectiles.pop();
      scene.remove(pr.mesh);
    }
  }

  return {
    spawnChiWave,
    update,
    getProjectiles,
    clearAll
  };
}
