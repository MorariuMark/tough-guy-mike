// =========================================================================
// Separate Linear Character Upgrades Menu (Simple Rectangular Pips & Points)
// =========================================================================

export const UPGRADE_MAX_LEVEL = 5;

export const UPGRADE_DEFS = [
  {
    id: 'strike_power',
    name: 'STRIKE POWER',
    desc: '+8% all attack damage per pip',
    color: '#ff5c38',
    cost: 1,
    formatBonus: (lv) => `+${lv * 8}% DMG`
  },
  {
    id: 'vitality',
    name: 'VITALITY',
    desc: '+25 Max HP & +10% heal potency per pip',
    color: '#38ff7a',
    cost: 1,
    formatBonus: (lv) => `+${lv * 25} HP`
  },
  {
    id: 'agility',
    name: 'AGILITY',
    desc: '+6% move speed & -7% evade CD per pip',
    color: '#00f5ff',
    cost: 1,
    formatBonus: (lv) => `+${lv * 6}% SPD`
  },
  {
    id: 'chi_mastery',
    name: 'CHI FLOW',
    desc: '+18% CHI gain & +12 Max CHI per pip',
    color: '#4da6ff',
    cost: 1,
    formatBonus: (lv) => `+${lv * 18}% CHI`
  },
  {
    id: 'impact_force',
    name: 'IMPACT FORCE',
    desc: '+10% knockback & +12% guard/shield DMG per pip',
    color: '#ffbe0b',
    cost: 1,
    formatBonus: (lv) => `+${lv * 10}% KB`
  },
  {
    id: 'toughness',
    name: 'TOUGHNESS',
    desc: '-6% incoming DMG & +0.03s parry window per pip',
    color: '#c77dff',
    cost: 1,
    formatBonus: (lv) => `-${lv * 6}% DMG TAKEN`
  }
];

export const UPGRADE_DEF_MAP = Object.fromEntries(UPGRADE_DEFS.map((u) => [u.id, u]));

export function createInitialUpgrades() {
  const levels = {};
  UPGRADE_DEFS.forEach((u) => { levels[u.id] = 0; });
  return levels;
}

export function canPurchaseUpgrade(id, upgrades, upgradePoints) {
  const def = UPGRADE_DEF_MAP[id];
  if (!def || !upgrades) return false;
  const cur = upgrades[id] || 0;
  if (cur >= UPGRADE_MAX_LEVEL) return false;
  return upgradePoints >= def.cost;
}

export function purchaseUpgrade(id, upgrades, upgradePoints) {
  if (!canPurchaseUpgrade(id, upgrades, upgradePoints)) {
    return { purchased: false, upgradePoints };
  }
  const def = UPGRADE_DEF_MAP[id];
  upgrades[id] = (upgrades[id] || 0) + 1;
  return {
    purchased: true,
    upgradePoints: upgradePoints - def.cost,
    level: upgrades[id],
    def
  };
}

export function getTotalUpgradesCount(upgrades) {
  if (!upgrades) return 0;
  return UPGRADE_DEFS.reduce((sum, u) => sum + (upgrades[u.id] || 0), 0);
}

export function getMaxTotalUpgrades() {
  return UPGRADE_DEFS.length * UPGRADE_MAX_LEVEL;
}

export function computeUpgradeModifiers(upgrades) {
  const g = (id) => (upgrades ? (upgrades[id] || 0) : 0);
  const strike = g('strike_power');
  const vit = g('vitality');
  const agi = g('agility');
  const chi = g('chi_mastery');
  const impact = g('impact_force');
  const tough = g('toughness');

  return {
    dmgMult: Number((1 + strike * 0.08).toFixed(4)),
    bonusMaxHp: vit * 25,
    healMult: Number((1 + vit * 0.1).toFixed(4)),
    moveSpeedMult: Number((1 + agi * 0.06).toFixed(4)),
    evadeCdMult: Number(Math.max(0.55, 1 - agi * 0.07).toFixed(4)),
    chiGainMult: Number((1 + chi * 0.18).toFixed(4)),
    bonusMaxChi: chi * 12,
    kbMult: Number((1 + impact * 0.1).toFixed(4)),
    shieldDmgMult: Number((1 + impact * 0.12).toFixed(4)),
    dmgTakenMult: Number(Math.max(0.65, 1 - tough * 0.06).toFixed(4)),
    bonusParryWindow: Number((tough * 0.03).toFixed(4))
  };
}
