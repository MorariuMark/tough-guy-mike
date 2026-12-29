// =========================================================================
// Automated Mechanics Verification Suite
// Tests: Mid-fall grounding fix, strict 3D capsule hit detection,
//        biomechanical locomotion, Skill Tree logic, and 5-level campaign data
// =========================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {
  INTRO_COMIC_PANELS,
  INTRO_PANEL_INTERVAL_MS,
  computePanelRotation,
  getIntroComicPages
} from '../src/config/introComic.js';
import {
  DEFAULT_RAGE_ABILITY_ID,
  RAGE_ABILITIES,
  RAGE_MAX,
  computeRageGainOnDeal,
  computeRageGainOnTaken,
  getRageAbility,
  getRageDrainRate,
  hasRageEffect,
  listRageAbilities
} from '../src/config/rage.js';
import { Fighter } from '../src/gameplay/fighter.js';
import { CLICK_HIT_COOLDOWN, CLICK_SPAM_THRESHOLD, LANE_MAX_Z, LANE_MIN_Z } from '../src/config/constants.js';
import {
  checkHitboxVsHurtbox,
  getAttackHitbox,
  resolveAttacks,
  resolveBodySeparation,
  resolveObstacleCollisions,
  segmentDistance25D
} from '../src/gameplay/physics.js';
import {
  createLevelEventManager,
  generateLevelObstacles,
  selectClearDrivingLane
} from '../src/gameplay/events.js';
import { updateEnemyAI } from '../src/gameplay/ai.js';
import {
  createEnemyProjectileManager,
  createPlayerProjectileManager
} from '../src/gameplay/projectiles.js';
import {
  applyDefeatXpPenalty,
  awardXp,
  computeComboXpBonus,
  computeDefeatAttemptXp,
  createProgressionState,
  getFighterRank,
  getXpToNextLevel
} from '../src/config/progression.js';
import {
  UPGRADE_DEFS,
  UPGRADE_MAX_LEVEL,
  canPurchaseUpgrade,
  computeUpgradeModifiers,
  createInitialUpgrades,
  getMaxTotalUpgrades,
  getTotalUpgradesCount,
  purchaseUpgrade
} from '../src/config/upgrades.js';
import {
  buildScaledMove,
  computeSwipeMetrics,
  estimateSwipeDamage,
  findSwipedEnemy,
  getDamageSwipeColor,
  resolveSwipeMove
} from '../src/gameplay/swipe.js';
import { computeLocomotionPose } from '../src/gameplay/animation.js';
import {
  SKILL_NODES,
  canLearnSkill,
  computeSkillModifiers,
  isMoveUnlocked,
  learnSkill
} from '../src/config/skillTree.js';
import { LEVELS } from '../src/config/levels.js';
import { MOVES } from '../src/config/moves.js';
import { ENEMY_VISUAL_TYPES, createEnemyRig } from '../src/rendering/enemyRigs.js';
import { createStageManager } from '../src/rendering/stage.js';
import { createOpenFieldStage } from '../src/rendering/openFieldStage.js';
import {
  CIVILIAN_STYLES,
  HOMELESS_STYLES,
  RAIL_CREW_STYLES,
  SEWER_CREW_STYLES,
  STREET_THUG_STYLES,
  WAREHOUSE_WORKER_STYLES,
  createCargoHandTruck,
  createCivilianRig,
  createRailToolCart,
  createSewerUtilityCart,
  createShoppingCart
} from '../src/rendering/civilianRigs.js';
import { createStreetPropFactory } from '../src/rendering/streetProps.js';
import {
  applySifuDeath,
  getAgingStats,
  SIFU_ARENA_RADIUS,
  SIFU_MOVES,
  SIFU_WAVES
} from '../src/config/sifuConfig.js';
import { resolveSifuHit, updateSifuEnemyAI } from '../src/gameplay/sifuCombat.js';
import { createSifuCamera } from '../src/gameplay/sifuCamera.js';

function createMockRig() {
  const mkGroup = () => new THREE.Group();
  const root = mkGroup();
  const shadowDisc = new THREE.Mesh();
  const joints = {
    hips: mkGroup(),
    spine: mkGroup(),
    chest: mkGroup(),
    head: mkGroup(),
    bandTail: mkGroup(),
    armL: mkGroup(),
    forearmL: mkGroup(),
    armR: mkGroup(),
    forearmR: mkGroup(),
    thighL: mkGroup(),
    shinL: mkGroup(),
    footL: mkGroup(),
    thighR: mkGroup(),
    shinR: mkGroup(),
    footR: mkGroup()
  };
  root.add(joints.hips);
  joints.hips.add(joints.spine);
  joints.spine.add(joints.chest);
  joints.chest.add(joints.head);
  return {
    root,
    shadowDisc,
    setFlash() {},
    joints,
    effectors: {
      handL: mkGroup(),
      handR: mkGroup(),
      forearmL: joints.forearmL,
      forearmR: joints.forearmR,
      armL: joints.armL,
      armR: joints.armR,
      footL: joints.footL,
      footR: joints.footR,
      shinL: joints.shinL,
      shinR: joints.shinR,
      thighL: joints.thighL,
      thighR: joints.thighR
    }
  };
}

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  PASS: ${name}`);
}

console.log('Running Tough Guy Mike Mechanics Tests...\n');

// 1. Mid-fall / Grounding bug fix tests
test('Fighter never freezes mid-fall from edge heights (0.009, 0.005, 0.001, 0)', () => {
  const edgeHeights = [0.009, 0.005, 0.001, 0];
  for (const h of edgeHeights) {
    const f = new Fighter({ name: 'TEST', isPlayer: false, rig: createMockRig() });
    f.state = 'LAUNCHED';
    f.pos.y = h;
    f.vel.y = -2.0;
    f.grounded = false;
    f.groundBouncePending = false;
    f.update(0.016, -10, 10);
    assert.equal(f.grounded, true, `Should be grounded at y=${h}`);
    assert.equal(f.pos.y, 0, `pos.y should clamp to 0 at y=${h}`);
    assert.equal(f.state, 'KNOCKDOWN', `Should transition to KNOCKDOWN at y=${h}`);
  }
});

test('Launched fighter transitions cleanly: LAUNCHED -> KNOCKDOWN -> GETUP -> IDLE', () => {
  const f = new Fighter({ name: 'TEST', isPlayer: false, rig: createMockRig() });
  f.state = 'LAUNCHED';
  f.setAirborne(7.5);
  f.groundBouncePending = false;

  const statesSeen = new Set([f.state]);
  for (let i = 0; i < 200; i++) {
    f.update(0.016, -10, 10);
    statesSeen.add(f.state);
    if (f.state === 'IDLE') break;
  }
  assert.ok(statesSeen.has('LAUNCHED'));
  assert.ok(statesSeen.has('KNOCKDOWN'));
  assert.ok(statesSeen.has('GETUP'));
  assert.equal(f.state, 'IDLE', 'Fighter must recover cleanly to IDLE');
});

test('Ground bounce happens exactly once then lands into KNOCKDOWN', () => {
  const f = new Fighter({ name: 'TEST', isPlayer: false, rig: createMockRig() });
  f.state = 'LAUNCHED';
  f.setAirborne(4.0);
  f.groundBouncePending = true;

  let bounceDetected = false;
  for (let i = 0; i < 250; i++) {
    const prevVy = f.vel.y;
    f.update(0.016, -10, 10);
    if (prevVy <= 0 && f.vel.y > 5) bounceDetected = true;
    if (f.state === 'KNOCKDOWN') break;
  }
  assert.equal(bounceDetected, true, 'Ground bounce impulse should trigger');
  assert.equal(f.state, 'KNOCKDOWN', 'Must finish in KNOCKDOWN after one bounce');
  assert.equal(f.bounceCount, 0, 'Bounce count should reset on final landing');
});

test('JUMP / BACKFLIP / FRONTFLIP always resolve cleanly to IDLE on landing', () => {
  for (const mode of ['BACKFLIP', 'FRONTFLIP']) {
    const f = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig() });
    if (mode === 'BACKFLIP') f.startBackflip(-1);
    else f.startFrontflip(1);
    for (let i = 0; i < 150; i++) {
      f.update(0.016, -20, 20);
      if (f.state === 'IDLE') break;
    }
    assert.equal(f.state, 'IDLE', `${mode} must land back in IDLE`);
    assert.equal(f.grounded, true);
    assert.equal(f.pos.y, 0);
  }
});

test('DEAD timer decrements strictly once per update step', () => {
  const f = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig() });
  f.die(null);
  const startTimer = f.stateTimer;
  f.update(0.1, -10, 10);
  assert.ok(Math.abs((startTimer - f.stateTimer) - 0.1) < 1e-6);
});

test('Defeated (DEAD) enemy falls completely to the ground and never freezes in air', () => {
  const e = new Fighter({ name: 'BOSS', isPlayer: false, archetype: 'boss', hp: 100, rig: createMockRig() });
  e.pos.y = 2.0;
  e.grounded = false;
  e.die(null);
  assert.equal(e.grounded, false);
  for (let i = 0; i < 200; i++) {
    e.update(0.016, -10, 10);
    if (e.grounded) break;
  }
  assert.equal(e.grounded, true, 'Defeated enemy must land on ground');
  assert.equal(e.pos.y, 0, 'Defeated enemy must rest at y=0');
});

test('Final defeated enemy bounces 3 times with diminishing heights before settling on ground', () => {
  const e = new Fighter({ name: 'LORD VEX', isPlayer: false, archetype: 'boss', hp: 100, rig: createMockRig() });
  e.die(null);
  e.deathBouncesRemaining = 3;

  const bounceVyImpulses = [];
  const bouncePeaks = [];
  let inBounce = false;
  let currentPeak = 0;

  for (let i = 0; i < 600; i++) {
    const prevVy = e.vel.y;
    e.update(0.016, -10, 10);

    if (prevVy <= 0 && e.vel.y > 0) {
      bounceVyImpulses.push(e.vel.y);
      if (inBounce) bouncePeaks.push(currentPeak);
      inBounce = true;
      currentPeak = e.pos.y;
    } else if (inBounce) {
      if (e.pos.y > currentPeak) currentPeak = e.pos.y;
      if (e.grounded && e.deathBouncesRemaining === 0) {
        bouncePeaks.push(currentPeak);
        inBounce = false;
        break;
      }
    }
  }

  assert.equal(bounceVyImpulses.length, 3, 'Should trigger exactly 3 death bounces');
  assert.ok(bouncePeaks.length === 3, 'Should record 3 bounce peak heights');
  assert.ok(bouncePeaks[0] > bouncePeaks[1] && bouncePeaks[1] > bouncePeaks[2], `Bounce peaks should diminish: ${bouncePeaks}`);
  assert.equal(e.deathBouncesRemaining, 0);
  assert.equal(e.grounded, true);
  assert.equal(e.pos.y, 0);
});

test('Enemies can only be hit in air at most 3 times before falling down', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig() });
  const e = new Fighter({ name: 'BRAWLER', isPlayer: false, hp: 500, rig: createMockRig() });
  const launcher = { damage: 10, knockback: 4, launchY: 7.0, heavy: false, groundBounce: true };
  const airHit = { damage: 10, knockback: 3, launchY: 5.5, heavy: false, groundBounce: true };

  // Ground launcher puts enemy in air (does not count as an air hit)
  e.takeDamage(launcher.damage, p, launcher);
  assert.equal(e.grounded, false);
  assert.equal(e.airHitsTaken, 0);

  // Air hits 1 & 2 keep enemy juggled
  e.takeDamage(airHit.damage, p, airHit);
  assert.equal(e.airHitsTaken, 1);
  assert.equal(e.airHitProtected, false);
  assert.ok(e.vel.y > 0);

  e.takeDamage(airHit.damage, p, airHit);
  assert.equal(e.airHitsTaken, 2);
  assert.equal(e.airHitProtected, false);
  assert.ok(e.vel.y > 0);

  // Air hit 3 triggers fall and locks out further air hits
  e.takeDamage(airHit.damage, p, airHit);
  assert.equal(e.airHitsTaken, 3);
  assert.equal(e.airHitProtected, true);
  assert.equal(e.groundBouncePending, false, 'Must not bounce back up after 3rd air hit');
  assert.ok(e.vel.y < 0, '3rd air hit must force enemy downward');

  const hpAfterThird = e.hp;
  // Air hit 4 must be completely ignored while airborne
  e.takeDamage(airHit.damage, p, airHit);
  assert.equal(e.hp, hpAfterThird, '4th air hit must deal 0 damage');

  // After landing, air hit protection resets
  for (let i = 0; i < 150; i++) {
    e.update(0.016, -10, 10);
    if (e.grounded) break;
  }
  assert.equal(e.grounded, true);
  assert.equal(e.pos.y, 0);
  assert.equal(e.airHitsTaken, 0);
  assert.equal(e.airHitProtected, false);
});

// 2. Strict 3D rigid-body hit detection tests
test('segmentDistance25D detects intersection and separation accurately', () => {
  const hit = segmentDistance25D(
    new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(1.1, 1.2, 0),
    new THREE.Vector3(1.0, 0.2, 0), new THREE.Vector3(1.0, 1.8, 0)
  );
  assert.ok(hit.distXY < 0.01);
  assert.ok(hit.distZ < 0.01);

  const miss = segmentDistance25D(
    new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(0.8, 1.2, 0),
    new THREE.Vector3(2.2, 0.2, 0), new THREE.Vector3(2.2, 1.8, 0)
  );
  assert.ok(miss.distXY > 1.3);
});

test('checkHitboxVsHurtbox rejects phantom hits (far distance, wrong lane, high punch over downed foe)', () => {
  const standingHurt = {
    a: new THREE.Vector3(2.0, 0.1, 0),
    b: new THREE.Vector3(2.0, 1.8, 0),
    radius: 0.33,
    isDowned: false
  };
  const farPunch = {
    isAoe: false,
    origin: new THREE.Vector3(0.5, 1.2, 0),
    curr: new THREE.Vector3(1.1, 1.2, 0),
    prev: new THREE.Vector3(0.9, 1.2, 0),
    radius: 0.22
  };
  assert.equal(checkHitboxVsHurtbox(farPunch, standingHurt).hit, false, 'Far punch must MISS');

  const wrongLanePunch = {
    isAoe: false,
    origin: new THREE.Vector3(1.4, 1.2, 1.2),
    curr: new THREE.Vector3(2.0, 1.2, 1.2),
    prev: new THREE.Vector3(1.8, 1.2, 1.2),
    radius: 0.22
  };
  assert.equal(checkHitboxVsHurtbox(wrongLanePunch, standingHurt).hit, false, 'Wrong Z-lane punch must MISS');

  const downedHurt = {
    a: new THREE.Vector3(1.6, 0.22, 0),
    b: new THREE.Vector3(2.4, 0.22, 0),
    radius: 0.24,
    isDowned: true
  };
  const highPunch = {
    isAoe: false,
    origin: new THREE.Vector3(1.2, 1.3, 0),
    curr: new THREE.Vector3(2.0, 1.3, 0),
    prev: new THREE.Vector3(1.8, 1.3, 0),
    radius: 0.22
  };
  assert.equal(checkHitboxVsHurtbox(highPunch, downedHurt).hit, false, 'High punch must MISS downed fighter');

  const directHit = {
    isAoe: false,
    origin: new THREE.Vector3(1.3, 1.25, 0.05),
    curr: new THREE.Vector3(1.9, 1.25, 0.05),
    prev: new THREE.Vector3(1.6, 1.25, 0.05),
    radius: 0.22
  };
  assert.equal(checkHitboxVsHurtbox(directHit, standingHurt).hit, true, 'Direct intersecting punch must HIT');
});

test('Solid body separation pushes overlapping grounded fighters apart but lets rolls pass through', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), x: 0, z: 0 });
  const e = new Fighter({ name: 'BRAWLER', isPlayer: false, rig: createMockRig(), x: 0.1, z: 0 });
  resolveBodySeparation([p, e], -10, 10);
  assert.ok(Math.abs(e.pos.x - p.pos.x) >= 0.71, 'Overlapping grounded fighters must separate');

  p.pos.set(0, 0, 0);
  e.pos.set(0.1, 0, 0);
  p.state = 'ROLL';
  resolveBodySeparation([p, e], -10, 10);
  assert.ok(Math.abs(e.pos.x - p.pos.x) < 0.2, 'Rolling fighter should pass through foes');
});

// 3. Biomechanical locomotion animation sanity test
test('computeLocomotionPose generates valid walk & run poses with ankle/knee bending', () => {
  const walk = computeLocomotionPose(0.5, 0, 1);
  const run = computeLocomotionPose(0.5, 1, 1);
  assert.ok(Array.isArray(walk.footL) && Array.isArray(walk.footR));
  assert.ok(run.spine[0] > walk.spine[0], 'Run pose should lean further forward than walk');
  assert.ok(Math.abs(run.thighL[0]) > Math.abs(walk.thighL[0]), 'Run stride should be larger than walk');
});

// 4. Skill Tree prerequisites & modifier tests
test('Skill tree enforces prerequisites, deducts SP, and unlocks moves & modifiers', () => {
  const unlocked = new Set();
  assert.equal(SKILL_NODES.length, 21);
  assert.equal(canLearnSkill('superman_punch', unlocked, 2), false, 'Tier 2 requires Tier 1');
  assert.equal(canLearnSkill('heavy_knuckles', unlocked, 0), false, 'Requires SP >= 1');
  assert.equal(isMoveUnlocked(MOVES.SUPERMAN, unlocked), false, 'Superman Punch starts locked');
  assert.equal(isMoveUnlocked(MOVES.JAB, unlocked), true, 'Jab starts unlocked');

  const r1 = learnSkill('heavy_knuckles', unlocked, 2);
  assert.equal(r1.learned, true);
  assert.equal(r1.skillPoints, 1);
  assert.equal(canLearnSkill('superman_punch', unlocked, r1.skillPoints), true);

  const r2 = learnSkill('superman_punch', unlocked, r1.skillPoints);
  assert.equal(r2.learned, true);
  assert.equal(r2.skillPoints, 0);
  assert.equal(isMoveUnlocked(MOVES.SUPERMAN, unlocked), true, 'Superman Punch should now be unlocked');

  const mods = computeSkillModifiers(unlocked);
  assert.ok(mods.punchDmgMult > 1.2);
  assert.ok(mods.punchKbMult > 1.1);
});

// 5. 9-level story campaign data test
test('All 9 campaign levels have valid themes, story dialogues, zones, and bosses', () => {
  assert.equal(LEVELS.length, 9);
  for (const lvl of LEVELS) {
    assert.ok(lvl.name && lvl.subtitle);
    assert.ok(lvl.introLines.length >= 1 && lvl.outroLines.length >= 1);
    assert.ok(lvl.theme && typeof lvl.theme.sky === 'number');
    assert.ok(lvl.zones.length >= 2);
    const lastZone = lvl.zones[lvl.zones.length - 1];
    assert.equal(lastZone.isBossZone, true, `Level ${lvl.id} final zone must be a boss zone`);
    assert.ok(lastZone.spawns.some((s) => s.type === 'boss'), `Level ${lvl.id} must spawn a boss`);
  }
});

// 6. All 22 detailed enemy visual types coverage test
test('All 22 enemy visual types are used and valid across all campaign spawns', () => {
  const valid = new Set(ENEMY_VISUAL_TYPES);
  const seen = new Set();
  for (const lvl of LEVELS) {
    for (const z of lvl.zones) {
      for (const s of z.spawns) {
        assert.ok(s.visual && valid.has(s.visual), `Spawn ${s.name} in Level ${lvl.id} has invalid visual: ${s.visual}`);
        seen.add(s.visual);
      }
    }
  }
  for (const t of ENEMY_VISUAL_TYPES) {
    assert.ok(seen.has(t), `Expected enemy visual type '${t}' to appear in campaign`);
  }
});

// 7. Broad-daylight themes & procedural city stage headless sanity test
test('All 9 levels use readable daylight themes and stage manager runs cleanly in headless Node', () => {
  for (const lvl of LEVELS) {
    const sky = new THREE.Color(lvl.theme.sky);
    const luma = 0.2126 * sky.r + 0.7152 * sky.g + 0.0722 * sky.b;
    assert.ok(luma > 0.35, `Level ${lvl.id} sky luminance (${luma.toFixed(2)}) should be bright daylight`);
    assert.ok(Array.isArray(lvl.theme.brickPalette) && lvl.theme.brickPalette.length >= 3);
    assert.ok(Array.isArray(lvl.theme.awningPalette) && lvl.theme.awningPalette.length >= 3);
    assert.ok(Array.isArray(lvl.theme.carPalette) && lvl.theme.carPalette.length >= 3);
  }

  const scene = new THREE.Scene();
  const stage = createStageManager(scene, LEVELS[0].theme);
  stage.update(0, 0.016, 1.0);
  stage.update(-24, 0.016, 0.5);
  stage.update(-48, 0.016, 0.8);
  stage.update(24, 0.016, 1.5);
  stage.updateBarriers(1.5, -8.5, 8.5, true, false);
  stage.setTheme(LEVELS[1].theme, 2);
  stage.update(0, 0.016, 2.0);
  assert.ok(scene.children.length > 5, 'Stage should populate daylight street chunks and ambient groups');

  const negCiv = createCivilianRig('denim', -3, 0.95);
  assert.ok(negCiv.root && negCiv.head, 'Negative skinIdx must normalize cleanly');

  for (let i = 0; i < CIVILIAN_STYLES.length; i++) {
    const civ = createCivilianRig(CIVILIAN_STYLES[i], i, 0.95);
    assert.ok(civ.root && civ.hips && civ.torso && civ.head && civ.armL && civ.armR && civ.legL && civ.legR);
  }
});

// 8. Swipe / Slash Combat Mechanics tests
test('Simple clicks (< 36px) resolve to QUICK_JAB / QUICK_KICK with zero wind-up and lower damage', () => {
  const clickPts = [{ x: 100, y: 100 }, { x: 112, y: 108 }];
  const pRes = resolveSwipeMove({ button: 'punch', points: clickPts, targetFacing: 1, isGrounded: true });
  const kRes = resolveSwipeMove({ button: 'kick', points: clickPts, targetFacing: 1, isGrounded: true });

  assert.equal(pRes.isSwipe, false);
  assert.equal(pRes.moveKey, 'QUICK_JAB');
  assert.equal(pRes.metrics.windupTime, 0);
  assert.ok(MOVES.QUICK_JAB.damage < MOVES.JAB.damage);

  assert.equal(kRes.isSwipe, false);
  assert.equal(kRes.moveKey, 'QUICK_KICK');
  assert.equal(kRes.metrics.windupTime, 0);
  assert.ok(MOVES.QUICK_KICK.damage < MOVES.LOW_KICK.damage);
});

test('All 8 swipe angle sectors, radial arcs, facing flip, and air swipes map correctly', () => {
  const mkPts = (deg, len = 100) => {
    const rad = (deg * Math.PI) / 180;
    return [
      { x: 200, y: 200 },
      { x: 200 + Math.cos(rad) * len, y: 200 - Math.sin(rad) * len }
    ];
  };

  // Grounded Punch (facing right)
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(0), targetFacing: 1 }).moveKey, 'CROSS');
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(42), targetFacing: 1 }).moveKey, 'SUPERMAN');
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(90), targetFacing: 1 }).moveKey, 'UPPERCUT');
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(140), targetFacing: 1 }).moveKey, 'HOOK');
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(180), targetFacing: 1 }).moveKey, 'RADIAL_PUNCH');
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(-42), targetFacing: 1 }).moveKey, 'ELBOW_SMASH');
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(-90), targetFacing: 1 }).moveKey, 'HAMMER_FIST');
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(-140), targetFacing: 1 }).moveKey, 'SPIN_BACKFIST');

  // Facing left mirrors forward/back
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(180), targetFacing: -1 }).moveKey, 'CROSS');
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(0), targetFacing: -1 }).moveKey, 'RADIAL_PUNCH');
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(138), targetFacing: -1 }).moveKey, 'SUPERMAN');

  // Grounded Kick (facing right)
  assert.equal(resolveSwipeMove({ button: 'kick', points: mkPts(0), targetFacing: 1 }).moveKey, 'FRONT_KICK');
  assert.equal(resolveSwipeMove({ button: 'kick', points: mkPts(42), targetFacing: 1 }).moveKey, 'DROP_KICK');
  assert.equal(resolveSwipeMove({ button: 'kick', points: mkPts(90), targetFacing: 1 }).moveKey, 'FLYING_KNEE');
  assert.equal(resolveSwipeMove({ button: 'kick', points: mkPts(140), targetFacing: 1 }).moveKey, 'ROUNDHOUSE');
  assert.equal(resolveSwipeMove({ button: 'kick', points: mkPts(180), targetFacing: 1 }).moveKey, 'SPIN_BACK_KICK');
  assert.equal(resolveSwipeMove({ button: 'kick', points: mkPts(-42), targetFacing: 1 }).moveKey, 'LOW_KICK');
  assert.equal(resolveSwipeMove({ button: 'kick', points: mkPts(-90), targetFacing: 1 }).moveKey, 'AXE_KICK');
  assert.equal(resolveSwipeMove({ button: 'kick', points: mkPts(-140), targetFacing: 1 }).moveKey, 'ROLLDOWN_KICK');

  // Curved radial arc gesture (pathLength >> netDist)
  const arcPts = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 1.35;
    arcPts.push({ x: 200 + Math.cos(a) * 65, y: 200 + Math.sin(a) * 65 });
  }
  assert.equal(resolveSwipeMove({ button: 'punch', points: arcPts, targetFacing: 1 }).moveKey, 'RADIAL_PUNCH');
  assert.equal(resolveSwipeMove({ button: 'kick', points: arcPts, targetFacing: 1 }).moveKey, 'SPIN_BACK_KICK');

  // Airborne swipes
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(30), targetFacing: 1, isGrounded: false }).moveKey, 'SUPERMAN');
  assert.equal(resolveSwipeMove({ button: 'punch', points: mkPts(-90), targetFacing: 1, isGrounded: false }).moveKey, 'AIR_PUNCH');
  assert.equal(resolveSwipeMove({ button: 'kick', points: mkPts(-80), targetFacing: 1, isGrounded: false }).moveKey, 'METEOR_DIVE');
  assert.equal(resolveSwipeMove({ button: 'kick', points: mkPts(180), targetFacing: 1, isGrounded: false }).moveKey, 'ROLLDOWN_KICK');
  assert.equal(resolveSwipeMove({ button: 'kick', points: mkPts(20), targetFacing: 1, isGrounded: false }).moveKey, 'JUMP_KICK');
});

test('Longer swipes strictly increase wind-up, duration, damage, knockback, hitboxRadius, reachExtend, and lunge', () => {
  const shortM = computeSwipeMetrics([{ x: 0, y: 0 }, { x: 65, y: 0 }], 720);
  const longM = computeSwipeMetrics([{ x: 0, y: 0 }, { x: 340, y: 0 }], 720);

  assert.equal(shortM.isSwipe, true);
  assert.equal(longM.isSwipe, true);
  assert.equal(shortM.isMaxCharged, false, 'Short swipe should not trigger max-charge auto-execute');
  assert.equal(longM.isMaxCharged, true, 'Long swipe reaching maxLen should flag isMaxCharged');
  assert.ok(shortM.durationMult < 1.0, 'Short swipe should be faster than base move duration');
  assert.ok(longM.power > shortM.power);
  assert.ok(longM.windupTime > shortM.windupTime);
  assert.ok(longM.durationMult > shortM.durationMult);
  assert.ok(longM.damageMult > shortM.damageMult);
  assert.ok(longM.knockbackMult > shortM.knockbackMult);
  assert.ok(longM.reachMult > shortM.reachMult);
  assert.ok(longM.hitboxScale > shortM.hitboxScale);
  assert.ok(longM.reachExtend > shortM.reachExtend);

  const shortSuper = buildScaledMove(MOVES.SUPERMAN, shortM);
  const longSuper = buildScaledMove(MOVES.SUPERMAN, longM);
  assert.ok(longSuper.windupDuration > shortSuper.windupDuration);
  assert.ok(longSuper.duration > shortSuper.duration);
  assert.ok(longSuper.damage > shortSuper.damage);
  assert.ok(longSuper.knockback > shortSuper.knockback);
  assert.ok(longSuper.hitboxRadius > shortSuper.hitboxRadius);
  assert.ok(longSuper.reachExtend > shortSuper.reachExtend);
  assert.ok(longSuper.lungeX > shortSuper.lungeX);
});

test('findSwipedEnemy detects crossing swipe paths and ignores misses', () => {
  const enemy = { name: 'BRAWLER' };
  const boxes = [{
    enemy,
    rect: { minX: 280, maxX: 360, minY: 160, maxY: 320, cx: 320, cy: 240 }
  }];

  const cross = findSwipedEnemy([{ x: 180, y: 240 }, { x: 420, y: 240 }], boxes);
  assert.ok(cross && cross.enemy === enemy);
  assert.ok(cross.crossPoint.x >= 280 && cross.crossPoint.x <= 360);

  const miss = findSwipedEnemy([{ x: 50, y: 50 }, { x: 200, y: 80 }], boxes);
  assert.equal(miss, null);
});

test('Fighter swipe wind-up blocks premature hits, launches after loading, and extends 3D reach', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), x: 0, z: 0 });
  const e = new Fighter({ name: 'BRAWLER', isPlayer: false, hp: 200, rig: createMockRig(), x: 1.0, z: 0 });
  p.rig.effectors.handR.position.set(0.8, 1.2, 0);
  p.rig.effectors.forearmR.position.set(0.3, 1.2, 0);
  p.rig.root.add(p.rig.effectors.handR, p.rig.effectors.forearmR);
  e.rig.joints.hips.position.set(0, 0.9, 0);
  e.rig.joints.head.position.set(0, 0.8, 0);
  p.syncTransform(1.0);
  e.syncTransform(1.0);
  p.rig.root.updateMatrixWorld(true);
  e.rig.root.updateMatrixWorld(true);

  const longM = computeSwipeMetrics([{ x: 0, y: 0 }, { x: 340, y: 0 }], 720);
  // Swipe allows SUPERMAN even before Skill Tree unlock
  const started = p.startMove('SUPERMAN', { fromSwipe: true, swipeMetrics: longM, targetEnemy: e });
  assert.equal(started, true);
  assert.ok(p.moveWindupTimer > 0.08 && p.moveWindupTimer <= 0.18, `Long swipe wind-up should be snappy (got ${p.moveWindupTimer})`);
  assert.equal(p.pendingMoveLaunch, true);

  // During wind-up, resolveAttacks must NOT deal damage
  const startHp = e.hp;
  resolveAttacks(p, [e]);
  assert.equal(e.hp, startHp, 'Must not deal damage during wind-up loading phase');

  // Step through wind-up until launch fires
  for (let i = 0; i < 40; i++) {
    p.update(0.016, -20, 20);
    if (!p.pendingMoveLaunch) break;
  }
  assert.equal(p.pendingMoveLaunch, false, 'Launch should trigger once wind-up completes');
  assert.ok(Math.abs(p.vel.x) > MOVES.SUPERMAN.lungeX, 'Charged lunge speed should exceed base move');

  // Hitbox reach extension check
  p.rig.root.updateMatrixWorld(true);
  const baseHb = getAttackHitbox(p, MOVES.CROSS);
  const scaledHb = getAttackHitbox(p, p.currentMove);
  assert.ok(
    scaledHb.curr.distanceTo(scaledHb.origin) > baseHb.curr.distanceTo(baseHb.origin),
    'Charged swipe hitbox must physically extend further than unscaled hitbox'
  );
});

// 9. Anti-click-spam rate limit & enemy counter knockdown tests
test('Simple click rate limit rejects rapid clicks until CLICK_HIT_COOLDOWN elapses, while swipes are unaffected', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), x: 0, z: 0 });
  assert.equal(p.startMove('QUICK_JAB', { fromClick: true }), true);
  assert.ok(p.clickCooldown > 0);
  // Rapid second simple click must be rejected
  assert.equal(p.startMove('QUICK_KICK', { fromClick: true }), false);

  // Swipe attack bypasses simple click cooldown
  const swipeM = computeSwipeMetrics([{ x: 0, y: 0 }, { x: 140, y: 0 }], 720);
  assert.equal(p.startMove('CROSS', { fromSwipe: true, swipeMetrics: swipeM }), true);

  // After cooldown elapses, simple click is accepted again
  p.update(CLICK_HIT_COOLDOWN + 0.02, -20, 20);
  assert.equal(p.clickCooldown, 0);
  assert.equal(p.startMove('QUICK_JAB', { fromClick: true }), true);
});

test('Spamming CLICK_SPAM_THRESHOLD simple click hits triggers enemy counter knockdown to the ground', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, hp: 150, rig: createMockRig(), x: 0, z: 0 });
  const e = new Fighter({ name: 'BRAWLER', isPlayer: false, hp: 200, rig: createMockRig(), x: 1.0, z: 0 });
  const clickMove = { ...MOVES.QUICK_JAB, fromClick: true };

  // First (threshold - 1) hits do not trigger counter
  for (let i = 0; i < CLICK_SPAM_THRESHOLD - 1; i++) {
    e.takeDamage(clickMove.damage, p, clickMove);
    assert.equal(p.hp, 150, `Player should not be countered on click hit ${i + 1}`);
    assert.equal(p.consecutiveClickHits, i + 1);
  }

  // Threshold-th click hit triggers enemy counter knockdown
  e.takeDamage(clickMove.damage, p, clickMove);
  assert.ok(p.hp < 150, 'Counter must deal damage to player');
  assert.equal(p.consecutiveClickHits, 0, 'Spam streak must reset after counter');
  assert.equal(p.state, 'LAUNCHED', 'Counter must launch player into knockdown arc');
  assert.equal(p.grounded, false);
  assert.equal(e.state, 'ATTACK', 'Enemy should play counter attack animation');

  // Step until player lands into KNOCKDOWN
  let sawKnockdown = false;
  for (let i = 0; i < 120; i++) {
    p.update(0.016, -20, 20);
    if (p.state === 'KNOCKDOWN') {
      sawKnockdown = true;
      break;
    }
  }
  assert.equal(sawKnockdown, true, 'Countered player must drop to the ground into KNOCKDOWN');
  assert.equal(p.pos.y, 0);
});

test('Performing a swipe attack resets the consecutive simple-click spam streak', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, hp: 150, rig: createMockRig(), x: 0, z: 0 });
  const e = new Fighter({ name: 'BRAWLER', isPlayer: false, hp: 200, rig: createMockRig(), x: 1.0, z: 0 });
  const clickMove = { ...MOVES.QUICK_JAB, fromClick: true };

  for (let i = 0; i < CLICK_SPAM_THRESHOLD - 1; i++) {
    e.takeDamage(clickMove.damage, p, clickMove);
  }
  assert.equal(p.consecutiveClickHits, CLICK_SPAM_THRESHOLD - 1);

  // Mix in a swipe hit -> streak resets
  const swipeM = computeSwipeMetrics([{ x: 0, y: 0 }, { x: 160, y: 0 }], 720);
  const swipeMove = buildScaledMove(MOVES.CROSS, swipeM);
  e.takeDamage(swipeMove.damage, p, swipeMove);
  assert.equal(p.consecutiveClickHits, 0);

  // One more simple click after swipe must NOT trigger counter
  e.takeDamage(clickMove.damage, p, clickMove);
  assert.equal(p.hp, 150);
  assert.equal(p.consecutiveClickHits, 1);
});

// 10. Randomized Street Events & Blocking Obstacles tests
function makeSeededRng(seed = 12345) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('All 5 campaign levels define valid events configurations with scaled progression', () => {
  for (const lvl of LEVELS) {
    assert.ok(lvl.events, `Level ${lvl.id} must define events config`);
    assert.ok(Array.isArray(lvl.events.obstacleCount) && lvl.events.obstacleCount.length === 2);
    assert.ok(lvl.events.obstacleCount[0] >= 2 && lvl.events.obstacleCount[1] >= lvl.events.obstacleCount[0]);
    assert.ok(lvl.events.carChance > 0 && lvl.events.carChance < 1);
    assert.ok(lvl.events.eventInterval[0] > 0 && lvl.events.eventInterval[1] >= lvl.events.eventInterval[0]);
    assert.ok(lvl.events.initialDelay[0] > 0 && lvl.events.initialDelay[1] >= lvl.events.initialDelay[0]);
    assert.ok(lvl.events.carSpeed[0] > 0 && lvl.events.carSpeed[1] >= lvl.events.carSpeed[0]);
    assert.ok(lvl.events.carWarnTime > 0.5 && lvl.events.carDamage > 0);
    assert.ok(lvl.events.fallWarnTime > 0.25 && lvl.events.fallBurstMax >= 1 && lvl.events.fallDamage > 0);
  }
  assert.ok(LEVELS[4].events.carSpeed[0] > LEVELS[0].events.carSpeed[0], 'Level 5 cars should be faster than Level 1');
  assert.ok(LEVELS[4].events.carDamage > LEVELS[0].events.carDamage, 'Level 5 car damage should scale up');
});

test('generateLevelObstacles spreads cars and dumpsters evenly without overlap and keeps spawn clear', () => {
  for (const lvl of LEVELS) {
    const rng = makeSeededRng(1000 + lvl.id * 77);
    const obs = generateLevelObstacles(lvl, rng);
    assert.ok(obs.length >= lvl.events.obstacleCount[0] && obs.length <= lvl.events.obstacleCount[1]);
    assert.ok(obs.some((o) => o.kind === 'car'), `Level ${lvl.id} should include street cars`);
    assert.ok(obs.some((o) => o.kind === 'dumpster'), `Level ${lvl.id} should include dumpsters`);

    for (let i = 0; i < obs.length; i++) {
      const a = obs[i];
      // Player spawn (-2, 0) must stay clear
      assert.ok(Math.hypot(a.x - (-2.0), a.z) >= 2.35, `Level ${lvl.id} obstacle ${a.id} too close to spawn`);

      // At least 1.5 units walkable corridor on at least one Z side
      const topClear = (a.z - a.halfD) - LANE_MIN_Z;
      const botClear = LANE_MAX_Z - (a.z + a.halfD);
      assert.ok(
        Math.max(topClear, botClear) >= 1.5,
        `Level ${lvl.id} obstacle ${a.id} blocks full street width (top=${topClear.toFixed(2)}, bot=${botClear.toFixed(2)})`
      );

      // Non-overlapping horizontal spacing
      for (let j = i + 1; j < obs.length; j++) {
        const b = obs[j];
        const distX = Math.abs(b.x - a.x);
        assert.ok(distX >= a.halfW + b.halfW + 0.9, `Level ${lvl.id} obstacles ${a.id} & ${b.id} overlap (${distX.toFixed(2)})`);
      }
    }
  }

  // Different RNG seeds produce randomized layouts
  const layoutA = generateLevelObstacles(LEVELS[0], makeSeededRng(11));
  const layoutB = generateLevelObstacles(LEVELS[0], makeSeededRng(9999));
  const diff = layoutA.length !== layoutB.length ||
    layoutA.some((o, i) => Math.abs(o.x - layoutB[i].x) > 0.1 || o.kind !== layoutB[i].kind || o.band !== layoutB[i].band);
  assert.equal(diff, true, 'Obstacle layouts should randomize across runs');
});

test('resolveObstacleCollisions blocks grounded fighters and lets high jumpers vault over', () => {
  const obs = [{ x: 0, z: 0, halfW: 1.0, halfD: 0.65, height: 1.2 }];
  const grounded = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), x: 0.2, z: 0 });
  resolveObstacleCollisions([grounded], obs, -10, 10);
  const clearX = Math.abs(grounded.pos.x) >= obs[0].halfW + 0.35;
  const clearZ = Math.abs(grounded.pos.z) >= obs[0].halfD + 0.35;
  assert.equal(clearX || clearZ, true, 'Grounded fighter must be pushed outside obstacle footprint');

  const jumper = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), x: 0.2, z: 0 });
  jumper.pos.y = 1.4;
  resolveObstacleCollisions([jumper], obs, -10, 10);
  assert.equal(jumper.pos.x, 0.2, 'High-jumping fighter must vault cleanly over obstacle');
  assert.equal(jumper.pos.z, 0);
});

test('updateEnemyAI steers laterally in Z around a blocking obstacle', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), x: 4.0, z: 0 });
  const e = new Fighter({ name: 'BRAWLER', isPlayer: false, speed: 3.0, rig: createMockRig(), x: -2.0, z: 0 });
  const obstacles = [{ x: 0.0, z: 0.0, halfW: 1.0, halfD: 0.62, height: 1.12 }];

  updateEnemyAI({
    enemy: e,
    player: p,
    enemies: [e],
    isPrimaryAttacker: true,
    diff: LEVELS[0].difficulty,
    levelId: 1,
    enemyGlobalAttackCooldown: 1.0,
    onEnemyAttack: () => {},
    obstacles
  });

  assert.equal(e.state, 'WALK');
  assert.ok(Math.abs(e.vel.z) > 1.0, `Enemy should steer laterally around obstacle (vel.z=${e.vel.z})`);
});

test('Driving car event warns, drives both ways, hits both player & enemies once, and is dodgeable', () => {
  const scene = new THREE.Scene();
  const mgr = createLevelEventManager({ scene, rng: makeSeededRng(42) });
  mgr.setupLevel(LEVELS[0]);

  const p = new Fighter({ name: 'MIKE', isPlayer: true, hp: 150, rig: createMockRig(), x: 0, z: 0.5 });
  const e = new Fighter({ name: 'THUG', isPlayer: false, hp: 120, rig: createMockRig(), x: 1.8, z: 0.5 });
  const roller = new Fighter({ name: 'DODGER', isPlayer: true, hp: 150, rig: createMockRig(), x: -1.5, z: 0.5 });
  roller.state = 'ROLL';

  // Eastbound car (dir = +1)
  const car1 = mgr.spawnDrivingCar({ cameraX: 0, dir: 1, laneZ: 0.5, level: LEVELS[0] });
  assert.equal(car1.phase, 'WARNING');
  assert.ok(car1.warningMesh, 'Warning lane indicator must be present before car arrives');

  // Step through warning & driving pass
  for (let i = 0; i < 240; i++) {
    mgr.update(0.02, {
      timeSec: i * 0.02,
      cameraX: 0,
      arenaMinX: -8.5,
      arenaMaxX: 8.5,
      fighters: [p, e, roller],
      zoneActive: true,
      allowSpawns: false
    });
  }

  assert.equal(p.hp, 150 - LEVELS[0].events.carDamage, 'Car must hit player once per pass');
  assert.equal(e.hp, 120 - LEVELS[0].events.carDamage, 'Car must hit enemy once per pass');
  assert.equal(p.state, 'LAUNCHED', 'Car must launch player');
  assert.equal(e.state, 'LAUNCHED', 'Car must launch enemy');
  assert.equal(roller.hp, 150, 'Rolling player must dodge car');
  assert.ok(roller.chi > 0, 'Dodging car must grant CHI');
  assert.equal(mgr.getDrivingCars().length, 0, 'Car must clean up after leaving view');

  // Westbound car (dir = -1) hits blocking player because cars are unblockable
  const blocker = new Fighter({ name: 'MIKE', isPlayer: true, hp: 150, rig: createMockRig(), x: 0, z: -0.5 });
  blocker.state = 'BLOCK';
  const car2 = mgr.spawnDrivingCar({ cameraX: 0, dir: -1, laneZ: -0.5, level: LEVELS[0] });
  assert.equal(car2.dir, -1);
  for (let i = 0; i < 240; i++) {
    mgr.update(0.02, {
      timeSec: i * 0.02,
      cameraX: 0,
      arenaMinX: -8.5,
      arenaMaxX: 8.5,
      fighters: [blocker],
      zoneActive: true,
      allowSpawns: false
    });
  }
  assert.equal(blocker.hp, 150 - LEVELS[0].events.carDamage, 'Speeding car must be unblockable');

  // Clear driving lane avoids static obstacles
  const laneObstacles = [
    { x: 0, z: -1.6, halfW: 1.7, halfD: 0.7, height: 1.35 },
    { x: 2, z: 0.0, halfW: 1.0, halfD: 0.62, height: 1.12 }
  ];
  const chosenLane = selectClearDrivingLane(laneObstacles, 0, makeSeededRng(7));
  for (const obs of laneObstacles) {
    assert.ok(
      Math.abs(chosenLane - obs.z) >= obs.halfD + 0.76,
      `Chosen lane ${chosenLane.toFixed(2)} must clear obstacle at z=${obs.z}`
    );
  }
});

test('Falling flower pots & trash show growing shadow indicator, hit inside radius, and allow blocking', () => {
  const scene = new THREE.Scene();
  const mgr = createLevelEventManager({ scene, rng: makeSeededRng(101) });
  mgr.setupLevel(LEVELS[0]);

  const pIn = new Fighter({ name: 'MIKE', isPlayer: true, hp: 150, rig: createMockRig(), x: 0.1, z: 0.1 });
  const eIn = new Fighter({ name: 'THUG', isPlayer: false, hp: 100, rig: createMockRig(), x: -0.2, z: 0.0 });
  const pOut = new Fighter({ name: 'SAFE', isPlayer: true, hp: 150, rig: createMockRig(), x: 3.5, z: 1.5 });
  const pBlock = new Fighter({ name: 'BLOCKER', isPlayer: true, hp: 150, rig: createMockRig(), x: 0.0, z: 0.25 });
  pBlock.state = 'BLOCK';

  const obj = mgr.spawnFallingObject({ kind: 'flower_pot', x: 0, z: 0, delay: 0, level: LEVELS[0] });
  assert.equal(obj.phase, 'TELEGRAPH');
  assert.equal(obj.shadowMesh.visible, true, 'Ground shadow indicator must be visible during telegraph');
  const startShadowScale = obj.shadow.shadowDisc.scale.x;

  let sawFallingGrowth = false;
  for (let i = 0; i < 160; i++) {
    mgr.update(0.02, {
      timeSec: i * 0.02,
      cameraX: 0,
      arenaMinX: -8.5,
      arenaMaxX: 8.5,
      fighters: [pIn, eIn, pOut, pBlock],
      zoneActive: true,
      allowSpawns: false
    });
    if (obj.phase === 'FALLING' && obj.shadow.shadowDisc.scale.x > startShadowScale + 0.35) {
      sawFallingGrowth = true;
    }
    if (mgr.getFallingObjects().length === 0) break;
  }

  assert.equal(sawFallingGrowth, true, 'Shadow indicator must grow as object falls');
  assert.equal(pIn.hp, 150 - LEVELS[0].events.fallDamage, 'Player inside shadow must take full falling damage');
  assert.equal(eIn.hp, 100 - LEVELS[0].events.fallDamage, 'Enemy inside shadow must take full falling damage');
  assert.equal(pOut.hp, 150, 'Fighter outside shadow radius must take 0 damage');
  const expectedChip = Math.max(1, Math.round(LEVELS[0].events.fallDamage * 0.4));
  assert.equal(pBlock.hp, 150 - expectedChip, 'Blocking must reduce falling object damage to 40% chip');
  assert.equal(mgr.getFallingObjects().length, 0, 'Falling object must clean up after impact');
});

test('Hazard danger and campaign difficulty strictly escalate across all 9 levels', () => {
  assert.ok(LEVELS[0].events.carDamage >= 40, 'Level 1 cars should be dangerous (>= 40 dmg)');
  assert.ok(LEVELS[0].events.fallDamage >= 22, 'Level 1 falling objects should be dangerous (>= 22 dmg)');
  assert.equal(LEVELS[4].zones.length, 3, 'Level 5 should have 3 zones');
  assert.ok(
    LEVELS[4].zones[2].spawns.some((s) => s.name === 'LORD VEX' && s.type === 'boss'),
    'Level 5 zone 3 must be the LORD VEX boss fight'
  );
  assert.equal(LEVELS[5].zones.length, 3, 'Level 6 should have 3 zones');
  assert.ok(
    LEVELS[5].zones[2].spawns.some((s) => s.name === 'BIG MAC' && s.type === 'boss'),
    'Level 6 zone 3 must be the BIG MAC boss fight'
  );
  assert.equal(LEVELS[6].zones.length, 3, 'Level 7 should have 3 zones');
  assert.ok(
    LEVELS[6].zones[2].spawns.some((s) => s.name === 'FOREMAN KANE' && s.type === 'boss'),
    'Level 7 zone 3 must be the FOREMAN KANE boss fight'
  );
  assert.equal(LEVELS[7].zones.length, 3, 'Level 8 should have 3 zones');
  assert.ok(
    LEVELS[7].zones[2].spawns.some((s) => s.name === 'SLUDGE KING' && s.type === 'boss'),
    'Level 8 zone 3 must be the SLUDGE KING boss fight'
  );
  assert.equal(LEVELS[8].zones.length, 3, 'Level 9 finale should have 3 zones');
  assert.ok(
    LEVELS[8].zones[1].spawns.some((s) => s.name === 'RAILBREAKER' && s.type === 'boss'),
    'Level 9 zone 2 must include the RAILBREAKER portal mini-boss'
  );
  assert.ok(
    LEVELS[8].zones[2].spawns.some((s) => s.name === 'IRON CONDUCTOR' && s.type === 'boss'),
    'Level 9 zone 3 must be the IRON CONDUCTOR final boss fight'
  );

  for (let i = 1; i < LEVELS.length; i++) {
    const prev = LEVELS[i - 1];
    const curr = LEVELS[i];
    assert.ok(curr.difficulty.hpMult > prev.difficulty.hpMult, `L${curr.id} hpMult should increase`);
    assert.ok(curr.difficulty.speedMult > prev.difficulty.speedMult, `L${curr.id} speedMult should increase`);
    assert.ok(curr.difficulty.dmgMult > prev.difficulty.dmgMult, `L${curr.id} dmgMult should increase`);
    assert.ok(curr.difficulty.blockChance > prev.difficulty.blockChance, `L${curr.id} blockChance should increase`);
    assert.ok(curr.difficulty.cooldownMult < prev.difficulty.cooldownMult, `L${curr.id} cooldownMult should decrease`);
    assert.ok(curr.difficulty.globalGap < prev.difficulty.globalGap, `L${curr.id} globalGap should decrease`);
    assert.ok(curr.difficulty.zoneHeal < prev.difficulty.zoneHeal, `L${curr.id} zoneHeal should decrease`);
    assert.ok(curr.events.carDamage > prev.events.carDamage, `L${curr.id} carDamage should increase`);
    assert.ok(curr.events.fallDamage > prev.events.fallDamage, `L${curr.id} fallDamage should increase`);
    assert.ok(curr.events.carWarnTime < prev.events.carWarnTime, `L${curr.id} carWarnTime should tighten`);
    assert.ok(curr.events.eventInterval[0] < prev.events.eventInterval[0], `L${curr.id} eventInterval should tighten`);
  }
});

test('Swipe colors shift smoothly by damage and sync to 3D limb trails', () => {
  const light = getDamageSwipeColor(8);
  const medium = getDamageSwipeColor(16);
  const heavy = getDamageSwipeColor(24);
  const brutal = getDamageSwipeColor(34);
  const lethal = getDamageSwipeColor(48);

  assert.equal(light.tier, 'LIGHT');
  assert.equal(medium.tier, 'MEDIUM');
  assert.equal(heavy.tier, 'HEAVY');
  assert.equal(brutal.tier, 'BRUTAL');
  assert.equal(lethal.tier, 'LETHAL');

  const uniqueHexes = new Set([light.hex, medium.hex, heavy.hex, brutal.hex, lethal.hex]);
  assert.equal(uniqueHexes.size, 5, 'Each damage tier should have a distinct swipe color');

  const shortM = computeSwipeMetrics([{ x: 0, y: 0 }, { x: 65, y: 0 }], 720);
  const longM = computeSwipeMetrics([{ x: 0, y: 0 }, { x: 340, y: 0 }], 720);
  const shortDmg = estimateSwipeDamage(MOVES.CROSS, shortM);
  const longDmg = estimateSwipeDamage(MOVES.CROSS, longM);
  assert.ok(longDmg > shortDmg, 'Longer swipes must estimate higher damage');

  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), x: 0, z: 0 });
  const boosted = new Set(['heavy_knuckles']);
  p.applyUnlockedSkills(boosted, false);
  const boostedDmg = estimateSwipeDamage(MOVES.CROSS, longM, p);
  assert.ok(boostedDmg > longDmg, 'Skill modifiers must increase estimated swipe damage');

  p.startMove('CROSS', { fromSwipe: true, swipeMetrics: longM });
  const expectedFinalDmg = p.computeMoveDamage(p.currentMove);
  assert.equal(
    p.currentMove.trailColor,
    getDamageSwipeColor(expectedFinalDmg).hex,
    '3D limb trailColor must match damage-based swipe color'
  );
});

// =========================================================================
// Sifu 3rd-Person Combat & Open Field Mode Tests
// =========================================================================

// 33. Sifu Aging system glass-cannon trade-off & permanent death past 70
test('Sifu Aging system scales HP down, damage up, increments death counter, and ends past age 70', () => {
  const young = getAgingStats(20);
  const older = getAgingStats(50);
  const elder = getAgingStats(65);
  assert.ok(young.maxHp > older.maxHp && older.maxHp > elder.maxHp, 'Max HP must drop with age');
  assert.ok(young.dmgMult < older.dmgMult && older.dmgMult < elder.dmgMult, 'Damage multiplier must increase with age');
  assert.equal(young.coinsLeft, 5);
  assert.ok(elder.coinsLeft < young.coinsLeft);

  let age = 20;
  let counter = 0;
  const r1 = applySifuDeath(age, counter);
  assert.equal(r1.diedPermanently, false);
  assert.equal(r1.newAge, 21);
  assert.equal(r1.newDeathCounter, 1);

  const r2 = applySifuDeath(r1.newAge, r1.newDeathCounter);
  assert.equal(r2.newAge, 23);
  assert.equal(r2.newDeathCounter, 2);

  const r3 = applySifuDeath(68, 4);
  assert.equal(r3.diedPermanently, true, 'Crossing past age 70 must trigger permanent defeat');
});

// 34. RMB Parry reflects stagger onto attacker with zero damage and never breaks player guard
test('Sifu RMB Parry staggers attacker, deals zero HP damage, and never breaks player guard', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), mode3D: true, maxStructure: 100 });
  const e = new Fighter({ name: 'FOE', isPlayer: false, rig: createMockRig(), mode3D: true, maxStructure: 60 });
  p.state = 'BLOCK';
  p.parryWindow = 0.28;
  p.structure = 98;
  e.structure = 35;

  let deflected = false;
  let broke = false;
  const res = resolveSifuHit({
    target: p,
    attacker: e,
    move: SIFU_MOVES.ENEMY_HEAVY_HOOK,
    amount: 24,
    onDeflect: () => { deflected = true; },
    onStructureBreak: () => { broke = true; }
  });

  assert.equal(res.outcome, 'deflect');
  assert.equal(deflected, true);
  assert.equal(broke, true);
  assert.equal(p.hp, p.maxHp, 'Parry must deal zero HP damage');
  assert.ok(p.counterWindow > 0, 'Parry must open Counter-Strike window');
  assert.equal(e.state, 'STAGGERED', 'Staggered enemy must enter STAGGERED finisher state');
});

// 35. Forgiving RMB Block cleanly absorbs ALL attack types with 0 damage; Space Dodge evades cleanly
test('Sifu RMB Block absorbs high, low, and heavy attacks with 0 damage and Space Dodge evades cleanly', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), mode3D: true, maxStructure: 100 });
  const e = new Fighter({ name: 'FOE', isPlayer: false, rig: createMockRig(), mode3D: true, maxStructure: 100 });

  p.state = 'BLOCK';
  p.parryWindow = 0;
  p.structure = 95;
  const hpBefore = p.hp;

  assert.equal(resolveSifuHit({ target: p, attacker: e, move: SIFU_MOVES.ENEMY_CROSS, amount: 14 }).outcome, 'block');
  assert.equal(resolveSifuHit({ target: p, attacker: e, move: SIFU_MOVES.ENEMY_LOW_SWEEP, amount: 16 }).outcome, 'block');
  assert.equal(resolveSifuHit({ target: p, attacker: e, move: SIFU_MOVES.ENEMY_HEAVY_AXE, amount: 28 }).outcome, 'block');
  assert.equal(p.hp, hpBefore, 'Holding RMB must take zero HP damage against all attacks');
  assert.equal(p.state, 'BLOCK', 'Player guard must never break from blocking');

  // Space Dodge (DASH) evades cleanly
  p.state = 'DASH';
  assert.equal(resolveSifuHit({ target: p, attacker: e, move: SIFU_MOVES.ENEMY_HEAVY_HOOK, amount: 24 }).outcome, 'dash_dodge');
});

// 36. LMB 5-hit beat-'em-up combo finishers are AoE & smash through blocking enemies
test('Sifu LMB 5-hit combo has AoE finishers on hits 4 & 5 that shatter enemy blocks', () => {
  assert.equal(SIFU_MOVES.SIFU_LIGHT_4.aoe, true, 'LMB hit 4 must cleave nearby crowds');
  assert.equal(SIFU_MOVES.SIFU_LIGHT_5.aoe, true, 'LMB hit 5 must cleave nearby crowds');
  assert.equal(SIFU_MOVES.SIFU_LIGHT_4.unblockable, true, 'LMB hit 4 must crush enemy guard');
  assert.equal(SIFU_MOVES.SIFU_LIGHT_5.unblockable, true, 'LMB hit 5 must crush enemy guard');

  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), mode3D: true, maxStructure: 100 });
  const e = new Fighter({ name: 'FOE', isPlayer: false, rig: createMockRig(), mode3D: true, maxStructure: 50 });
  e.state = 'BLOCK';
  e.structure = 30;
  const enemyHpBefore = e.hp;

  const res = resolveSifuHit({
    target: e,
    attacker: p,
    move: SIFU_MOVES.SIFU_LIGHT_4,
    amount: SIFU_MOVES.SIFU_LIGHT_4.damage
  });
  assert.equal(res.outcome, 'structure_break', 'AoE finisher must smash guard and stagger enemy');
  assert.ok(e.hp < enemyHpBefore, 'Guard-crushing finisher must deal HP damage');
  assert.equal(e.state, 'STAGGERED');
});

// 37. Full 360° 3D movement, circular arena bounds, and arbitrary-angle hitbox detection
test('3D Sifu fighter moves along 360° yaw, clamps to circular field, and hits along -Z axis', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), mode3D: true, x: 0, z: 0, yaw: Math.PI });
  const e = new Fighter({ name: 'FOE', isPlayer: false, rig: createMockRig(), mode3D: true, x: 0, z: -0.95 });

  // Place player beyond circular radius and verify clamping
  p.pos.set(40, 0, 40);
  p.update(0.016, -SIFU_ARENA_RADIUS, SIFU_ARENA_RADIUS);
  assert.ok(Math.hypot(p.pos.x, p.pos.z) <= SIFU_ARENA_RADIUS + 0.01, '3D fighter must stay inside circular open field');

  // Verify 3D limb hitbox hits target placed along -Z (pure depth axis)
  p.pos.set(0, 0, 0);
  p.yaw = Math.PI; // Facing -Z
  p.syncTransform(1.0);
  e.syncTransform(1.0);
  p.rig.effectors.forearmL.position.set(0, 1.2, -0.35);
  p.rig.effectors.handL.position.set(0, 1.2, -0.85);
  p.rig.root.updateMatrixWorld(true);
  e.rig.root.updateMatrixWorld(true);

  const hb = {
    isAoe: false,
    origin: new THREE.Vector3(0, 1.2, -0.35),
    curr: new THREE.Vector3(0, 1.2, -0.85),
    prev: new THREE.Vector3(0, 1.2, -0.35),
    radius: 0.28
  };
  const hurt = { a: new THREE.Vector3(0, 0.2, -0.95), b: new THREE.Vector3(0, 1.6, -0.95), radius: 0.33 };
  const hitRes = checkHitboxVsHurtbox(hb, hurt, true);
  assert.equal(hitRes.hit, true, '3D hitbox must register hits cleanly along -Z compass axis');
});

// 38. Open Field Stage headless construction, weapon spawns, and Sifu wave definitions
test('Open Field stage runs headless with ground weapons and all 5 Sifu waves are valid', () => {
  const scene = new THREE.Scene();
  const field = createOpenFieldStage(scene);
  field.setVisible(true);
  field.spawnInitialWeapons();
  assert.ok(field.getFieldWeapons().length >= 5, 'Open Field must spawn initial improvised weapons');

  const firstWep = field.getFieldWeapons()[0];
  const found = field.findNearbyWeapon(firstWep.pos, 1.5);
  assert.equal(found, firstWep, 'findNearbyWeapon must locate ground weapon within reach');
  const taken = field.takeWeapon(found);
  assert.ok(taken && taken.durabilityLeft > 0, 'takeWeapon must return equipped weapon with durability');

  field.update(0.016, 1.25);

  assert.equal(SIFU_WAVES.length, 5, 'Open Field should define 5 waves');
  SIFU_WAVES.forEach((w, idx) => {
    assert.equal(w.wave, idx + 1);
    assert.ok(w.spawns.length >= 3, `Wave ${w.wave} must have multiple enemies`);
  });
  assert.ok(SIFU_WAVES[4].spawns.some((s) => s.isBoss), 'Final wave must include the Grandmaster boss');
});

// 39. Elevated pulled-back Sifu 3rd-person camera framing & Throw Aim/Takedown zoom
test('Sifu 3rd-person camera sits pulled back and elevated, and zooms on Throw Aim/Takedown', () => {
  const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.35, 130);
  const sifuCam = createSifuCamera(cam);
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), mode3D: true, x: 2, z: -3 });
  sifuCam.reset(p.pos, 0);

  const fwd = sifuCam.getCameraForwardXZ();
  const right = sifuCam.getCameraRightXZ();
  assert.ok(Math.abs(fwd.x * right.x + fwd.z * right.z) < 1e-6, 'Camera forward and right XZ must be perpendicular');

  for (let i = 0; i < 40; i++) sifuCam.update(0.03, { player: p, aimingActive: false });
  const normalDist = cam.position.distanceTo(new THREE.Vector3(p.pos.x, p.pos.y + 1.48, p.pos.z));
  assert.ok(normalDist >= 5.5, `Camera must be pulled back >= 5.5 units (got ${normalDist.toFixed(2)})`);
  assert.ok(cam.position.y >= 3.0, `Camera must be elevated >= 3.0 units (got ${cam.position.y.toFixed(2)})`);

  for (let i = 0; i < 40; i++) sifuCam.update(0.03, { player: p, aimingActive: true });
  const aimDist = cam.position.distanceTo(new THREE.Vector3(p.pos.x, p.pos.y + 1.52, p.pos.z));
  assert.ok(aimDist < normalDist - 0.8, 'MMB Throw Aim must zoom the camera closer over the shoulder');
});

// 40. Sifu 360° Enemy AI stays active (strafes on cooldown, chains combos briskly)
test('Sifu 360° Enemy AI launches telegraphed chains with short links and strafes instead of freezing', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), mode3D: true, x: 0, z: 0 });
  const e = new Fighter({ name: 'KICKER', isPlayer: false, archetype: 'kickboxer', rig: createMockRig(), mode3D: true, x: 0, z: -1.3 });
  e.aiCooldown = 0;
  let attacked = false;
  updateSifuEnemyAI({
    enemy: e,
    player: p,
    enemies: [e],
    isPrimary: true,
    slotIndex: 0,
    slotTotal: 1,
    waveCfg: SIFU_WAVES[0],
    globalCooldown: 0,
    onEnemyAttack: () => { attacked = true; },
    dt: 0.016
  });
  assert.equal(attacked, true, 'Primary Sifu enemy within range must launch a telegraphed attack');
  assert.equal(e.state, 'ATTACK');
  assert.ok(e.moveWindupTimer > 0, 'Sifu enemy attack must begin with a readable telegraph windup');
  assert.ok(e.aiCooldown <= 0.15, 'Multi-hit enemy chain must use a short link delay instead of stalling');

  // Enemy in range while on cooldown must actively strafe (WALK), never freeze in IDLE
  e.state = 'IDLE';
  e.currentMove = null;
  e.comboQueue = [];
  e.aiCooldown = 0.8;
  updateSifuEnemyAI({
    enemy: e,
    player: p,
    enemies: [e],
    isPrimary: true,
    slotIndex: 0,
    slotTotal: 1,
    waveCfg: SIFU_WAVES[0],
    globalCooldown: 0.5,
    onEnemyAttack: () => {},
    dt: 0.016
  });
  assert.equal(e.state, 'WALK', 'Primary enemy waiting on cooldown must strafe instead of freezing in IDLE');
  assert.ok(Math.hypot(e.vel.x, e.vel.z) > 0.5, 'Strafing enemy must have active horizontal velocity');
});

// 41. Explicit Shift sprint speed in 3D mode & Focus completely removed
test('Sifu 3D movement sprints only when Shift is held and Focus moves are removed', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), mode3D: true, x: 0, z: 0 });
  for (let i = 0; i < 40; i++) p.applyGroundMovement3D(0, -1, false, 0.02);
  const walkSpeed = Math.hypot(p.vel.x, p.vel.z);
  assert.equal(p.isSprinting, false, 'Sustained walking must not auto-sprint in 3D mode');

  for (let i = 0; i < 40; i++) p.applyGroundMovement3D(0, -1, true, 0.02);
  const sprintSpeed = Math.hypot(p.vel.x, p.vel.z);
  assert.equal(p.isSprinting, true, 'Holding Shift must activate sprint in 3D mode');
  assert.ok(sprintSpeed > walkSpeed + 2.5, `Sprint speed (${sprintSpeed.toFixed(2)}) must clearly exceed walk speed (${walkSpeed.toFixed(2)})`);

  assert.equal(SIFU_MOVES.FOCUS_EYE_STRIKE, undefined, 'Focus Eye Strike must be removed');
  assert.equal(SIFU_MOVES.FOCUS_STRONG_SWEEP, undefined, 'Focus Strong Sweep must be removed');
  assert.equal(SIFU_MOVES.FOCUS_PALM_THRUST, undefined, 'Focus Crimson Palm must be removed');
  assert.ok(SIFU_MOVES.SIFU_LIGHT_5, 'Fluid 5-hit LMB combo finisher must exist');
  assert.ok(SIFU_MOVES.SIFU_SPRINT_KNEE, 'Sprinting Flying Knee gap-closer must exist');
});

// 42. Level 6 (RUST ROW) ghetto stage, street thug rig, homeless NPCs & shopping cart
test('Level 6 RUST ROW ghetto stage, thug rig, homeless NPCs, and shopping cart work headless', () => {
  const rustRow = LEVELS[5];
  assert.equal(rustRow.id, 6);
  assert.equal(rustRow.name, 'RUST ROW');
  assert.equal(rustRow.theme.district, 'ghetto');
  assert.ok(
    rustRow.zones.some((z) => z.spawns.some((s) => s.visual === 'thug')),
    'RUST ROW must spawn street thugs'
  );

  const sky = new THREE.Color(rustRow.theme.sky);
  const luma = 0.2126 * sky.r + 0.7152 * sky.g + 0.0722 * sky.b;
  assert.ok(luma > 0.35, `RUST ROW sky luminance (${luma.toFixed(2)}) must stay readable daylight`);

  // Street thug enemy rig
  const thugRig = createEnemyRig('thug', 1.04);
  assert.ok(thugRig.root && thugRig.joints.head && thugRig.joints.chest && thugRig.effectors.handR);

  // Homeless & loitering street thug civilian rigs + shopping cart
  HOMELESS_STYLES.forEach((style, idx) => {
    const rig = createCivilianRig(style, idx, 0.94);
    assert.ok(rig.root && rig.hips && rig.torso && rig.head);
    assert.equal(rig.faceKind, 'homeless');
  });
  STREET_THUG_STYLES.forEach((style, idx) => {
    const rig = createCivilianRig(style, idx, 0.98);
    assert.ok(rig.root && rig.hips && rig.torso && rig.head);
    assert.equal(rig.faceKind, 'thug');
  });
  const cart = createShoppingCart();
  assert.ok(cart && cart.children.length >= 10, 'Shopping cart must construct full 3D frame and contents');

  // Stage streaming in ghetto mode and clean switch back to city mode
  const scene = new THREE.Scene();
  const stage = createStageManager(scene, LEVELS[0].theme);
  stage.setTheme(rustRow.theme, 6);
  stage.update(0, 0.016, 1.0);
  stage.update(24, 0.016, 1.5);
  stage.update(-24, 0.016, 2.0);
  stage.updateBarriers(2.0, -8.5, 8.5, true, false);

  let foundFlames = false;
  let foundHomeless = false;
  let foundThugSpectator = false;
  let foundCartWalker = false;
  for (const obj of scene.children) {
    const refs = obj.userData?.animatedRefs;
    if (!refs) continue;
    if (refs.flames?.length > 0) foundFlames = true;
    if (refs.homeless?.length > 0) foundHomeless = true;
    if (refs.spectators?.some((s) => s.isThug)) foundThugSpectator = true;
    if (refs.walkers?.some((w) => w.pushingCart)) foundCartWalker = true;
  }
  assert.equal(foundFlames, true, 'Ghetto chunks must contain burn barrel flames');
  assert.equal(foundHomeless, true, 'Ghetto chunks must contain homeless NPCs');
  assert.equal(foundThugSpectator, true, 'Ghetto chunks must contain loitering street thugs');
  assert.equal(foundCartWalker, true, 'Ghetto chunks must contain a homeless cart-pusher');

  // Cleanly toggle visibility off & back on, then restore city theme
  stage.setVisible(false);
  stage.setVisible(true);
  stage.setTheme(LEVELS[0].theme, 1);
  stage.update(0, 0.016, 2.5);
  assert.ok(scene.children.length > 5);
});

// 43. Level 7 (IRON DEPOT) warehouse stage, loader rig, dock workers, forklifts & cargo hazards
test('Level 7 IRON DEPOT warehouse stage, loader rig, warehouse workers, forklifts, and cargo hazards work headless', () => {
  const depot = LEVELS[6];
  assert.equal(depot.id, 7);
  assert.equal(depot.name, 'IRON DEPOT');
  assert.equal(depot.theme.district, 'warehouse');
  assert.ok(
    depot.zones.some((z) => z.spawns.some((s) => s.visual === 'loader')),
    'IRON DEPOT must spawn dock loaders'
  );
  assert.ok(
    depot.zones[2].spawns.some((s) => s.name === 'FOREMAN KANE' && s.type === 'boss'),
    'IRON DEPOT final boss must be FOREMAN KANE'
  );

  const sky = new THREE.Color(depot.theme.sky);
  const luma = 0.2126 * sky.r + 0.7152 * sky.g + 0.0722 * sky.b;
  assert.ok(luma > 0.35, `IRON DEPOT sky luminance (${luma.toFixed(2)}) must stay readable daylight`);

  // Dock loader enemy rig
  const loaderRig = createEnemyRig('loader', 1.08);
  assert.ok(loaderRig.root && loaderRig.joints.head && loaderRig.joints.chest && loaderRig.effectors.handR);

  // Warehouse worker NPC rigs & hand-truck cart
  WAREHOUSE_WORKER_STYLES.forEach((style, idx) => {
    const rig = createCivilianRig(style, idx, 0.95);
    assert.ok(rig.root && rig.hips && rig.torso && rig.head);
  });
  const handTruck = createCargoHandTruck();
  assert.ok(handTruck && handTruck.children.length >= 8, 'Cargo hand-truck must construct frame, wheels, and crates');

  // Warehouse street props factory
  const factory = createStreetPropFactory(depot.theme);
  const fk = factory.createForklift(0xe8a820, 1);
  assert.ok(fk.group && fk.wheels.length === 4);
  const stack = factory.createCargoStack(0);
  assert.ok(stack.group && stack.halfW > 0);
  const crate = factory.createFallingProp('cargo_crate');
  assert.ok(crate.group && crate.radius > 0);
  const drum = factory.createFallingProp('oil_drum');
  assert.ok(drum.group && drum.radius > 0);

  // Warehouse events setup, forklift hazard & falling cargo
  const evScene = new THREE.Scene();
  const evMgr = createLevelEventManager({ scene: evScene, rng: makeSeededRng(77) });
  evMgr.setupLevel(depot);
  assert.ok(evMgr.getObstacles().length >= 5, 'Level 7 should populate warehouse blocking obstacles');
  const car = evMgr.spawnDrivingCar({ cameraX: 0, dir: 1, laneZ: 0.0, level: depot });
  assert.equal(car.isWarehouse, true);
  evMgr.spawnFallingObject({ kind: 'cargo_crate', x: 1.0, z: 0.0, delay: 0, level: depot });
  evMgr.spawnFallingObject({ kind: 'oil_drum', x: -1.0, z: 0.0, delay: 0, level: depot });
  evMgr.update(0.02, { timeSec: 0.02, cameraX: 0, arenaMinX: -8.5, arenaMaxX: 8.5, fighters: [], zoneActive: true, allowSpawns: false });

  // Stage streaming in warehouse mode and clean switching back to ghetto & city
  const scene = new THREE.Scene();
  const stage = createStageManager(scene, LEVELS[0].theme);
  stage.setTheme(depot.theme, 7);
  stage.update(0, 0.016, 1.0);
  stage.update(24, 0.016, 1.5);
  stage.update(-24, 0.016, 2.0);
  stage.updateBarriers(2.0, -8.5, 8.5, true, false);

  let foundHoistSwayer = false;
  let foundSpectator = false;
  let foundHandTruckWalker = false;
  for (const obj of scene.children) {
    const refs = obj.userData?.animatedRefs;
    if (!refs) continue;
    if (refs.swayers?.length > 0) foundHoistSwayer = true;
    if (refs.spectators?.length > 0) foundSpectator = true;
    if (refs.walkers?.some((w) => w.pushingCart)) foundHandTruckWalker = true;
  }
  assert.equal(foundHoistSwayer, true, 'Warehouse chunks should contain swaying overhead chain hoists');
  assert.equal(foundSpectator, true, 'Warehouse chunks should contain dock worker spectators');
  assert.equal(foundHandTruckWalker, true, 'Warehouse chunks should contain a worker pushing a hand-truck');

  stage.setVisible(false);
  stage.setVisible(true);
  stage.setTheme(LEVELS[5].theme, 6);
  stage.update(0, 0.016, 2.2);
  stage.setTheme(LEVELS[0].theme, 1);
  stage.update(0, 0.016, 2.5);
  assert.ok(scene.children.length > 5);
});

// 44. 5 new original enemy rigs with sculpted 3D held weapons
test('All 5 new enemy rigs build headless with attached 3D weapon geometry', () => {
  const specs = [
    { visual: 'skater', minWeapons: 1 },
    { visual: 'welder', minWeapons: 2 }, // Pipe wrench + hatch shield
    { visual: 'spark', minWeapons: 2 },  // Twin arc-stun batons
    { visual: 'ronin', minWeapons: 1 },  // Crimson street katana
    { visual: 'pyro', minWeapons: 1 }    // Forged foundry crowbar
  ];
  for (const s of specs) {
    const rig = createEnemyRig(s.visual, 1.0);
    assert.ok(rig.root && rig.joints.head && rig.joints.chest && rig.effectors.handR);
    assert.ok(Array.isArray(rig.weaponMeshes), `${s.visual} must expose weaponMeshes`);
    assert.ok(
      rig.weaponMeshes.length >= s.minWeapons,
      `${s.visual} expected >= ${s.minWeapons} weapon meshes, got ${rig.weaponMeshes.length}`
    );
    assert.ok(rig.weaponType, `${s.visual} must expose weaponType`);
    ['hit', 'counter', 'armor', 'throw', 'guardbreak', 'none'].forEach((mode) => rig.setFlash(mode));
  }
});

// 45. Progressive campaign unlocking of the 5 specialist enemy archetypes
test('Campaign levels unlock specialist weapon enemies progressively from Level 2 to Level 7', () => {
  const typesByLevel = LEVELS.map((lvl) => {
    const s = new Set();
    lvl.zones.forEach((z) => z.spawns.forEach((sp) => s.add(sp.type)));
    return s;
  });

  // Level 1 keeps classic onboarding enemies only
  ['skater', 'shielder', 'acrobat', 'bladesman', 'thrower'].forEach((t) => {
    assert.equal(typesByLevel[0].has(t), false, `Level 1 must not spawn ${t}`);
  });

  // Debut levels: 2=skater, 3=shielder, 4=acrobat, 5=bladesman, 6=thrower
  assert.equal(typesByLevel[1].has('skater'), true, 'skater must debut in Level 2');
  assert.equal(typesByLevel[1].has('shielder'), false, 'shielder must not appear before Level 3');
  assert.equal(typesByLevel[2].has('shielder'), true, 'shielder must debut in Level 3');
  assert.equal(typesByLevel[2].has('acrobat'), false, 'acrobat must not appear before Level 4');
  assert.equal(typesByLevel[3].has('acrobat'), true, 'acrobat must debut in Level 4');
  assert.equal(typesByLevel[3].has('bladesman'), false, 'bladesman must not appear before Level 5');
  assert.equal(typesByLevel[4].has('bladesman'), true, 'bladesman must debut in Level 5');
  assert.equal(typesByLevel[4].has('thrower'), false, 'thrower must not appear before Level 6');
  assert.equal(typesByLevel[5].has('thrower'), true, 'thrower must debut in Level 6');

  // Level 7 combines loaders with specialist forces
  assert.equal(typesByLevel[6].has('shielder'), true, 'Level 7 should include shielders');
  assert.equal(typesByLevel[6].has('bladesman'), true, 'Level 7 should include bladesmen');
  assert.equal(typesByLevel[6].has('thrower'), true, 'Level 7 should include throwers');
  assert.equal(typesByLevel[6].has('acrobat'), true, 'Level 7 should include acrobats');
});

// 46. Welder Hatch Shield blocks light hits and shatters on heavy hits; Shield Charge super armor
test('Welder shield blocks light strikes, breaks on heavy, and resists light flinch during SHIELD_CHARGE', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), x: -1.0, z: 0 });
  const w = new Fighter({
    name: 'RIVET WELDER',
    isPlayer: false,
    archetype: 'shielder',
    hp: 150,
    rig: createMockRig(),
    hasShield: true,
    x: 0.4,
    z: 0
  });
  p.facing = 1;
  w.facing = -1;
  w.state = 'BLOCK';

  // Light jab blocked with 0 damage
  w.takeDamage(12, p, MOVES.JAB);
  assert.equal(w.hp, 150, 'Welder shield must absorb light strike with 0 chip damage');
  assert.equal(w.state, 'BLOCK');

  // Heavy hook shatters shield guard into HITSTUN and deals damage
  w.takeDamage(20, p, MOVES.HOOK);
  assert.equal(w.state, 'HITSTUN', 'Heavy strike must shatter welder shield');
  assert.ok(w.hp < 150, 'Shield break must deal reduced damage');

  // Super armor during active SHIELD_CHARGE resists light flinch
  w.state = 'IDLE';
  w.hp = 150;
  w.startMove('SHIELD_CHARGE');
  w.moveWindupTimer = 0;
  w.pendingMoveLaunch = false;
  w.takeDamage(10, p, MOVES.JAB);
  assert.equal(w.state, 'ATTACK', 'Light hit must not interrupt active SHIELD_CHARGE super armor');
  assert.equal(w.currentMoveKey, 'SHIELD_CHARGE');
  assert.ok(w.hp < 150 && w.hp > 140, 'Super armor should reduce light hit damage to ~60%');

  // Heavy strike breaks super armor
  w.takeDamage(22, p, MOVES.HOOK);
  assert.equal(w.state, 'HITSTUN', 'Heavy hit must break super armor');
});

// 47. Ronin Counter-Parry Stance deflects frontal light attacks and retaliates with COUNTER_SLASH
test('Ronin counter stance deflects frontal light strikes with COUNTER_SLASH and breaks on heavy', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), x: -1.0, z: 0 });
  const r = new Fighter({
    name: 'CRIMSON KENSEI',
    isPlayer: false,
    archetype: 'bladesman',
    hp: 150,
    rig: createMockRig(),
    x: 0.5,
    z: 0
  });
  p.facing = 1;
  r.facing = -1;
  r.counterStanceTimer = 0.8;

  // Frontal light hit triggers deflection & COUNTER_SLASH
  r.takeDamage(12, p, MOVES.JAB);
  assert.equal(r.hp, 150, 'Deflected light hit must deal zero damage');
  assert.equal(r.counterStanceTimer, 0);
  assert.equal(r.state, 'ATTACK');
  assert.equal(r.currentMoveKey, 'COUNTER_SLASH');

  // Heavy strike breaks counter stance and deals full damage
  r.state = 'IDLE';
  r.currentMove = null;
  r.counterStanceTimer = 0.8;
  r.takeDamage(22, p, MOVES.HOOK);
  assert.equal(r.counterStanceTimer, 0);
  assert.ok(r.hp < 150, 'Heavy strike must break counter stance and deal damage');
});

// 48. Skater backdash, Acrobat vault, Thrower ranged toss & Fire Flask projectile lifecycle
test('Skater backdash, Acrobat vault, Thrower toss, and Fire Flask projectile work cleanly', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), x: 0, z: 0 });
  p.state = 'ATTACK';
  const diff = { blockChance: 0, dmgMult: 1.0, cooldownMult: 1.0, globalGap: 0.5, maxAttackers: 2 };

  // Skater evasive backdash when player swings close
  const sk = new Fighter({ name: 'SKATER', isPlayer: false, archetype: 'skater', rig: createMockRig(), x: 1.8, z: 0 });
  sk.abilityCooldown = 0;
  updateEnemyAI({ enemy: sk, player: p, enemies: [sk], isPrimaryAttacker: true, diff, levelId: 2, enemyGlobalAttackCooldown: 0, onEnemyAttack: () => {} });
  assert.equal(sk.state, 'JUMP', 'Skater should backdash hop when player swings close');
  assert.ok(sk.vel.x > 5, 'Skater should dash away from player');

  // Acrobat frontflip vault over blocking/attacking player
  const ac = new Fighter({ name: 'ACROBAT', isPlayer: false, archetype: 'acrobat', rig: createMockRig(), x: 2.0, z: 0 });
  ac.abilityCooldown = 0;
  p.state = 'BLOCK';
  updateEnemyAI({ enemy: ac, player: p, enemies: [ac], isPrimaryAttacker: true, diff, levelId: 4, enemyGlobalAttackCooldown: 0, onEnemyAttack: () => {} });
  assert.equal(ac.state, 'FRONTFLIP', 'Acrobat should frontflip vault over blocking player');

  // Thrower ranged fire-flask wind-up & projectile spawn callback
  let spawnedCfg = null;
  const th = new Fighter({
    name: 'SLAG ARSONIST',
    isPlayer: false,
    archetype: 'thrower',
    rig: createMockRig(),
    x: 5.0,
    z: 0,
    ctx: { onEnemyThrowProjectile: (_t, cfg) => { spawnedCfg = cfg; } }
  });
  th.abilityCooldown = 0;
  p.state = 'IDLE';
  updateEnemyAI({ enemy: th, player: p, enemies: [th], isPrimaryAttacker: false, diff, levelId: 6, enemyGlobalAttackCooldown: 0, onEnemyAttack: () => {} });
  assert.equal(th.currentMoveKey, 'FLASK_THROW_ANIM', 'Thrower should start fire-flask toss even when non-primary');
  assert.ok(th.pendingThrow, 'Thrower should queue pendingThrow payload');

  // Advance wind-up until projectile launches
  for (let i = 0; i < 40; i++) {
    th.update(0.02, -10, 10);
    if (spawnedCfg) break;
  }
  assert.ok(spawnedCfg, 'Thrower must invoke onEnemyThrowProjectile after wind-up');

  // Fire Flask parabolic arc hits grounded player in blast radius and can be jumped over
  const scene = new THREE.Scene();
  const pm = createEnemyProjectileManager({ scene });
  p.pos.set(0, 0, 0);
  p.vel.set(0, 0, 0);
  p.grounded = true;
  p.invulnTimer = 0;
  const hpBefore = p.hp;
  pm.spawnFireFlask({ thrower: th, targetX: 0, targetZ: 0, damage: 18, arenaMinX: -8, arenaMaxX: 8, flightTime: 0.5 });
  assert.equal(pm.getProjectiles().length, 1);
  for (let i = 0; i < 40; i++) pm.update(0.02, { player: p });
  assert.equal(pm.getProjectiles().length, 0, 'Flask must detonate and clear after landing');
  assert.ok(p.hp < hpBefore, 'Flask blast must damage grounded player inside radius');

  // Jumping over blast avoids damage
  p.state = 'JUMP';
  p.pos.set(0, 1.8, 0);
  p.grounded = false;
  p.invulnTimer = 0;
  const hpJump = p.hp;
  pm.spawnFireFlask({ thrower: th, targetX: 0, targetZ: 0, damage: 18, arenaMinX: -8, arenaMaxX: 8, flightTime: 0.5 });
  for (let i = 0; i < 40; i++) pm.update(0.02, { player: p });
  assert.equal(p.hp, hpJump, 'Airborne player above y=1.35 must dodge flask blast');
  pm.clearAll();
});

// 49. Sifu 3D AI uses new weapon moves for specialist archetypes
test('Sifu 3D Enemy AI uses weapon moves for skater, shielder, acrobat, bladesman, and thrower', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), mode3D: true, x: 0, z: 0 });
  const cases = [
    { type: 'skater', expected: ['ENEMY_BAT_SWING', 'ENEMY_JAB', 'ENEMY_LOW_SWEEP'] },
    { type: 'shielder', expected: ['ENEMY_SHIELD_CHARGE', 'ENEMY_CROSS', 'ENEMY_HEAVY_HOOK'] },
    { type: 'acrobat', expected: ['ENEMY_VOLT_SLAM', 'ENEMY_JAB', 'ENEMY_ROUNDHOUSE'] },
    { type: 'bladesman', expected: ['ENEMY_KATANA_SLASH', 'ENEMY_IAIDO_SLASH'] },
    { type: 'thrower', expected: ['ENEMY_CROWBAR_SWING', 'ENEMY_LOW_SWEEP'] }
  ];

  for (const c of cases) {
    const e = new Fighter({ name: c.type.toUpperCase(), isPlayer: false, archetype: c.type, rig: createMockRig(), mode3D: true, x: 0, z: -1.5 });
    e.aiCooldown = 0;
    updateSifuEnemyAI({
      enemy: e,
      player: p,
      enemies: [e],
      isPrimary: true,
      slotIndex: 0,
      slotTotal: 1,
      waveCfg: SIFU_WAVES[1],
      globalCooldown: 0,
      onEnemyAttack: () => {},
      dt: 0.016
    });
    assert.equal(e.state, 'ATTACK', `${c.type} should attack within weapon range`);
    assert.ok(
      c.expected.includes(e.currentMoveKey),
      `${c.type} chose unexpected move ${e.currentMoveKey}`
    );
  }
});

// 50. Slower quadratic XP & harder leveling progression system
test('Harder quadratic XP leveling scales requirements, grants SP/UP, combo bonus, and defeat penalty', () => {
  const prog = createProgressionState();
  assert.equal(prog.level, 1);
  assert.equal(getXpToNextLevel(1), 220);
  assert.equal(getXpToNextLevel(2), 395);
  assert.equal(getXpToNextLevel(3), 640);
  assert.equal(getFighterRank(1), 'ROOKIE');
  assert.equal(getFighterRank(5), 'CONTENDER');
  assert.equal(getFighterRank(11), 'MASTER');

  // Combo bonus only kicks in at 6+ hits
  assert.equal(computeComboXpBonus(50, 5), 50);
  assert.equal(computeComboXpBonus(50, 6), 60);

  // Jump from LV 1 -> LV 3 (220 + 395 = 615 + 35 remainder = 650)
  const r = awardXp(prog, 650);
  assert.equal(r.levelsGained, 2);
  assert.equal(r.skillPointsGained, 2);
  assert.equal(r.upgradePointsGained, 2);
  assert.equal(prog.level, 3);
  assert.equal(prog.xp, 35);
  assert.equal(prog.skillPoints, 2);
  assert.equal(prog.upgradePoints, 2);

  // Defeat penalty loses 35% of unbanked XP without losing earned levels
  const pen = applyDefeatXpPenalty(prog, 0.35);
  assert.equal(pen.xpLost, 12);
  assert.equal(prog.xp, 23);
  assert.equal(prog.level, 3);
});

// 51. Separate Upgrades menu logic & combined modifiers
test('Separate Upgrades system enforces max 5 pips and stacks cleanly with Skill Tree modifiers', () => {
  const ups = createInitialUpgrades();
  assert.equal(UPGRADE_DEFS.length, 6);
  assert.equal(getMaxTotalUpgrades(), 30);
  assert.equal(getTotalUpgradesCount(ups), 0);
  assert.equal(canPurchaseUpgrade('strike_power', ups, 0), false);

  let pts = 6;
  for (let i = 0; i < UPGRADE_MAX_LEVEL; i++) {
    const res = purchaseUpgrade('strike_power', ups, pts);
    assert.equal(res.purchased, true);
    pts = res.upgradePoints;
  }
  assert.equal(ups.strike_power, 5);
  assert.equal(pts, 1);
  assert.equal(canPurchaseUpgrade('strike_power', ups, pts), false, 'Cannot exceed max 5 pips');

  purchaseUpgrade('vitality', ups, pts);
  const upMods = computeUpgradeModifiers(ups);
  assert.ok(Math.abs(upMods.dmgMult - 1.4) < 1e-6);
  assert.equal(upMods.bonusMaxHp, 25);

  const combined = computeSkillModifiers(new Set(['iron_body', 'heavy_knuckles']), ups);
  assert.equal(combined.bonusMaxHp, 70, 'Iron Body (+45) and Vitality (+25) must stack');
  assert.ok(Math.abs(combined.allDmgMult - 1.4) < 1e-6);
  assert.ok(Math.abs(combined.punchDmgMult - 1.22) < 1e-6);
});

// 52. 21-node Radial Fighter Move Tree structure & non-overlapping coordinates
test('All 21 radial Fighter Move Tree nodes have valid branches, prereqs, icons, and distinct positions', () => {
  assert.equal(SKILL_NODES.length, 21);
  const validBranches = new Set(['specials', 'strikes', 'defense', 'grapples']);
  const ids = new Set(SKILL_NODES.map((n) => n.id));
  assert.equal(ids.size, 21, 'All node IDs must be unique');

  for (let i = 0; i < SKILL_NODES.length; i++) {
    const n = SKILL_NODES[i];
    assert.ok(validBranches.has(n.branch), `${n.id} invalid branch ${n.branch}`);
    assert.ok(n.icon && n.name && n.desc && n.shortDesc, `${n.id} missing metadata`);
    assert.ok(n.pos && n.pos.x > 0 && n.pos.x < 100 && n.pos.y > 0 && n.pos.y < 100, `${n.id} out-of-bounds pos`);
    if (n.prereq) assert.ok(ids.has(n.prereq), `${n.id} missing prereq ${n.prereq}`);

    for (let j = i + 1; j < SKILL_NODES.length; j++) {
      const m = SKILL_NODES[j];
      const dist = Math.hypot(n.pos.x - m.pos.x, n.pos.y - m.pos.y);
      assert.ok(dist >= 8, `Nodes ${n.id} and ${m.id} are too close (${dist.toFixed(1)}%)`);
    }
  }
});

// 53. New techniques: Chi Wave, Piercing Wave, Rising Dragon, Earthshaker flask clear, Shove/Throw bowling, Shadow Step, Shockwave Parry, Executioner
test('New Fighter Move Tree techniques & passives execute as designed', () => {
  const scene = new THREE.Scene();
  const enemyProj = createEnemyProjectileManager({ scene });
  const playerProj = createPlayerProjectileManager({ scene });

  const unlocked = new Set([
    'chi_focus', 'chi_wave', 'mega_chi_wave', 'rising_dragon', 'earthshaker',
    'palm_shove', 'shoulder_throw', 'shadow_step', 'counter_master', 'shockwave_parry',
    'executioner', 'guard_crusher'
  ]);
  const ups = createInitialUpgrades();
  ups.toughness = 2; // -12% dmg taken, +0.06s parry window

  const p = new Fighter({
    name: 'MIKE',
    isPlayer: true,
    rig: createMockRig(),
    x: 0,
    z: 0,
    ctx: {
      scene,
      getEnemies: () => [e1, e2],
      onPlayerFireChiWave: (shooter, move) => {
        const piercing = !!shooter.skillMods.megaChiWave;
        playerProj.spawnChiWave({ shooter, damage: piercing ? 35 : 24, piercing, arenaMinX: -8, arenaMaxX: 8 });
      },
      onClearEnemyProjectiles: (pos, radius) => enemyProj.clearNearby(pos, radius)
    }
  });
  p.applyUnlockedSkills(unlocked, false, ups);
  p.chi = 100;
  p.maxChi = 100;

  const e1 = new Fighter({ name: 'FOE 1', isPlayer: false, archetype: 'shielder', hasShield: true, hp: 160, rig: createMockRig(), x: 1.5, z: 0 });
  const e2 = new Fighter({ name: 'FOE 2', isPlayer: false, archetype: 'brawler', hp: 160, rig: createMockRig(), x: 2.3, z: 0 });

  // Piercing Chi Wave hits BOTH enemies in lane
  p.facing = 1;
  assert.equal(p.startMove('CHI_WAVE'), true);
  assert.equal(playerProj.getProjectiles().length, 1);
  for (let i = 0; i < 20; i++) playerProj.update(0.02, { enemies: [e1, e2] });
  assert.ok(e1.hp < 160 && e2.hp < 160, 'Piercing Chi Wave must damage both enemies in the lane');

  // Rising Dragon grants startup invulnerability
  p.state = 'IDLE';
  p.chi = 100;
  assert.equal(p.startMove('RISING_DRAGON'), true);
  assert.ok(p.invulnTimer >= 0.27, 'Rising Dragon must grant startup invulnerability frames');

  // Earthshaker destroys nearby incoming enemy fire flasks
  enemyProj.spawnFireFlask({ thrower: e2, targetX: 0.5, targetZ: 0, damage: 20, arenaMinX: -8, arenaMaxX: 8 });
  assert.equal(enemyProj.getProjectiles().length, 1);
  p.state = 'IDLE';
  p.chi = 100;
  assert.equal(p.startMove('EARTHSHAKER'), true);
  for (let i = 0; i < 20; i++) p.update(0.02, -8, 8);
  assert.equal(enemyProj.getProjectiles().length, 0, 'Earthshaker must clear nearby enemy fire flasks');

  // Palm Shove / Shoulder Throw shatters welder shield & activates crowd bowling
  e1.state = 'BLOCK';
  e1.hp = 160;
  e1.pos.set(1.2, 0, 0);
  e2.pos.set(1.9, 0, 0);
  e2.hp = 160;
  e1.takeDamage(24, p, MOVES.SHOULDER_THROW);
  assert.equal(e1.state, 'HITSTUN', 'Shoulder Throw must shatter welder shield');

  // Shadow Step dodge grants +45% next-hit Shadow Crit
  p.state = 'ROLL';
  p.invulnTimer = 0;
  p.takeDamage(10, e2, MOVES.JAB);
  assert.ok(p.shadowCritTimer > 2.0, 'Dodging during Roll with Shadow Step must charge Shadow Crit');
  const normalBase = 10;
  const critDmg = p.computeMoveDamage({ category: 'punch', damage: normalBase });
  assert.ok(critDmg > normalBase, 'Shadow Crit must boost next move damage');

  // Shockwave Parry blasts nearby non-attacker enemy
  p.state = 'BLOCK';
  p.parryWindow = 0.35;
  e1.state = 'IDLE';
  e1.pos.set(2.0, 0, 0);
  e2.pos.set(1.0, 0, 0);
  p.takeDamage(12, e2, MOVES.JAB);
  assert.equal(e1.state, 'HITSTUN', 'Shockwave Parry must knock nearby foe into HITSTUN');

  // Executioner deals +35% bonus damage to enemies below 30% HP
  p.shadowCritTimer = 0;
  e2.hp = 30;
  e2.maxHp = 160;
  e2.state = 'IDLE';
  e2.takeDamage(20, p, MOVES.CROSS);
  assert.equal(e2.hp, 3, 'Executioner must boost 20 damage to 27 against foe below 30% HP (30 - 27 = 3)');

  // Toughness mitigates incoming hazard damage
  p.state = 'IDLE';
  p.invulnTimer = 0;
  p.hp = 150;
  p.takeHazardDamage({ damage: 50, unblockable: true });
  assert.equal(p.hp, 106, 'Toughness lv2 (-12%) must reduce 50 damage to 44');

  enemyProj.clearAll();
  playerProj.clearAll();
});

// 54. Level 8 (THE SEWER) stage, props, sewer crew NPCs, utility cart, sewer carts & falling hazards
test('Level 8 THE SEWER stage, sewer crew NPCs, utility cart, sewer carts, and falling hazards work headless', () => {
  const sewer = LEVELS[7];
  assert.equal(sewer.id, 8);
  assert.equal(sewer.name, 'THE SEWER');
  assert.equal(sewer.theme.district, 'sewer');
  assert.ok(
    sewer.zones.some((z) => z.spawns.some((s) => s.type === 'toxifier' && s.visual === 'hazmat')),
    'THE SEWER must spawn toxifier hazmat enemies'
  );
  assert.ok(
    sewer.zones.some((z) => z.spawns.some((s) => s.type === 'lurker' && s.visual === 'lurker')),
    'THE SEWER must spawn sewer lurker enemies'
  );
  assert.ok(
    sewer.zones[2].spawns.some((s) => s.name === 'SLUDGE KING' && s.type === 'boss'),
    'THE SEWER final boss must be SLUDGE KING'
  );

  // Sewer crew NPC rigs & utility cart
  SEWER_CREW_STYLES.forEach((style, idx) => {
    const rig = createCivilianRig(style, idx, 0.95);
    assert.ok(rig.root && rig.hips && rig.torso && rig.head);
  });
  const utilCart = createSewerUtilityCart();
  assert.ok(utilCart && utilCart.children.length >= 8, 'Sewer utility cart must construct chassis, drum, wheels, and valve');

  // Sewer street props factory
  const factory = createStreetPropFactory(sewer.theme);
  const cart = factory.createSewerCart(0x587562, 1);
  assert.ok(cart.group && cart.wheels.length === 4);
  const bStack = factory.createSludgeBarrelStack(0);
  assert.ok(bStack.group && bStack.halfW > 0);
  ['sludge_drum', 'concrete_chunk', 'pipe_valve'].forEach((kind) => {
    const fp = factory.createFallingProp(kind);
    assert.ok(fp.group && fp.radius > 0, `Falling prop ${kind} must build headless`);
  });

  // Sewer events setup, motorized cart hazard & falling debris
  const evScene = new THREE.Scene();
  const evMgr = createLevelEventManager({ scene: evScene, rng: makeSeededRng(88) });
  evMgr.setupLevel(sewer);
  assert.ok(evMgr.getObstacles().length >= 5, 'Level 8 should populate sewer blocking obstacles');
  const car = evMgr.spawnDrivingCar({ cameraX: 0, dir: 1, laneZ: 0.0, level: sewer });
  assert.equal(car.isSewer, true);
  evMgr.spawnFallingObject({ kind: 'sludge_drum', x: 1.0, z: 0.0, delay: 0, level: sewer });
  evMgr.spawnFallingObject({ kind: 'concrete_chunk', x: -1.0, z: 0.0, delay: 0, level: sewer });
  evMgr.spawnFallingObject({ kind: 'pipe_valve', x: 0.0, z: 0.6, delay: 0, level: sewer });
  evMgr.update(0.02, { timeSec: 0.02, cameraX: 0, arenaMinX: -8.5, arenaMaxX: 8.5, fighters: [], zoneActive: true, allowSpawns: false });

  // Stage streaming in sewer mode
  const scene = new THREE.Scene();
  const stage = createStageManager(scene, LEVELS[0].theme);
  stage.setTheme(sewer.theme, 8);
  stage.update(0, 0.016, 1.0);
  stage.update(24, 0.016, 1.5);
  stage.update(-24, 0.016, 2.0);
  stage.updateBarriers(2.0, -8.5, 8.5, true, false);

  let foundWaterfall = false;
  let foundSpectator = false;
  let foundCartWalker = false;
  for (const obj of scene.children) {
    const refs = obj.userData?.animatedRefs;
    if (!refs) continue;
    if (refs.waterfalls?.length > 0) foundWaterfall = true;
    if (refs.spectators?.length > 0) foundSpectator = true;
    if (refs.walkers?.some((w) => w.pushingCart)) foundCartWalker = true;
  }
  assert.equal(foundWaterfall, true, 'Sewer chunks should contain toxic sludge waterfalls');
  assert.equal(foundSpectator, true, 'Sewer chunks should contain sewer crew spectators');
  assert.equal(foundCartWalker, true, 'Sewer chunks should contain a worker pushing a utility cart');

  stage.setVisible(false);
  stage.setVisible(true);
  stage.setTheme(LEVELS[0].theme, 1);
  stage.update(0, 0.016, 2.5);
  assert.ok(scene.children.length > 5);
});

// 55. 5 new enemy rigs (boxer, grappler, juggernaut, hazmat, lurker) build headless with weapons
test('All 5 new enemy rigs build headless with attached 3D weapon geometry and new flash modes', () => {
  const specs = [
    { visual: 'boxer', minWeapons: 2 },      // Twin boxing gloves
    { visual: 'grappler', minWeapons: 1 },   // Iron chain wrap
    { visual: 'juggernaut', minWeapons: 1 }, // Steel I-beam maul
    { visual: 'hazmat', minWeapons: 1 },     // Sludge nozzle sprayer
    { visual: 'lurker', minWeapons: 2 }      // Twin rebar claws
  ];
  for (const s of specs) {
    const rig = createEnemyRig(s.visual, 1.0);
    assert.ok(rig.root && rig.joints.head && rig.joints.chest && rig.effectors.handR);
    assert.ok(Array.isArray(rig.weaponMeshes) && rig.weaponMeshes.length >= s.minWeapons, `${s.visual} missing weapons`);
    ['hit', 'counter', 'armor', 'throw', 'guardbreak', 'rage', 'poison', 'none'].forEach((m) => rig.setFlash(m));
  }
});

// 56. Special traits & abilities for Boxer, Grappler, Juggernaut, Toxifier, and Lurker + Sifu AI
test('All 5 new enemy archetypes execute their special traits, sludge puddles, and Sifu AI chains', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, hp: 150, rig: createMockRig(), x: -1.0, z: 0 });
  p.facing = 1;

  // Boxer slip counter evades hit & starts BOXER_UPPER
  const bx = new Fighter({ name: 'STREET BOXER', isPlayer: false, archetype: 'boxer', hp: 100, rig: createMockRig(), x: 0.4, z: 0 });
  bx.slipTimer = 0.5;
  bx.takeDamage(15, p, MOVES.JAB);
  assert.equal(bx.hp, 100, 'Boxer slip counter must evade incoming strike');
  assert.equal(bx.slipTimer, 0);
  assert.equal(bx.currentMoveKey, 'BOXER_UPPER', 'Boxer must retaliate with BOXER_UPPER');

  // Grappler triggers ENRAGED below 50% HP (+20% speed & launch resistance)
  const gr = new Fighter({ name: 'IRON GRAPPLER', isPlayer: false, archetype: 'grappler', hp: 100, speed: 3.0, rig: createMockRig(), x: 0.5, z: 0 });
  gr.takeDamage(55, p, MOVES.HOOK);
  assert.equal(gr.enraged, true, 'Grappler must enter ENRAGED below 50% HP');
  assert.ok(gr.speed > 3.5, 'Enraged Grappler speed must increase by 20%');

  // Juggernaut Iron Plating mitigates light hits by 25% while heavy hits deal full damage
  const jg = new Fighter({ name: 'CARGO JUGGERNAUT', isPlayer: false, archetype: 'juggernaut', hp: 200, hasIronPlating: true, rig: createMockRig(), x: 0.5, z: 0 });
  jg.takeDamage(20, p, MOVES.JAB);
  assert.equal(jg.hp, 185, 'Iron Plating must reduce 20 light damage to 15');
  jg.takeDamage(20, p, MOVES.HOOK);
  assert.equal(jg.hp, 165, 'Heavy hit must bypass Iron Plating mitigation');

  // Toxifier sludge glob spawns lingering puddle & applies poison DoT ticks
  let spawnedSludge = null;
  const tx = new Fighter({
    name: 'SLUDGE HAZMAT',
    isPlayer: false,
    archetype: 'toxifier',
    hp: 80,
    rig: createMockRig(),
    x: 5.0,
    z: 0,
    ctx: { onEnemyThrowProjectile: (_t, cfg) => { spawnedSludge = cfg; } }
  });
  tx.abilityCooldown = 0;
  const diff = { blockChance: 0, dmgMult: 1.0, cooldownMult: 1.0, globalGap: 0.5, maxAttackers: 2 };
  updateEnemyAI({ enemy: tx, player: p, enemies: [tx], isPrimaryAttacker: false, diff, levelId: 8, enemyGlobalAttackCooldown: 0, onEnemyAttack: () => {} });
  assert.equal(tx.currentMoveKey, 'SLUDGE_THROW_ANIM');
  assert.equal(tx.pendingThrow?.kind, 'sludge');
  for (let i = 0; i < 40; i++) {
    tx.update(0.02, -10, 10);
    if (spawnedSludge) break;
  }
  assert.ok(spawnedSludge && spawnedSludge.kind === 'sludge', 'Toxifier must launch sludge projectile callback');

  const scene = new THREE.Scene();
  const pm = createEnemyProjectileManager({ scene });
  p.pos.set(0, 0, 0);
  p.vel.set(0, 0, 0);
  p.grounded = true;
  p.invulnTimer = 0;
  p.hp = 150;
  pm.spawnSludgeGlob({ thrower: tx, targetX: 0, targetZ: 0, damage: 12, arenaMinX: -8, arenaMaxX: 8, flightTime: 0.4, puddleDuration: 2.5 });
  for (let i = 0; i < 35; i++) pm.update(0.02, { player: p });
  assert.equal(pm.getProjectiles().length, 0);
  assert.equal(pm.getPuddles().length, 1, 'Sludge glob impact must spawn lingering toxic puddle');
  assert.ok(p.poisonTimer > 0, 'Sludge glob impact must poison grounded player');
  const hpAfterGlob = p.hp;
  for (let i = 0; i < 60; i++) p.update(0.02, -10, 10);
  assert.ok(p.hp < hpAfterGlob, 'Poison DoT must tick HP down during update');
  pm.clearAll();

  // Lurker quick spring-up knockdown recovery & tunnel pounce
  const lk = new Fighter({ name: 'SEWER LURKER', isPlayer: false, archetype: 'lurker', hp: 80, rig: createMockRig(), x: 0.5, z: 0 });
  lk.state = 'LAUNCHED';
  lk.setAirborne(0.1);
  lk.pos.y = 0;
  lk.vel.y = -1;
  lk.update(0.02, -10, 10);
  assert.equal(lk.state, 'KNOCKDOWN');
  assert.ok(lk.stateTimer <= 0.31, `Lurker knockdown duration must be halved (got ${lk.stateTimer})`);
  lk.update(0.32, -10, 10);
  assert.equal(lk.state, 'GETUP');
  assert.ok(lk.stateTimer <= 0.17, 'Lurker getup must be faster than normal');

  // Sifu 3D AI uses new moves for all 5 archetypes
  const p3d = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), mode3D: true, x: 0, z: 0 });
  const sifuCases = [
    { type: 'boxer', expected: ['ENEMY_BOXER_FLURRY', 'ENEMY_JAB', 'ENEMY_CROSS'] },
    { type: 'grappler', expected: ['ENEMY_CHAIN_LARIAT', 'ENEMY_HEAVY_HOOK', 'ENEMY_CROSS'] },
    { type: 'juggernaut', expected: ['ENEMY_MAUL_QUAKE', 'ENEMY_HEAVY_HOOK', 'ENEMY_HEAVY_AXE'] },
    { type: 'toxifier', expected: ['ENEMY_SLUDGE_SWEEP', 'ENEMY_JAB'] },
    { type: 'lurker', expected: ['ENEMY_LURKER_POUNCE', 'ENEMY_LOW_SWEEP', 'ENEMY_JAB'] }
  ];
  for (const c of sifuCases) {
    const e3d = new Fighter({ name: c.type.toUpperCase(), isPlayer: false, archetype: c.type, rig: createMockRig(), mode3D: true, x: 0, z: -1.5 });
    e3d.aiCooldown = 0;
    updateSifuEnemyAI({
      enemy: e3d,
      player: p3d,
      enemies: [e3d],
      isPrimary: true,
      slotIndex: 0,
      slotTotal: 1,
      waveCfg: SIFU_WAVES[1],
      globalCooldown: 0,
      onEnemyAttack: () => {},
      dt: 0.016
    });
    assert.equal(e3d.state, 'ATTACK', `${c.type} should attack in Sifu 3D mode`);
    assert.ok(c.expected.includes(e3d.currentMoveKey), `${c.type} picked unexpected Sifu move ${e3d.currentMoveKey}`);
  }
});

// 57. Level 9 (IRONLINE TUNNEL) outdoor-to-tunnel transition, rail props, crew NPCs & train hazards
test('Level 9 IRONLINE TUNNEL transitions outside rail -> tunnel portal -> deep tunnel cleanly headless', () => {
  const rail = LEVELS[8];
  assert.equal(rail.id, 9);
  assert.equal(rail.name, 'IRONLINE TUNNEL');
  assert.equal(rail.theme.district, 'rail');
  assert.ok(rail.zones[0].spawns.some((s) => s.type === 'spiker' && s.visual === 'spiker'));
  assert.ok(rail.zones[0].spawns.some((s) => s.type === 'switchman' && s.visual === 'switchman'));
  assert.ok(rail.zones[0].spawns.some((s) => s.type === 'stoker' && s.visual === 'stoker'));
  assert.ok(rail.zones[1].spawns.some((s) => s.name === 'RAILBREAKER' && s.type === 'boss'));
  assert.ok(rail.zones[2].spawns.some((s) => s.name === 'IRON CONDUCTOR' && s.visual === 'conductor'));

  // Rail crew NPCs & inspection tool cart
  RAIL_CREW_STYLES.forEach((style, idx) => {
    const rig = createCivilianRig(style, idx, 0.95);
    assert.ok(rig.root && rig.hips && rig.torso && rig.head);
  });
  const tCart = createRailToolCart();
  assert.ok(tCart && tCart.children.length >= 8, 'Rail tool cart must construct deck, wheels, crate, keg, and lantern');

  // Rail street props factory
  const factory = createStreetPropFactory(rail.theme);
  const loco = factory.createRailLocomotive(0x9e302b, 1);
  assert.ok(loco.group && loco.wheels.length === 4);
  const stack = factory.createRailCrateStack(0);
  assert.ok(stack.group && stack.halfW > 0);
  ['coal_boulder', 'rail_tie', 'signal_lamp'].forEach((kind) => {
    const fp = factory.createFallingProp(kind);
    assert.ok(fp.group && fp.radius > 0, `Falling prop ${kind} must build headless`);
  });

  // Rail event manager setup, train hazard & falling props
  const evScene = new THREE.Scene();
  const evMgr = createLevelEventManager({ scene: evScene, rng: makeSeededRng(99) });
  evMgr.setupLevel(rail);
  assert.ok(evMgr.getObstacles().length >= 5, 'Level 9 should populate railway blocking obstacles');
  const train = evMgr.spawnDrivingCar({ cameraX: 0, dir: 1, laneZ: 0.0, level: rail });
  assert.equal(train.isRail, true);
  evMgr.spawnFallingObject({ kind: 'coal_boulder', x: 1.0, z: 0.0, delay: 0, level: rail });
  evMgr.spawnFallingObject({ kind: 'rail_tie', x: -1.0, z: 0.0, delay: 0, level: rail });
  evMgr.spawnFallingObject({ kind: 'signal_lamp', x: 0.0, z: 0.6, delay: 0, level: rail });
  evMgr.update(0.02, { timeSec: 0.02, cameraX: 0, arenaMinX: -8.5, arenaMaxX: 8.5, fighters: [], zoneActive: true, allowSpawns: false });

  // Outdoor -> Portal -> Deep Tunnel streaming chunks
  const scene = new THREE.Scene();
  const stage = createStageManager(scene, LEVELS[0].theme);
  stage.setTheme(rail.theme, 9);
  stage.update(0, 0.016, 1.0);
  stage.update(24, 0.016, 1.5);
  stage.update(48, 0.016, 2.0);
  stage.updateBarriers(2.0, -8.5, 8.5, true, false);

  let foundBlinkers = false;
  let foundFans = false;
  let foundCartWalker = false;
  for (const obj of scene.children) {
    const refs = obj.userData?.animatedRefs;
    if (!refs) continue;
    if (refs.blinkers?.length > 0) foundBlinkers = true;
    if (refs.fans?.length > 0) foundFans = true;
    if (refs.walkers?.some((w) => w.pushingCart)) foundCartWalker = true;
  }
  assert.equal(foundBlinkers, true, 'Outdoor rail chunks should include blinking crossing gate lights');
  assert.equal(foundFans, true, 'Tunnel chunks should include rotating 3D exhaust fans');
  assert.equal(foundCartWalker, true, 'Rail chunks should include a railman pushing a tool cart');
});

// 58. 4 new railway enemy & boss rigs (spiker, switchman, stoker, conductor)
test('All 4 new rail enemy & boss rigs build headless with attached 3D weapons and overheat flash', () => {
  const specs = [
    { visual: 'spiker', minWeapons: 1 },
    { visual: 'switchman', minWeapons: 2 },
    { visual: 'stoker', minWeapons: 1 },
    { visual: 'conductor', minWeapons: 1 }
  ];
  for (const s of specs) {
    const rig = createEnemyRig(s.visual, 1.0);
    assert.ok(rig.root && rig.joints.head && rig.joints.chest && rig.effectors.handR);
    assert.ok(Array.isArray(rig.weaponMeshes) && rig.weaponMeshes.length >= s.minWeapons, `${s.visual} missing weapons`);
    ['hit', 'counter', 'armor', 'throw', 'guardbreak', 'rage', 'poison', 'overheat', 'none'].forEach((m) => rig.setFlash(m));
  }
});

// 59. Special traits, rail flare projectile, steam vent, boss Phase 2 & Sifu 3D AI chains
test('Rail enemy & boss traits, flare zones, steam vent, conductor phase 2, and Sifu AI work cleanly', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, hp: 160, rig: createMockRig(), x: -1.0, z: 0 });
  p.facing = 1;

  // Spiker anchored footing resists light flinch during heavy wind-up & cuts hitstun knockback
  const sp = new Fighter({
    name: 'RAIL SPIKER',
    isPlayer: false,
    archetype: 'spiker',
    anchoredFooting: true,
    hp: 150,
    rig: createMockRig(),
    x: 0.4,
    z: 0
  });
  sp.startMove('SPIKE_DRIVER');
  assert.ok(sp.moveWindupTimer > 0);
  sp.takeDamage(20, p, MOVES.JAB);
  assert.equal(sp.hp, 135, 'Anchored Spiker should reduce light hit during heavy wind-up to 75% (15 dmg)');
  assert.equal(sp.state, 'ATTACK', 'Anchored Spiker should not flinch out of heavy wind-up from light hit');
  sp.moveWindupTimer = 0;
  sp.pendingMoveLaunch = false;
  sp.state = 'IDLE';
  sp.takeDamage(12, p, MOVES.JAB);
  assert.ok(Math.abs(sp.vel.x) < MOVES.JAB.knockback, 'Anchored footing must reduce hitstun knockback');

  // Switchman signal flash evade & ranged rail flare projectile + lingering flare burn zone
  let spawnedFlare = null;
  const sw = new Fighter({
    name: 'SIGNAL SWITCHMAN',
    isPlayer: false,
    archetype: 'switchman',
    hp: 100,
    rig: createMockRig(),
    x: 5.0,
    z: 0,
    ctx: { onEnemyThrowProjectile: (_t, cfg) => { spawnedFlare = cfg; } }
  });
  sw.abilityCooldown = 0;
  const diff = { blockChance: 0, dmgMult: 1.0, cooldownMult: 1.0, globalGap: 0.5, maxAttackers: 2 };
  updateEnemyAI({ enemy: sw, player: p, enemies: [sw], isPrimaryAttacker: false, diff, levelId: 9, enemyGlobalAttackCooldown: 0, onEnemyAttack: () => {} });
  assert.equal(sw.currentMoveKey, 'FLARE_TOSS_ANIM');
  assert.equal(sw.pendingThrow?.kind, 'flare');
  for (let i = 0; i < 40; i++) {
    sw.update(0.02, -10, 10);
    if (spawnedFlare) break;
  }
  assert.ok(spawnedFlare && spawnedFlare.kind === 'flare', 'Switchman must launch flare projectile');

  const scene = new THREE.Scene();
  const pm = createEnemyProjectileManager({ scene });
  p.pos.set(0, 0, 0);
  p.vel.set(0, 0, 0);
  p.grounded = true;
  p.invulnTimer = 0;
  const hpBeforeFlare = p.hp;
  pm.spawnRailFlare({ thrower: sw, targetX: 0, targetZ: 0, damage: 14, arenaMinX: -8, arenaMaxX: 8, flightTime: 0.4, burnDuration: 2.5 });
  for (let i = 0; i < 35; i++) pm.update(0.02, { player: p });
  assert.equal(pm.getProjectiles().length, 0);
  assert.equal(pm.getPuddles().length, 1, 'Flare impact must leave lingering burn zone');
  assert.equal(pm.getPuddles()[0].kind, 'flare');
  assert.ok(p.hp < hpBeforeFlare, 'Flare impact must damage grounded player');
  pm.clearAll();

  // Stoker pressurized steam vent below 45% HP
  const st = new Fighter({ name: 'COAL STOKER', isPlayer: false, archetype: 'stoker', hp: 100, speed: 3.0, rig: createMockRig(), x: 0.5, z: 0 });
  st.takeDamage(60, p, MOVES.HOOK);
  assert.equal(st.steamVentUsed, true, 'Stoker must vent steam once below 45% HP');
  assert.equal(st.overheated, true);
  assert.ok(st.speed > 3.5, 'Overheated Stoker speed must increase');

  // Iron Conductor Phase 2 (FULL THROTTLE!) below 50% HP + express charge & whistle blast
  const ic = new Fighter({ name: 'IRON CONDUCTOR', isPlayer: false, archetype: 'boss', hp: 200, speed: 3.4, rig: createMockRig(), x: 0.5, z: 0 });
  ic.takeDamage(110, p, MOVES.HOOK);
  assert.equal(ic.bossPhase2, true, 'IRON CONDUCTOR must enter Phase 2 below 50% HP');
  assert.ok(ic.speed > 4.0, 'Phase 2 conductor speed must increase');

  // Sifu 3D AI uses new moves for spiker, switchman, and stoker
  const p3d = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), mode3D: true, x: 0, z: 0 });
  const sifuCases = [
    { type: 'spiker', expected: ['ENEMY_SPIKE_DRIVER', 'ENEMY_HEAVY_HOOK', 'ENEMY_CROSS'] },
    { type: 'switchman', expected: ['ENEMY_LANTERN_WHIP', 'ENEMY_JAB'] },
    { type: 'stoker', expected: ['ENEMY_STEAM_CHARGE', 'ENEMY_HEAVY_HOOK', 'ENEMY_CROSS'] }
  ];
  for (const c of sifuCases) {
    const e3d = new Fighter({ name: c.type.toUpperCase(), isPlayer: false, archetype: c.type, rig: createMockRig(), mode3D: true, x: 0, z: -1.5 });
    e3d.aiCooldown = 0;
    updateSifuEnemyAI({
      enemy: e3d,
      player: p3d,
      enemies: [e3d],
      isPrimary: true,
      slotIndex: 0,
      slotTotal: 1,
      waveCfg: SIFU_WAVES[1],
      globalCooldown: 0,
      onEnemyAttack: () => {},
      dt: 0.016
    });
    assert.equal(e3d.state, 'ATTACK', `${c.type} should attack in Sifu 3D mode`);
    assert.ok(c.expected.includes(e3d.currentMoveKey), `${c.type} picked unexpected Sifu move ${e3d.currentMoveKey}`);
  }
});

// 60. Keep XP & earn Battle Grit XP on lost/repeated levels to level up, learn skills, and upgrade
test('computeDefeatAttemptXp scales with effort, caps at 220, and unlocks skills/upgrades between retries', () => {
  const lowAttempt = computeDefeatAttemptXp({ levelId: 1, zoneIdx: 0, hitsLanded: 2, enemiesDefeated: 0 });
  const deepAttempt = computeDefeatAttemptXp({ levelId: 5, zoneIdx: 2, hitsLanded: 25, enemiesDefeated: 6 });
  const cappedAttempt = computeDefeatAttemptXp({ levelId: 9, zoneIdx: 2, hitsLanded: 200, enemiesDefeated: 20 });

  assert.ok(lowAttempt > 0, 'Even an early defeat must grant grit XP');
  assert.ok(deepAttempt > lowAttempt, 'Deeper/more active defeat attempt must grant more XP');
  assert.equal(cappedAttempt, 220, 'Attempt grit XP must cap at 220');

  // Simulate repeated failed attempts retaining 100% of XP until level-up
  const prog = createProgressionState();
  const unlocked = new Set();
  const ups = createInitialUpgrades();

  let leveledUp = false;
  for (let attempt = 0; attempt < 4; attempt++) {
    const grit = computeDefeatAttemptXp({ levelId: 3, zoneIdx: 1, hitsLanded: 12, enemiesDefeated: 2 });
    const res = awardXp(prog, grit);
    if (res.levelsGained > 0) leveledUp = true;
  }
  assert.equal(leveledUp, true, 'Repeated lost attempts must accumulate XP and trigger a level-up');
  assert.ok(prog.skillPoints >= 1 && prog.upgradePoints >= 1, 'Level-up on defeat must award SP and UP');

  // Spend earned SP and UP between repeats
  const skRes = learnSkill('iron_body', unlocked, prog.skillPoints);
  assert.equal(skRes.learned, true);
  prog.skillPoints = skRes.skillPoints;

  const upRes = purchaseUpgrade('vitality', ups, prog.upgradePoints);
  assert.equal(upRes.purchased, true);
  prog.upgradePoints = upRes.upgradePoints;

  // Fresh fighter created on retry receives learned skill & upgrade bonuses
  const retryMike = new Fighter({ name: 'MIKE', isPlayer: true, hp: 150, rig: createMockRig() });
  retryMike.applyUnlockedSkills(unlocked, false, ups);
  assert.equal(retryMike.maxHp, 220, 'Retry fighter must apply Iron Body (+45) and Vitality (+25)');
});

// 61. Widened playable Z-lane allows walking past either outer edge of roadside vans
test('Widened playable lane leaves clean pass-through space outside top and bottom vans', () => {
  assert.ok(LANE_MAX_Z - LANE_MIN_Z >= 6.5, `Expected widened road >= 6.5 units, got ${LANE_MAX_Z - LANE_MIN_Z}`);

  // Worst-case top-band van (z = -1.75, halfD = 0.75)
  const topVan = { x: 0, z: -1.75, halfW: 2.1, halfD: 0.75, height: 1.8 };
  const pTop = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), x: 0, z: -2.4 });
  resolveObstacleCollisions([pTop], [topVan], -10, 10);
  assert.equal(pTop.pos.x, 0, 'Fighter behind top-band van must slide out in Z, not get blocked in X');
  assert.ok(pTop.pos.z <= topVan.z - topVan.halfD - 0.35 && pTop.pos.z >= LANE_MIN_Z);

  // Worst-case bottom-band van (z = +1.85, halfD = 0.75)
  const botVan = { x: 0, z: 1.85, halfW: 2.1, halfD: 0.75, height: 1.8 };
  const pBot = new Fighter({ name: 'MIKE', isPlayer: true, rig: createMockRig(), x: 0, z: 2.5 });
  resolveObstacleCollisions([pBot], [botVan], -10, 10);
  assert.equal(pBot.pos.x, 0, 'Fighter in front of bottom-band van must slide out in Z, not get blocked in X');
  assert.ok(pBot.pos.z >= botVan.z + botVan.halfD + 0.35 && pBot.pos.z <= LANE_MAX_Z);
});

// 62. Intro comic sequence config, WebP assets, and rotation jitter helper
test('Intro comic sequence has 7 ordered WebP panels at a 1-second (2x faster) interval', () => {
  assert.equal(INTRO_PANEL_INTERVAL_MS, 1000, 'Comic panels must auto-display every 1 second (2x faster)');
  assert.equal(INTRO_COMIC_PANELS.length, 7, 'Intro sequence must include all 7 panels');

  const ids = new Set();
  const expectedPages = [0, 0, 0, 1, 1, 1, 2];
  for (let i = 0; i < INTRO_COMIC_PANELS.length; i++) {
    const panel = INTRO_COMIC_PANELS[i];
    assert.ok(!ids.has(panel.id), `Duplicate panel id ${panel.id}`);
    ids.add(panel.id);
    assert.equal(panel.id, i + 1, 'Panels must be in ascending ID order');
    assert.equal(panel.page, expectedPages[i], `Panel ${panel.id} page index mismatch`);
    assert.equal(panel.orderLabel, String(panel.id).padStart(2, '0'), `Panel ${panel.id} orderLabel mismatch`);
    assert.ok(typeof panel.caption === 'string' && panel.caption.trim().length > 0, `Panel ${panel.id} needs caption`);
    assert.ok(panel.src.startsWith('/assets/comic/') && panel.src.endsWith('.webp'), `Expected /assets/comic/*.webp, got ${panel.src}`);
    assert.ok(panel.xPct > 0 && panel.xPct < 100, `Panel ${panel.id} xPct out of range`);
    assert.ok(panel.yPct > 0 && panel.yPct < 100, `Panel ${panel.id} yPct out of range`);
    assert.ok(panel.enterFrom === 'left' || panel.enterFrom === 'right', `Invalid enterFrom on panel ${panel.id}`);

    const diskPath = path.join(process.cwd(), 'public', panel.src.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing WebP asset on disk: ${diskPath}`);
    const kb = fs.statSync(diskPath).size / 1024;
    assert.ok(kb > 5 && kb < 120, `Panel ${panel.id} file size ${kb.toFixed(1)} KB outside expected compact range`);
  }
  const pages = getIntroComicPages();
  assert.equal(pages.length, 3, 'Expected 3 sequential comic spreads');
  assert.deepEqual(pages.map((p) => p.map((x) => x.id)), [[1, 2, 3], [4, 5, 6], [7]]);
  assert.equal(INTRO_COMIC_PANELS[6].isFinale, true, 'Panel 7 should be marked as the wide finale');
});

test('computePanelRotation returns bounded organic angles driven by RNG', () => {
  for (const panel of INTRO_COMIC_PANELS) {
    const low = computePanelRotation(panel, () => 0);
    const mid = computePanelRotation(panel, () => 0.5);
    const high = computePanelRotation(panel, () => 1);
    assert.ok(low >= -5.5 && low <= 5.5, `Panel ${panel.id} low angle out of bounds: ${low}`);
    assert.ok(mid >= -5.5 && mid <= 5.5, `Panel ${panel.id} mid angle out of bounds: ${mid}`);
    assert.ok(high >= -5.5 && high <= 5.5, `Panel ${panel.id} high angle out of bounds: ${high}`);
    assert.ok(low < mid && mid < high, `Panel ${panel.id} rotation must vary with RNG`);
  }
  const extremeLow = computePanelRotation({ baseRotation: -5, jitterDeg: 4 }, () => 0);
  const extremeHigh = computePanelRotation({ baseRotation: 5, jitterDeg: 4 }, () => 1);
  assert.equal(extremeLow, -5.5);
  assert.equal(extremeHigh, 5.5);
});

// 63. Rage Meter & Extensible Special Abilities (Aggression)
test('Rage config registry defines Aggression and faster partial drain rate', () => {
  assert.equal(DEFAULT_RAGE_ABILITY_ID, 'aggression');
  assert.ok(RAGE_ABILITIES.aggression.effects.ignoreEnemyBlock === true);
  assert.equal(getRageAbility('aggression').id, 'aggression');
  assert.equal(getRageAbility('unknown_future').id, 'aggression');
  assert.ok(listRageAbilities().length >= 1);

  const fullRate = getRageDrainRate('aggression', true);
  const partialRate = getRageDrainRate('aggression', false);
  assert.ok(Math.abs(fullRate - RAGE_MAX / RAGE_ABILITIES.aggression.fullDurationSec) < 1e-6);
  assert.ok(
    Math.abs(partialRate - fullRate * RAGE_ABILITIES.aggression.partialDrainMultiplier) < 1e-6,
    'Partial activation must drain faster by partialDrainMultiplier'
  );
  assert.ok(computeRageGainOnDeal(20) > computeRageGainOnDeal(20, { blocked: true }));
  assert.ok(computeRageGainOnTaken(20) > computeRageGainOnTaken(20, { blocked: true }));
});

test('Rage fills on dealing and taking damage, locks gain while active, and drains faster when partial', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, hp: 150, rig: createMockRig(), x: 0, z: 0 });
  const e = new Fighter({ name: 'BRAWLER', isPlayer: false, hp: 200, rig: createMockRig(), x: 1.0, z: 0 });

  assert.equal(p.rage, 0);
  assert.equal(p.activateRage(), false, 'Cannot activate with empty rage bar');

  // Dealing damage fills rage
  e.takeDamage(18, p, MOVES.JAB);
  const afterDeal = p.rage;
  assert.ok(afterDeal > 0, 'Dealing damage must fill player rage');

  // Taking melee damage fills rage
  p.takeDamage(15, e, MOVES.JAB);
  const afterTake = p.rage;
  assert.ok(afterTake > afterDeal, 'Taking damage must fill player rage');

  // Taking hazard damage fills rage
  p.invulnTimer = 0;
  p.state = 'IDLE';
  p.takeHazardDamage({ damage: 10, dirX: 1, knockback: 0, launchY: 0, heavy: false });
  assert.ok(p.rage > afterTake, 'Taking hazard damage must fill player rage');

  // Partial activation works and drains faster than full activation
  p.rage = 50;
  assert.equal(p.activateRage(), true, 'Must allow activating rage before bar is full');
  assert.equal(p.rageActive, true);
  assert.equal(p.rageActivatedFull, false);
  assert.equal(hasRageEffect(p, 'ignoreEnemyBlock'), true);
  const partialRate = p.rageDrainRate;

  // Dealing damage while active does NOT refill rage
  const rageBeforeHit = p.rage;
  e.takeDamage(15, p, MOVES.JAB);
  assert.equal(p.rage, rageBeforeHit, 'Rage must not gain while actively draining');

  // Drain to 0 and auto-deactivate
  p.update(2.0, -20, 20);
  assert.equal(p.rage, 0);
  assert.equal(p.rageActive, false);
  assert.equal(p.activeRageAbility, null);

  // Full activation drains slower than partial
  p.rage = p.maxRage;
  assert.equal(p.activateRage(), true);
  assert.equal(p.rageActivatedFull, true);
  assert.ok(p.rageDrainRate < partialRate, 'Full activation must drain slower than partial activation');
  p.update(2.0, -20, 20);
  assert.ok(p.rageActive && p.rage > 50, 'Full rage must still be active after 2s');
});

test('Aggression pierces regular block, Welder shield, and Ronin counter stance in Campaign', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, hp: 150, rig: createMockRig(), x: 0, z: 0 });

  // 1. Regular blocking enemy
  const blocker = new Fighter({ name: 'BRAWLER', isPlayer: false, hp: 100, rig: createMockRig(), x: 1.0, z: 0 });
  blocker.state = 'BLOCK';
  blocker.takeDamage(20, p, MOVES.JAB);
  assert.equal(blocker.hp, 98, 'Without Aggression, regular block reduces damage to 10% chip');

  p.rage = 100;
  assert.equal(p.activateRage(), true);
  blocker.state = 'BLOCK';
  blocker.takeDamage(20, p, MOVES.JAB);
  assert.equal(blocker.hp, 78, 'With Aggression, light strike must pierce regular block for full damage');
  assert.equal(blocker.state, 'HITSTUN');

  // 2. Welder shielded enemy
  const shielder = new Fighter({ name: 'WELDER', isPlayer: false, hp: 100, hasShield: true, rig: createMockRig(), x: 1.0, z: 0 });
  p.deactivateRage();
  shielder.state = 'BLOCK';
  shielder.takeDamage(20, p, MOVES.JAB);
  assert.equal(shielder.hp, 100, 'Without Aggression, Welder shield blocks light strikes with 0 chip');

  p.rage = 100;
  p.activateRage();
  shielder.state = 'BLOCK';
  shielder.takeDamage(20, p, MOVES.JAB);
  assert.equal(shielder.hp, 80, 'With Aggression, light strike must pierce Welder shield for full damage');
  assert.equal(shielder.state, 'HITSTUN');

  // 3. Ronin counter-parry stance
  const ronin = new Fighter({ name: 'RONIN', isPlayer: false, hp: 100, rig: createMockRig(), x: 1.0, z: 0 });
  ronin.facing = -1;
  p.deactivateRage();
  ronin.counterStanceTimer = 1.0;
  ronin.takeDamage(20, p, MOVES.JAB);
  assert.equal(ronin.hp, 100, 'Without Aggression, Ronin counter stance deflects frontal light hit');

  p.rage = 100;
  p.activateRage();
  ronin.state = 'IDLE';
  ronin.counterStanceTimer = 1.0;
  ronin.takeDamage(20, p, MOVES.JAB);
  assert.equal(ronin.hp, 80, 'With Aggression, light strike must pierce Ronin counter stance');
  assert.equal(ronin.counterStanceTimer, 0);
});

test('Aggression pierces blocking enemy and rage fills in Sifu 3D combat', () => {
  const p = new Fighter({ name: 'MIKE', isPlayer: true, hp: 160, rig: createMockRig(), mode3D: true, x: 0, z: 0 });
  const e = new Fighter({ name: 'DISCIPLE', isPlayer: false, hp: 100, rig: createMockRig(), mode3D: true, x: 0, z: 1.2 });

  const lightStrike = { name: 'JAB', attackHeight: 'high', damage: 18, structureDamage: 14, heavy: false, knockback: 2.0 };
  e.state = 'BLOCK';
  const r1 = resolveSifuHit({ target: e, attacker: p, move: lightStrike, amount: 18 });
  assert.equal(r1.outcome, 'block');
  assert.equal(e.hp, 100);
  assert.ok(p.rage > 0, 'Blocked hit in Sifu mode must still grant a small amount of rage');

  p.rage = 60;
  assert.equal(p.activateRage(), true);
  e.state = 'BLOCK';
  const r2 = resolveSifuHit({ target: e, attacker: p, move: lightStrike, amount: 18 });
  assert.equal(r2.outcome, 'hit', 'Aggression must bypass enemy block in Sifu mode');
  assert.equal(e.hp, 82);
  assert.equal(e.state, 'HITSTUN');

  // Taking damage in Sifu mode fills rage once inactive
  p.deactivateRage();
  const before = p.rage;
  resolveSifuHit({ target: p, attacker: e, move: lightStrike, amount: 14 });
  assert.ok(p.rage > before, 'Taking damage in Sifu mode must fill player rage');
});

console.log(`\nAll ${passed} tests passed!`);
