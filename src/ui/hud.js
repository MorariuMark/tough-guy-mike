// =========================================================================
// HUD Updates, Stage Banner, and Dynamic Move List Renderer
// =========================================================================
import { SKILL_NODE_MAP } from '../config/skillTree.js';
import { getXpToNextLevel } from '../config/progression.js';

const MOVE_LIST_ENTRIES = [
  { key: 'LMB / RMB CLICK', name: 'Quick Jab & Quick Kick', desc: 'Simple tap delivers a fast Quick Jab (LMB) or Quick Low Kick (RMB) with zero wind-up.' },
  { key: 'LMB / RMB SWIPE', name: 'Angled Power Strikes', desc: 'Drag across foes for heavy strikes. Longer swipes increase wind-up, reach & damage up to 2x!' },
  { key: 'J (x4) / K (x4)', name: 'Keyboard Strike Combos', desc: '4-hit Punch & Kick combos plus mix-ups: Jab/Cross→K: Flying Knee · Hook→K: Axe Kick · Kick→P: Elbow.' },
  { key: 'F (NEAR / AIR)', name: 'Palm Shove / Throw / Slam', desc: 'Unblockable shove that breaks shields & bowls crowds. Upgrades into Shoulder Throw & Air Seismic Slam!', skillId: 'palm_shove' },
  { key: 'H (25 CHI)', name: 'Chi Wave', desc: 'Fires a cyan energy orb across the lane. Upgrade to Piercing Wave for +45% DMG through all foes!', skillId: 'chi_wave' },
  { key: 'G (20 CHI)', name: 'Rising Dragon', desc: 'Invincible-startup blazing uppercut that pierces armored charges & shields!', skillId: 'rising_dragon' },
  { key: 'V (30 CHI)', name: 'Earthshaker Stomp', desc: '360° seismic stomp launching foes, shattering shields & destroying incoming fire flasks!', skillId: 'earthshaker' },
  { key: 'Q (35 CHI)', name: 'EX Hurricane Spin Kick', desc: '720° AoE airborne cyclone kick hitting every foe around you!', skillId: 'hurricane_spin' },
  { key: 'E (50 CHI)', name: 'EX Dragon Flurry', desc: '5-hit rapid Dragon Flurry + skyward finisher. Heavy strikes break enemy guard!', skillId: 'dragon_flurry' },
  { key: 'HOLD MMB / L / C', name: 'Block & Perfect Parry', desc: 'Reduces damage by 90%. Timed tap triggers Perfect Parry stun, +XP & +CHI!' },
  { key: '2x BACK / 2x FWD', name: 'Roll Back / Frontflip Vault', desc: 'Invulnerable evades. With Shadow Step, dodging grants +45% crit on your next strike!' },
  { key: 'T / B (TAB)', name: 'Move Tree & Upgrades', desc: 'Press T for the stylized Fighter Move Tree (SP) or B / Tab for linear Stat Upgrades (UP).' }
];

export function getComboRank(hits) {
  if (hits >= 16) return 'RANK SSS';
  if (hits >= 12) return 'RANK SS';
  if (hits >= 9) return 'RANK S';
  if (hits >= 6) return 'RANK A';
  if (hits >= 4) return 'RANK B';
  if (hits >= 2) return 'RANK C';
  return 'RANK D';
}

export function createHUD() {
  const playerHpBar = document.getElementById('player-hp-bar');
  const playerHpText = document.getElementById('player-hp-text');
  const playerXpBar = document.getElementById('player-xp-bar');
  const playerXpText = document.getElementById('player-xp-text');
  const playerLevelBadge = document.getElementById('player-level-badge');
  const playerChiBar = document.getElementById('player-chi-bar');
  const playerChiText = document.getElementById('player-chi-text');
  const skillBadgesEl = document.getElementById('skill-badges');
  const btnOpenSkills = document.getElementById('btn-open-skills');
  const btnOpenUpgrades = document.getElementById('btn-open-upgrades');

  const levelLabel = document.getElementById('level-label');
  const zoneLabel = document.getElementById('zone-label');
  const scoreLabel = document.getElementById('score-label');

  const enemyPanel = document.getElementById('enemy-panel');
  const enemyNameText = document.getElementById('enemy-name-text');
  const enemyHpText = document.getElementById('enemy-hp-text');
  const enemyHpBar = document.getElementById('enemy-hp-bar');

  const comboBox = document.getElementById('combo-box');
  const comboCountEl = document.getElementById('combo-count');
  const comboRankEl = document.getElementById('combo-rank');

  const stageBanner = document.getElementById('stage-banner');
  const stageBannerTitle = document.getElementById('stage-banner-title');
  const stageBannerSub = document.getElementById('stage-banner-sub');
  const goBanner = document.getElementById('go-banner');
  const moveCallout = document.getElementById('move-callout');
  const moveListGrid = document.getElementById('movelist-grid');

  let lastBadgeKey = '';

  function update({ player, level, zoneIdx, score, comboCount, comboTimer, lastHitEnemy, enemies, unlockedSkills, progression }) {
    if (!player) return;

    const hpPct = Math.max(0, (player.hp / player.maxHp) * 100);
    playerHpBar.style.width = `${hpPct}%`;
    playerHpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;

    if (progression) {
      const xpNeed = getXpToNextLevel(progression.level);
      const xpPct = Math.max(0, Math.min(100, (progression.xp / Math.max(1, xpNeed)) * 100));
      if (playerLevelBadge) playerLevelBadge.textContent = `LV ${progression.level}`;
      if (playerXpBar) playerXpBar.style.width = `${xpPct}%`;
      if (playerXpText) playerXpText.textContent = `${progression.xp}/${xpNeed}`;
      if (btnOpenSkills) {
        btnOpenSkills.textContent = progression.skillPoints > 0
          ? `SKILLS (${progression.skillPoints})`
          : 'SKILLS (T)';
        btnOpenSkills.classList.toggle('has-points', progression.skillPoints > 0);
      }
      if (btnOpenUpgrades) {
        btnOpenUpgrades.textContent = progression.upgradePoints > 0
          ? `UPGRADES (${progression.upgradePoints})`
          : 'UPGRADES (B)';
        btnOpenUpgrades.classList.toggle('has-points', progression.upgradePoints > 0);
      }
    }

    const chiPct = Math.max(0, (player.chi / player.maxChi) * 100);
    playerChiBar.style.width = `${chiPct}%`;
    playerChiText.textContent = `${Math.floor(player.chi)}`;

    // Compact learned skill chips on player panel
    const badgeKey = [...unlockedSkills].sort().join(',');
    if (badgeKey !== lastBadgeKey) {
      lastBadgeKey = badgeKey;
      skillBadgesEl.innerHTML = '';
      unlockedSkills.forEach((id) => {
        const node = SKILL_NODE_MAP[id];
        if (!node) return;
        const chip = document.createElement('span');
        chip.className = 'skill-badge-chip';
        chip.textContent = node.name.replace('EX ', '');
        skillBadgesEl.appendChild(chip);
      });
    }

    if (level) {
      levelLabel.textContent = `LVL ${level.id} · ${level.name}`;
      zoneLabel.textContent = `ZONE ${Math.min(zoneIdx + 1, level.zones.length)} / ${level.zones.length}`;
    }
    scoreLabel.textContent = `SCORE: ${String(score).padStart(6, '0')}`;

    if (lastHitEnemy && lastHitEnemy.hp > 0 && enemies.includes(lastHitEnemy)) {
      enemyPanel.classList.add('visible');
      enemyNameText.textContent = lastHitEnemy.weaponTag
        ? `${lastHitEnemy.name} · ${lastHitEnemy.weaponTag}`
        : lastHitEnemy.name;
      enemyHpText.textContent = `${Math.ceil(lastHitEnemy.hp)} / ${lastHitEnemy.maxHp}`;
      enemyHpBar.style.width = `${(lastHitEnemy.hp / lastHitEnemy.maxHp) * 100}%`;
    } else {
      enemyPanel.classList.remove('visible');
    }

    if (comboCount >= 2 && comboTimer > 0) {
      comboBox.classList.add('active');
      comboCountEl.textContent = `${comboCount} HIT!`;
      comboRankEl.textContent = getComboRank(comboCount);
    } else {
      comboBox.classList.remove('active');
    }
  }

  function showBanner(title, sub) {
    stageBannerTitle.textContent = title;
    stageBannerSub.textContent = sub;
    stageBanner.classList.add('visible');
  }

  function hideBanner() {
    stageBanner.classList.remove('visible');
  }

  function setGoVisible(visible) {
    goBanner.classList.toggle('visible', !!visible);
  }

  function setMoveCallout(text) {
    moveCallout.textContent = text;
  }

  function renderMoveList(unlockedSkills) {
    moveListGrid.innerHTML = '';
    MOVE_LIST_ENTRIES.forEach((entry) => {
      const unlocked = !entry.skillId || unlockedSkills.has(entry.skillId);
      const item = document.createElement('div');
      item.className = `move-item${unlocked ? '' : ' move-locked'}`;

      const head = document.createElement('div');
      head.className = 'move-head-row';

      const keyEl = document.createElement('span');
      keyEl.className = 'move-key';
      keyEl.textContent = entry.key;
      head.appendChild(keyEl);

      if (entry.skillId) {
        const tag = document.createElement('span');
        tag.className = `move-unlock-tag${unlocked ? '' : ' locked'}`;
        tag.textContent = unlocked ? 'UNLOCKED' : 'LOCKED · SKILL TREE';
        head.appendChild(tag);
      }

      const nameEl = document.createElement('span');
      nameEl.className = 'move-name';
      nameEl.textContent = entry.name;

      const descEl = document.createElement('span');
      descEl.className = 'move-desc';
      descEl.textContent = entry.desc;

      item.appendChild(head);
      item.appendChild(nameEl);
      item.appendChild(descEl);
      moveListGrid.appendChild(item);
    });
  }

  return {
    update,
    showBanner,
    hideBanner,
    setGoVisible,
    setMoveCallout,
    renderMoveList
  };
}
