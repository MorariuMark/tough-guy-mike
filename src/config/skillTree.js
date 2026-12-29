// =========================================================================
// Stylized 4-Quadrant Radial Fighter Move Tree (21 Nodes)
// Radiates from Mike's center emblem:
//   TOP:    SPECIALS / CHI   (Blue)
//   RIGHT:  STRIKES / COMBOS (Red)
//   LEFT:   DEFENSE / PARRIES (Green)
//   BOTTOM: GRAPPLES / FINISHERS (Gold)
// =========================================================================
import { computeUpgradeModifiers } from './upgrades.js';

export const SKILL_BRANCHES = [
  { id: 'specials', name: 'SPECIALS / CHI', subtitle: 'ENERGY & LAUNCHERS', color: '#38b6ff', accent: '#00f5ff', direction: 'top' },
  { id: 'strikes',  name: 'STRIKES / COMBOS', subtitle: 'POWER & SPEED', color: '#ff4d38', accent: '#ff9f1c', direction: 'right' },
  { id: 'defense',  name: 'DEFENSE / PARRIES', subtitle: 'GUARD & COUNTERS', color: '#2de38a', accent: '#00f5ff', direction: 'left' },
  { id: 'grapples', name: 'GRAPPLES / FINISHERS', subtitle: 'THROWS & SLAMS', color: '#ffbe0b', accent: '#ff7a1a', direction: 'bottom' }
];

export const SKILL_NODES = [
  // --- TOP BRANCH: SPECIALS / CHI ---
  {
    id: 'chi_focus',
    branch: 'specials',
    subGroup: 'CHI CORE',
    tier: 1,
    type: 'trait',
    icon: 'flame',
    name: 'CHI FOCUS',
    shortDesc: '+25% CHI gain, +20 zone CHI',
    desc: 'Channel fighting spirit faster. Grants +25% CHI gain from every strike and restores +20 starting CHI at the start of every zone.',
    prereq: null,
    cost: 1,
    pos: { x: 50, y: 31 }
  },
  {
    id: 'chi_wave',
    branch: 'specials',
    subGroup: 'ENERGY BLASTS',
    tier: 2,
    type: 'ex',
    icon: 'fireball',
    name: 'CHI WAVE',
    keyHint: 'H (25 CHI)',
    shortDesc: 'Fire cyan energy blast across lane',
    desc: 'Unlocks Chi Wave (H, 25 CHI): hurls a blazing cyan energy orb across the street to hit distant enemies and break momentum.',
    prereq: 'chi_focus',
    cost: 1,
    unlocksMove: 'CHI_WAVE',
    pos: { x: 39, y: 19 }
  },
  {
    id: 'mega_chi_wave',
    branch: 'specials',
    subGroup: 'ENERGY BLASTS',
    tier: 3,
    type: 'trait',
    icon: 'meteor',
    name: 'PIERCING WAVE',
    keyHint: 'UPGRADES H',
    shortDesc: '+45% Chi Wave DMG, pierces all',
    desc: 'Supercharges Chi Wave (H) into a wider piercing beam that deals +45% damage and blasts through every enemy lined up in the lane.',
    prereq: 'chi_wave',
    cost: 1,
    pos: { x: 39, y: 7 }
  },
  {
    id: 'hurricane_spin',
    branch: 'specials',
    subGroup: 'CYCLONE',
    tier: 2,
    type: 'ex',
    icon: 'cyclone',
    name: 'EX HURRICANE SPIN',
    keyHint: 'Q (35 CHI)',
    shortDesc: '720° AoE kick +20% Kick DMG',
    desc: 'Unlocks EX Hurricane Spin Kick (Q, 35 CHI): a 720° airborne cyclone kicking every foe nearby. Also boosts all Kick damage by +20%.',
    prereq: 'chi_focus',
    cost: 1,
    unlocksMove: 'HURRICANE_KICK',
    pos: { x: 50, y: 14 }
  },
  {
    id: 'rising_dragon',
    branch: 'specials',
    subGroup: 'DRAGON ARTS',
    tier: 2,
    type: 'ex',
    icon: 'dragon_fist',
    name: 'RISING DRAGON',
    keyHint: 'G (20 CHI)',
    shortDesc: 'Invincible-start blazing uppercut',
    desc: 'Unlocks Rising Dragon (G, 20 CHI): an anti-air Shoryuken uppercut with startup invulnerability that pierces shields and armored charges.',
    prereq: 'chi_focus',
    cost: 1,
    unlocksMove: 'RISING_DRAGON',
    pos: { x: 61, y: 19 }
  },
  {
    id: 'earthshaker',
    branch: 'specials',
    subGroup: 'DRAGON ARTS',
    tier: 3,
    type: 'ex',
    icon: 'shockwave',
    name: 'EARTHSHAKER',
    keyHint: 'V (30 CHI)',
    shortDesc: '360° stomp clears fire flasks',
    desc: 'Unlocks Earthshaker Stomp (V, 30 CHI): slams the asphalt in a huge 360° shockwave that shatters shields, launches foes, and destroys incoming fire flasks.',
    prereq: 'rising_dragon',
    cost: 1,
    unlocksMove: 'EARTHSHAKER',
    pos: { x: 61, y: 7 }
  },

  // --- RIGHT BRANCH: STRIKES / COMBOS ---
  {
    id: 'heavy_knuckles',
    branch: 'strikes',
    subGroup: 'FIST CORE',
    tier: 1,
    type: 'trait',
    icon: 'fist',
    name: 'HEAVY KNUCKLES',
    shortDesc: '+22% Punch & Elbow DMG, +15% KB',
    desc: 'Conditioned fists hit like iron. Increases all Punch, Elbow, and Uppercut damage by +22% and knockback by +15%.',
    prereq: null,
    cost: 1,
    pos: { x: 66, y: 50 }
  },
  {
    id: 'superman_punch',
    branch: 'strikes',
    subGroup: 'PUNCH COMBOS',
    tier: 2,
    type: 'skill',
    icon: 'punch_dash',
    name: 'SUPERMAN PUNCH',
    keyHint: 'I / SIDE',
    shortDesc: 'Unlocks lunging knockout punch',
    desc: 'Unlocks the Superman Punch (I, or Mouse Side button): a fake-knee chamber into an airborne lunging knockout punch.',
    prereq: 'heavy_knuckles',
    cost: 1,
    unlocksMove: 'SUPERMAN',
    pos: { x: 77, y: 37 }
  },
  {
    id: 'dragon_flurry',
    branch: 'strikes',
    subGroup: 'PUNCH COMBOS',
    tier: 3,
    type: 'ex',
    icon: 'flurry',
    name: 'EX DRAGON FLURRY',
    keyHint: 'E (50 CHI)',
    shortDesc: '5-hit flurry + guard-break heavies',
    desc: 'Unlocks EX Dragon Flurry (E, 50 CHI): a blistering 5-hit combo ending in a skyward launcher. Heavy strikes also shatter enemy guard!',
    prereq: 'superman_punch',
    cost: 1,
    unlocksMove: 'DRAGON_FLURRY',
    pos: { x: 88, y: 37 }
  },
  {
    id: 'guard_crusher',
    branch: 'strikes',
    subGroup: 'BREAKER',
    tier: 2,
    type: 'trait',
    icon: 'shatter',
    name: 'GUARD CRUSHER',
    shortDesc: 'Heavies break blocks, +35% shield DMG',
    desc: 'Crack through Syndicate defense. Heavy attacks and charged swipes shatter blocks and deal +35% bonus damage to shielded/armored foes.',
    prereq: 'heavy_knuckles',
    cost: 1,
    pos: { x: 77, y: 50 }
  },
  {
    id: 'street_sprinter',
    branch: 'strikes',
    subGroup: 'KICK TECH',
    tier: 2,
    type: 'trait',
    icon: 'boot_speed',
    name: 'STREET SPRINTER',
    shortDesc: '+16% Walk/Sprint, -30% roll CD',
    desc: 'Lightning footwork across the asphalt. +16% Walk & Sprint speed and 30% faster Roll, Backflip, and Frontflip cooldowns.',
    prereq: 'heavy_knuckles',
    cost: 1,
    pos: { x: 77, y: 63 }
  },
  {
    id: 'rolldown_meteor',
    branch: 'strikes',
    subGroup: 'KICK TECH',
    tier: 3,
    type: 'skill',
    icon: 'kick_dive',
    name: 'ROLLDOWN & METEOR',
    keyHint: 'R / AIR O',
    shortDesc: 'Unlocks Rolldown Kick & Meteor Dive',
    desc: 'Unlocks the 360° Rolldown Kick (R or RMB/K during flip/roll) and ground-bouncing Meteor Dive Slam (Air O), plus +1 air juggle attack per jump.',
    prereq: 'street_sprinter',
    cost: 1,
    unlocksMove: 'ROLLDOWN_KICK',
    pos: { x: 88, y: 63 }
  },

  // --- LEFT BRANCH: DEFENSE / PARRIES ---
  {
    id: 'iron_body',
    branch: 'defense',
    subGroup: 'GUARD CORE',
    tier: 1,
    type: 'trait',
    icon: 'shield',
    name: 'IRON BODY',
    shortDesc: '+45 Max HP, +30% medkit heal',
    desc: 'Hardened breathing and endurance. Immediately grants +45 Max HP (and +45 HP) and boosts medkit healing potency by +30%.',
    prereq: null,
    cost: 1,
    pos: { x: 34, y: 50 }
  },
  {
    id: 'counter_master',
    branch: 'defense',
    subGroup: 'PARRY / COUNTER',
    tier: 2,
    type: 'trait',
    icon: 'parry_spark',
    name: 'COUNTER MASTER',
    shortDesc: '+50% CHI, wider parry +12 HP',
    desc: 'Master the moment before impact. +50% CHI gain, widens Perfect Parry window (0.28s → 0.42s), and each Perfect Parry heals +12 HP.',
    prereq: 'iron_body',
    cost: 1,
    pos: { x: 23, y: 37 }
  },
  {
    id: 'shockwave_parry',
    branch: 'defense',
    subGroup: 'PARRY / COUNTER',
    tier: 3,
    type: 'trait',
    icon: 'ring_blast',
    name: 'SHOCKWAVE PARRY',
    shortDesc: 'Perfect Parry blasts nearby foes',
    desc: 'Turns every Perfect Parry into a 360° cyan shockwave, knocking back and stunning every enemy standing near Mike.',
    prereq: 'counter_master',
    cost: 1,
    pos: { x: 12, y: 37 }
  },
  {
    id: 'shadow_step',
    branch: 'defense',
    subGroup: 'EVADE',
    tier: 2,
    type: 'trait',
    icon: 'dodge_flash',
    name: 'SHADOW STEP',
    shortDesc: 'Dodging grants +45% next hit CRIT',
    desc: 'Slip straight through danger. Dodging an attack during Roll, Backflip, or Frontflip charges a 2.5s Shadow Crit (+45% damage on next strike).',
    prereq: 'iron_body',
    cost: 1,
    pos: { x: 23, y: 63 }
  },
  {
    id: 'second_wind',
    branch: 'defense',
    subGroup: 'EVADE',
    tier: 3,
    type: 'trait',
    icon: 'phoenix',
    name: 'SECOND WIND',
    shortDesc: 'Revive once/level at 40% HP',
    desc: 'Refuse to stay down. Once per level, lethal damage instead triggers an explosive shockwave, restoring 40% HP and +50 CHI!',
    prereq: 'shadow_step',
    cost: 1,
    pos: { x: 12, y: 63 }
  },

  // --- BOTTOM BRANCH: GRAPPLES / FINISHERS ---
  {
    id: 'palm_shove',
    branch: 'grapples',
    subGroup: 'SHOVE CORE',
    tier: 1,
    type: 'skill',
    icon: 'palm',
    name: 'PALM SHOVE',
    keyHint: 'F',
    shortDesc: 'Unblockable shove bowls crowds',
    desc: 'Unlocks Palm Shove (F): an unblockable close-range palm blast that shatters shields and bowls enemies straight into nearby crowds.',
    prereq: null,
    cost: 1,
    unlocksMove: 'PALM_SHOVE',
    pos: { x: 50, y: 70 }
  },
  {
    id: 'shoulder_throw',
    branch: 'grapples',
    subGroup: 'COMMAND THROWS',
    tier: 2,
    type: 'skill',
    icon: 'grapple',
    name: 'SHOULDER THROW',
    keyHint: 'F (NEAR FOE)',
    shortDesc: 'Hurl foes across lane into crowds',
    desc: 'Upgrades F into an unblockable Syndicate Shoulder Throw that launches enemies far across the street, bowling over everyone in their path.',
    prereq: 'palm_shove',
    cost: 1,
    unlocksMove: 'SHOULDER_THROW',
    pos: { x: 39, y: 83 }
  },
  {
    id: 'seismic_slam',
    branch: 'grapples',
    subGroup: 'AIR SLAMS',
    tier: 2,
    type: 'skill',
    icon: 'slam',
    name: 'SEISMIC SLAM',
    keyHint: 'AIR F',
    shortDesc: 'Air slam creates ground bounce wave',
    desc: 'Unlocks Seismic Air Slam (Air F): rockets Mike downward mid-jump into a wide ground-bouncing crater shockwave.',
    prereq: 'palm_shove',
    cost: 1,
    unlocksMove: 'SEISMIC_SLAM',
    pos: { x: 61, y: 83 }
  },
  {
    id: 'executioner',
    branch: 'grapples',
    subGroup: 'FINISHER',
    tier: 3,
    type: 'trait',
    icon: 'skull_crown',
    name: 'EXECUTIONER',
    shortDesc: '+35% DMG <30% HP, +12 HP on K.O.',
    desc: 'Finish wounded foes brutally. Deals +35% execution damage to enemies below 30% HP and restores +12 HP on every K.O.',
    prereq: 'shoulder_throw',
    cost: 1,
    pos: { x: 50, y: 90 }
  }
];

export const SKILL_NODE_MAP = Object.fromEntries(SKILL_NODES.map((n) => [n.id, n]));

export function canLearnSkill(skillId, unlockedSkills, skillPoints) {
  const node = SKILL_NODE_MAP[skillId];
  if (!node) return false;
  if (unlockedSkills.has(skillId)) return false;
  if (skillPoints < node.cost) return false;
  if (node.prereq && !unlockedSkills.has(node.prereq)) return false;
  return true;
}

export function learnSkill(skillId, unlockedSkills, skillPoints) {
  if (!canLearnSkill(skillId, unlockedSkills, skillPoints)) {
    return { learned: false, skillPoints };
  }
  const node = SKILL_NODE_MAP[skillId];
  unlockedSkills.add(skillId);
  return { learned: true, skillPoints: skillPoints - node.cost, node };
}

export function isMoveUnlocked(move, unlockedSkills) {
  if (!move || !move.unlockSkillId) return true;
  return unlockedSkills.has(move.unlockSkillId);
}

export function computeSkillModifiers(unlockedSkills, upgradeLevels = null) {
  const has = (id) => unlockedSkills.has(id);
  const up = computeUpgradeModifiers(upgradeLevels);

  const chiMultBase = (has('counter_master') ? 1.5 : 1.0) * (has('chi_focus') ? 1.25 : 1.0);
  const baseParry = has('counter_master') ? 0.42 : 0.28;

  return {
    punchDmgMult: has('heavy_knuckles') ? 1.22 : 1.0,
    kickDmgMult: has('hurricane_spin') ? 1.2 : 1.0,
    allDmgMult: up.dmgMult,
    punchKbMult: has('heavy_knuckles') ? 1.15 : 1.0,
    kbMult: up.kbMult,
    guardBreakHeavy: has('dragon_flurry') || has('guard_crusher'),
    shieldDmgMult: (has('guard_crusher') ? 1.35 : 1.0) * up.shieldDmgMult,
    moveSpeedMult: (has('street_sprinter') ? 1.16 : 1.0) * up.moveSpeedMult,
    evadeCdMult: (has('street_sprinter') ? 0.7 : 1.0) * up.evadeCdMult,
    maxAirAttacks: has('rolldown_meteor') ? 3 : 2,
    bonusMaxHp: (has('iron_body') ? 45 : 0) + up.bonusMaxHp,
    medkitMult: (has('iron_body') ? 1.3 : 1.0) * up.healMult,
    chiGainMult: chiMultBase * up.chiGainMult,
    bonusMaxChi: up.bonusMaxChi,
    zoneStartChi: has('chi_focus') ? 20 : 0,
    parryWindow: baseParry + up.bonusParryWindow,
    parryHeal: has('counter_master') ? 12 : 0,
    shockwaveParry: has('shockwave_parry'),
    shadowCounter: has('shadow_step'),
    secondWind: has('second_wind'),
    megaChiWave: has('mega_chi_wave'),
    executioner: has('executioner'),
    dmgTakenMult: up.dmgTakenMult
  };
}
