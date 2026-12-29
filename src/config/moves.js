// =========================================================================
// Full Martial Arts Move Set with 3D Limb Hitbox Definitions & Skill Gates
// =========================================================================

export const GUARD_POSE = {
  hipsY: 0.94,
  hips: [0.04, 0.15, 0],
  spine: [0.06, -0.08, 0],
  chest: [0.06, 0.12, 0],
  head: [-0.06, -0.15, 0],
  armL: [-0.95, 0.25, 0.28],
  forearmL: [-1.45, 0, 0],
  armR: [-0.85, -0.2, -0.32],
  forearmR: [-1.65, 0, 0],
  thighL: [-0.32, 0.1, 0.08],
  shinL: [0.42, 0, 0],
  footL: [0, 0, 0],
  thighR: [0.22, -0.1, -0.08],
  shinR: [0.35, 0, 0],
  footR: [0, 0, 0]
};

export const BLOCK_POSE = {
  hipsY: 0.88,
  hips: [0.08, 0.05, 0],
  spine: [0.14, 0, 0],
  chest: [0.1, 0, 0],
  head: [0.12, 0, 0],
  armL: [-1.35, 0.55, 0.25],
  forearmL: [-1.85, 0, 0],
  armR: [-1.35, -0.55, -0.25],
  forearmR: [-1.85, 0, 0],
  thighL: [-0.45, 0.1, 0.1],
  shinL: [0.65, 0, 0],
  footL: [0, 0, 0],
  thighR: [0.25, -0.1, -0.1],
  shinR: [0.55, 0, 0],
  footR: [0, 0, 0]
};

export const MOVES = {
  // --- QUICK CLICK MOVES (SIMPLE LMB / RMB TAP) ---
  QUICK_JAB: {
    name: 'QUICK JAB',
    category: 'punch',
    isSimpleClick: true,
    duration: 0.2,
    cancelAt: 0.17,
    hitStart: 0.04,
    hitEnd: 0.12,
    damage: 6,
    stepX: 1.2,
    knockback: 1.0,
    launchY: 0,
    heavy: false,
    limb: 'handL',
    limbOrigin: 'forearmL',
    hitboxRadius: 0.2,
    trailColor: 0x6be8ff,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.38,
        p: {
          ...GUARD_POSE,
          hips: [0.05, -0.1, 0],
          chest: [0.06, -0.16, 0],
          armL: [-1.42, -0.05, 0.08],
          forearmL: [-0.22, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  QUICK_KICK: {
    name: 'QUICK LOW KICK',
    category: 'kick',
    isSimpleClick: true,
    duration: 0.22,
    cancelAt: 0.19,
    hitStart: 0.05,
    hitEnd: 0.14,
    damage: 7,
    stepX: 1.3,
    knockback: 1.2,
    launchY: 0,
    heavy: false,
    limb: 'footR',
    limbOrigin: 'shinR',
    hitboxRadius: 0.22,
    trailColor: 0xffe07d,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.42,
        p: {
          ...GUARD_POSE,
          hipsY: 0.92,
          hips: [-0.04, 0.22, 0.06],
          thighR: [-0.78, -0.1, -0.14],
          shinR: [0.22, 0, 0],
          thighL: [0.1, 0, 0.05],
          shinL: [0.26, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  RADIAL_PUNCH: {
    name: '360° RADIAL PUNCH',
    category: 'punch',
    duration: 0.38,
    cancelAt: 0.28,
    hitStart: 0.11,
    hitEnd: 0.27,
    aoe: true,
    aoeRadius: 1.65,
    aoeHeight: 1.2,
    damage: 24,
    stepX: 2.2,
    knockback: 8.6,
    launchY: 3.0,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.3,
    trailColor: 0xff2a85,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.22,
        p: {
          ...GUARD_POSE,
          hipsY: 0.9,
          hips: [0.08, -1.1, 0],
          chest: [0.1, -0.45, 0],
          armR: [-1.35, -0.75, -0.95],
          forearmR: [-0.65, 0, 0],
          armL: [-0.85, 0.35, 0.45]
        }
      },
      {
        t: 0.56,
        p: {
          ...GUARD_POSE,
          hipsY: 0.92,
          hips: [0.1, 5.5, 0],
          chest: [0.12, 0.35, 0],
          armR: [-1.45, 0.35, -1.15],
          forearmR: [-0.08, 0, 0],
          armL: [-0.7, 0.35, 0.55]
        }
      },
      { t: 1.0, p: { ...GUARD_POSE, hips: [0.04, 6.28, 0] } }
    ]
  },
  HAMMER_FIST: {
    name: 'HAMMER FIST SLAM',
    category: 'punch',
    duration: 0.34,
    cancelAt: 0.24,
    hitStart: 0.12,
    hitEnd: 0.24,
    damage: 22,
    stepX: 2.4,
    knockback: 3.2,
    launchY: 6.2,
    groundBounce: true,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.27,
    trailColor: 0xffbe0b,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.3,
        p: {
          ...GUARD_POSE,
          hipsY: 1.04,
          hips: [-0.12, -0.25, 0],
          chest: [-0.18, -0.2, 0],
          armR: [-2.75, 0.15, -0.15],
          forearmR: [-0.45, 0, 0],
          armL: [-0.8, 0.25, 0.35]
        }
      },
      {
        t: 0.58,
        p: {
          ...GUARD_POSE,
          hipsY: 0.78,
          hips: [0.22, 0.3, 0],
          spine: [0.35, 0, 0],
          chest: [0.22, 0.35, 0],
          armR: [-0.48, 0.15, -0.1],
          forearmR: [-0.15, 0, 0],
          thighL: [-0.55, 0.1, 0.1],
          shinL: [0.85, 0, 0],
          thighR: [0.28, -0.1, -0.1],
          shinR: [0.55, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },

  // --- 4 PUNCHING ANIMATIONS (J / LMB COMBO) ---
  JAB: {
    name: 'JAB',
    category: 'punch',
    duration: 0.22,
    cancelAt: 0.14,
    hitStart: 0.05,
    hitEnd: 0.17,
    damage: 10,
    stepX: 2.2,
    knockback: 1.5,
    launchY: 0,
    heavy: false,
    limb: 'handL',
    limbOrigin: 'forearmL',
    hitboxRadius: 0.22,
    trailColor: 0x00f5ff,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.36,
        p: {
          ...GUARD_POSE,
          hips: [0.06, -0.22, 0],
          chest: [0.08, -0.38, 0],
          armL: [-1.52, -0.1, 0.05],
          forearmL: [-0.06, 0, 0],
          armR: [-0.85, -0.25, -0.35],
          forearmR: [-1.7, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  CROSS: {
    name: 'HEAVY CROSS',
    category: 'punch',
    duration: 0.3,
    cancelAt: 0.2,
    hitStart: 0.08,
    hitEnd: 0.22,
    damage: 15,
    stepX: 2.6,
    knockback: 2.4,
    launchY: 0,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.22,
    trailColor: 0x00f5ff,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.24,
        p: {
          ...GUARD_POSE,
          hips: [0.05, -0.35, 0],
          chest: [0.08, -0.5, 0],
          armR: [-0.95, -0.45, -0.4],
          forearmR: [-1.7, 0, 0]
        }
      },
      {
        t: 0.48,
        p: {
          ...GUARD_POSE,
          hipsY: 0.88,
          hips: [0.14, 0.45, 0],
          chest: [0.16, 0.58, 0],
          head: [-0.1, -0.45, 0],
          armR: [-1.58, 0.12, -0.05],
          forearmR: [-0.05, 0, 0],
          armL: [-0.7, 0.35, 0.4],
          forearmL: [-1.7, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  HOOK: {
    name: 'POWER HOOK',
    category: 'punch',
    duration: 0.35,
    cancelAt: 0.24,
    hitStart: 0.11,
    hitEnd: 0.26,
    damage: 21,
    stepX: 2.8,
    knockback: 5.4,
    launchY: 2.0,
    heavy: true,
    limb: 'handL',
    limbOrigin: 'forearmL',
    hitboxRadius: 0.25,
    trailColor: 0xff2a85,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.28,
        p: {
          ...GUARD_POSE,
          hips: [0.08, 0.45, 0],
          chest: [0.1, 0.65, 0],
          armL: [-1.25, -0.65, 0.9],
          forearmL: [-1.3, 0, 0]
        }
      },
      {
        t: 0.54,
        p: {
          ...GUARD_POSE,
          hipsY: 0.9,
          hips: [0.1, -0.55, 0],
          chest: [0.12, -0.78, 0],
          armL: [-1.45, 0.78, 0.3],
          forearmL: [-1.25, 0, 0],
          armR: [-0.7, -0.2, -0.45]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  SPIN_BACKFIST: {
    name: '360° SPINNING BACKFIST',
    category: 'punch',
    duration: 0.44,
    cancelAt: 0.34,
    hitStart: 0.16,
    hitEnd: 0.28,
    damage: 26,
    stepX: 3.8,
    knockback: 9.8,
    launchY: 3.4,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.3,
    trailColor: 0x00f5ff,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.3,
        p: {
          ...GUARD_POSE,
          hips: [0.08, -2.4, 0],
          chest: [0.1, -0.5, 0],
          armR: [-1.35, -0.7, -0.8],
          forearmR: [-0.8, 0, 0]
        }
      },
      {
        t: 0.56,
        p: {
          ...GUARD_POSE,
          hipsY: 0.9,
          hips: [0.12, -6.1, 0],
          chest: [0.14, -0.2, 0],
          armR: [-1.55, 0.45, -0.15],
          forearmR: [-0.08, 0, 0],
          armL: [-0.7, 0.35, 0.5]
        }
      },
      { t: 1.0, p: { ...GUARD_POSE, hips: [0.04, -6.28, 0] } }
    ]
  },

  // --- 4 KICK ANIMATIONS (K / RMB COMBO) ---
  LOW_KICK: {
    name: 'LOW KICK',
    category: 'kick',
    duration: 0.28,
    cancelAt: 0.19,
    hitStart: 0.07,
    hitEnd: 0.21,
    damage: 12,
    stepX: 2.3,
    knockback: 1.8,
    launchY: 0,
    heavy: false,
    limb: 'footR',
    limbOrigin: 'shinR',
    hitboxRadius: 0.26,
    trailColor: 0xffbe0b,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.42,
        p: {
          ...GUARD_POSE,
          hipsY: 0.9,
          hips: [-0.08, 0.35, 0.12],
          chest: [0.05, -0.25, -0.1],
          thighR: [-0.92, -0.15, -0.22],
          shinR: [0.15, 0, 0],
          thighL: [0.15, 0, 0.05],
          shinL: [0.22, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  FRONT_KICK: {
    name: 'FRONT PUSH KICK',
    category: 'kick',
    duration: 0.32,
    cancelAt: 0.22,
    hitStart: 0.09,
    hitEnd: 0.24,
    damage: 16,
    stepX: 2.6,
    knockback: 5.2,
    launchY: 1.2,
    heavy: false,
    limb: 'footL',
    limbOrigin: 'shinL',
    hitboxRadius: 0.26,
    trailColor: 0xffbe0b,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.22,
        p: {
          ...GUARD_POSE,
          hips: [-0.12, 0.08, 0],
          thighL: [-1.6, 0, 0],
          shinL: [1.7, 0, 0]
        }
      },
      {
        t: 0.46,
        p: {
          ...GUARD_POSE,
          hipsY: 0.95,
          hips: [-0.26, 0.1, 0],
          chest: [-0.15, 0, 0],
          thighL: [-1.52, 0, 0],
          shinL: [0.06, 0, 0],
          thighR: [0.16, 0, 0],
          shinR: [0.14, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  ROUNDHOUSE: {
    name: 'HIGH ROUNDHOUSE',
    category: 'kick',
    duration: 0.38,
    cancelAt: 0.26,
    hitStart: 0.12,
    hitEnd: 0.24,
    damage: 21,
    stepX: 2.5,
    knockback: 6.8,
    launchY: 3.2,
    heavy: true,
    limb: 'footR',
    limbOrigin: 'shinR',
    hitboxRadius: 0.28,
    trailColor: 0xff2a85,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.25,
        p: {
          ...GUARD_POSE,
          hips: [-0.1, -0.7, 0.38],
          thighR: [-1.3, 0.3, -0.7],
          shinR: [1.5, 0, 0]
        }
      },
      {
        t: 0.5,
        p: {
          ...GUARD_POSE,
          hipsY: 0.96,
          hips: [-0.18, 0.85, 0.55],
          chest: [-0.1, -0.5, -0.35],
          armL: [-0.5, 0.4, 0.8],
          armR: [-0.4, -0.4, -0.8],
          thighR: [-1.85, -0.15, -0.25],
          shinR: [0.08, 0, 0],
          thighL: [0.1, 0, 0.12],
          shinL: [0.12, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  SPIN_BACK_KICK: {
    name: '360° SPINNING BACK KICK',
    category: 'kick',
    duration: 0.46,
    cancelAt: 0.36,
    hitStart: 0.18,
    hitEnd: 0.31,
    damage: 28,
    stepX: 3.0,
    knockback: 10.5,
    launchY: 3.6,
    heavy: true,
    limb: 'footR',
    limbOrigin: 'shinR',
    hitboxRadius: 0.3,
    trailColor: 0x00f5ff,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.32,
        p: {
          ...GUARD_POSE,
          hips: [0.15, 2.7, 0],
          thighR: [-0.6, 0, 0],
          shinR: [1.5, 0, 0]
        }
      },
      {
        t: 0.54,
        p: {
          ...GUARD_POSE,
          hipsY: 0.94,
          hips: [0.45, 3.25, 0],
          chest: [0.35, -0.3, 0],
          thighR: [1.52, 0, -0.1],
          shinR: [0.06, 0, 0],
          thighL: [-0.35, 0, 0],
          shinL: [0.3, 0, 0]
        }
      },
      { t: 1.0, p: { ...GUARD_POSE, hips: [0.04, 6.28, 0] } }
    ]
  },

  // --- BRANCHING MIX-UP COMBO MOVES ---
  FLYING_KNEE: {
    name: 'TIGER FLYING KNEE',
    category: 'kick',
    duration: 0.38,
    cancelAt: 0.26,
    hitStart: 0.1,
    hitEnd: 0.24,
    damage: 22,
    knockback: 3.4,
    launchY: 6.8,
    heavy: true,
    limb: 'shinR',
    limbOrigin: 'thighR',
    hitboxRadius: 0.26,
    trailColor: 0x38ff7a,
    lungeX: 6.2,
    lungeY: 5.2,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.42,
        p: {
          ...GUARD_POSE,
          hipsY: 1.15,
          hips: [-0.24, 0.2, 0],
          chest: [-0.12, -0.1, 0],
          armL: [-1.4, 0.2, 0.4],
          armR: [0.6, -0.2, -0.4],
          thighR: [-1.75, 0, -0.05],
          shinR: [1.95, 0, 0],
          thighL: [0.45, 0, 0.1],
          shinL: [0.85, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  ELBOW_SMASH: {
    name: 'CRUSHING ELBOW',
    category: 'punch',
    duration: 0.28,
    cancelAt: 0.19,
    hitStart: 0.08,
    hitEnd: 0.18,
    damage: 19,
    stepX: 3.4,
    knockback: 4.4,
    launchY: 1.4,
    heavy: true,
    limb: 'forearmR',
    limbOrigin: 'armR',
    hitboxRadius: 0.24,
    trailColor: 0xffbe0b,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.46,
        p: {
          ...GUARD_POSE,
          hipsY: 0.88,
          hips: [0.18, 0.65, 0],
          chest: [0.22, 0.72, 0],
          armR: [-1.55, 0.65, -0.6],
          forearmR: [-2.25, 0, 0],
          armL: [-0.6, 0.3, 0.4]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  AXE_KICK: {
    name: 'HEAVEN AXE KICK',
    category: 'kick',
    duration: 0.46,
    cancelAt: 0.34,
    hitStart: 0.19,
    hitEnd: 0.3,
    damage: 27,
    stepX: 2.8,
    knockback: 2.8,
    launchY: 7.4,
    groundBounce: true,
    heavy: true,
    limb: 'footR',
    limbOrigin: 'shinR',
    hitboxRadius: 0.3,
    trailColor: 0xff2a85,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.36,
        p: {
          ...GUARD_POSE,
          hipsY: 1.04,
          hips: [-0.32, 0.15, 0.1],
          thighR: [-2.55, 0, -0.1],
          shinR: [0.05, 0, 0]
        }
      },
      {
        t: 0.62,
        p: {
          ...GUARD_POSE,
          hipsY: 0.84,
          hips: [0.35, 0.15, 0],
          chest: [0.25, 0, 0],
          thighR: [-0.55, 0, -0.05],
          shinR: [0.1, 0, 0],
          thighL: [0.25, 0, 0.08],
          shinL: [0.45, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },

  // --- AIR COMBO & DIVE MOVES ---
  AIR_PUNCH: {
    name: 'AIR JUGGLE PUNCH',
    category: 'punch',
    duration: 0.24,
    cancelAt: 0.16,
    hitStart: 0.05,
    hitEnd: 0.16,
    damage: 14,
    knockback: 2.6,
    launchY: 4.8,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.22,
    trailColor: 0x00f5ff,
    airHopY: 1.6,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.42,
        p: {
          ...GUARD_POSE,
          hips: [0.18, 0.4, 0],
          chest: [0.15, 0.45, 0],
          armR: [-1.45, 0.1, -0.05],
          forearmR: [-0.05, 0, 0],
          thighL: [-0.8, 0, 0.1],
          shinL: [1.1, 0, 0],
          thighR: [-0.5, 0, -0.1],
          shinR: [0.9, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  ROLLDOWN_KICK: {
    name: 'ROLLDOWN KICK',
    category: 'kick',
    unlockSkillId: 'rolldown_meteor',
    duration: 0.56,
    cancelAt: 0.46,
    hitStart: 0.24,
    hitEnd: 0.44,
    damage: 26,
    knockback: 5.5,
    launchY: 6.4,
    groundBounce: true,
    heavy: true,
    limb: 'footR',
    limbOrigin: 'shinR',
    hitboxRadius: 0.3,
    trailColor: 0xff2a85,
    lungeX: 7.0,
    lungeY: 4.8,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.32,
        p: {
          ...GUARD_POSE,
          hipsY: 1.08,
          hips: [3.14, 0, 0],
          spine: [0.35, 0, 0],
          thighL: [-1.5, 0, 0.1],
          shinL: [2.0, 0, 0],
          thighR: [-1.5, 0, -0.1],
          shinR: [2.0, 0, 0]
        }
      },
      {
        t: 0.64,
        p: {
          ...GUARD_POSE,
          hipsY: 0.88,
          hips: [6.28, 0.1, 0],
          chest: [0.22, 0, 0],
          thighR: [-1.15, 0, -0.08],
          shinR: [0.06, 0, 0],
          thighL: [0.35, 0, 0.1],
          shinL: [0.65, 0, 0]
        }
      },
      { t: 1.0, p: { ...GUARD_POSE, hips: [6.28, 0.15, 0] } }
    ]
  },
  METEOR_DIVE: {
    name: 'METEOR DIVE SLAM',
    category: 'kick',
    unlockSkillId: 'rolldown_meteor',
    duration: 0.52,
    cancelAt: 0.42,
    hitStart: 0.08,
    hitEnd: 0.36,
    damage: 28,
    knockback: 4.5,
    launchY: 7.2,
    groundBounce: true,
    aoe: true,
    aoeRadius: 1.55,
    aoeHeight: 1.15,
    heavy: true,
    limb: 'footR',
    limbOrigin: 'shinR',
    hitboxRadius: 0.32,
    trailColor: 0xffbe0b,
    lungeX: 5.2,
    lungeY: -12.5,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.35,
        p: {
          ...GUARD_POSE,
          hipsY: 0.85,
          hips: [0.65, 0, 0],
          chest: [0.3, 0, 0],
          armL: [-2.1, 0.2, 0.5],
          armR: [-2.1, -0.2, -0.5],
          thighR: [-1.15, 0, -0.05],
          shinR: [0.05, 0, 0],
          thighL: [-1.45, 0, 0.1],
          shinL: [1.65, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },

  // --- SPECIAL MOVES ---
  UPPERCUT: {
    name: 'SKYWARD UPPERCUT',
    category: 'punch',
    duration: 0.44,
    cancelAt: 0.3,
    hitStart: 0.13,
    hitEnd: 0.27,
    damage: 24,
    knockback: 2.4,
    launchY: 10.2,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.28,
    trailColor: 0x38ff7a,
    lungeX: 2.8,
    lungeY: 4.8,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.24,
        p: {
          ...GUARD_POSE,
          hipsY: 0.72,
          hips: [0.32, -0.45, 0],
          chest: [0.28, -0.35, 0],
          armR: [0.25, -0.3, -0.2],
          forearmR: [-1.4, 0, 0],
          thighL: [-0.85, 0, 0.1],
          shinL: [1.15, 0, 0],
          thighR: [-0.7, 0, -0.1],
          shinR: [1.15, 0, 0]
        }
      },
      {
        t: 0.52,
        p: {
          ...GUARD_POSE,
          hipsY: 1.12,
          hips: [-0.22, 0.52, 0],
          chest: [-0.24, 0.45, 0],
          head: [-0.25, -0.3, 0],
          armR: [-2.85, 0.2, -0.1],
          forearmR: [-0.35, 0, 0],
          armL: [0.4, 0.2, 0.35],
          thighR: [-0.95, 0, -0.1],
          shinR: [1.1, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  SUPERMAN: {
    name: 'SUPERMAN PUNCH',
    category: 'punch',
    unlockSkillId: 'superman_punch',
    duration: 0.52,
    cancelAt: 0.38,
    hitStart: 0.17,
    hitEnd: 0.33,
    damage: 27,
    knockback: 9.5,
    launchY: 3.4,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.3,
    trailColor: 0x00f5ff,
    lungeX: 8.8,
    lungeY: 5.2,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.26,
        p: {
          ...GUARD_POSE,
          hipsY: 1.06,
          hips: [-0.1, -0.25, 0],
          armR: [-0.9, -0.4, -0.3],
          forearmR: [-1.7, 0, 0],
          thighR: [-1.55, 0, -0.05],
          shinR: [1.65, 0, 0]
        }
      },
      {
        t: 0.54,
        p: {
          ...GUARD_POSE,
          hipsY: 1.05,
          hips: [0.55, 0.42, 0],
          chest: [0.35, 0.45, 0],
          head: [-0.45, -0.35, 0],
          armR: [-2.05, 0.08, -0.05],
          forearmR: [-0.04, 0, 0],
          armL: [0.55, 0.3, 0.4],
          thighR: [0.85, 0, -0.08],
          shinR: [0.22, 0, 0],
          thighL: [-0.65, 0, 0.08],
          shinL: [1.1, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  JUMP_KICK: {
    name: 'FLYING JUMP KICK',
    category: 'kick',
    duration: 0.4,
    cancelAt: 0.32,
    hitStart: 0.05,
    hitEnd: 0.32,
    damage: 20,
    knockback: 7.5,
    launchY: 2.4,
    heavy: true,
    limb: 'footR',
    limbOrigin: 'shinR',
    hitboxRadius: 0.26,
    trailColor: 0xffbe0b,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.28,
        p: {
          ...GUARD_POSE,
          hipsY: 0.98,
          hips: [-0.48, 0.35, 0.22],
          chest: [-0.2, -0.25, -0.15],
          armL: [-0.8, 0.4, 0.7],
          armR: [0.5, -0.4, -0.6],
          thighR: [-1.45, 0, -0.08],
          shinR: [0.06, 0, 0],
          thighL: [-1.25, 0, 0.15],
          shinL: [1.75, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  DROP_KICK: {
    name: 'FLYING DROP KICK',
    category: 'kick',
    duration: 0.72,
    cancelAt: 0.56,
    hitStart: 0.13,
    hitEnd: 0.35,
    damage: 32,
    knockback: 12.5,
    launchY: 4.5,
    heavy: true,
    limb: 'footR',
    limbOrigin: 'shinR',
    hitboxRadius: 0.3,
    trailColor: 0xff2a85,
    lungeX: 9.8,
    lungeY: 5.5,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.28,
        p: {
          ...GUARD_POSE,
          hipsY: 1.02,
          hips: [-1.32, 0.1, 0.2],
          chest: [-0.25, 0, 0],
          head: [0.65, 0, 0],
          armL: [-0.3, 0.3, 0.85],
          armR: [-0.3, -0.3, -0.85],
          thighL: [-1.35, 0, 0.08],
          shinL: [0.06, 0, 0],
          thighR: [-1.35, 0, -0.08],
          shinR: [0.06, 0, 0]
        }
      },
      {
        t: 0.62,
        p: {
          ...GUARD_POSE,
          hipsY: 0.42,
          hips: [-1.52, 0, 0],
          thighL: [-0.8, 0, 0.1],
          shinL: [1.3, 0, 0],
          thighR: [-0.8, 0, -0.1],
          shinR: [1.3, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },

  // --- EX CHI SPECIAL MOVES ---
  HURRICANE_KICK: {
    name: 'EX: HURRICANE SPIN KICK',
    category: 'kick',
    unlockSkillId: 'hurricane_spin',
    duration: 0.68,
    cancelAt: 0.56,
    hitStart: 0.08,
    hitEnd: 0.56,
    multiHitInterval: 0.15,
    aoe: true,
    aoeRadius: 1.72,
    aoeHeight: 1.15,
    exCost: 35,
    damage: 15,
    knockback: 7.8,
    launchY: 4.2,
    heavy: true,
    limb: 'footR',
    limbOrigin: 'shinR',
    hitboxRadius: 0.3,
    trailColor: 0x00f5ff,
    lungeX: 5.0,
    lungeY: 4.4,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.25,
        p: {
          ...GUARD_POSE,
          hipsY: 1.15,
          hips: [-0.15, 4.7, 0.25],
          thighR: [-1.55, 0, -0.25],
          shinR: [0.06, 0, 0],
          thighL: [-1.1, 0, 0.15],
          shinL: [1.5, 0, 0]
        }
      },
      {
        t: 0.72,
        p: {
          ...GUARD_POSE,
          hipsY: 1.15,
          hips: [-0.15, 12.56, 0.25],
          thighR: [-1.55, 0, -0.25],
          shinR: [0.06, 0, 0],
          thighL: [-1.1, 0, 0.15],
          shinL: [1.5, 0, 0]
        }
      },
      { t: 1.0, p: { ...GUARD_POSE, hips: [0.04, 12.56, 0] } }
    ]
  },
  DRAGON_FLURRY: {
    name: 'EX: DRAGON FLURRY',
    category: 'punch',
    unlockSkillId: 'dragon_flurry',
    duration: 0.76,
    cancelAt: 0.64,
    hitStart: 0.08,
    hitEnd: 0.64,
    multiHitInterval: 0.11,
    exCost: 50,
    damage: 13,
    stepX: 3.0,
    knockback: 4.2,
    launchY: 8.6,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.3,
    trailColor: 0xff2a85,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.2,
        p: {
          ...GUARD_POSE,
          hips: [0.1, -0.4, 0],
          chest: [0.12, -0.5, 0],
          armL: [-1.6, 0, 0.05],
          forearmL: [-0.05, 0, 0]
        }
      },
      {
        t: 0.4,
        p: {
          ...GUARD_POSE,
          hips: [0.12, 0.45, 0],
          chest: [0.14, 0.55, 0],
          armR: [-1.6, 0, -0.05],
          forearmR: [-0.05, 0, 0]
        }
      },
      {
        t: 0.6,
        p: {
          ...GUARD_POSE,
          hips: [0.1, -0.45, 0],
          chest: [0.12, -0.55, 0],
          armL: [-1.6, 0, 0.05],
          forearmL: [-0.05, 0, 0]
        }
      },
      {
        t: 0.8,
        p: {
          ...GUARD_POSE,
          hipsY: 1.1,
          hips: [-0.22, 0.5, 0],
          chest: [-0.22, 0.45, 0],
          armR: [-2.8, 0.15, -0.1],
          forearmR: [-0.3, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },

  // --- ENEMY WEAPON & SIGNATURE ABILITY MOVES ---
  BAT_SWING: {
    name: 'ALUMINUM BAT SWING',
    category: 'weapon',
    weaponMove: true,
    duration: 0.36,
    cancelAt: 0.28,
    hitStart: 0.11,
    hitEnd: 0.25,
    damage: 16,
    stepX: 3.2,
    knockback: 5.0,
    launchY: 0,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.48,
    hitboxRadius: 0.28,
    trailColor: 0x00e5ff,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.28,
        p: {
          ...GUARD_POSE,
          hips: [0.06, -0.58, 0],
          chest: [0.08, -0.68, 0],
          armR: [-1.35, -0.78, -0.72],
          forearmR: [-0.45, 0, 0],
          armL: [-1.05, 0.32, 0.42]
        }
      },
      {
        t: 0.56,
        p: {
          ...GUARD_POSE,
          hipsY: 0.9,
          hips: [0.1, 0.62, 0],
          chest: [0.12, 0.78, 0],
          armR: [-1.42, 0.68, -0.18],
          forearmR: [-0.08, 0, 0],
          armL: [-0.75, 0.28, 0.45]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  BAT_GRANDSLAM: {
    name: 'GRANDSLAM BAT SMASH',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.28,
    duration: 0.42,
    cancelAt: 0.34,
    hitStart: 0.13,
    hitEnd: 0.28,
    damage: 25,
    stepX: 3.8,
    knockback: 8.2,
    launchY: 3.4,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.54,
    hitboxRadius: 0.32,
    trailColor: 0xffbe0b,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.26,
        p: {
          ...GUARD_POSE,
          hipsY: 1.0,
          hips: [-0.14, -0.45, 0],
          chest: [-0.18, -0.48, 0],
          armR: [-2.55, -0.22, -0.35],
          forearmR: [-0.52, 0, 0],
          armL: [-1.85, 0.25, 0.28]
        }
      },
      {
        t: 0.56,
        p: {
          ...GUARD_POSE,
          hipsY: 0.82,
          hips: [0.22, 0.55, 0],
          spine: [0.22, 0.15, 0],
          chest: [0.2, 0.52, 0],
          armR: [-0.88, 0.38, -0.15],
          forearmR: [-0.1, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  WRENCH_SLAM: {
    name: 'PIPE WRENCH SLAM',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.34,
    duration: 0.46,
    cancelAt: 0.38,
    hitStart: 0.16,
    hitEnd: 0.31,
    damage: 28,
    stepX: 3.0,
    knockback: 4.5,
    launchY: 5.0,
    groundBounce: true,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.46,
    hitboxRadius: 0.32,
    trailColor: 0xff7a1a,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.3,
        p: {
          ...GUARD_POSE,
          hipsY: 1.04,
          hips: [-0.16, -0.3, 0],
          chest: [-0.22, -0.25, 0],
          armR: [-2.78, 0.1, -0.18],
          forearmR: [-0.42, 0, 0],
          armL: [-1.15, 0.45, 0.25],
          forearmL: [-1.4, 0, 0]
        }
      },
      {
        t: 0.58,
        p: {
          ...GUARD_POSE,
          hipsY: 0.78,
          hips: [0.24, 0.34, 0],
          spine: [0.34, 0, 0],
          chest: [0.24, 0.38, 0],
          armR: [-0.45, 0.18, -0.08],
          forearmR: [-0.12, 0, 0],
          thighL: [-0.52, 0.1, 0.1],
          shinL: [0.82, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  SHIELD_CHARGE: {
    name: 'HATCH SHIELD CHARGE',
    category: 'weapon',
    weaponMove: true,
    superArmor: true,
    windupDuration: 0.38,
    duration: 0.5,
    cancelAt: 0.44,
    hitStart: 0.08,
    hitEnd: 0.36,
    damage: 24,
    lungeX: 9.2,
    knockback: 9.5,
    launchY: 2.8,
    heavy: true,
    limb: 'forearmL',
    limbOrigin: 'armL',
    hitboxRadius: 0.38,
    trailColor: 0xffaa22,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.22,
        p: {
          ...GUARD_POSE,
          hipsY: 0.8,
          hips: [0.22, -0.35, 0],
          chest: [0.2, -0.2, 0],
          armL: [-1.28, 0.42, 0.18],
          forearmL: [-1.52, 0, 0],
          armR: [0.38, -0.2, -0.35],
          thighL: [-0.72, 0.1, 0.12],
          shinL: [0.95, 0, 0]
        }
      },
      {
        t: 0.65,
        p: {
          ...GUARD_POSE,
          hipsY: 0.82,
          hips: [0.32, -0.22, 0],
          spine: [0.22, 0, 0],
          chest: [0.18, -0.15, 0],
          armL: [-1.42, 0.48, 0.12],
          forearmL: [-1.35, 0, 0],
          armR: [0.55, -0.2, -0.45],
          thighL: [-0.85, 0.08, 0.1],
          shinL: [0.65, 0, 0],
          thighR: [0.62, -0.08, -0.1],
          shinR: [0.42, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  BATON_FLURRY: {
    name: 'ARC BATON FLURRY',
    category: 'weapon',
    weaponMove: true,
    shockEffect: true,
    duration: 0.44,
    cancelAt: 0.36,
    hitStart: 0.08,
    hitEnd: 0.36,
    multiHitInterval: 0.16,
    damage: 12,
    stepX: 3.4,
    knockback: 2.6,
    launchY: 0,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.38,
    hitboxRadius: 0.27,
    trailColor: 0x00f5ff,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.25,
        p: {
          ...GUARD_POSE,
          hips: [0.08, -0.42, 0],
          chest: [0.1, -0.5, 0],
          armR: [-1.45, 0.42, -0.25],
          forearmR: [-0.15, 0, 0],
          armL: [-0.95, 0.35, 0.45]
        }
      },
      {
        t: 0.55,
        p: {
          ...GUARD_POSE,
          hips: [0.08, 0.48, 0],
          chest: [0.12, 0.55, 0],
          armL: [-1.48, -0.28, 0.18],
          forearmL: [-0.12, 0, 0],
          armR: [-0.92, -0.35, -0.45]
        }
      },
      {
        t: 0.78,
        p: {
          ...GUARD_POSE,
          hips: [0.12, -0.38, 0],
          chest: [0.14, -0.45, 0],
          armR: [-1.52, 0.35, -0.15],
          forearmR: [-0.08, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  VOLT_SLAM: {
    name: 'VOLT COIL SLAM',
    category: 'weapon',
    weaponMove: true,
    shockEffect: true,
    windupDuration: 0.28,
    duration: 0.48,
    cancelAt: 0.4,
    hitStart: 0.14,
    hitEnd: 0.34,
    lungeX: 5.5,
    lungeY: 4.2,
    aoe: true,
    aoeRadius: 1.75,
    aoeHeight: 1.1,
    damage: 22,
    knockback: 6.2,
    launchY: 2.6,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.32,
    trailColor: 0x00f5ff,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.32,
        p: {
          ...GUARD_POSE,
          hipsY: 1.16,
          hips: [-0.18, 0.1, 0],
          armR: [-2.75, 0.1, -0.2],
          armL: [-2.65, -0.1, 0.2],
          thighL: [-1.0, 0, 0.1],
          shinL: [1.45, 0, 0],
          thighR: [-0.85, 0, -0.1],
          shinR: [1.3, 0, 0]
        }
      },
      {
        t: 0.68,
        p: {
          ...GUARD_POSE,
          hipsY: 0.68,
          hips: [0.36, 0, 0],
          spine: [0.35, 0, 0],
          armR: [-0.42, 0.15, -0.12],
          armL: [-0.42, -0.15, 0.12],
          thighL: [-0.92, 0, 0.12],
          shinL: [1.28, 0, 0],
          thighR: [0.3, 0, -0.12],
          shinR: [0.85, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  KATANA_SLASH: {
    name: 'CRIMSON KATANA SLASH',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.22,
    duration: 0.36,
    cancelAt: 0.28,
    hitStart: 0.09,
    hitEnd: 0.24,
    damage: 22,
    stepX: 3.8,
    knockback: 4.6,
    launchY: 0,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.66,
    hitboxRadius: 0.28,
    trailColor: 0xff2a55,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.26,
        p: {
          ...GUARD_POSE,
          hipsY: 0.9,
          hips: [0.06, -0.68, 0],
          chest: [0.08, -0.78, 0],
          armR: [-1.42, -0.82, -0.58],
          forearmR: [-0.28, 0, 0],
          armL: [-1.1, 0.38, 0.32]
        }
      },
      {
        t: 0.56,
        p: {
          ...GUARD_POSE,
          hipsY: 0.88,
          hips: [0.12, 0.72, 0],
          chest: [0.12, 0.82, 0],
          armR: [-1.48, 0.75, -0.12],
          forearmR: [-0.05, 0, 0],
          armL: [-0.72, 0.28, 0.45]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  IAIDO_DASH_SLASH: {
    name: 'IAIDO DRAW SLASH',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.42,
    duration: 0.46,
    cancelAt: 0.38,
    hitStart: 0.08,
    hitEnd: 0.3,
    damage: 30,
    lungeX: 11.2,
    knockback: 7.4,
    launchY: 2.4,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.72,
    hitboxRadius: 0.32,
    trailColor: 0xff2a55,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.28,
        p: {
          ...GUARD_POSE,
          hipsY: 0.72,
          hips: [0.28, 0.62, 0],
          spine: [0.24, 0.15, 0],
          chest: [0.2, 0.38, 0],
          armR: [-0.75, 0.78, -0.2],
          forearmR: [-1.45, 0, 0],
          thighL: [-0.88, 0.1, 0.14],
          shinL: [1.18, 0, 0],
          thighR: [0.35, -0.1, -0.14],
          shinR: [0.95, 0, 0]
        }
      },
      {
        t: 0.62,
        p: {
          ...GUARD_POSE,
          hipsY: 0.86,
          hips: [0.22, -0.78, 0],
          chest: [0.18, -0.82, 0],
          armR: [-1.52, -0.82, -0.35],
          forearmR: [-0.04, 0, 0],
          armL: [0.42, 0.3, 0.48]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  COUNTER_SLASH: {
    name: 'GOLDEN RIPOSTE',
    category: 'weapon',
    weaponMove: true,
    duration: 0.3,
    cancelAt: 0.24,
    hitStart: 0.06,
    hitEnd: 0.2,
    damage: 20,
    stepX: 4.4,
    knockback: 6.0,
    launchY: 2.0,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.66,
    hitboxRadius: 0.3,
    trailColor: 0xffd166,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.36,
        p: {
          ...GUARD_POSE,
          hipsY: 0.9,
          hips: [0.08, -0.75, 0],
          chest: [0.12, -0.72, 0],
          armR: [-1.62, 0.55, -0.22],
          forearmR: [-0.06, 0, 0],
          armL: [0.35, 0.28, 0.45]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  CROWBAR_SWING: {
    name: 'IRON CROWBAR SWING',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.22,
    duration: 0.38,
    cancelAt: 0.3,
    hitStart: 0.11,
    hitEnd: 0.26,
    damage: 19,
    stepX: 3.0,
    knockback: 5.2,
    launchY: 0,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.46,
    hitboxRadius: 0.28,
    trailColor: 0xff6b35,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.28,
        p: {
          ...GUARD_POSE,
          hips: [0.06, -0.52, 0],
          chest: [0.1, -0.6, 0],
          armR: [-1.32, -0.72, -0.68],
          forearmR: [-0.42, 0, 0]
        }
      },
      {
        t: 0.58,
        p: {
          ...GUARD_POSE,
          hips: [0.12, 0.58, 0],
          chest: [0.14, 0.72, 0],
          armR: [-1.45, 0.62, -0.15],
          forearmR: [-0.08, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  CROWBAR_HOOK: {
    name: 'CROWBAR LAUNCH HOOK',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.3,
    duration: 0.42,
    cancelAt: 0.34,
    hitStart: 0.13,
    hitEnd: 0.28,
    damage: 26,
    stepX: 3.2,
    knockback: 4.0,
    launchY: 6.4,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.48,
    hitboxRadius: 0.3,
    trailColor: 0xff3b1f,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.28,
        p: {
          ...GUARD_POSE,
          hipsY: 0.76,
          hips: [0.24, -0.45, 0],
          armR: [0.2, -0.3, -0.25],
          forearmR: [-1.25, 0, 0]
        }
      },
      {
        t: 0.56,
        p: {
          ...GUARD_POSE,
          hipsY: 1.06,
          hips: [-0.18, 0.5, 0],
          chest: [-0.2, 0.42, 0],
          armR: [-2.68, 0.22, -0.12],
          forearmR: [-0.28, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  FLASK_THROW_ANIM: {
    name: 'FIRE FLASK TOSS',
    category: 'weapon',
    weaponMove: true,
    isThrowAnim: true,
    windupDuration: 0.34,
    duration: 0.42,
    cancelAt: 0.4,
    hitStart: 99,
    hitEnd: 99,
    damage: 0,
    stepX: 0,
    knockback: 0,
    launchY: 0,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.1,
    trailColor: 0xff6b35,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.32,
        p: {
          ...GUARD_POSE,
          hips: [-0.14, -0.42, 0],
          chest: [-0.18, -0.48, 0],
          armR: [-2.45, -0.35, -0.42],
          forearmR: [-0.65, 0, 0],
          armL: [-1.25, 0.2, 0.35]
        }
      },
      {
        t: 0.62,
        p: {
          ...GUARD_POSE,
          hips: [0.16, 0.46, 0],
          chest: [0.18, 0.5, 0],
          armR: [-1.52, 0.25, -0.08],
          forearmR: [-0.08, 0, 0],
          armL: [0.35, 0.2, 0.35]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },

  // --- NEW GENERIC & LEVEL-SPECIFIC ENEMY MOVES ---
  BOXER_FLURRY: {
    name: 'DEMPSEY FLURRY',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.14,
    duration: 0.46,
    cancelAt: 0.38,
    hitStart: 0.06,
    hitEnd: 0.4,
    multiHitInterval: 0.13,
    damage: 9,
    stepX: 3.4,
    knockback: 2.2,
    launchY: 0,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.22,
    hitboxRadius: 0.28,
    trailColor: 0xffbe0b,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.18,
        p: { ...GUARD_POSE, hips: [0.12, -0.4, 0], chest: [0.14, -0.5, 0], armL: [-1.55, 0.2, 0.15], forearmL: [-0.1, 0, 0], armR: [-1.1, -0.3, -0.3], forearmR: [-1.7, 0, 0] }
      },
      {
        t: 0.42,
        p: { ...GUARD_POSE, hips: [0.14, 0.45, 0], chest: [0.14, 0.55, 0], armR: [-1.58, 0.25, -0.12], forearmR: [-0.08, 0, 0], armL: [-1.1, 0.3, 0.3], forearmL: [-1.7, 0, 0] }
      },
      {
        t: 0.68,
        p: { ...GUARD_POSE, hips: [0.12, -0.45, 0], chest: [0.16, -0.55, 0], armL: [-1.62, 0.22, 0.1], forearmL: [-0.06, 0, 0], armR: [-1.05, -0.3, -0.3], forearmR: [-1.75, 0, 0] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  BOXER_UPPER: {
    name: 'SLIP UPPERCUT',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.08,
    duration: 0.34,
    cancelAt: 0.28,
    hitStart: 0.06,
    hitEnd: 0.24,
    damage: 18,
    stepX: 3.6,
    knockback: 3.4,
    launchY: 5.2,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.26,
    hitboxRadius: 0.3,
    trailColor: 0xffd166,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.24,
        p: { ...GUARD_POSE, hipsY: 0.72, hips: [0.28, -0.4, 0.14], chest: [0.22, -0.35, 0.12], armR: [0.25, -0.25, -0.2], forearmR: [-1.35, 0, 0] }
      },
      {
        t: 0.56,
        p: { ...GUARD_POSE, hipsY: 1.05, hips: [-0.18, 0.48, 0], chest: [-0.2, 0.45, 0], armR: [-2.72, 0.2, -0.08], forearmR: [-0.32, 0, 0] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  CHAIN_LARIAT: {
    name: 'CHAIN LARIAT',
    category: 'weapon',
    weaponMove: true,
    superArmor: true,
    windupDuration: 0.34,
    duration: 0.48,
    cancelAt: 0.4,
    hitStart: 0.08,
    hitEnd: 0.36,
    damage: 24,
    stepX: 0,
    lungeX: 7.5,
    knockback: 7.4,
    launchY: 2.2,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.42,
    hitboxRadius: 0.34,
    trailColor: 0xff4d6d,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.24,
        p: { ...GUARD_POSE, hips: [0.16, -0.65, 0], chest: [0.12, -0.75, 0], armR: [-1.38, -1.15, -0.45], forearmR: [-0.15, 0, 0] }
      },
      {
        t: 0.62,
        p: { ...GUARD_POSE, hips: [0.24, 0.72, 0], chest: [0.18, 0.85, 0], armR: [-1.52, 0.65, -0.1], forearmR: [-0.12, 0, 0], armL: [0.45, 0.2, 0.5] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  GRAPPLER_SLAM: {
    name: 'BEARHUG SLAM',
    category: 'weapon',
    weaponMove: true,
    unblockable: true,
    groundBounce: true,
    windupDuration: 0.3,
    duration: 0.46,
    cancelAt: 0.38,
    hitStart: 0.1,
    hitEnd: 0.3,
    damage: 26,
    stepX: 3.4,
    knockback: 6.2,
    launchY: 5.6,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.36,
    hitboxRadius: 0.36,
    trailColor: 0xff2a55,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.3,
        p: { ...GUARD_POSE, hipsY: 0.8, hips: [0.12, 0, 0], chest: [-0.12, 0, 0], armL: [-1.45, -0.65, 0.45], forearmL: [-0.5, 0, 0], armR: [-1.45, 0.65, -0.45], forearmR: [-0.5, 0, 0] }
      },
      {
        t: 0.64,
        p: { ...GUARD_POSE, hipsY: 0.7, hips: [0.48, 0, 0], chest: [0.42, 0, 0], armL: [-0.65, -0.15, 0.15], forearmL: [-0.85, 0, 0], armR: [-0.65, 0.15, -0.15], forearmR: [-0.85, 0, 0] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  MAUL_SWING: {
    name: 'I-BEAM MAUL SWING',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.28,
    duration: 0.44,
    cancelAt: 0.36,
    hitStart: 0.12,
    hitEnd: 0.3,
    damage: 21,
    stepX: 2.8,
    knockback: 6.5,
    launchY: 0,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.75,
    hitboxRadius: 0.34,
    trailColor: 0xffbe0b,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.3,
        p: { ...GUARD_POSE, hips: [0.04, -0.68, 0], chest: [0.08, -0.78, 0], armR: [-1.3, -0.82, -0.75], forearmR: [-0.45, 0, 0] }
      },
      {
        t: 0.64,
        p: { ...GUARD_POSE, hips: [0.16, 0.72, 0], chest: [0.16, 0.82, 0], armR: [-1.42, 0.65, -0.15], forearmR: [-0.1, 0, 0] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  MAUL_QUAKE: {
    name: 'SEISMIC MAUL QUAKE',
    category: 'weapon',
    weaponMove: true,
    aoe: true,
    aoeRadius: 2.35,
    aoeHeight: 0.82,
    groundBounce: true,
    windupDuration: 0.42,
    duration: 0.5,
    cancelAt: 0.42,
    hitStart: 0.14,
    hitEnd: 0.34,
    damage: 26,
    stepX: 1.4,
    knockback: 6.0,
    launchY: 4.8,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.36,
    trailColor: 0xff9f1c,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.3,
        p: { ...GUARD_POSE, hipsY: 1.02, hips: [-0.22, 0, 0], chest: [-0.28, 0, 0], armR: [-2.82, -0.12, -0.16], forearmR: [-0.25, 0, 0], armL: [-2.4, 0.25, 0.2] }
      },
      {
        t: 0.62,
        p: { ...GUARD_POSE, hipsY: 0.66, hips: [0.58, 0, 0], chest: [0.46, 0, 0], armR: [-0.55, 0.1, -0.1], forearmR: [-0.15, 0, 0], armL: [-0.65, -0.15, 0.2], thighL: [-0.95, 0.1, 0.15], shinL: [1.3, 0, 0] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  SLUDGE_SWEEP: {
    name: 'NOZZLE SWEEP',
    category: 'weapon',
    weaponMove: true,
    poisonEffect: true,
    windupDuration: 0.22,
    duration: 0.4,
    cancelAt: 0.32,
    hitStart: 0.1,
    hitEnd: 0.28,
    damage: 16,
    stepX: 2.8,
    knockback: 4.5,
    launchY: 0,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.65,
    hitboxRadius: 0.3,
    trailColor: 0x6bff38,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.28,
        p: { ...GUARD_POSE, hips: [0.1, -0.58, 0], chest: [0.12, -0.65, 0], armR: [-1.25, -0.78, -0.55], forearmR: [-0.3, 0, 0] }
      },
      {
        t: 0.62,
        p: { ...GUARD_POSE, hips: [0.14, 0.65, 0], chest: [0.14, 0.72, 0], armR: [-1.42, 0.68, -0.1], forearmR: [-0.08, 0, 0] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  SLUDGE_THROW_ANIM: {
    name: 'SLUDGE GLOB LOB',
    category: 'weapon',
    weaponMove: true,
    isThrowAnim: true,
    windupDuration: 0.44,
    duration: 0.44,
    cancelAt: 0.4,
    hitStart: 99,
    hitEnd: 99,
    damage: 0,
    stepX: 0,
    knockback: 0,
    launchY: 0,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.1,
    trailColor: 0x6bff38,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.34,
        p: { ...GUARD_POSE, hips: [-0.18, -0.46, 0], chest: [-0.22, -0.52, 0], armR: [-2.52, -0.35, -0.45], forearmR: [-0.7, 0, 0], armL: [-1.2, 0.25, 0.35] }
      },
      {
        t: 0.64,
        p: { ...GUARD_POSE, hips: [0.18, 0.48, 0], chest: [0.22, 0.55, 0], armR: [-1.48, 0.22, -0.08], forearmR: [-0.08, 0, 0], armL: [0.3, 0.2, 0.35] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  LURKER_POUNCE: {
    name: 'TUNNEL POUNCE',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.3,
    duration: 0.48,
    cancelAt: 0.4,
    hitStart: 0.08,
    hitEnd: 0.36,
    damage: 20,
    stepX: 0,
    lungeX: 8.6,
    lungeY: 4.8,
    knockback: 5.2,
    launchY: 1.5,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.46,
    hitboxRadius: 0.32,
    trailColor: 0x7aff38,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.2,
        p: { ...GUARD_POSE, hipsY: 0.62, hips: [0.46, 0, 0], chest: [0.38, 0, 0], thighL: [-1.15, 0.15, 0.2], shinL: [1.65, 0, 0], thighR: [-1.05, -0.15, -0.2], shinR: [1.55, 0, 0], armL: [-0.6, 0.4, 0.5], armR: [-0.6, -0.4, -0.5] }
      },
      {
        t: 0.58,
        p: { ...GUARD_POSE, hipsY: 0.96, hips: [0.68, 0, 0], chest: [0.34, 0, 0], armL: [-1.85, -0.2, 0.28], forearmL: [-0.25, 0, 0], armR: [-1.92, 0.2, -0.28], forearmR: [-0.25, 0, 0], thighL: [0.5, 0.1, 0.15], thighR: [0.35, -0.1, -0.15] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  CLAW_FRENZY: {
    name: 'DUAL-CLAW FRENZY',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.16,
    duration: 0.44,
    cancelAt: 0.36,
    hitStart: 0.06,
    hitEnd: 0.38,
    multiHitInterval: 0.14,
    damage: 10,
    stepX: 3.6,
    knockback: 2.8,
    launchY: 0,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.52,
    hitboxRadius: 0.3,
    trailColor: 0xb8ff38,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.22,
        p: { ...GUARD_POSE, hipsY: 0.78, hips: [0.32, -0.55, 0], chest: [0.22, -0.6, 0], armR: [-1.62, 0.45, -0.38], forearmR: [-0.25, 0, 0], armL: [-1.1, 0.3, 0.45] }
      },
      {
        t: 0.56,
        p: { ...GUARD_POSE, hipsY: 0.78, hips: [0.32, 0.55, 0], chest: [0.22, 0.6, 0], armL: [-1.62, -0.45, 0.38], forearmL: [-0.25, 0, 0], armR: [-1.1, -0.3, -0.45] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },

  // --- RAILWAY & TUNNEL ENEMY / BOSS MOVES (LEVEL 9: IRONLINE TUNNEL) ---
  RAIL_SWEEP: {
    name: 'SLEDGE RAIL SWEEP',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.24,
    duration: 0.42,
    cancelAt: 0.34,
    hitStart: 0.1,
    hitEnd: 0.28,
    damage: 20,
    stepX: 2.8,
    knockback: 6.2,
    launchY: 0,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.72,
    hitboxRadius: 0.34,
    trailColor: 0xffaa22,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.3,
        p: { ...GUARD_POSE, hips: [0.05, -0.7, 0], chest: [0.08, -0.78, 0], armR: [-1.32, -0.82, -0.72], forearmR: [-0.42, 0, 0] }
      },
      {
        t: 0.64,
        p: { ...GUARD_POSE, hips: [0.16, 0.74, 0], chest: [0.16, 0.84, 0], armR: [-1.42, 0.66, -0.14], forearmR: [-0.1, 0, 0] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  SPIKE_DRIVER: {
    name: 'RAIL SPIKE DRIVER',
    category: 'weapon',
    weaponMove: true,
    aoe: true,
    aoeRadius: 2.15,
    aoeHeight: 0.85,
    groundBounce: true,
    windupDuration: 0.38,
    duration: 0.48,
    cancelAt: 0.4,
    hitStart: 0.14,
    hitEnd: 0.32,
    damage: 25,
    stepX: 1.8,
    knockback: 5.8,
    launchY: 5.0,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.35,
    trailColor: 0xffaa22,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.32,
        p: { ...GUARD_POSE, hipsY: 1.04, hips: [-0.22, 0, 0], chest: [-0.26, 0, 0], armR: [-2.85, -0.1, -0.14], forearmR: [-0.22, 0, 0], armL: [-2.45, 0.22, 0.2] }
      },
      {
        t: 0.62,
        p: { ...GUARD_POSE, hipsY: 0.68, hips: [0.54, 0, 0], chest: [0.44, 0, 0], armR: [-0.52, 0.1, -0.1], forearmR: [-0.14, 0, 0], armL: [-0.62, -0.14, 0.2], thighL: [-0.92, 0.1, 0.15], shinL: [1.26, 0, 0] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  LANTERN_WHIP: {
    name: 'SIGNAL LANTERN WHIP',
    category: 'weapon',
    weaponMove: true,
    shockEffect: true,
    windupDuration: 0.2,
    duration: 0.38,
    cancelAt: 0.3,
    hitStart: 0.08,
    hitEnd: 0.26,
    damage: 16,
    stepX: 3.0,
    knockback: 4.8,
    launchY: 0,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.68,
    hitboxRadius: 0.3,
    trailColor: 0xffbe0b,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.28,
        p: { ...GUARD_POSE, hips: [0.08, -0.58, 0], chest: [0.1, -0.68, 0], armR: [-1.25, -0.74, -0.55], forearmR: [-0.32, 0, 0] }
      },
      {
        t: 0.62,
        p: { ...GUARD_POSE, hips: [0.14, 0.66, 0], chest: [0.16, 0.76, 0], armR: [-1.45, 0.68, -0.1], forearmR: [-0.08, 0, 0] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  FLARE_TOSS_ANIM: {
    name: 'SIGNAL FLARE TOSS',
    category: 'weapon',
    weaponMove: true,
    isThrowAnim: true,
    windupDuration: 0.4,
    duration: 0.42,
    cancelAt: 0.38,
    hitStart: 99,
    hitEnd: 99,
    damage: 0,
    stepX: 0,
    knockback: 0,
    launchY: 0,
    heavy: false,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.1,
    trailColor: 0xff451a,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.34,
        p: { ...GUARD_POSE, hips: [-0.18, -0.46, 0], chest: [-0.22, -0.52, 0], armR: [-2.52, -0.35, -0.45], forearmR: [-0.7, 0, 0], armL: [-1.2, 0.25, 0.35] }
      },
      {
        t: 0.64,
        p: { ...GUARD_POSE, hips: [0.18, 0.48, 0], chest: [0.22, 0.55, 0], armR: [-1.48, 0.22, -0.08], forearmR: [-0.08, 0, 0], armL: [0.3, 0.2, 0.35] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  BOILER_SWING: {
    name: 'FURNACE LANCE SWING',
    category: 'weapon',
    weaponMove: true,
    windupDuration: 0.26,
    duration: 0.42,
    cancelAt: 0.34,
    hitStart: 0.1,
    hitEnd: 0.28,
    damage: 21,
    stepX: 2.9,
    knockback: 6.4,
    launchY: 0,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.68,
    hitboxRadius: 0.34,
    trailColor: 0xff6b21,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.3,
        p: { ...GUARD_POSE, hips: [0.06, -0.66, 0], chest: [0.08, -0.76, 0], armR: [-1.32, -0.8, -0.68], forearmR: [-0.42, 0, 0] }
      },
      {
        t: 0.64,
        p: { ...GUARD_POSE, hips: [0.18, 0.72, 0], chest: [0.18, 0.82, 0], armR: [-1.45, 0.64, -0.12], forearmR: [-0.08, 0, 0] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  STEAM_CHARGE: {
    name: 'BOILER STEAM CHARGE',
    category: 'weapon',
    weaponMove: true,
    superArmor: true,
    windupDuration: 0.34,
    duration: 0.46,
    cancelAt: 0.38,
    hitStart: 0.08,
    hitEnd: 0.34,
    damage: 24,
    lungeX: 9.2,
    knockback: 7.4,
    launchY: 2.0,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.56,
    hitboxRadius: 0.35,
    trailColor: 0xff6b21,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.22,
        p: { ...GUARD_POSE, hipsY: 0.82, hips: [0.24, -0.25, 0], chest: [0.18, -0.22, 0], armR: [-1.35, -0.15, -0.2], forearmR: [-0.95, 0, 0], armL: [-1.2, 0.25, 0.35] }
      },
      {
        t: 0.58,
        p: { ...GUARD_POSE, hipsY: 0.84, hips: [0.36, 0.3, 0], chest: [0.28, 0.28, 0], armR: [-1.52, 0.12, -0.06], forearmR: [-0.08, 0, 0], armL: [0.35, 0.22, 0.35] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  CONDUCTOR_EXPRESS: {
    name: 'EXPRESS LOCOMOTIVE CHARGE',
    category: 'weapon',
    weaponMove: true,
    superArmor: true,
    unblockable: true,
    windupDuration: 0.38,
    duration: 0.48,
    cancelAt: 0.4,
    hitStart: 0.08,
    hitEnd: 0.36,
    damage: 28,
    lungeX: 10.2,
    knockback: 9.0,
    launchY: 3.2,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    reachExtend: 0.64,
    hitboxRadius: 0.38,
    trailColor: 0xff3b20,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.22,
        p: { ...GUARD_POSE, hipsY: 0.8, hips: [0.28, -0.35, 0], chest: [0.22, -0.28, 0], armR: [-1.42, -0.22, -0.25], forearmR: [-0.85, 0, 0], armL: [-1.15, 0.3, 0.4] }
      },
      {
        t: 0.58,
        p: { ...GUARD_POSE, hipsY: 0.82, hips: [0.42, 0.38, 0], chest: [0.32, 0.36, 0], armR: [-1.58, 0.18, -0.05], forearmR: [-0.06, 0, 0], armL: [0.42, 0.25, 0.4] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  WHISTLE_SHOCKWAVE: {
    name: 'WHISTLE BELL SHOCKWAVE',
    category: 'weapon',
    weaponMove: true,
    aoe: true,
    aoeRadius: 2.85,
    aoeHeight: 1.3,
    groundBounce: true,
    windupDuration: 0.42,
    duration: 0.52,
    cancelAt: 0.44,
    hitStart: 0.16,
    hitEnd: 0.36,
    damage: 27,
    stepX: 0,
    knockback: 7.8,
    launchY: 6.2,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.38,
    trailColor: 0xffd166,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.32,
        p: { ...GUARD_POSE, hipsY: 1.06, hips: [-0.24, 0, 0], chest: [-0.28, 0, 0], armR: [-2.88, -0.1, -0.14], forearmR: [-0.2, 0, 0], armL: [-2.4, 0.28, 0.3] }
      },
      {
        t: 0.62,
        p: { ...GUARD_POSE, hipsY: 0.66, hips: [0.52, 0, 0], chest: [0.42, 0, 0], armR: [-0.48, 0.1, -0.1], forearmR: [-0.14, 0, 0], armL: [-0.55, -0.25, 0.5], thighL: [-0.9, 0.1, 0.15], shinL: [1.28, 0, 0] }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },

  // --- NEW PLAYER TECHNIQUES (RADIAL FIGHTER MOVE TREE) ---
  CHI_WAVE: {
    name: 'CHI WAVE',
    category: 'punch',
    unlockSkillId: 'chi_wave',
    exCost: 25,
    isPlayerProjectile: true,
    duration: 0.36,
    cancelAt: 0.26,
    hitStart: 99,
    hitEnd: 99,
    damage: 24,
    stepX: 0,
    knockback: 6.2,
    launchY: 0,
    heavy: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.26,
    trailColor: 0x00f5ff,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.28,
        p: {
          ...GUARD_POSE,
          hipsY: 0.86,
          hips: [0.1, -0.45, 0],
          chest: [0.12, -0.35, 0],
          armL: [-0.55, 0.45, 0.3],
          forearmL: [-1.45, 0, 0],
          armR: [-0.55, -0.45, -0.3],
          forearmR: [-1.45, 0, 0],
          thighL: [-0.5, 0.1, 0.1],
          shinL: [0.75, 0, 0],
          thighR: [0.32, -0.1, -0.1],
          shinR: [0.55, 0, 0]
        }
      },
      {
        t: 0.56,
        p: {
          ...GUARD_POSE,
          hipsY: 0.88,
          hips: [0.14, 0.2, 0],
          chest: [0.14, 0.15, 0],
          armL: [-1.52, -0.18, 0.05],
          forearmL: [-0.08, 0, 0],
          armR: [-1.52, 0.18, -0.05],
          forearmR: [-0.08, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  RISING_DRAGON: {
    name: 'RISING DRAGON',
    category: 'punch',
    unlockSkillId: 'rising_dragon',
    exCost: 20,
    invulnOnStart: 0.28,
    duration: 0.5,
    cancelAt: 0.38,
    hitStart: 0.06,
    hitEnd: 0.32,
    damage: 30,
    knockback: 4.0,
    launchY: 10.6,
    heavy: true,
    unblockable: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.32,
    trailColor: 0xff6b1a,
    lungeX: 3.6,
    lungeY: 8.6,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.18,
        p: {
          ...GUARD_POSE,
          hipsY: 0.7,
          hips: [0.32, -0.65, 0],
          chest: [0.24, -0.4, 0],
          armR: [0.3, -0.35, -0.25],
          forearmR: [-1.5, 0, 0],
          thighL: [-0.95, 0.1, 0.12],
          shinL: [1.28, 0, 0]
        }
      },
      {
        t: 0.55,
        p: {
          ...GUARD_POSE,
          hipsY: 1.2,
          hips: [-0.18, 2.2, 0],
          chest: [-0.22, 0.65, 0],
          armR: [-2.95, 0.15, -0.08],
          forearmR: [-0.18, 0, 0],
          armL: [0.4, 0.3, 0.45],
          thighR: [-1.55, 0, -0.08],
          shinR: [1.75, 0, 0],
          thighL: [0.3, 0, 0.08],
          shinL: [0.2, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  EARTHSHAKER: {
    name: 'EARTHSHAKER STOMP',
    category: 'kick',
    unlockSkillId: 'earthshaker',
    exCost: 30,
    clearsProjectiles: true,
    aoe: true,
    aoeRadius: 2.8,
    aoeHeight: 1.4,
    unblockable: true,
    duration: 0.52,
    cancelAt: 0.4,
    hitStart: 0.2,
    hitEnd: 0.36,
    damage: 28,
    stepX: 0,
    knockback: 7.5,
    launchY: 7.6,
    groundBounce: true,
    heavy: true,
    limb: 'footR',
    limbOrigin: 'shinR',
    hitboxRadius: 0.36,
    trailColor: 0xffbe0b,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.32,
        p: {
          ...GUARD_POSE,
          hipsY: 1.06,
          hips: [-0.2, 0, 0],
          chest: [-0.18, 0, 0],
          armL: [-1.9, 0.3, 0.55],
          armR: [-1.9, -0.3, -0.55],
          thighR: [-1.8, 0, -0.1],
          shinR: [1.85, 0, 0]
        }
      },
      {
        t: 0.58,
        p: {
          ...GUARD_POSE,
          hipsY: 0.68,
          hips: [0.35, 0, 0],
          spine: [0.32, 0, 0],
          armL: [-0.5, 0.35, 0.72],
          armR: [-0.5, -0.35, -0.72],
          thighR: [-0.65, 0, -0.15],
          shinR: [0.85, 0, 0],
          thighL: [-0.85, 0, 0.15],
          shinL: [1.22, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  PALM_SHOVE: {
    name: 'PALM SHOVE',
    category: 'punch',
    unlockSkillId: 'palm_shove',
    isShove: true,
    unblockable: true,
    heavy: true,
    duration: 0.3,
    cancelAt: 0.22,
    hitStart: 0.07,
    hitEnd: 0.2,
    damage: 14,
    stepX: 3.0,
    knockback: 11.5,
    launchY: 1.4,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.34,
    trailColor: 0xffbe0b,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.24,
        p: {
          ...GUARD_POSE,
          hipsY: 0.88,
          hips: [0.08, -0.35, 0],
          armR: [-0.85, -0.35, -0.3],
          forearmR: [-1.5, 0, 0],
          armL: [-0.85, 0.35, 0.3],
          forearmL: [-1.5, 0, 0]
        }
      },
      {
        t: 0.54,
        p: {
          ...GUARD_POSE,
          hipsY: 0.86,
          hips: [0.22, 0.2, 0],
          chest: [0.2, 0.25, 0],
          armR: [-1.55, 0.15, -0.05],
          forearmR: [-0.06, 0, 0],
          armL: [-1.45, -0.15, 0.12],
          forearmL: [-0.14, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  SHOULDER_THROW: {
    name: 'SHOULDER THROW',
    category: 'punch',
    unlockSkillId: 'shoulder_throw',
    isShove: true,
    isThrow: true,
    unblockable: true,
    heavy: true,
    duration: 0.36,
    cancelAt: 0.28,
    hitStart: 0.08,
    hitEnd: 0.22,
    damage: 24,
    stepX: 2.6,
    knockback: 14.5,
    launchY: 4.8,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.38,
    trailColor: 0xffd166,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.26,
        p: {
          ...GUARD_POSE,
          hipsY: 0.72,
          hips: [0.26, -0.68, 0],
          chest: [0.24, -0.58, 0],
          armR: [-1.4, -0.35, -0.35],
          armL: [-1.3, 0.35, 0.35]
        }
      },
      {
        t: 0.58,
        p: {
          ...GUARD_POSE,
          hipsY: 0.86,
          hips: [0.28, 0.75, 0],
          chest: [0.28, 0.78, 0],
          armR: [-1.72, 0.45, -0.15],
          forearmR: [-0.08, 0, 0],
          armL: [-1.38, 0.22, 0.3]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  },
  SEISMIC_SLAM: {
    name: 'SEISMIC AIR SLAM',
    category: 'punch',
    unlockSkillId: 'seismic_slam',
    aoe: true,
    aoeRadius: 2.2,
    aoeHeight: 1.3,
    unblockable: true,
    heavy: true,
    duration: 0.48,
    cancelAt: 0.38,
    hitStart: 0.08,
    hitEnd: 0.34,
    damage: 26,
    lungeX: 4.0,
    lungeY: -13.5,
    knockback: 6.2,
    launchY: 6.8,
    groundBounce: true,
    limb: 'handR',
    limbOrigin: 'forearmR',
    hitboxRadius: 0.36,
    trailColor: 0xffd166,
    keyframes: [
      { t: 0.0, p: GUARD_POSE },
      {
        t: 0.3,
        p: {
          ...GUARD_POSE,
          hipsY: 0.88,
          hips: [0.55, 0, 0],
          chest: [0.32, 0, 0],
          armR: [-2.7, 0.1, -0.15],
          armL: [-2.6, -0.1, 0.15],
          thighL: [-1.25, 0, 0.1],
          shinL: [1.55, 0, 0]
        }
      },
      {
        t: 0.68,
        p: {
          ...GUARD_POSE,
          hipsY: 0.62,
          hips: [0.42, 0, 0],
          spine: [0.38, 0, 0],
          armR: [-0.35, 0.12, -0.1],
          armL: [-0.35, -0.12, 0.1],
          thighL: [-0.95, 0, 0.12],
          shinL: [1.32, 0, 0]
        }
      },
      { t: 1.0, p: GUARD_POSE }
    ]
  }
};

export const PUNCH_CHAIN = ['JAB', 'CROSS', 'HOOK', 'SPIN_BACKFIST'];
export const KICK_CHAIN = ['LOW_KICK', 'FRONT_KICK', 'ROUNDHOUSE', 'SPIN_BACK_KICK'];
