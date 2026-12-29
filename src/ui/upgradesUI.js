// =========================================================================
// Simple Separate Character Upgrades Menu (Rectangles & Upgrade Points)
// =========================================================================
import {
  UPGRADE_DEFS,
  UPGRADE_MAX_LEVEL,
  canPurchaseUpgrade,
  purchaseUpgrade
} from '../config/upgrades.js';

export function createUpgradesUI({ sfx }) {
  const modal = document.getElementById('upgrades-modal');
  const upValEl = document.getElementById('upgrades-up-value');
  const listEl = document.getElementById('upgrades-list');
  const switchBtn = document.getElementById('btn-upgrades-skills');
  const closeBtn = document.getElementById('btn-upgrades-close');

  let state = {
    upgrades: null,
    upgradePoints: 0,
    skillPoints: 0,
    isPostLevel: false,
    nextLevelNum: null,
    closeLabel: null,
    onPurchase: null,
    onOpenSkillTree: null,
    onClose: null
  };

  function render() {
    upValEl.textContent = `${state.upgradePoints} UP`;
    listEl.innerHTML = '';

    UPGRADE_DEFS.forEach((def) => {
      const curLv = state.upgrades?.[def.id] || 0;
      const canBuy = canPurchaseUpgrade(def.id, state.upgrades, state.upgradePoints);
      const isMax = curLv >= UPGRADE_MAX_LEVEL;

      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.style.setProperty('--up-color', def.color);

      let pipsHtml = '';
      for (let i = 0; i < UPGRADE_MAX_LEVEL; i++) {
        pipsHtml += `<span class="upgrade-pip${i < curLv ? ' filled' : ''}"></span>`;
      }

      row.innerHTML = `
        <div class="upgrade-info">
          <div class="upgrade-name">${def.name}</div>
          <div class="upgrade-desc">${def.desc}</div>
        </div>
        <div class="upgrade-bar-wrap">
          <div class="upgrade-pips">${pipsHtml}</div>
          <div class="upgrade-meta">
            <span class="upgrade-bonus">${curLv > 0 ? def.formatBonus(curLv) : 'BASE'}</span>
            <span class="upgrade-count">${curLv} / ${UPGRADE_MAX_LEVEL}</span>
          </div>
        </div>
        <button type="button" class="upgrade-buy-btn" ${canBuy ? '' : 'disabled'}>
          ${isMax ? 'MAX' : '+1'}
        </button>
      `;

      const buyBtn = row.querySelector('.upgrade-buy-btn');
      buyBtn.addEventListener('click', () => {
        const res = purchaseUpgrade(def.id, state.upgrades, state.upgradePoints);
        if (!res.purchased) {
          sfx?.locked?.();
          return;
        }
        state.upgradePoints = res.upgradePoints;
        sfx?.skillLearn?.();
        if (state.onPurchase) state.onPurchase(def, state.upgradePoints);
        render();
      });

      listEl.appendChild(row);
    });

    if (switchBtn) {
      switchBtn.textContent = state.skillPoints > 0
        ? `MOVE TREE (${state.skillPoints} SP)`
        : 'MOVE TREE (T)';
    }
    if (closeBtn) {
      closeBtn.textContent = state.closeLabel || (state.isPostLevel && state.nextLevelNum
        ? `LEVEL ${state.nextLevelNum} »`
        : 'RESUME');
    }
  }

  if (switchBtn) {
    switchBtn.addEventListener('click', () => {
      const cb = state.onOpenSkillTree;
      modal.classList.add('hidden');
      sfx?.uiClick?.();
      if (cb) cb(state.upgradePoints);
    });
  }

  closeBtn.addEventListener('click', () => {
    const cb = state.onClose;
    state.onClose = null;
    modal.classList.add('hidden');
    sfx?.uiClick?.();
    if (cb) cb(state.upgradePoints);
  });

  function show({
    upgrades,
    upgradePoints = 0,
    skillPoints = 0,
    isPostLevel = false,
    nextLevelNum = null,
    closeLabel = null,
    onPurchase,
    onOpenSkillTree,
    onClose
  }) {
    state.upgrades = upgrades;
    state.upgradePoints = upgradePoints;
    state.skillPoints = skillPoints;
    state.isPostLevel = !!isPostLevel;
    state.nextLevelNum = nextLevelNum;
    state.closeLabel = closeLabel;
    state.onPurchase = onPurchase;
    state.onOpenSkillTree = onOpenSkillTree;
    state.onClose = onClose;

    modal.classList.remove('hidden');
    render();
  }

  function hide() {
    modal.classList.add('hidden');
  }

  return { show, hide };
}
