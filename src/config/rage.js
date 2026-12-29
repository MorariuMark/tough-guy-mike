// =========================================================================
// Extensible Rage Meter & Special Abilities Configuration
// Pure, headless-testable helpers shared by Campaign & Sifu modes
// =========================================================================

export const RAGE_MAX = 100;
export const DEFAULT_RAGE_ABILITY_ID = 'aggression';

export const RAGE_ABILITIES = {
  aggression: {
    id: 'aggression',
    name: 'AGGRESSION',
    shortLabel: 'AGGRESSION',
    description: 'Enemy blocks, shields & counter stances are ineffective — every strike breaks straight through!',
    color: '#ff3b20',
    accentColor: '#ffbe0b',
    hex: 0xff3b20,
    fullDurationSec: 7.0,
    partialDrainMultiplier: 2.35,
    minActivationRage: 1,
    effects: {
      ignoreEnemyBlock: true
    }
  }
};

export const RAGE_ABILITY_LIST = Object.values(RAGE_ABILITIES);

export function getRageAbility(id = DEFAULT_RAGE_ABILITY_ID) {
  return RAGE_ABILITIES[id] || RAGE_ABILITIES[DEFAULT_RAGE_ABILITY_ID];
}

export function listRageAbilities() {
  return RAGE_ABILITY_LIST;
}

export function computeRageGainOnDeal(damage, { heavy = false, blocked = false } = {}) {
  if (blocked) {
    return Math.min(6, Math.max(2, Math.round(2 + (damage || 0) * 0.1)));
  }
  return Math.min(18, Math.max(4, Math.round((heavy ? 6 : 4) + (damage || 0) * 0.3)));
}

export function computeRageGainOnTaken(damage, { blocked = false } = {}) {
  if (blocked) {
    return Math.min(6, Math.max(2, Math.round(2 + (damage || 0) * 0.15)));
  }
  return Math.min(24, Math.max(6, Math.round(6 + (damage || 0) * 0.55)));
}

export function getRageDrainRate(abilityId, activatedAtFull) {
  const ab = getRageAbility(abilityId);
  const baseRate = RAGE_MAX / ab.fullDurationSec;
  return activatedAtFull ? baseRate : baseRate * ab.partialDrainMultiplier;
}

export function hasRageEffect(fighter, effectKey) {
  return Boolean(
    fighter &&
    fighter.rageActive &&
    fighter.activeRageAbility &&
    getRageAbility(fighter.activeRageAbility)?.effects?.[effectKey]
  );
}
