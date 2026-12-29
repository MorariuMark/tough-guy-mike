// =========================================================================
// Tough Guy Mike — Main Entry Point, Game Loop & Campaign State Machine
// =========================================================================
import './style.css';
import { BOSS_PALETTES, LANE_MAX_Z, LANE_MIN_Z, PALETTES } from './config/constants.js';
import { LEVELS } from './config/levels.js';
import { ensureAudio, getMuted, setMuted, sfx } from './audio/sfx.js';
import { createGameScene } from './rendering/scene.js';
import { createStageManager } from './rendering/stage.js';
import { createOpenFieldStage, OPEN_FIELD_THEME } from './rendering/openFieldStage.js';
import { createTracksuitFighterRig } from './rendering/rigs.js';
import { createEnemyRig } from './rendering/enemyRigs.js';
import { createVFXManager } from './rendering/vfx.js';
import { createSwipeTrailRenderer } from './rendering/swipeTrail.js';
import { Fighter } from './gameplay/fighter.js';
import { getFighterHurtbox, resolveAttacks, resolveBodySeparation, resolveObstacleCollisions } from './gameplay/physics.js';
import { updateEnemyAI } from './gameplay/ai.js';
import { createEnemyProjectileManager, createPlayerProjectileManager } from './gameplay/projectiles.js';
import { createInputManager } from './gameplay/input.js';
import { createLevelEventManager } from './gameplay/events.js';
import { createSifuCamera } from './gameplay/sifuCamera.js';
import { createSifuModeController } from './gameplay/sifuCombat.js';
import { createHUD } from './ui/hud.js';
import { createSifuHUD } from './ui/sifuHud.js';
import { createStoryModal } from './ui/storyModal.js';
import { createIntroComic } from './ui/introComic.js';
import { createSkillTreeUI } from './ui/skillTreeUI.js';
import { createUpgradesUI } from './ui/upgradesUI.js';
import { XP_REWARDS, awardXp, computeComboXpBonus, computeDefeatAttemptXp, createProgressionState, getXpToNextLevel } from './config/progression.js';
import { createInitialUpgrades, getMaxTotalUpgrades, getTotalUpgradesCount } from './config/upgrades.js';
import { SKILL_NODES } from './config/skillTree.js';
import * as THREE from 'three';

const canvas = document.getElementById('game-canvas');
const swipeCanvas = document.getElementById('swipe-canvas');
const floatingLayer = document.getElementById('floating-layer');
const hazardLayer = document.getElementById('hazard-layer');
const campaignHudEl = document.getElementById('hud');

const gameScene = createGameScene(canvas);
const { renderer, scene, camera } = gameScene;
const stage = createStageManager(scene, LEVELS[0].theme);
const openFieldStage = createOpenFieldStage(scene);
const sifuCamera = createSifuCamera(camera);
const vfx = createVFXManager(scene, camera, floatingLayer);
const swipeTrail = createSwipeTrailRenderer(swipeCanvas);
const hud = createHUD({
  onTriggerMove: (moveKey) => {
    if (gameMode !== 'CAMPAIGN' || gameState !== 'PLAYING' || !player) return;
    ensureAudio();
    if (['HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD'].includes(player.state)) return;
    let resolvedKey = moveKey;
    if (moveKey === 'PALM_SHOVE' || moveKey === 'SHOULDER_THROW') {
      if (!player.isGrounded() && player.unlockedSkills?.has('seismic_slam')) {
        resolvedKey = 'SEISMIC_SLAM';
      } else if (player.unlockedSkills?.has('shoulder_throw')) {
        resolvedKey = 'SHOULDER_THROW';
      } else {
        resolvedKey = 'PALM_SHOVE';
      }
    }
    player.startMove(resolvedKey);
  },
  onActivateRage: () => {
    if (gameMode === 'CAMPAIGN' && gameState === 'PLAYING' && player) {
      ensureAudio();
      player.activateRage();
    }
  },
  onOpenSkills: () => {
    ensureAudio();
    toggleSkillTreeMenu();
  }
});
const storyModal = createStoryModal();
const introComic = createIntroComic({ sfx });
const skillTreeUI = createSkillTreeUI({ sfx });
const upgradesUI = createUpgradesUI({ sfx });

// Game mode ('CAMPAIGN' sidescroller | 'SIFU' 3rd-person open field)
let gameMode = 'CAMPAIGN';

// Game state machine
// TITLE, STORY, PLAYING, PAUSED, LEVEL_CLEAR, SKILL_TREE, VICTORY, DEFEAT
let gameState = 'TITLE';
let player = null;
let enemies = [];
let lastHitEnemy = null;

let currentLevelIdx = 0;
let currentZoneIdx = 0;
let zoneActive = false;
let arenaMinX = -8.5;
let arenaMaxX = 8.5;
let cameraX = 0;
let cameraShake = 0;
let hitstopTimer = 0;
let levelClearTimer = 0;
let levelClearBannerShown = false;
let bannerTimer = 0;
let enemyGlobalAttackCooldown = 0;

// Campaign progression
let score = 0;
let comboCount = 0;
let comboTimer = 0;
let maxCombo = 0;
let progression = createProgressionState();
let upgradeLevels = createInitialUpgrades();
const unlockedSkills = new Set();
let postLevelNextIdx = null;
let attemptHits = 0;
let attemptKOs = 0;
let attemptXpEarned = 0;
let lastDefeatSummary = null;
let returnToDefeatAfterMenus = false;

function triggerHitstop(sec) {
  hitstopTimer = Math.max(hitstopTimer, sec);
}

function addCameraShake(amt) {
  cameraShake = Math.min(1.15, cameraShake + amt);
}

function applyCameraWithShake(baseX, baseY, baseZ, lookY, lookZ, rawDt) {
  let shakeX = 0;
  let shakeY = 0;
  let shakeZ = 0;
  let shakeRoll = 0;
  if (cameraShake > 0) {
    shakeX = (Math.random() - 0.5) * cameraShake * 1.15;
    shakeY = (Math.random() - 0.5) * cameraShake * 0.95;
    shakeZ = (Math.random() - 0.5) * cameraShake * 0.65;
    shakeRoll = (Math.random() - 0.5) * cameraShake * 0.045;
    cameraShake = Math.max(0, cameraShake - rawDt * 2.35);
  }
  camera.position.set(baseX + shakeX, baseY + shakeY, baseZ + shakeZ);
  camera.lookAt(baseX, lookY, lookZ);
  camera.rotation.z += shakeRoll;
}

const levelEvents = createLevelEventManager({
  scene,
  camera,
  hazardLayer,
  sfx,
  vfx,
  addCameraShake
});

const enemyProjectiles = createEnemyProjectileManager({
  scene,
  sfx,
  vfx,
  addCameraShake
});

const playerProjectiles = createPlayerProjectileManager({
  scene,
  sfx,
  vfx,
  addCameraShake
});

function getCurrentLevel() {
  return LEVELS[Math.min(currentLevelIdx, LEVELS.length - 1)];
}

function showBanner(title, sub, duration = 2.0) {
  hud.showBanner(title, sub);
  bannerTimer = duration;
}

function registerPlayerHit(enemy, pts) {
  lastHitEnemy = enemy;
  attemptHits++;
  comboCount++;
  comboTimer = 2.4;
  if (comboCount > maxCombo) maxCombo = comboCount;
  score += pts + comboCount * 15;
}

function grantPlayerXp(amount) {
  const gain = Math.max(0, Math.round(amount || 0));
  attemptXpEarned += gain;
  const res = awardXp(progression, gain);
  if (res.levelsGained > 0 && player && player.state !== 'DEAD') {
    sfx.levelClear();
    const heal = Math.round(player.maxHp * 0.2);
    player.hp = Math.min(player.maxHp, player.hp + heal);
    player.gainChi(20);
    vfx.spawnShockwave(player.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), 0xffbe0b, 3.8);
    vfx.showFloatingCallout(
      player.pos.clone().add(new THREE.Vector3(0, 2.55, 0)),
      `LEVEL UP! LV ${res.level} (+${res.skillPointsGained} SP / +${res.upgradePointsGained} UP)`,
      '#ffd166'
    );
  }
  return res;
}

function onEnemyKilled(enemy) {
  attemptKOs++;
  const specialistTypes = [
    'skater', 'shielder', 'acrobat', 'bladesman', 'thrower',
    'boxer', 'grappler', 'juggernaut', 'toxifier', 'lurker',
    'spiker', 'switchman', 'stoker'
  ];
  const isSpec = specialistTypes.includes(enemy.archetype);
  score += enemy.archetype === 'boss' ? 2000 : isSpec ? 500 : 350;
  const baseXp = enemy.archetype === 'boss' ? XP_REWARDS.bossKo : isSpec ? XP_REWARDS.specialistKo : XP_REWARDS.basicKo;
  grantPlayerXp(computeComboXpBonus(baseXp, comboCount));
  if (player && player.skillMods.executioner && player.state !== 'DEAD') {
    player.hp = Math.min(player.maxHp, player.hp + 12);
    vfx.showFloatingCallout(
      player.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
      'K.O. +12 HP',
      '#ffd166'
    );
  }
  const diff = getCurrentLevel().difficulty;
  if (Math.random() <= diff.medkitChance) {
    vfx.spawnPickup(enemy.pos);
  }
}

function getEnemyScreenBoxes() {
  const boxes = [];
  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 720;
  const pad = 22;
  const corner = new THREE.Vector3();

  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e || e.state === 'DEAD') continue;
    const sc = e.scale || 1.0;
    const halfW = 0.55 * sc;
    const h = 1.85 * sc;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let visible = false;

    const xs = [e.pos.x - halfW, e.pos.x + halfW];
    const ys = [e.pos.y, e.pos.y + h];
    for (let xi = 0; xi < 2; xi++) {
      for (let yi = 0; yi < 2; yi++) {
        corner.set(xs[xi], ys[yi], e.pos.z).project(camera);
        if (corner.z > 1) continue;
        visible = true;
        const sx = (corner.x * 0.5 + 0.5) * vw;
        const sy = (-corner.y * 0.5 + 0.5) * vh;
        if (sx < minX) minX = sx;
        if (sx > maxX) maxX = sx;
        if (sy < minY) minY = sy;
        if (sy > maxY) maxY = sy;
      }
    }

    if (!visible) continue;
    const rect = {
      minX: minX - pad,
      maxX: maxX + pad,
      minY: minY - pad,
      maxY: maxY + pad
    };
    rect.cx = (rect.minX + rect.maxX) * 0.5;
    rect.cy = (rect.minY + rect.maxY) * 0.5;
    boxes.push({ enemy: e, rect });
  }
  return boxes;
}

const input = createInputManager({
  getGameState: () => (gameMode === 'CAMPAIGN' ? gameState : 'DISABLED'),
  getPlayer: () => player,
  getEnemies: () => enemies,
  getEnemyScreenBoxes,
  onToggleMoveList: toggleMoveList,
  onToggleDebugHitboxes: toggleHitboxDebug,
  onToggleSkillTree: () => toggleSkillTreeMenu(),
  onToggleUpgrades: () => toggleUpgradesMenu(),
  onDefeatConfirm: () => retryCurrentLevel(),
  onStoryConfirm: () => storyModal.triggerContinue(),
  onIntroComicSkip: () => introComic.skip(),
  sfx,
  vfx,
  swipeTrail
});

const sifuHud = createSifuHUD({
  onReturnTitle: () => returnToTitle(),
  onRetrySifu: () => { ensureAudio(); startSifuArenaMode(); }
});

const sifuController = createSifuModeController({
  scene,
  camera,
  canvas,
  sifuCamera,
  openFieldStage,
  sfx,
  vfx,
  onBanner: (title, sub, dur) => showBanner(title, sub, dur),
  onMoveCallout: (text) => sifuHud.setMoveCallout(text),
  onVictory: (summary) => {
    gameState = 'VICTORY';
    sifuHud.showSummary(true, summary);
  },
  onDefeat: (summary) => {
    gameState = 'DEFEAT';
    sifuHud.showSummary(false, summary);
  },
  onTogglePause: toggleMoveList,
  onToggleDebug: toggleHitboxDebug
});

const fighterCtx = {
  scene,
  sfx,
  vfx,
  getEnemies: () => enemies,
  getLevelDifficulty: () => getCurrentLevel().difficulty,
  isHoldingHorizontal: () => input.isHoldingHorizontal(),
  triggerHitstop,
  addCameraShake,
  onMoveCallout: (text) => hud.setMoveCallout(text),
  onPlayerHit: registerPlayerHit,
  onEnemyKilled,
  onPlayerParry: () => grantPlayerXp(XP_REWARDS.perfectParry),
  onPlayerFireChiWave: (shooter, move) => {
    const piercing = !!shooter.skillMods.megaChiWave;
    const baseDmg = shooter.computeMoveDamage(move);
    const dmg = piercing ? Math.round(baseDmg * 1.45) : baseDmg;
    playerProjectiles.spawnChiWave({ shooter, damage: dmg, piercing, arenaMinX, arenaMaxX });
  },
  onClearEnemyProjectiles: (pos, radius) => {
    const cleared = enemyProjectiles.clearNearby(pos, radius);
    if (cleared > 0) {
      vfx.showFloatingCallout(
        pos.clone().add(new THREE.Vector3(0, 2.3, 0)),
        `DISARMED ${cleared}!`,
        '#ffbe0b'
      );
    }
  },
  onEnemyThrowProjectile: (thrower, cfg) => {
    if (cfg.kind === 'sludge') {
      enemyProjectiles.spawnSludgeGlob({
        thrower,
        targetX: cfg.targetX,
        targetZ: cfg.targetZ,
        damage: cfg.damage,
        arenaMinX,
        arenaMaxX
      });
    } else if (cfg.kind === 'flare') {
      enemyProjectiles.spawnRailFlare({
        thrower,
        targetX: cfg.targetX,
        targetZ: cfg.targetZ,
        damage: cfg.damage,
        arenaMinX,
        arenaMaxX
      });
      if (cfg.doubleFlare) {
        const offsetX = cfg.targetX + (thrower.facing >= 0 ? -2.0 : 2.0);
        enemyProjectiles.spawnRailFlare({
          thrower,
          targetX: offsetX,
          targetZ: cfg.targetZ,
          damage: cfg.damage,
          arenaMinX,
          arenaMaxX,
          flightTime: 0.92
        });
      }
    } else {
      enemyProjectiles.spawnFireFlask({
        thrower,
        targetX: cfg.targetX,
        targetZ: cfg.targetZ,
        damage: cfg.damage,
        arenaMinX,
        arenaMaxX
      });
    }
  },
  onToxifierRupture: (enemy) => {
    enemyProjectiles.spawnToxicPuddle({
      x: enemy.pos.x,
      z: enemy.pos.z,
      radius: 1.45,
      duration: 2.8,
      tickDamage: 6
    });
  },
  executeComboAction: (code) => input.executePlayerComboAction(code)
};

function spawnEnemy(spec, anchorX) {
  const level = getCurrentLevel();
  const diff = level.difficulty;
  const bossPal = BOSS_PALETTES[spec.name] || PALETTES.boss;

  const zoneHpMult = 1 + currentZoneIdx * 0.12;
  const zoneSpeedMult = 1 + currentZoneIdx * 0.05;
  const cfg = {
    brawler:   { hp: Math.round(48 * diff.hpMult * zoneHpMult), speed: 2.85 * diff.speedMult * zoneSpeedMult, scale: 1.0,  palette: PALETTES.brawler },
    kickboxer: { hp: Math.round(60 * diff.hpMult * zoneHpMult), speed: 3.35 * diff.speedMult * zoneSpeedMult, scale: 1.02, palette: PALETTES.kickboxer },
    striker:   { hp: Math.round(54 * diff.hpMult * zoneHpMult), speed: 3.9 * diff.speedMult * zoneSpeedMult, scale: 0.98, palette: PALETTES.striker },
    skater:    { hp: Math.round(56 * diff.hpMult * zoneHpMult), speed: 3.75 * diff.speedMult * zoneSpeedMult, scale: 0.98, palette: PALETTES.skater, weaponType: 'bat', weaponTag: 'BAT' },
    shielder:  { hp: Math.round(84 * diff.hpMult * zoneHpMult), speed: 2.45 * diff.speedMult * zoneSpeedMult, scale: 1.12, palette: PALETTES.shielder, weaponType: 'wrench_shield', hasShield: true, weaponTag: 'SHIELD & WRENCH' },
    acrobat:   { hp: Math.round(62 * diff.hpMult * zoneHpMult), speed: 4.15 * diff.speedMult * zoneSpeedMult, scale: 0.98, palette: PALETTES.acrobat, weaponType: 'arc_batons', weaponTag: 'ARC BATONS' },
    bladesman:  { hp: Math.round(78 * diff.hpMult * zoneHpMult), speed: 3.65 * diff.speedMult * zoneSpeedMult, scale: 1.04, palette: PALETTES.bladesman, weaponType: 'katana', weaponTag: 'KATANA' },
    thrower:    { hp: Math.round(60 * diff.hpMult * zoneHpMult), speed: 3.05 * diff.speedMult * zoneSpeedMult, scale: 1.06, palette: PALETTES.thrower, weaponType: 'crowbar_flasks', weaponTag: 'FIRE FLASKS' },
    boxer:      { hp: Math.round(64 * diff.hpMult * zoneHpMult), speed: 3.7 * diff.speedMult * zoneSpeedMult, scale: 1.0, palette: PALETTES.boxer, weaponType: 'boxing_gloves', weaponTag: 'SLIP BOXER' },
    grappler:   { hp: Math.round(92 * diff.hpMult * zoneHpMult), speed: 2.9 * diff.speedMult * zoneSpeedMult, scale: 1.18, palette: PALETTES.grappler, weaponType: 'iron_chain', weaponTag: 'CHAIN & RAGE' },
    juggernaut: { hp: Math.round(108 * diff.hpMult * zoneHpMult), speed: 2.35 * diff.speedMult * zoneSpeedMult, scale: 1.24, palette: PALETTES.juggernaut, weaponType: 'steel_maul', hasIronPlating: true, weaponTag: 'PLATED MAUL' },
    toxifier:   { hp: Math.round(68 * diff.hpMult * zoneHpMult), speed: 2.95 * diff.speedMult * zoneSpeedMult, scale: 1.08, palette: PALETTES.toxifier, weaponType: 'sludge_sprayer', weaponTag: 'TOXIC SLUDGE' },
    lurker:     { hp: Math.round(58 * diff.hpMult * zoneHpMult), speed: 4.25 * diff.speedMult * zoneSpeedMult, scale: 0.98, palette: PALETTES.lurker, weaponType: 'rebar_claws', weaponTag: 'POUNCE CLAWS' },
    spiker:     { hp: Math.round(98 * diff.hpMult * zoneHpMult), speed: 2.65 * diff.speedMult * zoneSpeedMult, scale: 1.14, palette: PALETTES.spiker, weaponType: 'rail_sledge', anchoredFooting: true, weaponTag: 'RAIL SLEDGE' },
    switchman:  { hp: Math.round(66 * diff.hpMult * zoneHpMult), speed: 3.45 * diff.speedMult * zoneSpeedMult, scale: 1.0, palette: PALETTES.switchman, weaponType: 'signal_lantern', weaponTag: 'SIGNAL FLARES' },
    stoker:     { hp: Math.round(104 * diff.hpMult * zoneHpMult), speed: 2.8 * diff.speedMult * zoneSpeedMult, scale: 1.18, palette: PALETTES.stoker, weaponType: 'steam_lance', weaponTag: 'STEAM LANCE' },
    boss:       { hp: Math.round(215 * diff.hpMult * zoneHpMult), speed: 3.45 * diff.speedMult * zoneSpeedMult, scale: 1.28, palette: bossPal, weaponTag: spec.name === 'RAILBREAKER' ? 'PORTAL WARDEN' : spec.name === 'IRON CONDUCTOR' ? 'LOCOMOTIVE BARON' : null }
  }[spec.type];

  const visualScaleDefaults = {
    biker: 1.06,
    brute: 1.28,
    merc: 1.04,
    punk: 1.02,
    flannel: 1.0,
    hoodie: 0.98,
    thug: 1.04,
    loader: 1.08,
    skater: 0.98,
    welder: 1.12,
    spark: 0.98,
    ronin: 1.04,
    pyro: 1.06,
    boxer: 1.0,
    grappler: 1.18,
    juggernaut: 1.24,
    hazmat: 1.08,
    lurker: 0.98,
    spiker: 1.14,
    switchman: 1.0,
    stoker: 1.18,
    conductor: 1.28
  };
  const visualType = spec.visual || (spec.type === 'boss' ? 'brute' : 'flannel');
  const resolvedScale = spec.scale || (spec.type === 'boss' ? 1.24 : (visualScaleDefaults[visualType] || cfg.scale));
  const spawnX = Math.max(arenaMinX + 0.8, Math.min(arenaMaxX - 0.8, anchorX + spec.dx));
  const rig = createEnemyRig(visualType, resolvedScale);
  const e = new Fighter({
    name: spec.name,
    isPlayer: false,
    archetype: spec.type,
    hp: cfg.hp,
    speed: cfg.speed,
    scale: resolvedScale,
    palette: cfg.palette,
    x: spawnX,
    z: Math.max(LANE_MIN_Z + 0.3, Math.min(LANE_MAX_Z - 0.3, spec.z)),
    rig,
    ctx: fighterCtx,
    weaponType: cfg.weaponType || null,
    hasShield: !!cfg.hasShield,
    hasIronPlating: !!cfg.hasIronPlating,
    anchoredFooting: !!cfg.anchoredFooting,
    weaponTag: cfg.weaponTag || null
  });
  resolveObstacleCollisions([e], levelEvents.getObstacles(), arenaMinX, arenaMaxX);
  e.syncTransform(1.0);
  enemies.push(e);
}

function clearEntities() {
  if (player) {
    player.destroy();
    player = null;
  }
  enemies.forEach((e) => e.destroy());
  enemies = [];
  lastHitEnemy = null;
  levelEvents.clearAll();
  enemyProjectiles.clearAll();
  playerProjectiles.clearAll();
  vfx.clearAll();
  swipeTrail.clear();
}

function setupLevelEntities(levelIdx, restoreFullHp = true) {
  clearEntities();
  currentLevelIdx = levelIdx;
  currentZoneIdx = 0;

  const level = getCurrentLevel();
  gameScene.applyThemeLighting(level.theme);
  stage.setTheme(level.theme, level.id);
  levelEvents.setupLevel(level);

  arenaMinX = -8.5;
  arenaMaxX = 8.5;
  cameraX = 0;
  hitstopTimer = 0;
  levelClearBannerShown = false;
  cameraShake = 0;
  enemyGlobalAttackCooldown = 0;
  comboCount = 0;
  comboTimer = 0;
  zoneActive = false;
  attemptHits = 0;
  attemptKOs = 0;
  attemptXpEarned = 0;
  lastDefeatSummary = null;
  returnToDefeatAfterMenus = false;

  input.clearInputs();

  const rig = createTracksuitFighterRig(1.0);
  player = new Fighter({
    name: 'MIKE',
    isPlayer: true,
    archetype: 'player',
    hp: 150,
    speed: 5.8,
    scale: 1.0,
    palette: PALETTES.player,
    x: -2.0,
    z: 0,
    rig,
    ctx: fighterCtx
  });
  player.applyUnlockedSkills(unlockedSkills, false, upgradeLevels);
  player.secondWindUsed = false;
  if (restoreFullHp) {
    player.hp = player.maxHp;
  }
  resolveObstacleCollisions([player], levelEvents.getObstacles(), arenaMinX, arenaMaxX);
  player.syncTransform(1.0);
  stage.update(0);
  hud.setGoVisible(false);
  hud.setMoveCallout('');
}

function startZone(zoneIdx) {
  const level = getCurrentLevel();
  currentZoneIdx = zoneIdx;
  const zone = level.zones[zoneIdx];
  arenaMinX = zone.anchorX - 8.5;
  arenaMaxX = zone.anchorX + 8.5;
  zoneActive = true;
  hud.setGoVisible(false);
  if (player && player.skillMods.zoneStartChi > 0) {
    player.gainChi(player.skillMods.zoneStartChi);
  }
  zone.spawns.forEach((spec) => spawnEnemy(spec, zone.anchorX));
  showBanner(zone.title, zone.sub, 2.2);
}

function beginLevelWithStory(levelIdx) {
  setupLevelEntities(levelIdx, true);
  const level = getCurrentLevel();
  gameState = 'STORY';
  storyModal.show({
    kicker: `LEVEL ${level.id} OF ${LEVELS.length}`,
    title: level.name,
    subtitle: level.subtitle,
    speaker: level.introSpeaker,
    lines: level.introLines,
    buttonLabel: 'FIGHT!',
    onContinue: () => {
      ensureAudio();
      gameState = 'PLAYING';
      startZone(0);
      hud.update(getHudState());
    }
  });
  hud.update(getHudState());
}

function activateCampaignStageVisuals() {
  gameMode = 'CAMPAIGN';
  sifuController.stop();
  openFieldStage.setVisible(false);
  stage.setVisible(true);
  gameScene.set2DSkyVisible(true);
  camera.fov = 42;
  camera.updateProjectionMatrix();
  campaignHudEl.classList.remove('hidden');
  sifuHud.setVisible(false);
  sifuHud.hideSummary();
}

const STAGE_SELECT_STARTER_SKILLS = [
  'chi_focus',
  'heavy_knuckles',
  'iron_body',
  'palm_shove',
  'superman_punch',
  'street_sprinter',
  'counter_master',
  'chi_wave'
];

function startCampaignAtLevel(startIdx = 0, { playIntro = false } = {}) {
  const clampedIdx = Math.max(0, Math.min(LEVELS.length - 1, startIdx));
  activateCampaignStageVisuals();
  score = 0;
  comboCount = 0;
  comboTimer = 0;
  maxCombo = 0;
  progression = createProgressionState();
  upgradeLevels = createInitialUpgrades();
  postLevelNextIdx = null;
  returnToDefeatAfterMenus = false;
  unlockedSkills.clear();
  if (clampedIdx > 0) {
    progression.level = 1 + Math.floor(clampedIdx * 0.85);
    progression.skillPoints = 1;
    progression.upgradePoints = Math.max(1, Math.floor(clampedIdx * 0.7));
    for (let i = 0; i < Math.min(clampedIdx + 1, STAGE_SELECT_STARTER_SKILLS.length); i++) {
      unlockedSkills.add(STAGE_SELECT_STARTER_SKILLS[i]);
    }
  }
  hideAllOverlays();
  if (playIntro && clampedIdx === 0) {
    setupLevelEntities(0, true);
    gameState = 'INTRO_COMIC';
    hud.update(getHudState());
    introComic.play({
      onComplete: () => beginLevelWithStory(0)
    });
  } else {
    beginLevelWithStory(clampedIdx);
  }
}

function startNewCampaign() {
  startCampaignAtLevel(0, { playIntro: true });
}

function startSifuArenaMode() {
  clearEntities();
  hideAllOverlays();
  gameMode = 'SIFU';
  gameState = 'PLAYING';
  stage.setVisible(false);
  gameScene.set2DSkyVisible(false);
  gameScene.applyThemeLighting(OPEN_FIELD_THEME);
  openFieldStage.setVisible(true);
  campaignHudEl.classList.add('hidden');
  sifuHud.setVisible(true);
  sifuHud.hideSummary();
  swipeTrail.clear();
  sifuController.start();
  sifuHud.update(sifuController.getHudState());
}

function returnToTitle() {
  returnToDefeatAfterMenus = false;
  clearEntities();
  activateCampaignStageVisuals();
  hideAllOverlays();
  gameScene.applyThemeLighting(LEVELS[0].theme);
  stage.setTheme(LEVELS[0].theme, LEVELS[0].id);
  hud.hideBanner();
  gameState = 'TITLE';
  document.getElementById('title-screen').classList.remove('hidden');
}

function retryCurrentLevel() {
  hideAllOverlays();
  beginLevelWithStory(currentLevelIdx);
}

function hideAllOverlays() {
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('end-screen').classList.add('hidden');
  document.getElementById('victory-screen').classList.add('hidden');
  document.getElementById('movelist-modal').classList.add('hidden');
  sifuHud.hideSummary();
  storyModal.hide();
  introComic.hide();
  skillTreeUI.hide();
  upgradesUI.hide();
}

function renderDefeatScreenStats() {
  const xpNeed = getXpToNextLevel(progression.level);
  const xpPct = Math.max(0, Math.min(100, (progression.xp / Math.max(1, xpNeed)) * 100));

  document.getElementById('stat-score').textContent = score.toLocaleString();
  document.getElementById('stat-level').textContent = `${currentLevelIdx + 1} / ${LEVELS.length}`;
  document.getElementById('stat-fighter-lvl').textContent = `LV ${progression.level}`;
  const xpTextEl = document.getElementById('stat-xp-text');
  const xpBarEl = document.getElementById('stat-xp-bar');
  const ptsEl = document.getElementById('stat-points');
  if (xpTextEl) xpTextEl.textContent = `${progression.xp} / ${xpNeed}`;
  if (xpBarEl) xpBarEl.style.width = `${xpPct}%`;
  if (ptsEl) ptsEl.textContent = `${progression.skillPoints} SP · ${progression.upgradePoints} UP`;
  document.getElementById('stat-skills').textContent = `${unlockedSkills.size} / ${SKILL_NODES.length}`;
  document.getElementById('stat-upgrades').textContent = `${getTotalUpgradesCount(upgradeLevels)} / ${getMaxTotalUpgrades()}`;
  document.getElementById('stat-combo').textContent = `${maxCombo} HITS`;

  const bannerEl = document.getElementById('defeat-xp-banner');
  if (bannerEl) {
    if (lastDefeatSummary?.levelsGained > 0) {
      bannerEl.classList.add('level-up');
      bannerEl.textContent = `★ LEVEL UP! LV ${progression.level} (+${lastDefeatSummary.spGained} SP / +${lastDefeatSummary.upGained} UP) · +${lastDefeatSummary.attemptXpEarned} XP KEPT! ★`;
    } else {
      bannerEl.classList.remove('level-up');
      bannerEl.textContent = `+${lastDefeatSummary?.attemptXpEarned || 0} XP KEPT (+${lastDefeatSummary?.gritXp || 0} BATTLE GRIT) · SPEND POINTS BEFORE RETRY!`;
    }
  }

  const defSkillsBtn = document.getElementById('btn-defeat-skills');
  if (defSkillsBtn) {
    defSkillsBtn.textContent = progression.skillPoints > 0
      ? `MOVE TREE (${progression.skillPoints} SP)`
      : 'MOVE TREE (T)';
    defSkillsBtn.classList.toggle('has-points', progression.skillPoints > 0);
  }
  const defUpgradesBtn = document.getElementById('btn-defeat-upgrades');
  if (defUpgradesBtn) {
    defUpgradesBtn.textContent = progression.upgradePoints > 0
      ? `UPGRADES (${progression.upgradePoints} UP)`
      : 'UPGRADES (B)';
    defUpgradesBtn.classList.toggle('has-points', progression.upgradePoints > 0);
  }
}

function showDefeatScreen() {
  gameState = 'DEFEAT';
  const gritXp = computeDefeatAttemptXp({
    levelId: getCurrentLevel().id,
    zoneIdx: currentZoneIdx,
    hitsLanded: attemptHits,
    enemiesDefeated: attemptKOs
  });
  const res = awardXp(progression, gritXp);
  attemptXpEarned += gritXp;
  if (res.levelsGained > 0) {
    sfx.levelClear();
  }
  lastDefeatSummary = {
    gritXp,
    attemptXpEarned,
    levelsGained: res.levelsGained,
    spGained: res.skillPointsGained,
    upGained: res.upgradePointsGained
  };
  renderDefeatScreenStats();
  if (player) hud.update(getHudState());
  document.getElementById('end-screen').classList.remove('hidden');
}

function showVictoryScreen() {
  gameState = 'VICTORY';
  document.getElementById('vic-score').textContent = score.toLocaleString();
  document.getElementById('vic-levels').textContent = `${LEVELS.length} / ${LEVELS.length}`;
  document.getElementById('vic-fighter-lvl').textContent = `LV ${progression.level}`;
  document.getElementById('vic-skills').textContent = `${unlockedSkills.size} / ${SKILL_NODES.length}`;
  document.getElementById('vic-upgrades').textContent = `${getTotalUpgradesCount(upgradeLevels)} / ${getMaxTotalUpgrades()}`;
  document.getElementById('vic-combo').textContent = `${maxCombo} HITS`;
  document.getElementById('victory-screen').classList.remove('hidden');
}

function closeProgressionMenus() {
  skillTreeUI.hide();
  upgradesUI.hide();
  if (postLevelNextIdx !== null) {
    const nextIdx = postLevelNextIdx;
    postLevelNextIdx = null;
    returnToDefeatAfterMenus = false;
    beginLevelWithStory(nextIdx);
  } else if (returnToDefeatAfterMenus) {
    returnToDefeatAfterMenus = false;
    gameState = 'DEFEAT';
    renderDefeatScreenStats();
    document.getElementById('end-screen').classList.remove('hidden');
  } else {
    gameState = 'PLAYING';
    if (player) hud.update(getHudState());
  }
}

function openSkillTreeMenu(isPostLevel = false) {
  upgradesUI.hide();
  gameState = 'SKILL_TREE';
  const nextNum = postLevelNextIdx !== null ? postLevelNextIdx + 1 : null;
  skillTreeUI.show({
    level: progression.level,
    nextLevelNum: nextNum,
    isPostLevel: isPostLevel || postLevelNextIdx !== null,
    closeLabel: returnToDefeatAfterMenus ? 'BACK TO RETRY' : null,
    unlockedSkills,
    skillPoints: progression.skillPoints,
    upgradePoints: progression.upgradePoints,
    onLearn: (_node, remainingSp) => {
      progression.skillPoints = remainingSp;
      if (player) player.applyUnlockedSkills(unlockedSkills, false, upgradeLevels);
      hud.update(getHudState());
    },
    onOpenUpgrades: (remainingSp) => {
      progression.skillPoints = remainingSp;
      openUpgradesMenu(postLevelNextIdx !== null);
    },
    onProceed: (remainingSp) => {
      progression.skillPoints = remainingSp;
      closeProgressionMenus();
    }
  });
}

function openUpgradesMenu(isPostLevel = false) {
  skillTreeUI.hide();
  gameState = 'UPGRADES';
  const nextNum = postLevelNextIdx !== null ? postLevelNextIdx + 1 : null;
  upgradesUI.show({
    upgrades: upgradeLevels,
    upgradePoints: progression.upgradePoints,
    skillPoints: progression.skillPoints,
    isPostLevel: isPostLevel || postLevelNextIdx !== null,
    nextLevelNum: nextNum,
    closeLabel: returnToDefeatAfterMenus ? 'BACK TO RETRY' : null,
    onPurchase: (_def, remainingUp) => {
      progression.upgradePoints = remainingUp;
      if (player) player.applyUnlockedSkills(unlockedSkills, false, upgradeLevels);
      hud.update(getHudState());
    },
    onOpenSkillTree: (remainingUp) => {
      progression.upgradePoints = remainingUp;
      openSkillTreeMenu(postLevelNextIdx !== null);
    },
    onClose: (remainingUp) => {
      progression.upgradePoints = remainingUp;
      closeProgressionMenus();
    }
  });
}

function toggleSkillTreeMenu() {
  if (gameMode !== 'CAMPAIGN') return;
  if (gameState === 'PLAYING') {
    postLevelNextIdx = null;
    returnToDefeatAfterMenus = false;
    openSkillTreeMenu(false);
  } else if (gameState === 'DEFEAT') {
    postLevelNextIdx = null;
    returnToDefeatAfterMenus = true;
    document.getElementById('end-screen').classList.add('hidden');
    openSkillTreeMenu(false);
  } else if (gameState === 'SKILL_TREE') {
    closeProgressionMenus();
  } else if (gameState === 'UPGRADES') {
    openSkillTreeMenu(postLevelNextIdx !== null);
  }
}

function toggleUpgradesMenu() {
  if (gameMode !== 'CAMPAIGN') return;
  if (gameState === 'PLAYING') {
    postLevelNextIdx = null;
    returnToDefeatAfterMenus = false;
    openUpgradesMenu(false);
  } else if (gameState === 'DEFEAT') {
    postLevelNextIdx = null;
    returnToDefeatAfterMenus = true;
    document.getElementById('end-screen').classList.add('hidden');
    openUpgradesMenu(false);
  } else if (gameState === 'UPGRADES') {
    closeProgressionMenus();
  } else if (gameState === 'SKILL_TREE') {
    openUpgradesMenu(postLevelNextIdx !== null);
  }
}

function openPostLevelSkillTree() {
  const nextIdx = currentLevelIdx + 1;
  postLevelNextIdx = nextIdx;
  returnToDefeatAfterMenus = false;
  grantPlayerXp(XP_REWARDS.levelClear);
  progression.upgradePoints += 1;
  hud.hideBanner();
  hud.setGoVisible(false);
  openSkillTreeMenu(true);
}

function handleLevelCleared() {
  const level = getCurrentLevel();
  gameState = 'STORY';
  hud.hideBanner();

  if (currentLevelIdx >= LEVELS.length - 1) {
    // Final boss defeated! Show Victory Outro then Victory Screen
    storyModal.show({
      kicker: 'CAMPAIGN COMPLETE',
      title: level.name,
      subtitle: 'Crimson Syndicate Defeated',
      speaker: level.outroSpeaker,
      lines: level.outroLines,
      buttonLabel: 'FINISH',
      onContinue: showVictoryScreen
    });
  } else {
    // Show Boss Outro then open interactive Skill Tree
    storyModal.show({
      kicker: `LEVEL ${level.id} COMPLETE!`,
      title: level.name,
      subtitle: 'Next Stop Ahead',
      speaker: level.outroSpeaker,
      lines: level.outroLines,
      buttonLabel: 'SKILL TREE »',
      onContinue: openPostLevelSkillTree
    });
  }
}

function toggleMoveList() {
  const modal = document.getElementById('movelist-modal');
  const titleEl = modal.querySelector('.movelist-title');
  const gridEl = document.getElementById('movelist-grid');
  const pauseStagesEl = document.getElementById('pause-stage-select');
  const pauseTitleBtn = document.getElementById('btn-pause-title');
  if (gameState === 'PLAYING') {
    if (gameMode === 'SIFU') {
      if (titleEl) titleEl.textContent = 'SIFU 3RD-PERSON COMBAT CONTROLS & MOVES';
      sifuHud.renderSifuMoveList(gridEl);
      pauseStagesEl?.classList.add('hidden');
      pauseTitleBtn?.classList.remove('hidden');
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    } else {
      if (titleEl) titleEl.textContent = 'MARTIAL ARTS MOVE LIST & CONTROLS';
      hud.renderMoveList(unlockedSkills);
      pauseStagesEl?.classList.remove('hidden');
      pauseTitleBtn?.classList.remove('hidden');
    }
    gameState = 'PAUSED';
    modal.classList.remove('hidden');
  } else if (gameState === 'PAUSED') {
    gameState = 'PLAYING';
    modal.classList.add('hidden');
  } else if (gameState === 'TITLE') {
    if (titleEl) titleEl.textContent = 'MARTIAL ARTS MOVE LIST & CONTROLS';
    hud.renderMoveList(unlockedSkills);
    pauseStagesEl?.classList.remove('hidden');
    pauseTitleBtn?.classList.add('hidden');
    modal.classList.toggle('hidden');
  }
}

function toggleHitboxDebug() {
  const on = vfx.toggleDebug();
  const label = on ? 'HB: ON' : 'HB: OFF';
  document.getElementById('btn-hitbox').textContent = label;
  const sifuHbBtn = document.getElementById('btn-sifu-hitbox');
  if (sifuHbBtn) sifuHbBtn.textContent = label;
}

function getHudState() {
  return {
    player,
    level: getCurrentLevel(),
    zoneIdx: currentZoneIdx,
    score,
    comboCount,
    comboTimer,
    lastHitEnemy,
    enemies,
    unlockedSkills,
    progression
  };
}

// Wire UI Buttons
document.getElementById('btn-start').addEventListener('click', () => { ensureAudio(); startNewCampaign(); });
document.querySelectorAll('[data-start-level]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureAudio();
    startCampaignAtLevel(Number(btn.dataset.startLevel) || 0);
  });
});
document.getElementById('btn-start-sifu').addEventListener('click', () => { ensureAudio(); startSifuArenaMode(); });
document.getElementById('btn-defeat-skills')?.addEventListener('click', () => {
  ensureAudio();
  if (gameState !== 'DEFEAT') return;
  postLevelNextIdx = null;
  returnToDefeatAfterMenus = true;
  document.getElementById('end-screen').classList.add('hidden');
  openSkillTreeMenu(false);
});
document.getElementById('btn-defeat-upgrades')?.addEventListener('click', () => {
  ensureAudio();
  if (gameState !== 'DEFEAT') return;
  postLevelNextIdx = null;
  returnToDefeatAfterMenus = true;
  document.getElementById('end-screen').classList.add('hidden');
  openUpgradesMenu(false);
});
document.getElementById('btn-retry-level').addEventListener('click', () => { ensureAudio(); retryCurrentLevel(); });
document.getElementById('btn-play-again').addEventListener('click', () => { ensureAudio(); startNewCampaign(); });
document.getElementById('btn-open-skills')?.addEventListener('click', () => { ensureAudio(); toggleSkillTreeMenu(); });
document.getElementById('btn-open-upgrades')?.addEventListener('click', () => { ensureAudio(); toggleUpgradesMenu(); });
document.getElementById('btn-rage-activate')?.addEventListener('click', () => {
  if (gameMode === 'CAMPAIGN' && gameState === 'PLAYING' && player) {
    ensureAudio();
    player.activateRage();
  }
});
document.getElementById('btn-moves').addEventListener('click', toggleMoveList);
document.getElementById('btn-sifu-moves')?.addEventListener('click', toggleMoveList);
document.getElementById('btn-title-moves').addEventListener('click', toggleMoveList);
document.getElementById('btn-close-moves').addEventListener('click', toggleMoveList);
document.getElementById('btn-pause-title')?.addEventListener('click', () => { ensureAudio(); returnToTitle(); });
document.getElementById('btn-hitbox').addEventListener('click', toggleHitboxDebug);
document.getElementById('btn-sifu-hitbox')?.addEventListener('click', toggleHitboxDebug);

// Wire Sifu 3rd-Person Input Events
window.addEventListener('keydown', (e) => {
  if (gameMode === 'SIFU') sifuController.handleKeyDown(e, gameState === 'PLAYING');
});
window.addEventListener('keyup', (e) => {
  if (gameMode === 'SIFU') sifuController.handleKeyUp(e);
});
window.addEventListener('mousedown', (e) => {
  if (gameMode === 'SIFU') {
    ensureAudio();
    sifuController.handleMouseDown(e, gameState === 'PLAYING');
  }
});
window.addEventListener('mousemove', (e) => {
  if (gameMode === 'SIFU') sifuController.handleMouseMove(e, gameState === 'PLAYING');
});
window.addEventListener('mouseup', (e) => {
  if (gameMode === 'SIFU') sifuController.handleMouseUp(e);
});
window.addEventListener('auxclick', (e) => {
  if (gameMode === 'SIFU' && e.button === 1) e.preventDefault();
});
window.addEventListener('blur', () => {
  if (gameMode === 'SIFU') sifuController.handleBlur();
});

document.getElementById('btn-crt').addEventListener('click', (e) => {
  const crt = document.getElementById('crt-overlay');
  crt.classList.toggle('hidden');
  e.target.textContent = crt.classList.contains('hidden') ? 'CRT: OFF' : 'CRT: ON';
});

document.getElementById('btn-mute').addEventListener('click', (e) => {
  const muted = setMuted(!getMuted());
  e.target.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
});

// =========================================================================
// Main Animation Loop (Strict Fixed Order: Input -> Physics -> Separation
//                        -> Matrix Sync -> Swept Hitbox Check -> Render)
// =========================================================================
let lastTime = performance.now();

function animate() {
  requestAnimationFrame(animate);

  const now = performance.now();
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const timeSec = now * 0.001;

  if (gameState === 'TITLE') {
    cameraX = Math.sin(timeSec * 0.35) * 3.5;
    stage.update(cameraX, rawDt, timeSec);
    camera.position.set(cameraX, 5.2, 13.8);
    camera.lookAt(cameraX, 1.3, -1.0);
    gameScene.updateLights(cameraX);
    stage.updateBarriers(timeSec, arenaMinX, arenaMaxX, false, false);
    swipeTrail.clear();
    renderer.render(scene, camera);
    return;
  }

  if (gameMode === 'SIFU') {
    if (bannerTimer > 0) {
      bannerTimer -= rawDt;
      if (bannerTimer <= 0) hud.hideBanner();
    }
    if (gameState === 'PLAYING') {
      sifuController.update(rawDt, timeSec);
      const sp = sifuController.getPlayer();
      if (sp) gameScene.updateLightsAt(sp.pos.x, sp.pos.z);
      sifuHud.update(sifuController.getHudState());
    } else {
      openFieldStage.update(rawDt * 0.4, timeSec);
    }
    swipeTrail.clear();
    renderer.render(scene, camera);
    return;
  }

  if (gameState === 'LEVEL_CLEAR' && player) {
    const finalEnemiesSettled = enemies.every((e) => e.grounded && e.deathBouncesRemaining <= 0);
    const clearDt = rawDt * (finalEnemiesSettled ? 0.5 : 0.36);

    player.update(clearDt, arenaMinX, arenaMaxX);
    for (let i = 0; i < enemies.length; i++) {
      enemies[i].update(clearDt, arenaMinX, arenaMaxX);
    }
    levelEvents.update(clearDt, {
      timeSec,
      cameraX,
      arenaMinX,
      arenaMaxX,
      fighters: [player, ...enemies],
      zoneActive: false,
      allowSpawns: false
    });
    enemyProjectiles.update(clearDt, { player });
    playerProjectiles.update(clearDt, { enemies });
    stage.update(cameraX, clearDt, timeSec);
    vfx.update(clearDt, player);
    applyCameraWithShake(cameraX, 4.95, 12.6, 1.25, -0.35, rawDt);
    gameScene.updateLights(cameraX);
    gameScene.updateDistrictAtmosphere(cameraX, getCurrentLevel()?.theme?.district || 'city', getCurrentLevel()?.theme);
    renderer.render(scene, camera);

    if (finalEnemiesSettled && !levelClearBannerShown) {
      const level = getCurrentLevel();
      levelClearBannerShown = true;
      sfx.levelClear();
      showBanner(`LEVEL ${level.id} CLEAR!`, `${level.name} SECURED!`, 1.6);
    }

    if (levelClearBannerShown) {
      levelClearTimer -= rawDt;
      if (levelClearTimer <= 0 && player.grounded && finalEnemiesSettled) {
        handleLevelCleared();
      }
    }
    return;
  }

  if (gameState === 'PLAYING' && player) {
    const level = getCurrentLevel();
    const diff = level.difficulty;

    if (bannerTimer > 0) {
      bannerTimer -= rawDt;
      if (bannerTimer <= 0) hud.hideBanner();
    }

    if (comboTimer > 0) {
      comboTimer -= rawDt;
      if (comboTimer <= 0) comboCount = 0;
    }

    // Hitstop & dramatic K.O. slow-mo
    let dt = rawDt;
    if (hitstopTimer > 0) {
      hitstopTimer -= rawDt;
      dt = rawDt * 0.08;
    } else if (player.state === 'DEAD') {
      dt = rawDt * 0.35;
    }

    if (enemyGlobalAttackCooldown > 0) enemyGlobalAttackCooldown -= dt;

    // 1. Player Input & Enemy AI
    input.updatePlayerControl(dt);

    const activeCandidates = enemies
      .filter((cand) => !['DEAD', 'LAUNCHED', 'KNOCKDOWN', 'GETUP'].includes(cand.state))
      .sort((a, b) => a.pos.distanceTo(player.pos) - b.pos.distanceTo(player.pos));
    const primarySet = new Set(activeCandidates.slice(0, diff.maxAttackers));

    for (let i = 0; i < enemies.length; i++) {
      updateEnemyAI({
        enemy: enemies[i],
        player,
        enemies,
        isPrimaryAttacker: primarySet.has(enemies[i]),
        diff,
        levelId: level.id,
        enemyGlobalAttackCooldown,
        onEnemyAttack: (gap) => { enemyGlobalAttackCooldown = gap; },
        obstacles: levelEvents.getObstacles()
      });
    }

    // 2. Update Physics & Pose Animation for all fighters
    player.update(dt, arenaMinX, arenaMaxX);
    for (let i = enemies.length - 1; i >= 0; i--) {
      enemies[i].update(dt, arenaMinX, arenaMaxX);
    }

    // 3. Solid horizontal body separation & static street obstacle collisions
    const allFighters = [player, ...enemies];
    resolveBodySeparation(allFighters, arenaMinX, arenaMaxX);
    resolveObstacleCollisions(allFighters, levelEvents.getObstacles(), arenaMinX, arenaMaxX);

    // 4. Sync world transforms & force updateMatrixWorld(true) BEFORE any hitbox check
    for (let i = 0; i < allFighters.length; i++) {
      const f = allFighters[i];
      f.syncTransform(dt);
      f.rig.root.updateMatrixWorld(true);
    }

    // 5. Debug Hurtbox rendering (if F3 enabled)
    if (vfx.isDebugEnabled()) {
      vfx.clearDebugFrame();
      for (let i = 0; i < allFighters.length; i++) {
        if (allFighters[i].state !== 'DEAD') {
          vfx.drawDebugHurtbox(getFighterHurtbox(allFighters[i]));
        }
      }
    }

    // 6. Strict 3D swept limb hitbox vs capsule hurtbox resolution
    resolveAttacks(player, enemies, vfx);
    for (let i = 0; i < enemies.length; i++) {
      resolveAttacks(enemies[i], [player], vfx);
    }

    // 7. Randomized street events (driving cars, falling pots/trash, obstacle debug)
    levelEvents.update(dt, {
      timeSec,
      cameraX,
      arenaMinX,
      arenaMaxX,
      fighters: allFighters,
      zoneActive,
      zoneIdx: currentZoneIdx,
      allowSpawns: player.state !== 'DEAD'
    });
    enemyProjectiles.update(dt, { player });
    playerProjectiles.update(dt, { enemies });

    // Remove finished dead enemies (only after they have landed)
    for (let i = enemies.length - 1; i >= 0; i--) {
      if (enemies[i].state === 'DEAD' && enemies[i].stateTimer <= 0 && enemies[i].grounded) {
        enemies[i].destroy();
        enemies.splice(i, 1);
      }
    }

    // Player defeat trigger (single authoritative timer in Fighter.update!, wait for landing)
    if (player.state === 'DEAD' && player.stateTimer <= 0 && player.grounded) {
      showDefeatScreen();
    }

    // Zone & Level progression check
    const aliveCount = enemies.filter((e) => e.state !== 'DEAD').length;
    const isFinalZone = currentZoneIdx >= level.zones.length - 1;

    if (zoneActive && aliveCount === 0) {
      zoneActive = false;
      if (isFinalZone) {
        // Defer level-clear banner until final defeated enemies drop in slow-mo & finish bouncing
        gameState = 'LEVEL_CLEAR';
        levelClearBannerShown = false;
        levelClearTimer = 1.55;
        enemies.forEach((e) => {
          e.deathBouncesRemaining = 3;
          e.stateTimer = Math.max(e.stateTimer, 5.0);
        });
      } else {
        sfx.zoneClear();
        grantPlayerXp(XP_REWARDS.zoneClear);
        const healAmt = level.difficulty.zoneHeal ?? 24;
        player.hp = Math.min(player.maxHp, player.hp + healAmt);
        player.gainChi(25);
        vfx.showFloatingCallout(
          player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)),
          `ZONE CLEAR! +${healAmt} HP · +${XP_REWARDS.zoneClear} XP`,
          '#38ff7a'
        );
        const nextZone = level.zones[currentZoneIdx + 1];
        arenaMaxX = nextZone.anchorX + 8.5;
        hud.setGoVisible(true);
      }
    }

    // Advance into the next zone when walking right
    if (!zoneActive && !isFinalZone && gameState === 'PLAYING') {
      const nextZone = level.zones[currentZoneIdx + 1];
      if (player.pos.x >= nextZone.anchorX - 3.5) {
        startZone(currentZoneIdx + 1);
      }
    }

    vfx.update(dt, player, () => {
      const heal = Math.round(45 * player.skillMods.medkitMult);
      player.hp = Math.min(player.maxHp, player.hp + heal);
      sfx.pickup();
      vfx.spawnShockwave(player.pos.clone().add(new THREE.Vector3(0, 0.15, 0)), 0x38ff7a, 2.2);
      vfx.showFloatingCallout(player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), `+${heal} HP`, '#38ff7a');
    });

    // Smooth camera tracking + screen shake + lighting follow
    const targetCamX = Math.max(arenaMinX + 4.2, Math.min(arenaMaxX - 4.2, player.pos.x));
    cameraX += (targetCamX - cameraX) * Math.min(1, 6.5 * rawDt);
    stage.update(cameraX, rawDt, timeSec);
    stage.updateBarriers(timeSec, arenaMinX, arenaMaxX, zoneActive, isFinalZone);

    applyCameraWithShake(cameraX, 4.95, 12.6, 1.25, -0.35, rawDt);
    gameScene.updateLights(cameraX);
    gameScene.updateDistrictAtmosphere(cameraX, getCurrentLevel()?.theme?.district || 'city', getCurrentLevel()?.theme);

    hud.update(getHudState());
  } else if (['INTRO_COMIC', 'STORY', 'SKILL_TREE', 'UPGRADES', 'DEFEAT', 'VICTORY'].includes(gameState)) {
    stage.update(cameraX, rawDt * 0.5, timeSec);
    gameScene.updateLights(cameraX);
    gameScene.updateDistrictAtmosphere(cameraX, getCurrentLevel()?.theme?.district || 'city', getCurrentLevel()?.theme);
  }

  renderer.render(scene, camera);
  if (gameState === 'PLAYING') {
    swipeTrail.render(rawDt);
  } else {
    swipeTrail.clear();
  }
}

// Boot scene & loop
stage.update(0);
hud.renderMoveList(unlockedSkills);
animate();
