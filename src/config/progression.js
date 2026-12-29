// =========================================================================
// Linear & Progressive Fighter Leveling System
// Earn XP from KOs, Perfect Parries, Zone Clears, and Level Clears.
// Every level-up grants +1 Skill Point (SP) and +1 Upgrade Point (UP).
// =========================================================================

export const XP_REWARDS = {
  basicKo: 22,
  specialistKo: 38,
  bossKo: 110,
  zoneClear: 35,
  levelClear: 75,
  perfectParry: 12
};

export function getXpToNextLevel(level) {
  const lv = Math.max(1, Math.floor(level));
  return Math.round(220 + (lv - 1) * 140 + (lv - 1) * (lv - 1) * 35);
}

export function computeComboXpBonus(baseXp, comboCount = 0) {
  return comboCount >= 6 ? Math.round(baseXp * 1.2) : Math.round(baseXp);
}

export function computeDefeatAttemptXp({
  levelId = 1,
  zoneIdx = 0,
  hitsLanded = 0,
  enemiesDefeated = 0
} = {}) {
  const lv = Math.max(1, Math.floor(levelId || 1));
  const zn = Math.max(0, Math.floor(zoneIdx || 0));
  const hits = Math.max(0, Math.floor(hitsLanded || 0));
  const kos = Math.max(0, Math.floor(enemiesDefeated || 0));
  const raw = 25 + lv * 8 + zn * 28 + Math.min(80, hits * 2) + kos * 8;
  return Math.min(220, Math.round(raw));
}

export function applyDefeatXpPenalty(state, penaltyRatio = 0.35) {
  const xpLost = Math.floor(Math.max(0, state.xp || 0) * penaltyRatio);
  state.xp = Math.max(0, (state.xp || 0) - xpLost);
  return { xpLost, xp: state.xp };
}

export function getFighterRank(level) {
  if (level >= 15) return 'GRANDMASTER';
  if (level >= 11) return 'MASTER';
  if (level >= 8) return 'CHAMPION';
  if (level >= 5) return 'CONTENDER';
  if (level >= 3) return 'BRAWLER';
  return 'ROOKIE';
}

export function createProgressionState() {
  return {
    level: 1,
    xp: 0,
    totalXp: 0,
    skillPoints: 0,
    upgradePoints: 0
  };
}

export function awardXp(state, amount) {
  const gain = Math.max(0, Math.round(amount || 0));
  state.xp += gain;
  state.totalXp += gain;

  let levelsGained = 0;
  let skillPointsGained = 0;
  let upgradePointsGained = 0;

  while (state.xp >= getXpToNextLevel(state.level)) {
    state.xp -= getXpToNextLevel(state.level);
    state.level += 1;
    state.skillPoints += 1;
    state.upgradePoints += 1;
    levelsGained += 1;
    skillPointsGained += 1;
    upgradePointsGained += 1;
  }

  return {
    levelsGained,
    skillPointsGained,
    upgradePointsGained,
    level: state.level,
    xp: state.xp,
    xpToNext: getXpToNextLevel(state.level)
  };
}
