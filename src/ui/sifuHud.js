// =========================================================================
// Sifu 3rd-Person Beat 'Em Up HUD & Move List Renderer
// Age + Talisman Coins | Health & Rage Bars | Throw Crosshair | Target Bar
// =========================================================================
import { getRageAbility } from '../config/rage.js';

export const SIFU_MOVE_LIST = [
  { key: 'LMB (SPAM) / J', name: '5-Hit Beat \'Em Up Combo', desc: 'Spam LMB freely! Auto-targets nearby foes through Jab → Cross → Elbow → AoE Roundhouse → AoE Dragon Backfist!' },
  { key: 'RMB / C', name: 'Block & Easy Parry', desc: 'Hold RMB to block ALL attacks with zero damage & never break guard! Tap right before impact to PARRY & stun the attacker!' },
  { key: 'SPACE', name: 'Quick Dodge', desc: 'Instant directional dash with invulnerability frames. Cancels out of attacks cleanly.' },
  { key: 'SHIFT', name: 'Sprint & Flying Knee', desc: 'Hold Shift to sprint across the field. Press LMB while sprinting to launch a Flying Knee!' },
  { key: 'MMB (SCROLL CLICK)', name: 'Throw Crosshair', desc: 'Click MMB to toggle aim reticle (or hold & release to throw). Click LMB to throw your weapon or a stone!' },
  { key: 'F', name: 'Finisher / Ground Punish', desc: 'Execute any glowing staggered enemy to restore +28 HP! (You can also just keep spamming LMB for a heavy KO +10 HP.)' },
  { key: 'E', name: 'Pick Up / Throw Weapon', desc: 'Grab Bo Staffs, Bamboo Bats & Iron Pipes on the field for longer reach and harder hits.' },
  { key: 'X (RAGE)', name: 'Rage: Aggression', desc: 'Fills when dealing or taking damage. Makes enemy blocks ineffective! Usable anytime (partial drains faster).' },
  { key: 'WASD + MOUSE', name: '360° Move & Camera', desc: 'Click the arena to lock mouse look; Arrow Left/Right also turns the camera.' }
];

export function createSifuHUD({ onReturnTitle, onRetrySifu }) {
  const sifuHudEl = document.getElementById('sifu-hud');
  const ageValEl = document.getElementById('sifu-age-val');
  const deathValEl = document.getElementById('sifu-death-val');
  const dmgMultEl = document.getElementById('sifu-dmg-mult');
  const coinsEl = document.getElementById('sifu-talisman-coins');

  const waveLabelEl = document.getElementById('sifu-wave-label');
  const enemiesLeftEl = document.getElementById('sifu-enemies-left');
  const scoreLabelEl = document.getElementById('sifu-score-label');

  const hpBarEl = document.getElementById('sifu-hp-bar');
  const hpTextEl = document.getElementById('sifu-hp-text');
  const weaponChipEl = document.getElementById('sifu-weapon-chip');
  const rageRowEl = document.getElementById('sifu-rage-row');
  const rageAbilityNameEl = document.getElementById('sifu-rage-ability-name');
  const rageBarEl = document.getElementById('sifu-rage-bar');
  const rageTextEl = document.getElementById('sifu-rage-text');

  const targetPanelEl = document.getElementById('sifu-target-panel');
  const targetNameEl = document.getElementById('sifu-target-name');
  const targetBadgeEl = document.getElementById('sifu-target-badge');
  const targetHpBarEl = document.getElementById('sifu-target-hp-bar');
  const targetStructBarEl = document.getElementById('sifu-target-struct-bar');

  const promptEl = document.getElementById('sifu-action-prompt');
  const rearThreatEl = document.getElementById('sifu-rear-threat');
  const crosshairEl = document.getElementById('sifu-crosshair');
  const crosshairLabelEl = document.getElementById('sifu-crosshair-label');
  const moveCalloutEl = document.getElementById('sifu-move-callout');
  const lockHintEl = document.getElementById('sifu-lock-hint');

  const summaryScreenEl = document.getElementById('sifu-end-screen');
  const summaryTitleEl = document.getElementById('sifu-end-title');
  const summarySubEl = document.getElementById('sifu-end-subtitle');
  const sumRankEl = document.getElementById('sifu-stat-rank');
  const sumAgeEl = document.getElementById('sifu-stat-age');
  const sumWavesEl = document.getElementById('sifu-stat-waves');
  const sumScoreEl = document.getElementById('sifu-stat-score');
  const sumDeflectsEl = document.getElementById('sifu-stat-deflects');
  const sumAvoidsEl = document.getElementById('sifu-stat-avoids');
  const sumTakedownsEl = document.getElementById('sifu-stat-takedowns');

  document.getElementById('btn-sifu-retry')?.addEventListener('click', () => onRetrySifu?.());
  document.getElementById('btn-sifu-menu')?.addEventListener('click', () => onReturnTitle?.());
  document.getElementById('btn-sifu-exit')?.addEventListener('click', () => onReturnTitle?.());

  let lastCoins = -1;

  function setVisible(visible) {
    if (sifuHudEl) sifuHudEl.classList.toggle('hidden', !visible);
    if (!visible && crosshairEl) crosshairEl.classList.add('hidden');
  }

  function setMoveCallout(text) {
    if (moveCalloutEl) moveCalloutEl.textContent = text || '';
  }

  function update(state) {
    if (!state || !state.player) return;
    const p = state.player;

    ageValEl.textContent = `AGE ${state.age}`;
    deathValEl.textContent = `DEATHS: ${state.deathCounter}`;
    dmgMultEl.textContent = `DMG ${Math.round(state.dmgMult * 100)}%`;

    if (state.coinsLeft !== lastCoins) {
      lastCoins = state.coinsLeft;
      coinsEl.innerHTML = '';
      for (let i = 0; i < 5; i++) {
        const coin = document.createElement('span');
        coin.className = `talisman-coin${i < state.coinsLeft ? ' lit' : ''}`;
        coinsEl.appendChild(coin);
      }
    }

    waveLabelEl.textContent = `WAVE ${state.waveNum} / ${state.waveTotal}`;
    enemiesLeftEl.textContent = `FOES REMAINING: ${state.enemiesLeft}`;
    scoreLabelEl.textContent = `SCORE: ${String(state.score).padStart(6, '0')}`;

    const hpPct = Math.max(0, (p.hp / Math.max(1, p.maxHp)) * 100);
    hpBarEl.style.width = `${hpPct}%`;
    hpTextEl.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;

    const rageVal = Math.max(0, p.rage || 0);
    const rageMax = Math.max(1, p.maxRage || 100);
    const ragePct = Math.max(0, Math.min(100, (rageVal / rageMax) * 100));
    const rageAbility = getRageAbility(p.rageActive ? p.activeRageAbility : p.selectedRageAbility);
    if (rageBarEl) rageBarEl.style.width = `${ragePct}%`;
    if (rageTextEl) {
      if (p.rageActive) rageTextEl.textContent = p.rageActivatedFull ? 'ACTIVE' : 'FAST!';
      else rageTextEl.textContent = `${Math.floor(rageVal)}%`;
    }
    if (rageAbilityNameEl) rageAbilityNameEl.textContent = `RAGE · ${rageAbility.shortLabel}`;
    if (rageRowEl) {
      rageRowEl.classList.toggle('is-empty', !p.rageActive && rageVal <= 0);
      rageRowEl.classList.toggle('is-partial', !p.rageActive && rageVal > 0 && rageVal < rageMax);
      rageRowEl.classList.toggle('is-full', !p.rageActive && rageVal >= rageMax);
      rageRowEl.classList.toggle('is-active-full', !!p.rageActive && !!p.rageActivatedFull);
      rageRowEl.classList.toggle('is-active-fast', !!p.rageActive && !p.rageActivatedFull);
    }

    if (p.weapon) {
      weaponChipEl.classList.remove('hidden');
      weaponChipEl.textContent = `${p.weapon.name} (${p.weapon.durabilityLeft})`;
    } else {
      weaponChipEl.classList.add('hidden');
    }

    // Active Target HP + Stagger Gauge
    if (state.activeTarget && state.activeTarget.state !== 'DEAD') {
      const t = state.activeTarget;
      targetPanelEl.classList.add('visible');
      targetNameEl.textContent = t.name;
      targetBadgeEl.textContent = t.state === 'STAGGERED'
        ? 'STAGGERED! [F]'
        : state.isLocked
          ? 'LOCKED'
          : t.isBoss
            ? 'GRANDMASTER'
            : t.isElite
              ? 'ELITE'
              : 'TARGET';
      targetBadgeEl.className = `sifu-target-badge${t.state === 'STAGGERED' ? ' broken' : state.isLocked ? ' locked' : ''}`;
      targetHpBarEl.style.width = `${Math.max(0, (t.hp / Math.max(1, t.maxHp)) * 100)}%`;
      targetStructBarEl.style.width = `${Math.max(0, Math.min(100, (t.structure / Math.max(1, t.maxStructure)) * 100))}%`;
    } else {
      targetPanelEl.classList.remove('visible');
    }

    // Throwing Crosshair Reticle (MMB scroll button)
    if (crosshairEl) {
      crosshairEl.classList.toggle('hidden', !state.aimingThrow);
      crosshairEl.classList.toggle('locked-target', !!(state.aimingThrow && state.crosshairHasTarget));
      if (crosshairLabelEl) {
        const throwName = state.heldWeaponName || (p.weapon ? p.weapon.name : 'STONE');
        crosshairLabelEl.textContent = state.crosshairHasTarget
          ? `LOCKED · [LMB] THROW ${throwName}`
          : `[LMB] THROW ${throwName} · [RMB] CANCEL`;
      }
    }

    // Context action prompt (Finisher > Weapon Pickup)
    if (state.takedownCandidate) {
      promptEl.classList.remove('hidden');
      promptEl.className = 'sifu-action-prompt takedown';
      promptEl.textContent = `[F] FINISHER · ${state.takedownCandidate.name}`;
    } else if (state.nearbyWeapon) {
      promptEl.classList.remove('hidden');
      promptEl.className = 'sifu-action-prompt weapon';
      promptEl.textContent = `[E] PICK UP ${state.nearbyWeapon.def.name}`;
    } else {
      promptEl.classList.add('hidden');
    }

    // Rear / Off-screen incoming attack warning
    if (state.rearThreat && state.rearThreat.active) {
      rearThreatEl.classList.remove('hidden');
      rearThreatEl.className = `sifu-rear-threat${state.rearThreat.isHeavy ? ' heavy' : ''}`;
      rearThreatEl.textContent = '▲ ATTACK BEHIND! [RMB BLOCK / SPACE DODGE] ▲';
    } else {
      rearThreatEl.classList.add('hidden');
    }

    // Subtle pointer-lock helper text
    if (lockHintEl) {
      lockHintEl.textContent = state.pointerLocked
        ? 'MOUSE: LOOK · ESC: PAUSE'
        : 'CLICK ARENA FOR MOUSE LOOK (OR ←/→ KEYS)';
    }
  }

  function showSummary(isVictory, summary) {
    if (!summaryScreenEl) return;
    summaryTitleEl.textContent = isVictory ? 'OPEN FIELD MASTERED!' : 'FALLEN IN COMBAT';
    summaryTitleEl.style.color = isVictory ? 'var(--neon-green)' : 'var(--neon-pink)';
    summarySubEl.textContent = isVictory
      ? 'YOU CONQUERED THE OPEN FIELD BRAWL!'
      : 'YOUR TALISMAN SHATTERED PAST AGE 70...';
    sumRankEl.textContent = summary.rank;
    sumAgeEl.textContent = `AGE ${summary.age} (${summary.deathCounter} DEATHS)`;
    sumWavesEl.textContent = `${summary.wavesCleared} / ${summary.waveTotal}`;
    sumScoreEl.textContent = summary.score.toLocaleString();
    sumDeflectsEl.textContent = String(summary.deflects);
    sumAvoidsEl.textContent = String(summary.avoids);
    sumTakedownsEl.textContent = String(summary.takedowns);
    summaryScreenEl.classList.remove('hidden');
  }

  function hideSummary() {
    summaryScreenEl?.classList.add('hidden');
  }

  function renderSifuMoveList(containerEl) {
    if (!containerEl) return;
    containerEl.innerHTML = '';
    SIFU_MOVE_LIST.forEach((entry) => {
      const item = document.createElement('div');
      item.className = 'move-item';
      item.innerHTML = `
        <div class="move-head-row"><span class="move-key">${entry.key}</span></div>
        <span class="move-name">${entry.name}</span>
        <span class="move-desc">${entry.desc}</span>
      `;
      containerEl.appendChild(item);
    });
  }

  return {
    setVisible,
    setMoveCallout,
    update,
    showSummary,
    hideSummary,
    renderSifuMoveList
  };
}
