// =========================================================================
// VFX System: Sparks, Dust, Limb Trails, Shockwaves, Medkits, Callouts & F3 Hitbox Debug
// =========================================================================
import * as THREE from 'three';

export function createVFXManager(scene, camera, floatingLayer) {
  const particles = [];
  const shockwaves = [];
  const trailNodes = [];
  const pickups = [];
  const impactFlashes = [];
  let flashTimerHandle = null;

  const sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  const dustGeo = new THREE.BoxGeometry(0.16, 0.12, 0.16);
  const trailGeo = new THREE.SphereGeometry(0.11, 5, 4);
  const impactFlashGeo = new THREE.SphereGeometry(0.45, 8, 6);

  // F3 Hitbox / Hurtbox debug wireframe pool
  const debugGroup = new THREE.Group();
  debugGroup.visible = false;
  scene.add(debugGroup);
  let debugEnabled = false;
  const debugMeshes = [];

  const hurtboxWireMat = new THREE.MeshBasicMaterial({ color: 0x38ff7a, wireframe: true });
  const hitboxWireMat = new THREE.MeshBasicMaterial({ color: 0xff2a44, wireframe: true });
  const aoeWireMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b, wireframe: true });
  const unitSphereGeo = new THREE.SphereGeometry(1, 8, 6);
  const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true);
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);

  function setDebugVisible(val) {
    debugEnabled = !!val;
    debugGroup.visible = debugEnabled;
    if (!debugEnabled) clearDebugFrame();
  }

  function toggleDebug() {
    setDebugVisible(!debugEnabled);
    return debugEnabled;
  }

  function isDebugEnabled() {
    return debugEnabled;
  }

  function clearDebugFrame() {
    while (debugMeshes.length > 0) {
      debugGroup.remove(debugMeshes.pop());
    }
  }

  function drawDebugHurtbox(hb) {
    if (!debugEnabled || !hb) return;
    const mid = hb.a.clone().add(hb.b).multiplyScalar(0.5);
    const dir = hb.b.clone().sub(hb.a);
    const len = Math.max(0.05, dir.length());
    const mesh = new THREE.Mesh(unitCylGeo, hurtboxWireMat);
    mesh.position.copy(mid);
    mesh.scale.set(hb.radius, len, hb.radius);
    if (len > 0.001) {
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    }
    debugGroup.add(mesh);
    debugMeshes.push(mesh);

    [hb.a, hb.b].forEach((pt) => {
      const cap = new THREE.Mesh(unitSphereGeo, hurtboxWireMat);
      cap.position.copy(pt);
      cap.scale.setScalar(hb.radius);
      debugGroup.add(cap);
      debugMeshes.push(cap);
    });
  }

  function drawDebugHitbox(hb) {
    if (!debugEnabled || !hb) return;
    if (hb.isAoe) {
      const cyl = new THREE.Mesh(unitCylGeo, aoeWireMat);
      cyl.position.copy(hb.center);
      cyl.scale.set(hb.radius, hb.height, hb.radius);
      debugGroup.add(cyl);
      debugMeshes.push(cyl);
      return;
    }
    const sphereA = new THREE.Mesh(unitSphereGeo, hitboxWireMat);
    sphereA.position.copy(hb.curr);
    sphereA.scale.setScalar(hb.radius);
    debugGroup.add(sphereA);
    debugMeshes.push(sphereA);

    const sphereB = new THREE.Mesh(unitSphereGeo, hitboxWireMat);
    sphereB.position.copy(hb.origin);
    sphereB.scale.setScalar(hb.radius * 0.72);
    debugGroup.add(sphereB);
    debugMeshes.push(sphereB);
  }

  function drawDebugBox(x, y, z, w, h, d, colorHex = 0x00f5ff) {
    if (!debugEnabled) return;
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, wireframe: true });
    const mesh = new THREE.Mesh(unitBoxGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    debugGroup.add(mesh);
    debugMeshes.push(mesh);
  }

  function spawnDebris(pos, colors = [0xb85a3a, 0x4e8a45, 0xff5577], count = 12, speed = 5.8) {
    const palette = colors && colors.length > 0 ? colors : [0xb85a3a];
    const mats = palette.map((c) => new THREE.MeshBasicMaterial({ color: c }));
    for (let i = 0; i < count; i++) {
      const mat = mats[i % mats.length];
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.35,
        Math.max(0.14, pos.y + Math.random() * 0.25),
        pos.z + (Math.random() - 0.5) * 0.35
      );
      const scale = 0.8 + Math.random() * 0.9;
      mesh.scale.setScalar(scale);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * speed * 1.4,
        Math.random() * speed * 0.85 + 2.2,
        (Math.random() - 0.5) * speed * 1.2
      );
      scene.add(mesh);
      particles.push({ mesh, vel, life: 0.38 + Math.random() * 0.26, maxLife: 0.64, gravity: 17 });
    }
  }

  function spawnImpactFlash(pos, colorHex = 0xffffff, scale = 1.0) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(impactFlashGeo, mat);
    mesh.position.copy(pos);
    mesh.scale.setScalar(0.45 * scale);
    scene.add(mesh);
    impactFlashes.push({ mesh, life: 0.13, maxLife: 0.13, baseScale: scale });
  }

  function spawnSmokePlume(pos, count = 5, colorHex = 0xd8dce4) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false
    });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(dustGeo, mat);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.55,
        Math.max(0.12, pos.y + Math.random() * 0.3),
        pos.z + (Math.random() - 0.5) * 0.55
      );
      const startScale = 1.15 + Math.random() * 0.85;
      mesh.scale.setScalar(startScale);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 1.8,
        1.1 + Math.random() * 1.6,
        (Math.random() - 0.5) * 1.4
      );
      scene.add(mesh);
      particles.push({ mesh, vel, life: 0.42 + Math.random() * 0.28, maxLife: 0.7, gravity: -1.2 });
    }
  }

  function spawnScreenFlash(color = 'rgba(255, 255, 255, 0.28)', durationMs = 110) {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('screen-flash');
    if (!el) return;
    if (flashTimerHandle) {
      clearTimeout(flashTimerHandle);
      flashTimerHandle = null;
    }
    el.style.transition = 'none';
    el.style.background = color;
    el.style.opacity = '1';
    void el.offsetWidth;
    el.style.transition = `opacity ${Math.max(60, durationMs)}ms ease-out`;
    el.style.opacity = '0';
    flashTimerHandle = setTimeout(() => {
      el.style.opacity = '0';
      flashTimerHandle = null;
    }, Math.max(60, durationMs) + 30);
  }

  function spawnSparks(pos, colorHex, count = 12, speed = 6.5) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.position.copy(pos);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * speed * 1.4,
        Math.random() * speed * 1.1 + 1.2,
        (Math.random() - 0.5) * speed
      );
      scene.add(mesh);
      particles.push({ mesh, vel, life: 0.25 + Math.random() * 0.22, maxLife: 0.45, gravity: 14 });
    }
  }

  function spawnDust(pos, count = 6, scale = 1.0) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xb7b2d6, transparent: true, opacity: 0.65 });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(dustGeo, mat);
      mesh.position.set(pos.x + (Math.random() - 0.5) * 0.45 * scale, 0.09, pos.z + (Math.random() - 0.5) * 0.45 * scale);
      mesh.scale.setScalar(scale);
      const vel = new THREE.Vector3((Math.random() - 0.5) * 2.0, 0.7 + Math.random() * 1.2, (Math.random() - 0.5) * 1.4);
      scene.add(mesh);
      particles.push({ mesh, vel, life: 0.22 + Math.random() * 0.16, maxLife: 0.38, gravity: 2.5 });
    }
  }

  function spawnShockwave(pos, colorHex, maxScale = 3.2, exactRadius = null) {
    const outerR = exactRadius !== null ? exactRadius : 0.46;
    const innerR = exactRadius !== null ? Math.max(0.08, exactRadius - 0.22) : 0.28;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(innerR, outerR, 18),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.position.copy(pos);
    ring.rotation.x = -Math.PI / 2;
    scene.add(ring);
    shockwaves.push({
      mesh: ring,
      life: 0.28,
      maxLife: 0.28,
      maxScale: exactRadius !== null ? 0.15 : maxScale
    });
  }

  function spawnTrailNode(pos, colorHex) {
    const mesh = new THREE.Mesh(
      trailGeo,
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 })
    );
    mesh.position.copy(pos);
    scene.add(mesh);
    trailNodes.push({ mesh, life: 0.15, maxLife: 0.15 });
  }

  function spawnPickup(pos) {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.34, 0.34),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const crossA = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.08, 0.37),
      new THREE.MeshBasicMaterial({ color: 0x38ff7a })
    );
    const crossB = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.24, 0.37),
      new THREE.MeshBasicMaterial({ color: 0x38ff7a })
    );
    g.add(box, crossA, crossB);
    g.position.set(pos.x, 0.45, pos.z);
    scene.add(g);
    pickups.push({ mesh: g, age: 0 });
  }

  function showFloatingCallout(worldPos, text, color = '#ffbe0b') {
    const v = worldPos.clone().project(camera);
    if (v.z > 1) return;
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    const el = document.createElement('div');
    el.className = 'float-callout';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    el.textContent = text;
    floatingLayer.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  function update(dt, player, onPickupHeal) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.05) p.mesh.position.y = 0.05;
      const s = Math.max(0.05, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        scene.remove(sw.mesh);
        shockwaves.splice(i, 1);
        continue;
      }
      const prog = 1 - sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(1 + prog * sw.maxScale);
      sw.mesh.material.opacity = (1 - prog) * 0.85;
    }

    for (let i = trailNodes.length - 1; i >= 0; i--) {
      const tn = trailNodes[i];
      tn.life -= dt;
      if (tn.life <= 0) {
        scene.remove(tn.mesh);
        trailNodes.splice(i, 1);
        continue;
      }
      const ratio = tn.life / tn.maxLife;
      tn.mesh.material.opacity = ratio * 0.65;
      tn.mesh.scale.setScalar(ratio);
    }

    for (let i = impactFlashes.length - 1; i >= 0; i--) {
      const fl = impactFlashes[i];
      fl.life -= dt;
      if (fl.life <= 0) {
        scene.remove(fl.mesh);
        impactFlashes.splice(i, 1);
        continue;
      }
      const prog = 1 - fl.life / fl.maxLife;
      fl.mesh.scale.setScalar((0.45 + prog * 1.65) * fl.baseScale);
      fl.mesh.material.opacity = (1 - prog) * 0.92;
    }

    for (let i = pickups.length - 1; i >= 0; i--) {
      const pk = pickups[i];
      pk.age += dt;
      pk.mesh.rotation.y += dt * 2.5;
      pk.mesh.position.y = 0.45 + Math.sin(pk.age * 4.5) * 0.12;
      if (player && player.state !== 'DEAD' && pk.mesh.position.distanceTo(player.pos) < 1.25) {
        if (onPickupHeal) onPickupHeal();
        scene.remove(pk.mesh);
        pickups.splice(i, 1);
      }
    }
  }

  function clearAll() {
    particles.forEach((p) => scene.remove(p.mesh));
    particles.length = 0;
    shockwaves.forEach((s) => scene.remove(s.mesh));
    shockwaves.length = 0;
    trailNodes.forEach((t) => scene.remove(t.mesh));
    trailNodes.length = 0;
    pickups.forEach((pk) => scene.remove(pk.mesh));
    pickups.length = 0;
    impactFlashes.forEach((fl) => scene.remove(fl.mesh));
    impactFlashes.length = 0;
    if (flashTimerHandle) {
      clearTimeout(flashTimerHandle);
      flashTimerHandle = null;
    }
    if (typeof document !== 'undefined') {
      const el = document.getElementById('screen-flash');
      if (el) el.style.opacity = '0';
    }
    clearDebugFrame();
  }

  return {
    spawnSparks,
    spawnDust,
    spawnDebris,
    spawnImpactFlash,
    spawnSmokePlume,
    spawnScreenFlash,
    spawnShockwave,
    spawnTrailNode,
    spawnPickup,
    showFloatingCallout,
    update,
    clearAll,
    toggleDebug,
    setDebugVisible,
    isDebugEnabled,
    clearDebugFrame,
    drawDebugHurtbox,
    drawDebugHitbox,
    drawDebugBox
  };
}
