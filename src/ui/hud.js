// =========================================================================
// Campaign HUD Controller — Modern Arcade Redesign & Dynamic Move List
// =========================================================================
import { getFighterRank, getXpToNextLevel } from '../config/progression.js';
import { getRageAbility } from '../config/rage.js';
import { getSkillIconSvg } from './skillTreeUI.js';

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
  { key: 'X (RAGE)', name: 'Rage: Aggression', desc: 'Fills as you deal or take damage. Enemy blocks, shields & counters fail while active! Usable anytime (partial drains faster).' },
  { key: '2x BACK / 2x FWD', name: 'Roll Back / Frontflip Vault', desc: 'Invulnerable evades. With Shadow Step, dodging grants +45% crit on your next strike!' },
  { key: 'T / B (TAB)', name: 'Move Tree & Upgrades', desc: 'Press T for the stylized Fighter Move Tree (SP) or B / Tab for linear Stat Upgrades (UP).' }
];

const HOTBAR_SKILLS = [
  {
    key: 'F',
    moveKey: 'PALM_SHOVE',
    skillId: 'palm_shove',
    label: 'SHOVE',
    icon: 'palm',
    chi: 0,
    accent: 'gold',
    upgradeSkillId: 'shoulder_throw',
    upgradeMoveKey: 'SHOULDER_THROW',
    upgradeLabel: 'THROW',
    upgradeIcon: 'grapple'
  },
  {
    key: 'H',
    moveKey: 'CHI_WAVE',
    skillId: 'chi_wave',
    label: 'CHI WAVE',
    icon: 'fireball',
    chi: 25,
    accent: 'cyan',
    upgradeSkillId: 'mega_chi_wave',
    upgradeLabel: 'PIERCE',
    upgradeIcon: 'meteor'
  },
  {
    key: 'G',
    moveKey: 'RISING_DRAGON',
    skillId: 'rising_dragon',
    label: 'DRAGON',
    icon: 'dragon_fist',
    chi: 20,
    accent: 'cyan'
  },
  {
    key: 'V',
    moveKey: 'EARTHSHAKER',
    skillId: 'earthshaker',
    label: 'SHAKER',
    icon: 'shockwave',
    chi: 30,
    accent: 'cyan'
  },
  {
    key: 'Q',
    moveKey: 'HURRICANE_KICK',
    skillId: 'hurricane_spin',
    label: 'CYCLONE',
    icon: 'cyclone',
    chi: 35,
    accent: 'cyan'
  },
  {
    key: 'E',
    moveKey: 'DRAGON_FLURRY',
    skillId: 'dragon_flurry',
    label: 'FLURRY',
    icon: 'flurry',
    chi: 50,
    accent: 'red'
  }
];

const LOCK_ICON_SVG = '<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zm-7-2a2 2 0 1 1 4 0v2h-4V7z"/></svg>';

function pickMoveIcon(text) {
  const up = text.toUpperCase();
  if (up.includes('RAGE') || up.includes('AGGRESSION')) return 'flame';
  if (up.includes('CHI WAVE') || up.includes('PIERC')) return 'fireball';
  if (up.includes('HURRICANE') || up.includes('SPIN')) return 'cyclone';
  if (up.includes('DRAGON') || up.includes('UPPER')) return 'dragon_fist';
  if (up.includes('EARTH') || up.includes('SLAM') || up.includes('STOMP')) return 'shockwave';
  if (up.includes('THROW') || up.includes('SHOVE') || up.includes('GRAPPLE')) return 'grapple';
  if (up.includes('KNEE') || up.includes('KICK') || up.includes('AXE') || up.includes('DIVE')) return 'kick_dive';
  if (up.includes('FLIP') || up.includes('ROLL')) return 'dodge_flash';
  if (up.includes('FLURRY')) return 'flurry';
  return 'fist';
}

function getComboRankDisplay(hits) {
  if (hits >= 16) return 'GODLIKE! · SSS';
  if (hits >= 12) return 'BRUTAL! · SS';
  if (hits >= 9) return 'SAVAGE! · S';
  if (hits >= 6) return 'GREAT! · A';
  if (hits >= 4) return 'NICE! · B';
  if (hits >= 2) return 'GOOD! · C';
  return 'HIT! · D';
}

export function getComboRank(hits) {
  if (hits >= 16) return 'RANK SSS';
  if (hits >= 12) return 'RANK SS';
  if (hits >= 9) return 'RANK S';
  if (hits >= 6) return 'RANK A';
  if (hits >= 4) return 'RANK B';
  if (hits >= 2) return 'RANK C';
  return 'RANK D';
}

export function createHUD({ onTriggerMove, onActivateRage, onOpenSkills } = {}) {
  const playerPortraitHex = document.getElementById('player-portrait-hex');
  const playerRankBadge = document.getElementById('player-rank-badge');
  const playerRankText = document.getElementById('player-rank-text');
  const playerLevelBadge = document.getElementById('player-level-badge');

  const playerHpRow = document.getElementById('player-hp-row');
  const playerHpBar = document.getElementById('player-hp-bar');
  const playerHpText = document.getElementById('player-hp-text');

  const playerXpBar = document.getElementById('player-xp-bar');
  const playerXpText = document.getElementById('player-xp-text');
  const playerXpPct = document.getElementById('player-xp-pct');

  const playerChiBar = document.getElementById('player-chi-bar');
  const playerChiText = document.getElementById('player-chi-text');

  const playerRageRow = document.getElementById('player-rage-row');
  const playerRageBar = document.getElementById('player-rage-bar');
  const playerRageText = document.getElementById('player-rage-text');
  const playerRageStatus = document.getElementById('player-rage-status');

  const btnOpenSkills = document.getElementById('btn-open-skills');
  const btnOpenUpgrades = document.getElementById('btn-open-upgrades');

  const levelLabel = document.getElementById('level-label');
  const zoneLabel = document.getElementById('zone-label');
  const zonePips = document.getElementById('zone-pips');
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

  const moveCalloutPill = document.getElementById('move-callout-pill');
  const moveCalloutIcon = document.getElementById('move-callout-icon');
  const moveCallout = document.getElementById('move-callout');
  const moveListGrid = document.getElementById('movelist-grid');

  const hudSlotAttack = document.getElementById('hud-slot-attack');
  const hudSkillSlots = document.getElementById('hud-skill-slots');
  const btnHotbarRage = document.getElementById('btn-hotbar-rage');
  const hotbarRageFill = document.getElementById('hotbar-rage-fill');
  const hotbarRagePct = document.getElementById('hotbar-rage-pct');

  let lastZoneKey = '';
  let lastComboCount = 0;
  let lastMoveCalloutRaw = '';
  let moveCalloutFadeTimer = null;
  let latestUnlockedSkills = new Set();

  // Build active hotbar skill buttons once
  const skillSlotEls = new Map();
  if (hudSkillSlots) {
    hudSkillSlots.innerHTML = '';
    HOTBAR_SKILLS.forEach((def) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hud-slot hud-slot-skill accent-${def.accent} is-locked`;
      btn.dataset.skillId = def.skillId;
      btn.innerHTML = `
        <span class="hud-slot-key">${def.key}</span>
        <span class="hud-slot-lock">${LOCK_ICON_SVG}</span>
        <span class="hud-slot-icon" aria-hidden="true">${getSkillIconSvg(def.icon, 20)}</span>
        <span class="hud-slot-label">${def.label}</span>
        ${def.chi > 0 ? `<span class="hud-slot-chi">${def.chi}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        if (!latestUnlockedSkills.has(def.skillId)) {
          onOpenSkills?.();
          return;
        }
        const effectiveMove = def.upgradeSkillId && def.upgradeMoveKey && latestUnlockedSkills.has(def.upgradeSkillId)
          ? def.upgradeMoveKey
          : def.moveKey;
        onTriggerMove?.(effectiveMove);
      });
      hudSkillSlots.appendChild(btn);
      skillSlotEls.set(def.skillId, {
        def,
        btn,
        iconEl: btn.querySelector('.hud-slot-icon'),
        labelEl: btn.querySelector('.hud-slot-label'),
        lastIcon: def.icon,
        lastLabel: def.label
      });
    });
  }

  btnHotbarRage?.addEventListener('click', () => {
    onActivateRage?.();
  });

  function updateZonePips(currentIdx, total) {
    if (!zonePips) return;
    const key = `${currentIdx}/${total}`;
    if (key === lastZoneKey) return;
    lastZoneKey = key;
    zonePips.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const pip = document.createElement('span');
      pip.className = 'hud-zone-pip';
      if (i < currentIdx) pip.classList.add('is-cleared');
      else if (i === currentIdx) pip.classList.add('is-current');
      zonePips.appendChild(pip);
    }
  }

  function updateHotbar(player, unlockedSkills) {
    if (!player) return;
    latestUnlockedSkills = unlockedSkills || latestUnlockedSkills;
    const chi = Math.floor(player.chi || 0);

    if (hudSlotAttack) {
      hudSlotAttack.classList.toggle('is-active', player.state === 'ATTACK');
    }

    skillSlotEls.forEach((slot) => {
      const { def, btn, iconEl, labelEl } = slot;
      const unlocked = latestUnlockedSkills.has(def.skillId);
      const upgraded = unlocked && def.upgradeSkillId && latestUnlockedSkills.has(def.upgradeSkillId);
      const nextIcon = upgraded && def.upgradeIcon ? def.upgradeIcon : def.icon;
      const nextLabel = upgraded && def.upgradeLabel ? def.upgradeLabel : def.label;
      const hasChi = chi >= def.chi;

      if (nextIcon !== slot.lastIcon && iconEl) {
        slot.lastIcon = nextIcon;
        iconEl.innerHTML = getSkillIconSvg(nextIcon, 20);
      }
      if (nextLabel !== slot.lastLabel && labelEl) {
        slot.lastLabel = nextLabel;
        labelEl.textContent = nextLabel;
      }

      btn.classList.toggle('is-locked', !unlocked);
      btn.classList.toggle('is-low-chi', unlocked && !hasChi);
      btn.classList.toggle('is-ready', unlocked && hasChi);
      btn.title = unlocked
        ? `${nextLabel} [${def.key}]${def.chi > 0 ? ` · ${def.chi} CHI` : ''}`
        : `Unlock ${def.label} in Move Tree [T]`;
    });

    if (btnHotbarRage) {
      const rageVal = Math.max(0, player.rage || 0);
      const rageMax = Math.max(1, player.maxRage || 100);
      const ragePct = Math.max(0, Math.min(100, (rageVal / rageMax) * 100));
      const isFull = !player.rageActive && rageVal >= rageMax;
      const isPartial = !player.rageActive && rageVal > 0 && rageVal < rageMax;
      const isActiveFull = !!player.rageActive && !!player.rageActivatedFull;
      const isActiveFast = !!player.rageActive && !player.rageActivatedFull;

      if (hotbarRageFill) hotbarRageFill.style.height = `${ragePct}%`;
      if (hotbarRagePct) hotbarRagePct.textContent = player.rageActive ? 'ON!' : `${Math.floor(rageVal)}%`;

      btnHotbarRage.classList.toggle('is-empty', !player.rageActive && rageVal <= 0);
      btnHotbarRage.classList.toggle('is-partial', isPartial);
      btnHotbarRage.classList.toggle('is-full', isFull);
      btnHotbarRage.classList.toggle('is-active-full', isActiveFull);
      btnHotbarRage.classList.toggle('is-active-fast', isActiveFast);
    }
  }

  function update({ player, level, zoneIdx, score, comboCount, comboTimer, lastHitEnemy, enemies, unlockedSkills, progression }) {
    if (!player) return;

    // HP Bar
    const hpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
    if (playerHpBar) playerHpBar.style.width = `${hpPct}%`;
    if (playerHpText) playerHpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
    if (playerHpRow) playerHpRow.classList.toggle('is-low', hpPct > 0 && hpPct <= 25);

    // Progression: Rank, Level & XP Plate
    if (progression) {
      const rank = getFighterRank(progression.level);
      const xpNeed = Math.max(1, getXpToNextLevel(progression.level));
      const xpPct = Math.max(0, Math.min(100, (progression.xp / xpNeed) * 100));

      if (playerRankText) playerRankText.textContent = rank;
      if (playerRankBadge) playerRankBadge.dataset.rank = rank.toLowerCase();
      if (playerLevelBadge) playerLevelBadge.textContent = `LVL ${progression.level}`;
      if (playerXpBar) playerXpBar.style.width = `${xpPct}%`;
      if (playerXpText) {
        playerXpText.textContent = `${progression.xp.toLocaleString()} / ${xpNeed.toLocaleString()} XP`;
      }
      if (playerXpPct) playerXpPct.textContent = `${Math.round(xpPct)}%`;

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

    // CHI Bar
    const chiPct = Math.max(0, Math.min(100, (player.chi / Math.max(1, player.maxChi)) * 100));
    if (playerChiBar) playerChiBar.style.width = `${chiPct}%`;
    if (playerChiText) playerChiText.textContent = `${Math.floor(player.chi)} / ${player.maxChi}`;

    // Rage Meter & Portrait Aura
    const rageVal = Math.max(0, player.rage || 0);
    const rageMax = Math.max(1, player.maxRage || 100);
    const ragePct = Math.max(0, Math.min(100, (rageVal / rageMax) * 100));
    const rageAbility = getRageAbility(player.rageActive ? player.activeRageAbility : player.selectedRageAbility);
    const isRageFull = !player.rageActive && rageVal >= rageMax;
    const isRagePartial = !player.rageActive && rageVal > 0 && rageVal < rageMax;
    const isRageActiveFull = !!player.rageActive && !!player.rageActivatedFull;
    const isRageActiveFast = !!player.rageActive && !player.rageActivatedFull;

    if (playerRageBar) playerRageBar.style.width = `${ragePct}%`;
    if (playerRageText) playerRageText.textContent = `${Math.floor(rageVal)}%`;
    if (playerRageStatus) {
      if (isRageActiveFull) playerRageStatus.textContent = `${rageAbility.shortLabel}!`;
      else if (isRageActiveFast) playerRageStatus.textContent = 'FAST DRAIN!';
      else if (isRageFull) playerRageStatus.textContent = 'MAX [X]';
      else if (isRagePartial) playerRageStatus.textContent = '[X]';
      else playerRageStatus.textContent = '';
    }

    if (playerRageRow) {
      playerRageRow.classList.toggle('is-empty', !player.rageActive && rageVal <= 0);
      playerRageRow.classList.toggle('is-partial', isRagePartial);
      playerRageRow.classList.toggle('is-full', isRageFull);
      playerRageRow.classList.toggle('is-active-full', isRageActiveFull);
      playerRageRow.classList.toggle('is-active-fast', isRageActiveFast);
    }

    if (playerPortraitHex) {
      playerPortraitHex.classList.toggle('is-rage-full', isRageFull);
      playerPortraitHex.classList.toggle('is-rage-active', !!player.rageActive);
    }

    // Active Hotbar
    updateHotbar(player, unlockedSkills);

    // Stage Header, Zone Pips & Score
    if (level) {
      const totalZones = level.zones.length;
      const curZone = Math.min(zoneIdx, totalZones - 1);
      if (levelLabel) levelLabel.textContent = `STAGE ${level.id} · ${level.name}`;
      if (zoneLabel) zoneLabel.textContent = `ZONE ${curZone + 1} / ${totalZones}`;
      updateZonePips(curZone, totalZones);
    }
    if (scoreLabel) scoreLabel.textContent = `SCORE ${String(score).padStart(6, '0')}`;

    // Enemy Target Panel
    if (lastHitEnemy && lastHitEnemy.hp > 0 && enemies.includes(lastHitEnemy)) {
      enemyPanel.classList.add('visible');
      enemyPanel.classList.toggle('is-boss', lastHitEnemy.archetype === 'boss');
      enemyNameText.textContent = lastHitEnemy.weaponTag
        ? `${lastHitEnemy.name} · ${lastHitEnemy.weaponTag}`
        : lastHitEnemy.name;
      enemyHpText.textContent = `${Math.ceil(lastHitEnemy.hp)} / ${lastHitEnemy.maxHp}`;
      enemyHpBar.style.width = `${Math.max(0, (lastHitEnemy.hp / Math.max(1, lastHitEnemy.maxHp)) * 100)}%`;
    } else {
      enemyPanel.classList.remove('visible');
      enemyPanel.classList.remove('is-boss');
    }

    // Combo Pop Counter
    if (comboCount >= 2 && comboTimer > 0) {
      comboBox.classList.add('active');
      if (comboCount !== lastComboCount) {
        lastComboCount = comboCount;
        comboCountEl.textContent = `${comboCount} HITS!`;
        comboRankEl.textContent = getComboRankDisplay(comboCount);
        comboBox.classList.remove('pop');
        void comboBox.offsetWidth;
        comboBox.classList.add('pop');
      }
    } else {
      comboBox.classList.remove('active');
      comboBox.classList.remove('pop');
      lastComboCount = 0;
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

  function setMoveCallout(rawText) {
    const cleaned = (rawText || '').trim();
    if (!cleaned) {
      lastMoveCalloutRaw = '';
      if (moveCalloutFadeTimer) {
        clearTimeout(moveCalloutFadeTimer);
        moveCalloutFadeTimer = null;
      }
      if (moveCalloutPill) moveCalloutPill.classList.remove('visible');
      if (moveCallout) moveCallout.textContent = '';
      return;
    }

    const displayText = cleaned
      .replace(/^MOVE:\s*/i, '')
      .replace(/\[([^\]]+)\]/g, '($1)');

    if (moveCallout) moveCallout.textContent = displayText;
    if (moveCalloutIcon) {
      moveCalloutIcon.innerHTML = getSkillIconSvg(pickMoveIcon(displayText), 17);
    }

    if (moveCalloutPill) {
      moveCalloutPill.classList.add('visible');
      if (cleaned !== lastMoveCalloutRaw) {
        lastMoveCalloutRaw = cleaned;
        moveCalloutPill.classList.remove('pop');
        void moveCalloutPill.offsetWidth;
        moveCalloutPill.classList.add('pop');
      }
    }

    if (moveCalloutFadeTimer) clearTimeout(moveCalloutFadeTimer);
    moveCalloutFadeTimer = setTimeout(() => {
      moveCalloutPill?.classList.remove('visible');
    }, 2400);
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
