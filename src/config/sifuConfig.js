// =========================================================================
// Sifu 3rd-Person Combat Mode — Configuration, Moveset, Aging & Open Field Waves
// =========================================================================
import { GUARD_POSE, MOVES } from './moves.js';

export const SIFU_ARENA_RADIUS = 25.5;
export const SIFU_START_AGE = 20;
export const SIFU_MAX_AGE = 70;

export const SIFU_TIMING = {
  deflectWindow: 0.34,          // Generous timed RMB tap for easy Parry/Deflect
  avoidHighWindow: 0.36,
  avoidLowWindow: 0.36,
  avoidCooldown: 0.2,
  dashDuration: 0.22,
  dashCooldown: 0.24,
  staggerDuration: 3.0,         // Window to press F for Takedown (or keep hitting!)
  guardBreakDuration: 0.85,
  structureRecoverDelay: 1.5,
  structureRecoverRate: 18.0,   // Per second when calm
  takedownHeal: 28,
  koHeal: 10,                   // Heal on every KO to reward aggressive LMB brawling
  takedownRange: 3.5,
  shoveRange: 2.5,
  groundPunishRange: 2.6,
  throwSpeed: 26.0,
  throwCooldown: 0.4
};

/**
 * Computes Sifu's signature Aging glass-cannon curve:
 * Older Mike has less Max HP but hits noticeably harder.
 */
export function getAgingStats(age) {
  const clamped = Math.max(SIFU_START_AGE, Math.min(80, age));
  const decades = Math.floor((clamped - 20) / 10); // 0..5
  const maxHp = Math.max(85, Math.round(160 - decades * 13));
  const dmgMult = Number((1.0 + decades * 0.1).toFixed(2)); // 1.00 .. 1.50
  const maxStructure = Math.max(80, Math.round(110 - decades * 4));
  const hairTint = clamped >= 60 ? 0xd8dce8 : clamped >= 40 ? 0x8b8894 : null;
  const coinsLeft = Math.max(0, 5 - decades);
  return { age: clamped, decades, maxHp, dmgMult, maxStructure, hairTint, coinsLeft };
}

/**
 * Applies a Sifu death revival: increments deathCounter, ages by deathCounter.
 * Returns { diedPermanently, newAge, newDeathCounter, stats }.
 */
export function applySifuDeath(currentAge, deathCounter) {
  if (currentAge >= SIFU_MAX_AGE) {
    return {
      diedPermanently: true,
      newAge: currentAge,
      newDeathCounter: deathCounter,
      stats: getAgingStats(currentAge)
    };
  }
  const nextCounter = deathCounter + 1;
  const nextAge = currentAge + nextCounter;
  const diedPermanently = nextAge > SIFU_MAX_AGE;
  return {
    diedPermanently,
    newAge: diedPermanently ? SIFU_MAX_AGE : nextAge,
    newDeathCounter: nextCounter,
    stats: getAgingStats(Math.min(SIFU_MAX_AGE, nextAge))
  };
}

// Fluid Pak Mei / Sifu-inspired attack metadata layered onto existing 3D animations
// Snappy startup, generous cancelAt windows, and strong forward step-in for fluid flow
export const SIFU_MOVES = {
  // --- SPAM-FRIENDLY LMB BEAT-'EM-UP COMBO CHAIN ---
  SIFU_LIGHT_1: {
    ...MOVES.JAB,
    name: 'PAK MEI JAB',
    attackHeight: 'high',
    damage: 14,
    structureDamage: 22,
    blockStructureDamage: 14,
    duration: 0.18,
    cancelAt: 0.08,
    hitStart: 0.03,
    hitEnd: 0.13,
    stepX: 3.8,
    knockback: 1.6,
    hitboxRadius: 0.42,
    trailColor: 0xffe4a0
  },
  SIFU_LIGHT_2: {
    ...MOVES.CROSS,
    name: 'SNAP CROSS',
    attackHeight: 'high',
    damage: 17,
    structureDamage: 26,
    blockStructureDamage: 18,
    duration: 0.2,
    cancelAt: 0.09,
    hitStart: 0.04,
    hitEnd: 0.15,
    stepX: 4.2,
    knockback: 2.2,
    hitboxRadius: 0.44,
    trailColor: 0xffd166
  },
  SIFU_LIGHT_3: {
    ...MOVES.ELBOW_SMASH,
    name: 'PAK MEI ELBOW',
    attackHeight: 'high',
    damage: 21,
    structureDamage: 32,
    blockStructureDamage: 22,
    duration: 0.22,
    cancelAt: 0.11,
    hitStart: 0.05,
    hitEnd: 0.16,
    stepX: 4.5,
    knockback: 3.4,
    hitboxRadius: 0.45,
    trailColor: 0xff9f1c
  },
  SIFU_LIGHT_4: {
    ...MOVES.ROUNDHOUSE,
    name: 'WHIPPING ROUNDHOUSE',
    attackHeight: 'high',
    damage: 26,
    structureDamage: 38,
    blockStructureDamage: 28,
    heavy: true,
    aoe: true,
    aoeRadius: 1.9,
    aoeHeight: 1.3,
    unblockable: true,
    duration: 0.28,
    cancelAt: 0.16,
    hitStart: 0.07,
    hitEnd: 0.2,
    stepX: 4.4,
    knockback: 5.2,
    launchY: 1.2,
    hitboxRadius: 0.46,
    trailColor: 0xff6b35
  },
  SIFU_LIGHT_5: {
    ...MOVES.SPIN_BACKFIST,
    name: 'DRAGON BACKFIST FINISHER',
    attackHeight: 'high',
    damage: 32,
    structureDamage: 48,
    blockStructureDamage: 34,
    heavy: true,
    aoe: true,
    aoeRadius: 2.15,
    aoeHeight: 1.4,
    unblockable: true,
    duration: 0.32,
    cancelAt: 0.2,
    hitStart: 0.09,
    hitEnd: 0.23,
    stepX: 4.8,
    knockback: 7.5,
    launchY: 2.8,
    hitboxRadius: 0.48,
    trailColor: 0xff2a55
  },

  // --- SPRINTING GAP-CLOSER & HEAVY / SPECIAL MOVES ---
  SIFU_SPRINT_KNEE: {
    ...MOVES.FLYING_KNEE,
    name: 'SPRINTING FLYING KNEE',
    attackHeight: 'high',
    damage: 22,
    structureDamage: 34,
    blockStructureDamage: 24,
    heavy: true,
    duration: 0.34,
    cancelAt: 0.22,
    hitStart: 0.08,
    hitEnd: 0.23,
    lungeX: 7.2,
    lungeY: 3.2,
    knockback: 5.4,
    launchY: 2.6,
    hitboxRadius: 0.34,
    trailColor: 0x38ff7a
  },
  SIFU_HEAVY_1: {
    ...MOVES.FRONT_KICK,
    name: 'SNAP PUSH KICK',
    attackHeight: 'high',
    damage: 18,
    structureDamage: 28,
    blockStructureDamage: 20,
    heavy: false,
    duration: 0.28,
    cancelAt: 0.17,
    hitStart: 0.07,
    hitEnd: 0.2,
    stepX: 3.8,
    knockback: 5.6,
    launchY: 0,
    hitboxRadius: 0.33,
    trailColor: 0xffbe0b
  },
  SIFU_HEAVY_2: {
    ...MOVES.ROUNDHOUSE,
    name: 'CRUSHING ROUNDHOUSE',
    attackHeight: 'high',
    damage: 24,
    structureDamage: 36,
    blockStructureDamage: 25,
    heavy: true,
    duration: 0.34,
    cancelAt: 0.22,
    hitStart: 0.1,
    hitEnd: 0.24,
    stepX: 4.0,
    knockback: 6.2,
    launchY: 1.2,
    hitboxRadius: 0.35,
    trailColor: 0xff6b35
  },
  SIFU_HEAVY_3: {
    ...MOVES.SPIN_BACK_KICK,
    name: 'DRAGON BACK KICK',
    attackHeight: 'high',
    damage: 30,
    structureDamage: 46,
    blockStructureDamage: 32,
    heavy: true,
    duration: 0.42,
    cancelAt: 0.3,
    hitStart: 0.14,
    hitEnd: 0.29,
    stepX: 4.4,
    knockback: 8.8,
    launchY: 2.8,
    hitboxRadius: 0.36,
    trailColor: 0xff2a55
  },
  SIFU_SWEEP: {
    ...MOVES.LOW_KICK,
    name: 'IRON SWEEP',
    attackHeight: 'low',
    isSweep: true,
    damage: 19,
    structureDamage: 32,
    blockStructureDamage: 20,
    heavy: true,
    duration: 0.3,
    cancelAt: 0.2,
    hitStart: 0.08,
    hitEnd: 0.22,
    stepX: 3.6,
    knockback: 2.8,
    launchY: 4.6,
    hitboxRadius: 0.36,
    trailColor: 0x00f5ff
  },
  SIFU_PALM_STRIKE: {
    ...MOVES.CROSS,
    name: 'PALM PUSH STRIKE',
    attackHeight: 'high',
    isShove: true,
    damage: 16,
    structureDamage: 36,
    blockStructureDamage: 26,
    heavy: true,
    duration: 0.27,
    cancelAt: 0.18,
    hitStart: 0.06,
    hitEnd: 0.19,
    stepX: 4.4,
    knockback: 11.2,
    launchY: 0,
    hitboxRadius: 0.36,
    trailColor: 0x00f5ff
  },
  SIFU_COUNTER_STRIKE: {
    ...MOVES.HOOK,
    name: 'DEFLECT COUNTER',
    attackHeight: 'high',
    damage: 26,
    structureDamage: 46,
    blockStructureDamage: 28,
    heavy: true,
    duration: 0.26,
    cancelAt: 0.16,
    hitStart: 0.05,
    hitEnd: 0.18,
    stepX: 4.8,
    knockback: 5.0,
    launchY: 0,
    hitboxRadius: 0.38,
    trailColor: 0x38ff7a
  },
  SIFU_GROUND_POUND: {
    ...MOVES.HAMMER_FIST,
    name: 'GROUND PUNISH',
    attackHeight: 'low',
    damage: 28,
    structureDamage: 32,
    blockStructureDamage: 0,
    heavy: true,
    duration: 0.34,
    cancelAt: 0.24,
    hitStart: 0.1,
    hitEnd: 0.24,
    stepX: 2.6,
    knockback: 1.5,
    launchY: 0,
    groundBounce: false,
    aoe: true,
    aoeRadius: 1.45,
    aoeHeight: 0.9,
    hitboxRadius: 0.38,
    trailColor: 0xffbe0b
  },

  // --- ENEMY TELEGRAPHED MOVES (Snappy, lively, clearly telegraphed) ---
  ENEMY_JAB: {
    ...MOVES.JAB,
    name: 'HIGH JAB',
    attackHeight: 'high',
    telegraphTime: 0.22,
    telegraphType: 'high',
    damage: 11,
    structureDamage: 16,
    blockStructureDamage: 14,
    duration: 0.3,
    hitStart: 0.11,
    hitEnd: 0.22,
    stepX: 3.2,
    knockback: 1.8,
    hitboxRadius: 0.3,
    trailColor: 0xfff0c2
  },
  ENEMY_CROSS: {
    ...MOVES.CROSS,
    name: 'STRAIGHT CROSS',
    attackHeight: 'high',
    telegraphTime: 0.25,
    telegraphType: 'high',
    damage: 14,
    structureDamage: 20,
    blockStructureDamage: 18,
    duration: 0.34,
    hitStart: 0.13,
    hitEnd: 0.25,
    stepX: 3.6,
    knockback: 2.4,
    hitboxRadius: 0.3,
    trailColor: 0xffe08a
  },
  ENEMY_LOW_SWEEP: {
    ...MOVES.LOW_KICK,
    name: 'LOW SWEEP',
    attackHeight: 'low',
    isSweep: true,
    telegraphTime: 0.32,
    telegraphType: 'low',
    damage: 16,
    structureDamage: 24,
    blockStructureDamage: 22,
    duration: 0.4,
    hitStart: 0.18,
    hitEnd: 0.31,
    stepX: 3.4,
    knockback: 2.8,
    launchY: 4.2,
    heavy: false,
    hitboxRadius: 0.33,
    trailColor: 0x00e5ff
  },
  ENEMY_HEAVY_HOOK: {
    ...MOVES.HOOK,
    name: 'ORANGE HAYMAKER',
    attackHeight: 'high',
    telegraphTime: 0.36,
    telegraphType: 'heavy',
    isOrangeHeavy: true,
    damage: 24,
    structureDamage: 38,
    blockStructureDamage: 36,
    heavy: true,
    duration: 0.44,
    hitStart: 0.18,
    hitEnd: 0.32,
    stepX: 4.4,
    knockback: 5.6,
    launchY: 1.5,
    hitboxRadius: 0.35,
    trailColor: 0xff5a1f
  },
  ENEMY_ROUNDHOUSE: {
    ...MOVES.ROUNDHOUSE,
    name: 'FLASH ROUNDHOUSE',
    attackHeight: 'high',
    telegraphTime: 0.3,
    telegraphType: 'high',
    damage: 18,
    structureDamage: 26,
    blockStructureDamage: 22,
    heavy: false,
    duration: 0.38,
    hitStart: 0.15,
    hitEnd: 0.28,
    stepX: 3.8,
    knockback: 4.4,
    hitboxRadius: 0.33,
    trailColor: 0xffbe0b
  },
  ENEMY_HEAVY_AXE: {
    ...MOVES.AXE_KICK,
    name: 'ORANGE AXE CRUSH',
    attackHeight: 'high',
    telegraphTime: 0.4,
    telegraphType: 'heavy',
    isOrangeHeavy: true,
    damage: 28,
    structureDamage: 46,
    blockStructureDamage: 44,
    heavy: true,
    duration: 0.48,
    hitStart: 0.22,
    hitEnd: 0.36,
    stepX: 4.5,
    knockback: 4.6,
    launchY: 4.8,
    hitboxRadius: 0.36,
    trailColor: 0xff3b1f
  },
  ENEMY_SPIN_KICK: {
    ...MOVES.SPIN_BACK_KICK,
    name: 'SPINNING HEEL KICK',
    attackHeight: 'high',
    telegraphTime: 0.36,
    telegraphType: 'heavy',
    isOrangeHeavy: true,
    damage: 25,
    structureDamage: 40,
    blockStructureDamage: 36,
    heavy: true,
    duration: 0.46,
    hitStart: 0.2,
    hitEnd: 0.34,
    stepX: 4.2,
    knockback: 7.0,
    launchY: 2.2,
    hitboxRadius: 0.35,
    trailColor: 0xff4d2a
  },
  ENEMY_BAT_SWING: {
    ...MOVES.BAT_SWING,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.28,
    telegraphType: 'high',
    structureDamage: 24,
    blockStructureDamage: 22
  },
  ENEMY_SHIELD_CHARGE: {
    ...MOVES.SHIELD_CHARGE,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.4,
    telegraphType: 'heavy',
    isOrangeHeavy: true,
    structureDamage: 40,
    blockStructureDamage: 38
  },
  ENEMY_VOLT_SLAM: {
    ...MOVES.VOLT_SLAM,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.36,
    telegraphType: 'heavy',
    isOrangeHeavy: true,
    structureDamage: 34,
    blockStructureDamage: 30
  },
  ENEMY_KATANA_SLASH: {
    ...MOVES.KATANA_SLASH,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.28,
    telegraphType: 'high',
    structureDamage: 28,
    blockStructureDamage: 24
  },
  ENEMY_IAIDO_SLASH: {
    ...MOVES.IAIDO_DASH_SLASH,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.42,
    telegraphType: 'heavy',
    isOrangeHeavy: true,
    structureDamage: 44,
    blockStructureDamage: 40
  },
  ENEMY_CROWBAR_SWING: {
    ...MOVES.CROWBAR_SWING,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.3,
    telegraphType: 'high',
    structureDamage: 26,
    blockStructureDamage: 22
  },
  ENEMY_BOXER_FLURRY: {
    ...MOVES.BOXER_FLURRY,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.24,
    telegraphType: 'high',
    structureDamage: 24,
    blockStructureDamage: 20
  },
  ENEMY_CHAIN_LARIAT: {
    ...MOVES.CHAIN_LARIAT,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.38,
    telegraphType: 'heavy',
    isOrangeHeavy: true,
    structureDamage: 40,
    blockStructureDamage: 36
  },
  ENEMY_MAUL_QUAKE: {
    ...MOVES.MAUL_QUAKE,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.44,
    telegraphType: 'heavy',
    isOrangeHeavy: true,
    structureDamage: 46,
    blockStructureDamage: 42
  },
  ENEMY_SLUDGE_SWEEP: {
    ...MOVES.SLUDGE_SWEEP,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.28,
    telegraphType: 'high',
    structureDamage: 26,
    blockStructureDamage: 22
  },
  ENEMY_LURKER_POUNCE: {
    ...MOVES.LURKER_POUNCE,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.34,
    telegraphType: 'heavy',
    isOrangeHeavy: true,
    structureDamage: 36,
    blockStructureDamage: 32
  },
  ENEMY_SPIKE_DRIVER: {
    ...MOVES.SPIKE_DRIVER,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.42,
    telegraphType: 'heavy',
    isOrangeHeavy: true,
    structureDamage: 44,
    blockStructureDamage: 40
  },
  ENEMY_LANTERN_WHIP: {
    ...MOVES.LANTERN_WHIP,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.26,
    telegraphType: 'high',
    structureDamage: 26,
    blockStructureDamage: 22
  },
  ENEMY_STEAM_CHARGE: {
    ...MOVES.STEAM_CHARGE,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.38,
    telegraphType: 'heavy',
    isOrangeHeavy: true,
    structureDamage: 42,
    blockStructureDamage: 38
  },
  ENEMY_CONDUCTOR_EXPRESS: {
    ...MOVES.CONDUCTOR_EXPRESS,
    attackHeight: 'high',
    windupDuration: 0,
    telegraphTime: 0.42,
    telegraphType: 'heavy',
    isOrangeHeavy: true,
    structureDamage: 48,
    blockStructureDamage: 44
  }
};

export const SIFU_LIGHT_CHAIN = [
  'SIFU_LIGHT_1',
  'SIFU_LIGHT_2',
  'SIFU_LIGHT_3',
  'SIFU_LIGHT_4',
  'SIFU_LIGHT_5'
];
export const SIFU_HEAVY_CHAIN = ['SIFU_HEAVY_1', 'SIFU_HEAVY_2', 'SIFU_HEAVY_3'];

export const SIFU_WEAPONS = {
  staff: {
    id: 'staff',
    name: 'BO STAFF',
    durability: 14,
    dmgBonus: 1.32,
    structureBonus: 1.45,
    reachExtend: 0.65,
    color: 0xc98b4b,
    length: 1.85,
    radius: 0.036
  },
  bat: {
    id: 'bat',
    name: 'BAMBOO BAT',
    durability: 11,
    dmgBonus: 1.28,
    structureBonus: 1.55,
    reachExtend: 0.42,
    color: 0xdfb168,
    length: 0.95,
    radius: 0.044
  },
  pipe: {
    id: 'pipe',
    name: 'IRON PIPE',
    durability: 10,
    dmgBonus: 1.4,
    structureBonus: 1.65,
    reachExtend: 0.45,
    color: 0x9aa6b5,
    length: 0.92,
    radius: 0.038
  }
};

// Sifu Pose Definitions for High Avoid (Weave), Low Avoid (Hop), Stagger, and Dash
export const SIFU_POSES = {
  AVOID_HIGH: {
    ...GUARD_POSE,
    hipsY: 0.72,
    hips: [0.36, -0.35, -0.22],
    spine: [0.32, 0.25, -0.14],
    chest: [0.22, 0.25, -0.1],
    head: [-0.3, -0.1, 0.14],
    armL: [-1.1, 0.45, 0.28],
    forearmL: [-1.7, 0, 0],
    armR: [-1.05, -0.45, -0.28],
    forearmR: [-1.7, 0, 0],
    thighL: [-0.82, 0.12, 0.14],
    shinL: [1.18, 0, 0],
    thighR: [0.15, -0.12, -0.14],
    shinR: [0.95, 0, 0]
  },
  AVOID_LOW: {
    ...GUARD_POSE,
    hipsY: 1.18,
    hips: [-0.14, 0.1, 0],
    spine: [0.1, 0, 0],
    chest: [0.06, 0, 0],
    head: [0.08, 0, 0],
    armL: [-1.15, 0.25, 0.4],
    forearmL: [-1.45, 0, 0],
    armR: [-1.15, -0.25, -0.4],
    forearmR: [-1.45, 0, 0],
    thighL: [-1.35, 0.08, 0.1],
    shinL: [1.85, 0, 0],
    thighR: [-1.25, -0.08, -0.1],
    shinR: [1.78, 0, 0]
  },
  STAGGERED: {
    ...GUARD_POSE,
    hipsY: 0.76,
    hips: [0.24, 0.08, 0.12],
    spine: [0.28, -0.1, 0.08],
    chest: [0.25, -0.12, 0.08],
    head: [0.42, 0.1, -0.08],
    armL: [-0.2, 0.3, 0.65],
    forearmL: [-0.45, 0, 0],
    armR: [-0.15, -0.3, -0.65],
    forearmR: [-0.45, 0, 0],
    thighL: [-0.62, 0.15, 0.18],
    shinL: [0.95, 0, 0],
    thighR: [0.28, -0.15, -0.18],
    shinR: [0.85, 0, 0]
  },
  DASH: {
    ...GUARD_POSE,
    hipsY: 0.82,
    hips: [0.32, 0.18, 0],
    spine: [0.24, -0.1, 0],
    chest: [0.18, 0.1, 0],
    head: [-0.28, 0, 0],
    armL: [-0.7, 0.2, 0.45],
    forearmL: [-1.5, 0, 0],
    armR: [0.45, -0.2, -0.35],
    forearmR: [-1.35, 0, 0],
    thighL: [-0.78, 0.08, 0.08],
    shinL: [1.02, 0, 0],
    thighR: [0.65, -0.08, -0.08],
    shinR: [0.88, 0, 0]
  }
};

// 5 Open Field Martial Arts Waves (punchy beat-'em-up pacing)
export const SIFU_WAVES = [
  {
    wave: 1,
    title: 'WAVE 1 · THE MEADOW',
    sub: 'LMB (SPAM): ATTACK · RMB: BLOCK / PARRY · SPACE: DODGE · SHIFT: SPRINT · MMB: THROW',
    maxAttackers: 2,
    globalGap: 0.62,
    spawns: [
      { name: 'DISCIPLE CHEN', type: 'brawler', visual: 'hoodie', hp: 62, structure: 60, speed: 3.9, angle: 0.0, dist: 10.5 },
      { name: 'DISCIPLE BO', type: 'brawler', visual: 'flannel', hp: 62, structure: 60, speed: 3.8, angle: 0.85, dist: 11.8 },
      { name: 'KICKER HAN', type: 'kickboxer', visual: 'punk', hp: 68, structure: 68, speed: 4.1, angle: -0.85, dist: 12.2 }
    ]
  },
  {
    wave: 2,
    title: 'WAVE 2 · TWIN FANGS',
    sub: 'SPAM LMB TO CLEAVE CROWDS · TAP RMB TO PARRY · [F] FINISHER!',
    maxAttackers: 2,
    globalGap: 0.54,
    spawns: [
      { name: 'VANDAL SKATER', type: 'skater', visual: 'skater', hp: 72, structure: 72, speed: 4.5, angle: 0.35, dist: 11.5 },
      { name: 'STRIKER JUN', type: 'striker', visual: 'hoodie', hp: 68, structure: 68, speed: 4.5, angle: -0.45, dist: 12.0 },
      { name: 'ENFORCER TAO', type: 'brawler', visual: 'biker', hp: 78, structure: 80, speed: 3.9, angle: 2.35, dist: 13.0 },
      { name: 'DISCIPLE LIN', type: 'brawler', visual: 'flannel', hp: 66, structure: 66, speed: 4.0, angle: -2.25, dist: 13.0 }
    ]
  },
  {
    wave: 3,
    title: 'WAVE 3 · IRON CIRCLE',
    sub: 'SHIELDED WELDER & ELITE BODYGUARD · PICK UP WEAPONS [E] OR THROW [MMB]!',
    maxAttackers: 2,
    globalGap: 0.48,
    spawns: [
      { name: 'IRON BODYGUARD', type: 'elite', visual: 'brute', hp: 135, structure: 110, speed: 4.0, scale: 1.18, isElite: true, angle: 0.0, dist: 12.5 },
      { name: 'RIVET WELDER', type: 'shielder', visual: 'welder', hp: 96, structure: 100, speed: 3.5, scale: 1.12, angle: 1.25, dist: 13.0 },
      { name: 'STRIKER KAI', type: 'striker', visual: 'hoodie', hp: 70, structure: 70, speed: 4.6, angle: -1.25, dist: 13.0 },
      { name: 'BRAWLER ZHOU', type: 'brawler', visual: 'biker', hp: 78, structure: 78, speed: 4.0, angle: 2.6, dist: 14.0 },
      { name: 'BRAWLER FENG', type: 'brawler', visual: 'flannel', hp: 72, structure: 72, speed: 4.0, angle: -2.6, dist: 14.0 }
    ]
  },
  {
    wave: 4,
    title: 'WAVE 4 · CRIMSON AMBUSH',
    sub: 'VOLT ACROBAT & ARSONIST! LMB FINISHER CLEAVES EVERYTHING AROUND YOU!',
    maxAttackers: 3,
    globalGap: 0.42,
    spawns: [
      { name: 'ELITE FLASHKICK', type: 'elite', visual: 'merc', hp: 130, structure: 105, speed: 4.6, scale: 1.12, isElite: true, angle: 0.5, dist: 13.0 },
      { name: 'ELITE JUGGERNAUT', type: 'elite', visual: 'brute', hp: 145, structure: 120, speed: 3.9, scale: 1.2, isElite: true, angle: -0.5, dist: 13.5 },
      { name: 'VOLT ACROBAT', type: 'acrobat', visual: 'spark', hp: 78, structure: 74, speed: 4.8, angle: 1.7, dist: 14.0 },
      { name: 'SLAG ARSONIST', type: 'thrower', visual: 'pyro', hp: 82, structure: 78, speed: 4.1, angle: -1.7, dist: 14.0 },
      { name: 'MERCENARY YU', type: 'brawler', visual: 'biker', hp: 82, structure: 80, speed: 4.1, angle: 2.8, dist: 14.5 }
    ]
  },
  {
    wave: 5,
    title: 'FINAL WAVE · GRANDMASTER',
    sub: 'SIFU VEX & HIS CRIMSON KENSEI CHALLENGE YOU!',
    maxAttackers: 3,
    globalGap: 0.36,
    spawns: [
      { name: 'SIFU VEX', type: 'boss', visual: 'merc', hp: 215, structure: 145, speed: 4.7, scale: 1.22, isElite: true, isBoss: true, angle: 0.0, dist: 13.5 },
      { name: 'ROYAL KENSEI', type: 'bladesman', visual: 'ronin', hp: 104, structure: 96, speed: 4.6, scale: 1.06, angle: 1.05, dist: 14.0 },
      { name: 'ROYAL DISCIPLE B', type: 'striker', visual: 'hoodie', hp: 76, structure: 74, speed: 4.6, angle: -1.05, dist: 14.0 }
    ]
  }
];
