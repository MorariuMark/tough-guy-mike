// =========================================================================
// Randomized Street Events & Blocking Obstacles Manager
// 1. Two-way speeding street cars with pre-arrival telegraph & lane chevrons
// 2. Falling flower pots & trash with growing/darkening ground shadow marker
// 3. Static blocking street cars & dumpsters spread across each level
// =========================================================================
import * as THREE from 'three';
import {
  BODY_SEPARATION_RADIUS,
  GRAVITY,
  LANE_MAX_Z,
  LANE_MIN_Z
} from '../config/constants.js';
import {
  DUMPSTER_DIMS,
  FALLING_PROP_SPECS,
  VEHICLE_DIMS,
  createStreetPropFactory
} from '../rendering/streetProps.js';

const DEFAULT_EVENT_CFG = {
  obstacleCount: [3, 4],
  carChance: 0.5,
  eventInterval: [6.0, 9.0],
  initialDelay: [2.5, 4.0],
  carSpeed: [14.5, 16.5],
  carWarnTime: 1.65,
  carDamage: 42,
  fallWarnTime: 0.7,
  fallBurstMax: 2,
  fallDamage: 24
};

const VEHICLE_KINDS = ['sedan', 'taxi', 'hatch', 'van'];
const FALLING_KINDS = ['flower_pot', 'trash_bag', 'trash_crate'];
const DRIVING_LANES = [-2.15, -1.1, 0.0, 1.1, 2.2];

function randRange(min, max, rng) {
  return min + (max - min) * rng();
}

function randInt(min, max, rng) {
  return min + Math.floor(rng() * (max - min + 1));
}

function shuffleArray(arr, rng) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function createShuffleBag(items, rng) {
  let bag = [];
  return {
    next() {
      if (bag.length === 0) bag = shuffleArray(items, rng);
      return bag.pop();
    },
    reset() {
      bag = [];
    }
  };
}

/**
 * Generates properly spread, non-overlapping static street obstacles (cars & dumpsters)
 * across a level's full X span while keeping player spawn clear and preserving at least
 * one open driving lane through every 42-unit corridor.
 */
export function generateLevelObstacles(level, rng = Math.random) {
  const cfg = level?.events || DEFAULT_EVENT_CFG;
  const zones = level?.zones || [{ anchorX: 0 }];
  const lastAnchorX = zones[zones.length - 1].anchorX;
  const minX = -6.2;
  const maxX = lastAnchorX + 6.2;
  const span = Math.max(8.0, maxX - minX);

  const count = randInt(cfg.obstacleCount[0], cfg.obstacleCount[1], rng);
  const carPalette = level?.theme?.carPalette || [0xdcc991, 0xa9b3bd, 0xf2c14e, 0x547aa5, 0xb84a45, 0xebeef0];

  // Build balanced shuffled kind bag (~50/50 car & dumpster, guaranteed both if count >= 2)
  const kinds = [];
  for (let i = 0; i < count; i++) {
    kinds.push(i % 2 === 0 ? 'car' : 'dumpster');
  }
  const shuffledKinds = shuffleArray(kinds, rng);

  const obstacles = [];
  const bucketW = span / count;

  for (let i = 0; i < count; i++) {
    const kind = shuffledKinds[i];
    const isCar = kind === 'car';
    const vehicleKind = isCar ? VEHICLE_KINDS[Math.floor(rng() * VEHICLE_KINDS.length)] : null;
    const dims = isCar ? VEHICLE_DIMS[vehicleKind] : DUMPSTER_DIMS;
    const colorHex = isCar ? carPalette[Math.floor(rng() * carPalette.length)] : null;
    const dir = isCar ? (rng() > 0.45 ? 1 : -1) : 1;
    const variant = Math.floor(rng() * 4);

    const bStart = minX + i * bucketW;
    const bEnd = bStart + bucketW;
    const padX = Math.min(bucketW * 0.16, 0.8);

    let placed = null;

    // Candidate attempt loop within this stratified bucket
    for (let attempt = 0; attempt < 16; attempt++) {
      const cx = attempt < 12
        ? randRange(bStart + padX, Math.max(bStart + padX, bEnd - padX), rng)
        : (bStart + bEnd) * 0.5;

      // Determine candidate bands, respecting open driving corridor invariant
      const usedBands = new Set();
      for (let j = 0; j < obstacles.length; j++) {
        if (Math.abs(obstacles[j].x - cx) <= 42) {
          usedBands.add(obstacles[j].band);
        }
      }

      const allowedBands = isCar ? ['top', 'bottom'] : ['top', 'bottom', 'mid'];
      // Avoid occupying all 3 bands in the same 42-unit window
      let candidateBands = allowedBands.filter((b) => {
        if (usedBands.has(b)) return true;
        return usedBands.size < 2;
      });
      if (candidateBands.length === 0) {
        candidateBands = allowedBands.filter((b) => usedBands.has(b));
      }
      if (candidateBands.length === 0) candidateBands = ['top', 'bottom'];

      let band;
      if (!isCar && candidateBands.includes('mid') && rng() < 0.3) {
        band = 'mid';
      } else {
        const outer = candidateBands.filter((b) => b !== 'mid');
        if (outer.length > 0) {
          band = outer[Math.floor(rng() * outer.length)];
        } else {
          band = candidateBands[0];
        }
      }

      let cz;
      if (band === 'top') {
        cz = randRange(-1.75, -1.45, rng);
      } else if (band === 'bottom') {
        cz = randRange(1.45, 1.85, rng);
      } else {
        cz = randRange(-0.25, 0.25, rng);
      }

      // Keep player spawn (-2.0, 0) comfortably clear
      if (Math.hypot(cx - (-2.0), cz) < 2.8) continue;
      if (Math.abs(cz) < 1.2 && Math.abs(cx - (-2.0)) < 2.2) continue;

      // Enforce generous horizontal spacing from all previously placed obstacles
      let overlaps = false;
      for (let j = 0; j < obstacles.length; j++) {
        const other = obstacles[j];
        const minGap = other.halfW + dims.halfW + 2.8;
        if (Math.abs(cx - other.x) < minGap) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      placed = { x: cx, z: cz, band };
      break;
    }

    // Relaxed fallback spacing if a tight custom level couldn't place with 2.8 padding
    if (!placed) {
      for (let attempt = 0; attempt < 24; attempt++) {
        const cx = randRange(bStart, bEnd, rng);
        const band = rng() > 0.5 ? 'top' : 'bottom';
        const cz = band === 'top' ? -1.62 : 1.65;
        if (Math.hypot(cx - (-2.0), cz) < 2.4) continue;
        let overlaps = false;
        for (let j = 0; j < obstacles.length; j++) {
          const other = obstacles[j];
          if (Math.abs(cx - other.x) < other.halfW + dims.halfW + 1.0) {
            overlaps = true;
            break;
          }
        }
        if (!overlaps) {
          placed = { x: cx, z: cz, band };
          break;
        }
      }
    }

    if (placed) {
      obstacles.push({
        id: `obs_${i}`,
        kind,
        vehicleKind,
        colorHex,
        dir,
        variant,
        band: placed.band,
        x: placed.x,
        z: placed.z,
        halfW: dims.halfW,
        halfD: dims.halfD,
        height: dims.height
      });
    }
  }

  obstacles.sort((a, b) => a.x - b.x);
  return obstacles;
}

/**
 * Selects a driving Z-lane guaranteed to stay clear of static street obstacles
 * within the visible corridor around centerX.
 */
export function selectClearDrivingLane(obstacles, centerX, rng = Math.random) {
  const carHalfD = 0.76;
  const clearancePad = 0.12;
  const nearby = (obstacles || []).filter((o) => Math.abs(o.x - centerX) <= 26);

  const clearCandidates = [];
  let bestLane = 0.0;
  let bestMinClearance = -Infinity;

  for (let i = 0; i < DRIVING_LANES.length; i++) {
    const laneZ = DRIVING_LANES[i];
    let minClear = Infinity;
    for (let j = 0; j < nearby.length; j++) {
      const obs = nearby[j];
      const clear = Math.abs(laneZ - obs.z) - (obs.halfD + carHalfD + clearancePad);
      if (clear < minClear) minClear = clear;
    }
    if (minClear >= 0) {
      clearCandidates.push({ laneZ, minClear });
    }
    if (minClear > bestMinClearance) {
      bestMinClearance = minClear;
      bestLane = laneZ;
    }
  }

  if (clearCandidates.length > 0) {
    const chosen = clearCandidates[Math.floor(rng() * clearCandidates.length)];
    const maxJitter = Math.min(0.12, chosen.minClear);
    const jitter = maxJitter > 0 ? randRange(-maxJitter, maxJitter, rng) : 0;
    return Math.max(LANE_MIN_Z + 0.85, Math.min(LANE_MAX_Z - 0.85, chosen.laneZ + jitter));
  }

  return bestLane;
}

/**
 * Picks an open asphalt landing coordinate for a falling flower pot or trash item.
 * Biased slightly near active fighters while rejecting spots inside obstacles.
 */
export function selectFallingTarget({
  cameraX = 0,
  arenaMinX = -8.5,
  arenaMaxX = 8.5,
  obstacles = [],
  fighters = [],
  rng = Math.random
}) {
  const loX = Math.max(arenaMinX + 0.9, cameraX - 7.8);
  const hiX = Math.min(arenaMaxX - 0.9, cameraX + 7.8);
  const loZ = LANE_MIN_Z + 0.45;
  const hiZ = LANE_MAX_Z - 0.45;

  const alive = (fighters || []).filter((f) => f && f.state !== 'DEAD');

  for (let attempt = 0; attempt < 10; attempt++) {
    let tx;
    let tz;
    if (alive.length > 0 && rng() < 0.55) {
      const target = alive[Math.floor(rng() * alive.length)];
      tx = target.pos.x + randRange(-1.8, 1.8, rng);
      tz = target.pos.z + randRange(-1.1, 1.1, rng);
      tx = Math.max(loX, Math.min(hiX, tx));
      tz = Math.max(loZ, Math.min(hiZ, tz));
    } else {
      tx = randRange(loX, Math.max(loX, hiX), rng);
      tz = randRange(loZ, hiZ, rng);
    }

    let blocked = false;
    for (let i = 0; i < (obstacles || []).length; i++) {
      const obs = obstacles[i];
      if (
        Math.abs(tx - obs.x) < obs.halfW + 0.75 &&
        Math.abs(tz - obs.z) < obs.halfD + 0.75
      ) {
        blocked = true;
        break;
      }
    }
    if (!blocked) return { x: tx, z: tz };
  }

  return {
    x: (loX + hiX) * 0.5,
    z: 0
  };
}

/**
 * Manages static street obstacles, two-way speeding cars, and falling flower pots/trash
 * for the active campaign level.
 */
export function createLevelEventManager({
  scene,
  camera = null,
  hazardLayer = null,
  sfx = null,
  vfx = null,
  addCameraShake = null,
  rng = Math.random
}) {
  let currentLevel = null;
  let eventCfg = DEFAULT_EVENT_CFG;
  let propFactory = createStreetPropFactory(null);

  const obstacles = [];
  const obstacleMeshes = [];
  const drivingCars = [];
  const fallingObjects = [];

  let eventTimer = 3.0;
  let lastCarDir = null;

  const eventBag = createShuffleBag(['car', 'fall'], rng);
  const dirBag = createShuffleBag([1, -1], rng);
  let fallKindBag = createShuffleBag(FALLING_KINDS, rng);

  function removeBadge(badge) {
    if (badge && badge.parentNode) {
      badge.parentNode.removeChild(badge);
    }
  }

  function createCarWarningBadge(dir, district = 'city') {
    if (typeof document === 'undefined' || !hazardLayer) return null;
    const el = document.createElement('div');
    const noun = district === 'warehouse'
      ? 'FORKLIFT'
      : district === 'sewer'
        ? 'SEWER CART'
        : district === 'rail'
          ? 'TRAIN'
          : 'CAR';
    el.className = `car-warning-badge ${dir === 1 ? 'from-left' : 'from-right'}`;
    el.textContent = dir === 1 ? `⚠ ${noun} ▶▶` : `◀◀ ${noun} ⚠`;
    hazardLayer.appendChild(el);
    return el;
  }

  function updateBadgePosition(badge, worldX, worldZ) {
    if (!badge || !camera || typeof window === 'undefined') return;
    const v = new THREE.Vector3(worldX, 0.75, worldZ).project(camera);
    if (v.z > 1) return;
    const vh = window.innerHeight || 720;
    const sy = Math.max(96, Math.min(vh - 96, (-v.y * 0.5 + 0.5) * vh));
    badge.style.top = `${sy}px`;
  }

  function clearAll() {
    for (let i = 0; i < obstacleMeshes.length; i++) {
      scene.remove(obstacleMeshes[i]);
    }
    obstacleMeshes.length = 0;
    obstacles.length = 0;

    for (let i = 0; i < drivingCars.length; i++) {
      const c = drivingCars[i];
      if (c.warningMesh) scene.remove(c.warningMesh);
      if (c.mesh) scene.remove(c.mesh);
      removeBadge(c.badge);
    }
    drivingCars.length = 0;

    for (let i = 0; i < fallingObjects.length; i++) {
      const fo = fallingObjects[i];
      if (fo.mesh) scene.remove(fo.mesh);
      if (fo.shadowMesh) scene.remove(fo.shadowMesh);
    }
    fallingObjects.length = 0;

    if (hazardLayer) {
      hazardLayer.innerHTML = '';
    }
    eventBag.reset();
    dirBag.reset();
    fallKindBag.reset();
    lastCarDir = null;
  }

  function setupLevel(level) {
    clearAll();
    currentLevel = level;
    eventCfg = level?.events || DEFAULT_EVENT_CFG;
    propFactory = createStreetPropFactory(level?.theme || null);
    const district = level?.theme?.district || 'city';
    fallKindBag = createShuffleBag(
      district === 'ghetto'
        ? ['trash_bag', 'trash_crate', 'trash_bag', 'trash_crate', 'flower_pot']
        : district === 'warehouse'
          ? ['cargo_crate', 'oil_drum', 'trash_crate', 'cargo_crate']
          : district === 'sewer'
            ? ['sludge_drum', 'concrete_chunk', 'pipe_valve', 'sludge_drum']
            : district === 'rail'
              ? ['coal_boulder', 'rail_tie', 'signal_lamp', 'coal_boulder']
              : FALLING_KINDS,
      rng
    );

    const generated = generateLevelObstacles(level, rng);
    for (let i = 0; i < generated.length; i++) {
      const obs = generated[i];
      obstacles.push(obs);

      let mesh;
      if (obs.kind === 'car') {
        const built = district === 'warehouse'
          ? propFactory.createForklift(obs.colorHex, obs.dir)
          : district === 'sewer'
            ? propFactory.createSewerCart(obs.colorHex, obs.dir)
            : district === 'rail'
              ? propFactory.createRailLocomotive(obs.colorHex, obs.dir)
              : propFactory.createVehicle(obs.vehicleKind, obs.colorHex, obs.dir);
        mesh = built.group;
      } else {
        const built = district === 'warehouse'
          ? propFactory.createCargoStack(obs.variant)
          : district === 'sewer'
            ? propFactory.createSludgeBarrelStack(obs.variant)
            : district === 'rail'
              ? propFactory.createRailCrateStack(obs.variant)
              : propFactory.createDumpster(obs.variant);
        mesh = built.group;
      }
      mesh.position.set(obs.x, 0, obs.z);
      scene.add(mesh);
      obstacleMeshes.push(mesh);
    }

    eventTimer = randRange(eventCfg.initialDelay[0], eventCfg.initialDelay[1], rng);
  }

  function spawnDrivingCar({ cameraX = 0, dir = null, laneZ = null, level = currentLevel } = {}) {
    const cfg = level?.events || eventCfg;
    const carPalette = level?.theme?.carPalette || [0xdcc991, 0xa9b3bd, 0xf2c14e, 0x547aa5, 0xb84a45, 0xebeef0];
    const resolvedDir = dir === 1 || dir === -1 ? dir : dirBag.next();
    lastCarDir = resolvedDir;
    const resolvedLaneZ = typeof laneZ === 'number'
      ? laneZ
      : selectClearDrivingLane(obstacles, cameraX, rng);
    const vehicleKind = VEHICLE_KINDS[Math.floor(rng() * VEHICLE_KINDS.length)];
    const colorHex = carPalette[Math.floor(rng() * carPalette.length)];
    const dims = VEHICLE_DIMS[vehicleKind];
    const speed = randRange(cfg.carSpeed[0], cfg.carSpeed[1], rng);

    const laneWarning = propFactory.createCarLaneWarning(dims.halfD * 2 + 0.14);
    laneWarning.setDirection(resolvedDir);
    laneWarning.group.position.set(cameraX, 0, resolvedLaneZ);
    scene.add(laneWarning.group);

    const district = level?.theme?.district || 'city';
    const isWarehouse = district === 'warehouse';
    const isSewer = district === 'sewer';
    const isRail = district === 'rail';
    const badge = createCarWarningBadge(resolvedDir, district);
    updateBadgePosition(badge, cameraX, resolvedLaneZ);

    if (isRail) sfx?.trainHorn?.();
    else sfx?.carHorn?.();

    const car = {
      phase: 'WARNING',
      timer: cfg.carWarnTime,
      warnDuration: cfg.carWarnTime,
      dir: resolvedDir,
      x: cameraX - resolvedDir * 23.0,
      z: resolvedLaneZ,
      speed,
      damage: cfg.carDamage,
      isWarehouse,
      isSewer,
      isRail,
      vehicleKind,
      colorHex,
      halfW: (isWarehouse || isSewer || isRail) ? VEHICLE_DIMS.hatch.halfW : dims.halfW,
      halfD: (isWarehouse || isSewer || isRail) ? VEHICLE_DIMS.hatch.halfD : dims.halfD,
      height: isRail ? 1.7 : isWarehouse ? 1.65 : isSewer ? 1.55 : dims.height,
      laneWarning,
      warningMesh: laneWarning.group,
      badge,
      mesh: null,
      wheels: [],
      hitTargets: new Set(),
      age: 0
    };
    drivingCars.push(car);
    return car;
  }

  function spawnFallingObject({
    kind = null,
    x,
    z,
    delay = 0,
    level = currentLevel
  }) {
    const cfg = level?.events || eventCfg;
    const resolvedKind = kind && FALLING_PROP_SPECS[kind] ? kind : fallKindBag.next();
    const built = propFactory.createFallingProp(resolvedKind);
    const shadow = propFactory.createGroundShadowMarker(built.radius);

    built.group.position.set(x, 13.5, z);
    built.group.visible = false;
    scene.add(built.group);

    shadow.group.position.set(x, 0, z);
    shadow.group.visible = delay <= 0;
    shadow.shadowDisc.scale.setScalar(0.32);
    shadow.shadowMat.opacity = 0.24;
    shadow.dangerRing.scale.setScalar(0.55);
    scene.add(shadow.group);

    const isHeavyCrate = ['trash_crate', 'cargo_crate', 'oil_drum', 'sludge_drum', 'concrete_chunk', 'pipe_valve', 'coal_boulder', 'rail_tie'].includes(resolvedKind);
    const obj = {
      kind: resolvedKind,
      phase: delay > 0 ? 'DELAY' : 'TELEGRAPH',
      timer: delay > 0 ? delay : cfg.fallWarnTime,
      warnDuration: cfg.fallWarnTime,
      x,
      y: 13.5,
      z,
      vy: 0,
      radius: built.radius,
      damage: isHeavyCrate ? Math.round(cfg.fallDamage * 1.2) : cfg.fallDamage,
      isHeavy: isHeavyCrate,
      debrisColors: built.debrisColors,
      mesh: built.group,
      shadow,
      shadowMesh: shadow.group,
      spinX: (rng() - 0.5) * 6.5,
      spinZ: (rng() - 0.5) * 6.5,
      hitTargets: new Set(),
      impacted: false,
      age: 0
    };
    fallingObjects.push(obj);
    return obj;
  }

  function spawnFallingWave({
    cameraX = 0,
    arenaMinX = -8.5,
    arenaMaxX = 8.5,
    fighters = [],
    count = null,
    level = currentLevel
  } = {}) {
    const cfg = level?.events || eventCfg;
    const waveCount = count !== null ? count : (1 + Math.floor(rng() * cfg.fallBurstMax));
    const targets = [];
    const created = [];

    for (let i = 0; i < waveCount; i++) {
      let chosen = null;
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = selectFallingTarget({
          cameraX,
          arenaMinX,
          arenaMaxX,
          obstacles,
          fighters,
          rng
        });
        const tooClose = targets.some((t) => Math.hypot(t.x - candidate.x, t.z - candidate.z) < 1.6);
        if (!tooClose) {
          chosen = candidate;
          break;
        }
      }
      if (!chosen) {
        chosen = selectFallingTarget({ cameraX, arenaMinX, arenaMaxX, obstacles, fighters, rng });
      }
      targets.push(chosen);
      created.push(spawnFallingObject({
        x: chosen.x,
        z: chosen.z,
        delay: i * 0.38,
        level
      }));
    }
    return created;
  }

  function triggerFallingImpact(obj, fighters) {
    if (obj.impacted) return;
    obj.impacted = true;
    const impactPos = new THREE.Vector3(obj.x, Math.max(0.18, obj.y), obj.z);

    let hitAny = false;
    for (let i = 0; i < (fighters || []).length; i++) {
      const f = fighters[i];
      if (!f || f.state === 'DEAD' || obj.hitTargets.has(f)) continue;
      const fRad = BODY_SEPARATION_RADIUS * (f.scale || 1);
      const distXZ = Math.hypot(f.pos.x - obj.x, f.pos.z - obj.z);
      if (distXZ <= obj.radius + fRad) {
        obj.hitTargets.add(f);
        hitAny = true;
        const dirX = Math.sign(f.pos.x - obj.x) || -f.facing || 1;
        f.takeHazardDamage({
          damage: obj.damage,
          dirX,
          knockback: obj.isHeavy ? 6.2 : 4.5,
          launchY: obj.isHeavy ? 5.8 : 4.6,
          heavy: obj.isHeavy,
          groundBounce: obj.isHeavy,
          unblockable: false,
          label: obj.kind === 'flower_pot'
            ? 'BONK!'
            : obj.kind === 'cargo_crate'
              ? 'CRATE CRUSH!'
              : obj.kind === 'oil_drum'
                ? 'DRUM SMASH!'
                : obj.kind === 'sludge_drum'
                  ? 'SLUDGE SPLASH!'
                  : obj.kind === 'concrete_chunk'
                    ? 'MASONRY CRUSH!'
                    : obj.kind === 'pipe_valve'
                      ? 'PIPE SMASH!'
                      : obj.kind === 'coal_boulder'
                        ? 'ROCKFALL!'
                        : obj.kind === 'rail_tie'
                          ? 'TIMBER CRUSH!'
                          : obj.kind === 'signal_lamp'
                            ? 'LAMP SMASH!'
                            : (obj.isHeavy ? 'CRUSH!' : 'SPLAT!'),
          color: obj.isHeavy ? '#ff5c38' : '#ffbe0b',
          contactPos: f.pos.clone().add(new THREE.Vector3(0, 1.0, 0))
        });
      }
    }

    if (obj.kind === 'flower_pot') sfx?.potBreak?.();
    else sfx?.trashSplat?.();

    vfx?.spawnDebris?.(impactPos, obj.debrisColors, 18, 6.8);
    vfx?.spawnDust?.(new THREE.Vector3(obj.x, 0, obj.z), 9, 1.25);
    vfx?.spawnImpactFlash?.(impactPos, 0xffbe0b, obj.isHeavy ? 1.25 : 0.95);
    vfx?.spawnSmokePlume?.(impactPos, 5, 0xcfd4dc);
    vfx?.spawnShockwave?.(new THREE.Vector3(obj.x, 0.08, obj.z), obj.isHeavy ? 0xff5c38 : 0xffbe0b, obj.isHeavy ? 2.6 : 2.1);
    addCameraShake?.(hitAny ? 0.42 : 0.24);
  }

  function update(dt, {
    timeSec = 0,
    cameraX = 0,
    arenaMinX = -8.5,
    arenaMaxX = 8.5,
    fighters = [],
    zoneActive = true,
    zoneIdx = 0,
    allowSpawns = true
  } = {}) {
    // Scheduler escalates across zones within each level, easing off during quiet corridor walks
    if (allowSpawns && currentLevel) {
      const zoneRate = 1 + zoneIdx * 0.15;
      eventTimer -= dt * zoneRate * (zoneActive ? 1.0 : 0.75);
      if (eventTimer <= 0) {
        const canCar = drivingCars.length === 0;
        const canFall = fallingObjects.length < 4;
        if (canCar || canFall) {
          let choice = eventBag.next();
          // Nudge lightly by level carChance without breaking anti-repeat bag feel
          if (choice === 'car' && !canCar) choice = 'fall';
          else if (choice === 'fall' && !canFall) choice = 'car';

          if (choice === 'car' && canCar) {
            spawnDrivingCar({ cameraX, level: currentLevel });
          } else if (canFall) {
            spawnFallingWave({ cameraX, arenaMinX, arenaMaxX, fighters, level: currentLevel });
          }
        }
        eventTimer = randRange(eventCfg.eventInterval[0], eventCfg.eventInterval[1], rng);
      }
    }

    // Debug wireframes for static blocking obstacles
    if (vfx?.isDebugEnabled?.()) {
      for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        vfx.drawDebugBox(obs.x, obs.height * 0.5, obs.z, obs.halfW * 2, obs.height, obs.halfD * 2, 0x00f5ff);
      }
    }

    // Update speeding driving cars
    for (let i = drivingCars.length - 1; i >= 0; i--) {
      const car = drivingCars[i];
      car.age += dt;

      if (car.phase === 'WARNING') {
        car.timer -= dt;
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 18);
        if (car.laneWarning) {
          car.laneWarning.group.position.x = cameraX;
          car.laneWarning.stripMat.opacity = 0.14 + pulse * 0.22;
          car.laneWarning.edgeMat.opacity = 0.45 + pulse * 0.45;
          car.laneWarning.arrowMat.opacity = 0.65 + pulse * 0.35;
          const shift = ((timeSec * 5.2) % 2.4) * car.dir;
          car.laneWarning.arrowGroup.position.x = -car.dir * 7.8 + shift;
        }
        updateBadgePosition(car.badge, cameraX, car.z);

        if (car.timer <= 0) {
          car.phase = 'DRIVING';
          car.x = cameraX - car.dir * 23.0;
          if (car.warningMesh) {
            scene.remove(car.warningMesh);
            car.warningMesh = null;
          }
          removeBadge(car.badge);
          car.badge = null;

          const built = car.isWarehouse
            ? propFactory.createForklift(car.colorHex, car.dir)
            : car.isSewer
              ? propFactory.createSewerCart(car.colorHex, car.dir)
              : car.isRail
                ? propFactory.createRailLocomotive(car.colorHex, car.dir)
                : propFactory.createVehicle(car.vehicleKind, car.colorHex, car.dir);
          car.mesh = built.group;
          car.wheels = built.wheels;
          car.mesh.position.set(car.x, 0, car.z);
          scene.add(car.mesh);
          sfx?.carPass?.();
        }
      } else {
        car.x += car.dir * car.speed * dt;
        if (car.mesh) {
          car.mesh.position.set(car.x, Math.sin(car.age * 28) * 0.015, car.z);
        }
        const wheelRot = (car.speed * dt) / 0.28;
        for (let wi = 0; wi < car.wheels.length; wi++) {
          car.wheels[wi].rotation.z -= wheelRot;
        }
        if (Math.random() < 0.35) {
          vfx?.spawnDust?.(new THREE.Vector3(car.x - car.dir * car.halfW * 0.9, 0, car.z), 1, 0.85);
        }

        if (vfx?.isDebugEnabled?.()) {
          vfx.drawDebugBox(car.x, car.height * 0.5, car.z, car.halfW * 2, car.height, car.halfD * 2, 0xff3b30);
        }

        // Hit check against both player AND enemies
        for (let fi = 0; fi < (fighters || []).length; fi++) {
          const f = fighters[fi];
          if (!f || f.state === 'DEAD' || car.hitTargets.has(f)) continue;
          if (f.pos.y >= car.height - 0.1) continue;
          const fRad = BODY_SEPARATION_RADIUS * (f.scale || 1);
          if (
            Math.abs(f.pos.x - car.x) <= car.halfW + fRad &&
            Math.abs(f.pos.z - car.z) <= car.halfD + fRad
          ) {
            const crashPos = f.pos.clone().add(new THREE.Vector3(0, 0.9, 0));
            const hit = f.takeHazardDamage({
              damage: car.damage,
              dirX: car.dir,
              knockback: 12.0,
              launchY: 8.6,
              heavy: true,
              groundBounce: true,
              unblockable: true,
              label: car.isRail ? 'HIT BY TRAIN!' : car.isSewer ? 'HIT BY CART!' : car.isWarehouse ? 'FORKLIFT HIT!' : 'HIT BY CAR!',
              color: '#ff3b30',
              contactPos: crashPos
            });
            if (hit) {
              car.hitTargets.add(f);
              sfx?.carCrash?.();
              vfx?.spawnDebris?.(crashPos, [0xff3b30, 0xffbe0b, 0x363b42, 0xd8dce4], 16, 7.6);
              vfx?.spawnSmokePlume?.(crashPos, 6, 0x8f96a0);
              vfx?.spawnImpactFlash?.(crashPos, 0xff5a36, 1.55);
              addCameraShake?.(0.35);
            }
          }
        }

        const exited = car.dir === 1 ? car.x > cameraX + 25.0 : car.x < cameraX - 25.0;
        if (exited) {
          if (car.mesh) scene.remove(car.mesh);
          drivingCars.splice(i, 1);
        }
      }
    }

    // Update falling flower pots & trash
    for (let i = fallingObjects.length - 1; i >= 0; i--) {
      const obj = fallingObjects[i];
      obj.age += dt;

      if (obj.phase === 'DELAY') {
        obj.timer -= dt;
        if (obj.timer <= 0) {
          obj.phase = 'TELEGRAPH';
          obj.timer = obj.warnDuration;
          obj.shadowMesh.visible = true;
        }
        continue;
      }

      if (obj.phase === 'TELEGRAPH') {
        obj.timer -= dt;
        const prog = Math.max(0, Math.min(1, 1 - obj.timer / Math.max(0.01, obj.warnDuration)));
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 16);
        obj.shadow.shadowDisc.scale.setScalar(0.32 + prog * 0.22);
        obj.shadow.shadowMat.opacity = 0.24 + prog * 0.14;
        obj.shadow.dangerRing.scale.setScalar(0.55 + prog * 0.45 + pulse * 0.08);
        obj.shadow.ringMat.opacity = 0.45 + pulse * 0.4;

        if (obj.timer <= 0) {
          obj.phase = 'FALLING';
          obj.mesh.visible = true;
          sfx?.fallingWhistle?.();
        }
        continue;
      }

      // FALLING phase
      obj.vy -= GRAVITY * 0.95 * dt;
      obj.y += obj.vy * dt;
      obj.mesh.position.set(obj.x, Math.max(0, obj.y), obj.z);
      obj.mesh.rotation.x += obj.spinX * dt;
      obj.mesh.rotation.z += obj.spinZ * dt;

      const fallProg = Math.max(0, Math.min(1, 1 - obj.y / 13.5));
      obj.shadow.shadowDisc.scale.setScalar(0.35 + fallProg * 0.83);
      obj.shadow.shadowMat.opacity = 0.26 + fallProg * 0.52;
      obj.shadow.dangerRing.scale.setScalar(1.0 + (1 - fallProg) * 0.15);
      obj.shadow.ringMat.opacity = 0.72 + fallProg * 0.26;

      if (vfx?.isDebugEnabled?.()) {
        vfx.drawDebugBox(obj.x, Math.max(0.4, obj.y + 0.3), obj.z, obj.radius * 2, 0.7, obj.radius * 2, 0xffbe0b);
      }

      // Mid-air direct bonk check when object reaches fighter height
      if (obj.y <= 1.65 && obj.y > 0.12) {
        let hitSomeone = false;
        for (let fi = 0; fi < (fighters || []).length; fi++) {
          const f = fighters[fi];
          if (!f || f.state === 'DEAD') continue;
          const fTop = f.pos.y + 1.65 * (f.scale || 1);
          if (obj.y <= fTop && obj.y >= f.pos.y) {
            const fRad = BODY_SEPARATION_RADIUS * (f.scale || 1);
            if (Math.hypot(f.pos.x - obj.x, f.pos.z - obj.z) <= obj.radius + fRad) {
              hitSomeone = true;
              break;
            }
          }
        }
        if (hitSomeone) {
          triggerFallingImpact(obj, fighters);
        }
      }

      if (!obj.impacted && obj.y <= 0.12) {
        obj.y = 0;
        triggerFallingImpact(obj, fighters);
      }

      if (obj.impacted) {
        scene.remove(obj.mesh);
        scene.remove(obj.shadowMesh);
        fallingObjects.splice(i, 1);
      }
    }
  }

  return {
    setupLevel,
    clearAll,
    update,
    spawnDrivingCar,
    spawnFallingObject,
    spawnFallingWave,
    getObstacles: () => obstacles,
    getDrivingCars: () => drivingCars,
    getFallingObjects: () => fallingObjects,
    getLastCarDir: () => lastCarDir
  };
}
