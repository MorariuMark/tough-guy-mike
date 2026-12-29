// =========================================================================
// Stylized 4-Quadrant Radial Fighter Move Tree UI
// Centered flaming Mike emblem with 4 cardinal branches (Blue / Red / Green / Gold)
// Orthogonal glowing SVG circuit connectors & metallic arcade chrome framing
// =========================================================================
import {
  SKILL_BRANCHES,
  SKILL_NODE_MAP,
  SKILL_NODES,
  canLearnSkill,
  learnSkill
} from '../config/skillTree.js';
import { getFighterRank } from '../config/progression.js';

const ICON_PATHS = {
  flame: '<path d="M12 2c1 4-1 5 1 8 1-1 2-3 2-5 3 3 4 6 4 9a7 7 0 1 1-14 0c0-3 2-6 4-8 0 2 1 3 2 3-1-3 0-5 1-7z"/>',
  fireball: '<circle cx="15" cy="12" r="5" fill="currentColor"/><path d="M3 10h6M2 14h5M5 7h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  meteor: '<path d="M4 18l8-8M7 20l9-9M3 13l6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16.5" cy="7.5" r="4.5" fill="currentColor"/>',
  cyclone: '<path d="M5 7c4-2 10-2 14 0M6 12c3-1.5 9-1.5 12 0M8 17c2.5-1 5.5-1 8 0M11 21h2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  dragon_fist: '<path d="M12 3l3 4h-2v6h-2V7H9l3-4zM7 13h10v4a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3v-4z"/>',
  shockwave: '<circle cx="12" cy="12" r="3"/><path d="M4 12a8 8 0 0 1 16 0M7 12a5 5 0 0 1 10 0M2 16h20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  fist: '<path d="M6 10V7a1 1 0 0 1 2 0v3h1V6a1 1 0 0 1 2 0v4h1V6.5a1 1 0 0 1 2 0V10h1V8a1 1 0 0 1 2 0v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5v-2a2 2 0 0 1 1-2z"/>',
  punch_dash: '<path d="M3 10h6M2 14h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="10" y="7" width="11" height="10" rx="3"/>',
  flurry: '<path d="M4 7l5 2-5 2M11 5l5 2-5 2M11 13l5 2-5 2M4 15l5 2-5 2M17 10l4 2-4 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  shatter: '<path d="M12 2l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v10M8 12h8" stroke="currentColor" stroke-width="1.8"/>',
  boot_speed: '<path d="M4 15l3-8h4l1 5 6 2v4H4v-3zM2 10h4M1 14h3" fill="currentColor"/>',
  kick_dive: '<path d="M6 4l4 4M10 8l8 2-4 10-3-2 2-6-6-1z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
  shield: '<path d="M12 2l8 3v6c0 5-3.4 9.5-8 11-4.6-1.5-8-6-8-11V5l8-3z"/>',
  parry_spark: '<path d="M4 18L18 4M14 14l5 5M6 6l3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>',
  ring_blast: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  dodge_flash: '<path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z"/>',
  phoenix: '<path d="M12 3c2 3 4 4 7 4-1 4-3 6-6 7 2 1 4 3 4 7-3-1-5-3-5-5-2 2-4 4-5 5 0-4 2-6 4-7-3-1-5-3-6-7 3 0 5-1 7-4z"/>',
  palm: '<path d="M7 12V6a1 1 0 1 1 2 0v5h1V4a1 1 0 1 1 2 0v7h1V5a1 1 0 1 1 2 0v6h1V8a1 1 0 1 1 2 0v7a6 6 0 0 1-6 6h-1a5 5 0 0 1-5-5v-4z"/>',
  grapple: '<path d="M6 12l4-4 4 4-4 4zM12 8l4-4 4 4-4 4zM4 16l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  slam: '<path d="M12 3v10M8 9l4 4 4-4M3 18h18M6 21h12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  skull_crown: '<path d="M5 7l3 2 4-4 4 4 3-2-1 6H6L5 7zM8 14h8v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-4z"/>'
};

export function getSkillIconSvg(iconName, size = 24) {
  const body = ICON_PATHS[iconName] || ICON_PATHS.fist;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${body}</svg>`;
}

export function createSkillTreeUI({ sfx }) {
  const modal = document.getElementById('skilltree-modal');
  const levelRankEl = document.getElementById('skilltree-level-rank');
  const spEl = document.getElementById('skilltree-sp-value');
  const nodesLayer = document.getElementById('skilltree-nodes');
  const linesSvg = document.getElementById('skilltree-lines');
  const stageEl = document.getElementById('radial-tree-stage');

  const detailIconEl = document.getElementById('detail-node-icon');
  const detailName = document.getElementById('detail-node-name');
  const detailBadge = document.getElementById('detail-node-badge');
  const detailStatus = document.getElementById('detail-node-status');
  const detailDesc = document.getElementById('detail-node-desc');
  const learnBtn = document.getElementById('btn-learn-skill');
  const upgradesBtn = document.getElementById('btn-tree-upgrades');
  const proceedBtn = document.getElementById('btn-proceed-level');

  let state = {
    unlockedSkills: new Set(),
    skillPoints: 0,
    upgradePoints: 0,
    level: 1,
    selectedNodeId: 'chi_focus',
    isPostLevel: false,
    nextLevelNum: null,
    onLearn: null,
    onOpenUpgrades: null,
    onProceed: null
  };

  function getBranchColor(branchId) {
    return SKILL_BRANCHES.find((b) => b.id === branchId)?.color || '#00f5ff';
  }

  function makeElbowPath(x1, y1, x2, y2, branchDir) {
    if (Math.abs(x1 - x2) < 1 || Math.abs(y1 - y2) < 1) {
      return `M ${x1} ${y1} L ${x2} ${y2}`;
    }
    if (branchDir === 'top' || branchDir === 'bottom') {
      const midY = (y1 + y2) * 0.5;
      return `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`;
    }
    const midX = (x1 + x2) * 0.5;
    return `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
  }

  function drawConnectors() {
    if (!linesSvg || !stageEl) return;
    const W = 1000;
    const H = 600;
    linesSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    linesSvg.innerHTML = '';

    const toPx = (pos) => ({ x: (pos.x / 100) * W, y: (pos.y / 100) * H });
    const center = { x: 500, y: 300 };

    // Connect center Mike hub to the 4 tier-1 roots
    SKILL_NODES.filter((n) => !n.prereq).forEach((root) => {
      const br = SKILL_BRANCHES.find((b) => b.id === root.branch);
      const p = toPx(root.pos);
      const unlocked = state.unlockedSkills.has(root.id);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M ${center.x} ${center.y} L ${p.x} ${p.y}`);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', unlocked ? br.color : 'rgba(255,255,255,0.28)');
      path.setAttribute('stroke-width', unlocked ? '6' : '4');
      path.setAttribute('stroke-linecap', 'round');
      if (unlocked) path.setAttribute('class', 'circuit-glow');
      linesSvg.appendChild(path);
    });

    // Connect every prereq -> child with crisp arcade circuit elbows
    SKILL_NODES.forEach((node) => {
      if (!node.prereq) return;
      const preNode = SKILL_NODE_MAP[node.prereq];
      if (!preNode) return;
      const br = SKILL_BRANCHES.find((b) => b.id === node.branch);
      const p1 = toPx(preNode.pos);
      const p2 = toPx(node.pos);
      const unlocked = state.unlockedSkills.has(node.id);
      const prereqMet = state.unlockedSkills.has(node.prereq);

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', makeElbowPath(p1.x, p1.y, p2.x, p2.y, br?.direction || 'right'));
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      if (unlocked) {
        path.setAttribute('stroke', '#ffbe0b');
        path.setAttribute('stroke-width', '5');
      } else if (prereqMet) {
        path.setAttribute('stroke', br?.color || '#00f5ff');
        path.setAttribute('stroke-width', '4');
      } else {
        path.setAttribute('stroke', '#39405c');
        path.setAttribute('stroke-width', '3');
        path.setAttribute('stroke-dasharray', '7 6');
      }
      linesSvg.appendChild(path);
    });
  }

  function renderDetail() {
    const node = SKILL_NODE_MAP[state.selectedNodeId];
    if (!node) return;
    const brColor = getBranchColor(node.branch);

    if (detailIconEl) {
      detailIconEl.innerHTML = getSkillIconSvg(node.icon, 26);
      detailIconEl.style.borderColor = brColor;
      detailIconEl.style.color = brColor;
    }

    detailName.textContent = node.keyHint ? `${node.name} [${node.keyHint}]` : node.name;
    detailDesc.textContent = node.desc;

    detailBadge.className = 'detail-badge';
    if (node.type === 'skill') {
      detailBadge.classList.add('skill');
      detailBadge.textContent = 'TECHNIQUE';
    } else if (node.type === 'ex') {
      detailBadge.classList.add('ex');
      detailBadge.textContent = 'EX / CHI';
    } else {
      detailBadge.textContent = 'PASSIVE';
    }

    const learned = state.unlockedSkills.has(node.id);
    const learnable = canLearnSkill(node.id, state.unlockedSkills, state.skillPoints);

    if (learned) {
      detailStatus.textContent = 'UNLOCKED';
      detailStatus.style.color = '#ffbe0b';
      learnBtn.disabled = true;
      learnBtn.textContent = 'UNLOCKED';
    } else if (learnable) {
      detailStatus.textContent = 'READY (1 SP)';
      detailStatus.style.color = '#38ff7a';
      learnBtn.disabled = false;
      learnBtn.textContent = 'UNLOCK SKILL';
    } else if (node.prereq && !state.unlockedSkills.has(node.prereq)) {
      const pre = SKILL_NODE_MAP[node.prereq];
      detailStatus.textContent = `REQ: ${pre ? pre.name : node.prereq}`;
      detailStatus.style.color = '#ff5c38';
      learnBtn.disabled = true;
      learnBtn.textContent = 'LOCKED';
    } else {
      detailStatus.textContent = 'NEED 1 SP';
      detailStatus.style.color = '#a8b2d1';
      learnBtn.disabled = true;
      learnBtn.textContent = 'NO SP';
    }

    if (upgradesBtn) {
      upgradesBtn.textContent = state.upgradePoints > 0
        ? `UPGRADES (${state.upgradePoints} UP)`
        : 'UPGRADES (B)';
    }
  }

  function renderGraph() {
    if (levelRankEl) {
      levelRankEl.textContent = `LV ${state.level} | RANK: ${getFighterRank(state.level)}`;
    }
    spEl.textContent = String(state.skillPoints).padStart(2, '0');
    nodesLayer.innerHTML = '';

    SKILL_NODES.forEach((node) => {
      const color = getBranchColor(node.branch);
      const learned = state.unlockedSkills.has(node.id);
      const available = canLearnSkill(node.id, state.unlockedSkills, state.skillPoints);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.skillId = node.id;
      btn.className = 'radial-node';
      btn.style.left = `${node.pos.x}%`;
      btn.style.top = `${node.pos.y}%`;
      btn.style.setProperty('--branch-color', color);
      btn.title = `${node.name} — ${node.shortDesc}`;

      if (learned) btn.classList.add('learned');
      else if (available) btn.classList.add('available');
      else btn.classList.add('locked');
      if (state.selectedNodeId === node.id) btn.classList.add('selected');

      btn.innerHTML = `
        <span class="radial-node-icon">${getSkillIconSvg(node.icon, 24)}</span>
        <span class="radial-node-label">${node.name.replace('EX ', '')}</span>
      `;
      btn.addEventListener('click', () => {
        state.selectedNodeId = node.id;
        sfx?.uiClick?.();
        renderGraph();
        renderDetail();
      });
      nodesLayer.appendChild(btn);
    });

    drawConnectors();
  }

  learnBtn.addEventListener('click', () => {
    const res = learnSkill(state.selectedNodeId, state.unlockedSkills, state.skillPoints);
    if (!res.learned) {
      sfx?.locked?.();
      return;
    }
    state.skillPoints = res.skillPoints;
    sfx?.skillLearn?.();
    if (state.onLearn) state.onLearn(res.node, state.skillPoints);
    renderGraph();
    renderDetail();
  });

  if (upgradesBtn) {
    upgradesBtn.addEventListener('click', () => {
      const cb = state.onOpenUpgrades;
      modal.classList.add('hidden');
      sfx?.uiClick?.();
      if (cb) cb(state.skillPoints);
    });
  }

  proceedBtn.addEventListener('click', () => {
    const cb = state.onProceed;
    state.onProceed = null;
    modal.classList.add('hidden');
    sfx?.uiClick?.();
    if (cb) cb(state.skillPoints);
  });

  function show({
    level = 1,
    nextLevelNum = null,
    isPostLevel = false,
    closeLabel = null,
    unlockedSkills,
    skillPoints = 0,
    upgradePoints = 0,
    onLearn,
    onOpenUpgrades,
    onProceed
  }) {
    state.level = level;
    state.isPostLevel = !!isPostLevel;
    state.nextLevelNum = nextLevelNum;
    state.unlockedSkills = unlockedSkills;
    state.skillPoints = skillPoints;
    state.upgradePoints = upgradePoints;
    state.onLearn = onLearn;
    state.onOpenUpgrades = onOpenUpgrades;
    state.onProceed = onProceed;

    const firstAvailable = SKILL_NODES.find((n) => canLearnSkill(n.id, unlockedSkills, skillPoints));
    if (firstAvailable && !unlockedSkills.has(state.selectedNodeId)) {
      state.selectedNodeId = firstAvailable.id;
    }

    proceedBtn.textContent = closeLabel || (isPostLevel && nextLevelNum
      ? `LEVEL ${nextLevelNum} »`
      : 'RESUME');
    modal.classList.remove('hidden');
    renderGraph();
    renderDetail();
  }

  function hide() {
    modal.classList.add('hidden');
  }

  return { show, hide };
}
