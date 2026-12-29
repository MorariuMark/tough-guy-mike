// =========================================================================
// Keyboard, Mouse & Touch Input Manager
// Shift = Sprint | C / L / MMB = Block | F3 = Hitbox Debug
// =========================================================================
import { KICK_CHAIN, MOVES, PUNCH_CHAIN } from '../config/moves.js';
import { ensureAudio } from '../audio/sfx.js';
import { estimateSwipeDamage, findSwipedEnemy, resolveSwipeMove, SWIPE_MAX_HOLD_MS } from './swipe.js';

export function createInputManager({
  getGameState,
  getPlayer,
  getEnemies,
  getEnemyScreenBoxes,
  onToggleMoveList,
  onToggleDebugHitboxes,
  onToggleSkillTree,
  onToggleUpgrades,
  onDefeatConfirm,
  onStoryConfirm,
  onIntroComicSkip,
  sfx,
  vfx,
  swipeTrail
}) {
  const keys = {};
  const mouseButtons = { left: false, right: false, middle: false };
  const lastDirTap = { dir: 0, time: 0, wasBack: false };
  let lastWheelTime = 0;
  let activeSwipe = null;

  function isUiTarget(el) {
    return !!(el && el.closest && el.closest('button, .overlay-screen, .hud-center, .hud-hotbar, .hud-player-cluster, .hud-controls-bar, #touch-controls'));
  }

  function clearInputs() {
    Object.keys(keys).forEach((k) => { keys[k] = false; });
    mouseButtons.left = false;
    mouseButtons.right = false;
    mouseButtons.middle = false;
    activeSwipe = null;
    swipeTrail?.clear?.();
  }

  function resolveTargetContext(buttonType, points) {
    const player = getPlayer();
    const boxes = getEnemyScreenBoxes?.() || [];
    const hit = findSwipedEnemy(points, boxes);
    const crossedEnemy = hit ? hit.enemy : null;
    const crossedEnemyBox = hit ? hit.rect : null;
    const crossPoint = hit ? hit.crossPoint : null;

    let targetFacing = player ? player.facing : 1;
    if (player) {
      if (crossedEnemy && crossedEnemy.state !== 'DEAD') {
        targetFacing = crossedEnemy.pos.x >= player.pos.x ? 1 : -1;
      } else {
        const enemies = getEnemies?.() || [];
        let nearest = null;
        let bestDx = 5.5;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (e.state === 'DEAD') continue;
          const d = Math.abs(e.pos.x - player.pos.x);
          if (d < bestDx) {
            bestDx = d;
            nearest = e;
          }
        }
        if (nearest) {
          targetFacing = nearest.pos.x >= player.pos.x ? 1 : -1;
        } else if (points.length >= 2) {
          const dx = points[points.length - 1].x - points[0].x;
          if (Math.abs(dx) > 24) targetFacing = dx >= 0 ? 1 : -1;
        }
      }
    }

    const viewportMinDim = Math.min(window.innerWidth || 1280, window.innerHeight || 720);
    const result = resolveSwipeMove({
      button: buttonType,
      points,
      targetFacing,
      isGrounded: player ? player.isGrounded() : true,
      viewportMinDim
    });

    return {
      result,
      crossedEnemy,
      crossedEnemyBox,
      crossPoint,
      targetFacing
    };
  }

  function dispatchMouseAttack(moveKey, options, buttonType) {
    if (getGameState() !== 'PLAYING') return false;
    const player = getPlayer();
    if (!player) return false;
    if (['HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD'].includes(player.state)) return false;

    if (options?.fromClick && (player.clickCooldown > 0 || player.state === 'ATTACK')) {
      return false;
    }

    if (player.state === 'ROLL' || player.state === 'BACKFLIP' || player.state === 'FRONTFLIP') {
      if (buttonType === 'kick' || moveKey === 'ROLLDOWN_KICK') {
        player.resetSpinAngles();
        return player.startMove('ROLLDOWN_KICK', options);
      } else if (moveKey === 'METEOR_DIVE' && !player.isGrounded()) {
        player.resetSpinAngles();
        return player.startMove('METEOR_DIVE', options);
      }
      return false;
    }

    if (player.state === 'ATTACK') {
      player.inputBuffer = { type: 'swipe', moveKey, options };
      return true;
    }
    return player.startMove(moveKey, options);
  }

  function isHoldingHorizontal() {
    return !!(keys['KeyA'] || keys['ArrowLeft'] || keys['KeyD'] || keys['ArrowRight']);
  }

  function executePlayerComboAction(code) {
    const player = getPlayer();
    if (!player) return;

    if (code === 'KeyJ') {
      if (!player.isGrounded()) {
        player.startMove('AIR_PUNCH');
        return;
      }
      if (player.comboWindow > 0 && ['LOW_KICK', 'FRONT_KICK'].includes(player.currentMoveKey)) {
        player.startMove('ELBOW_SMASH');
        return;
      }
      if (player.comboWindow <= 0) player.punchStep = 0;
      const moveKey = PUNCH_CHAIN[player.punchStep % PUNCH_CHAIN.length];
      player.punchStep = (player.punchStep + 1) % PUNCH_CHAIN.length;
      player.startMove(moveKey);
      return;
    }

    if (code === 'KeyK') {
      if (!player.isGrounded()) {
        player.startMove('JUMP_KICK');
        return;
      }
      if (player.comboWindow > 0 && ['JAB', 'CROSS'].includes(player.currentMoveKey)) {
        player.startMove('FLYING_KNEE');
        return;
      }
      if (player.comboWindow > 0 && player.currentMoveKey === 'HOOK') {
        player.startMove('AXE_KICK');
        return;
      }
      if (player.comboWindow <= 0) player.kickStep = 0;
      const moveKey = KICK_CHAIN[player.kickStep % KICK_CHAIN.length];
      player.kickStep = (player.kickStep + 1) % KICK_CHAIN.length;
      player.startMove(moveKey);
      return;
    }

    if (code === 'KeyU') { player.startMove('UPPERCUT'); return; }
    if (code === 'KeyI') { player.startMove('SUPERMAN'); return; }
    if (code === 'KeyO') {
      player.startMove(player.isGrounded() ? 'DROP_KICK' : 'METEOR_DIVE');
      return;
    }
    if (code === 'KeyR') { player.startMove('ROLLDOWN_KICK'); return; }
    if (code === 'KeyQ') { player.startMove('HURRICANE_KICK'); return; }
    if (code === 'KeyE') { player.startMove('DRAGON_FLURRY'); return; }
    if (code === 'KeyH') { player.startMove('CHI_WAVE'); return; }
    if (code === 'KeyG') { player.startMove('RISING_DRAGON'); return; }
    if (code === 'KeyV') { player.startMove('EARTHSHAKER'); return; }
    if (code === 'KeyF') {
      if (!player.isGrounded() && player.unlockedSkills?.has('seismic_slam')) {
        player.startMove('SEISMIC_SLAM');
      } else if (player.unlockedSkills?.has('shoulder_throw')) {
        player.startMove('SHOULDER_THROW');
      } else {
        player.startMove('PALM_SHOVE');
      }
      return;
    }
  }

  function handleActionPress(code) {
    if (getGameState() !== 'PLAYING') return;
    const player = getPlayer();
    if (!player) return;
    if (['HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD'].includes(player.state)) return;

    // Rage ability activation (usable anytime there is rage in the bar, even mid-combo or mid-evade)
    if (code === 'KeyX') {
      player.activateRage();
      return;
    }

    // Chain into Rolldown Kick or Meteor Dive during a Roll, Backflip, or Frontflip
    if (player.state === 'ROLL' || player.state === 'BACKFLIP' || player.state === 'FRONTFLIP') {
      if (code === 'KeyK' || code === 'KeyR') {
        player.resetSpinAngles();
        player.startMove('ROLLDOWN_KICK');
      } else if (code === 'KeyO' && !player.isGrounded()) {
        player.resetSpinAngles();
        player.startMove('METEOR_DIVE');
      }
      return;
    }

    // Double-tap BACK -> Evade Roll Back | Double-tap FORWARD -> Frontflip Vault
    if (code === 'KeyA' || code === 'ArrowLeft' || code === 'KeyD' || code === 'ArrowRight') {
      const dir = (code === 'KeyA' || code === 'ArrowLeft') ? -1 : 1;
      const now = performance.now();
      if (
        now - lastDirTap.time < 270 &&
        lastDirTap.dir === dir &&
        player.isGrounded() &&
        ['IDLE', 'WALK', 'BLOCK', 'ATTACK'].includes(player.state)
      ) {
        if (lastDirTap.wasBack && player.rollCooldown <= 0) {
          lastDirTap.time = 0;
          player.startRollBack(dir);
          return;
        } else if (!lastDirTap.wasBack && player.flipCooldown <= 0) {
          lastDirTap.time = 0;
          player.startFrontflip(dir);
          return;
        }
      }
      lastDirTap.dir = dir;
      lastDirTap.time = now;
      lastDirTap.wasBack = (dir === -player.facing);
      return;
    }

    // Jump, Backflip, or Frontflip
    if (code === 'Space' && player.state !== 'ATTACK') {
      const holdingLeft = !!(keys['KeyA'] || keys['ArrowLeft']);
      const holdingRight = !!(keys['KeyD'] || keys['ArrowRight']);

      if (player.isGrounded()) {
        const enemies = getEnemies();
        let nearestEnemy = null;
        let bestDist = 7.5;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (e.state === 'DEAD') continue;
          const d = Math.abs(e.pos.x - player.pos.x);
          if (d < bestDist) {
            bestDist = d;
            nearestEnemy = e;
          }
        }

        const holdingBackFromFacing =
          (player.facing === 1 && holdingLeft) ||
          (player.facing === -1 && holdingRight);
        const holdingAwayFromEnemy = nearestEnemy && (
          (holdingLeft && nearestEnemy.pos.x > player.pos.x + 0.25) ||
          (holdingRight && nearestEnemy.pos.x < player.pos.x - 0.25)
        );

        if ((holdingLeft || holdingRight) && (holdingBackFromFacing || holdingAwayFromEnemy)) {
          player.startBackflip(holdingLeft ? -1 : 1);
        } else if ((holdingLeft || holdingRight) && player.state === 'BLOCK') {
          player.startFrontflip(holdingLeft ? -1 : 1);
        } else {
          player.setAirborne(9.5);
          player.state = 'JUMP';
          sfx.jump();
          vfx.spawnDust(player.pos, 6);
        }
      } else if (!player.airFlipUsed) {
        const holdingForward =
          (player.facing === 1 && holdingRight) ||
          (player.facing === -1 && holdingLeft);
        if (holdingForward) {
          player.startFrontflip(holdingRight ? 1 : -1);
        } else {
          const flipDir = holdingLeft ? -1 : (holdingRight ? 1 : -player.facing);
          player.startBackflip(flipDir);
        }
      }
      return;
    }

    // Block / Perfect Parry activation (L, C, or MMB — Shift is now Sprint!)
    if (code === 'KeyL' || code === 'KeyC') {
      if (player.isGrounded() && player.state !== 'ATTACK') {
        player.state = 'BLOCK';
        player.parryWindow = player.skillMods.parryWindow;
      }
      return;
    }

    // Combat moves (with input buffering during active attacks)
    if (['KeyJ', 'KeyK', 'KeyU', 'KeyI', 'KeyO', 'KeyR', 'KeyQ', 'KeyE', 'KeyH', 'KeyG', 'KeyV', 'KeyF'].includes(code)) {
      if (player.state === 'ATTACK') {
        player.inputBuffer = code;
      } else {
        executePlayerComboAction(code);
      }
    }
  }

  function finalizeActiveSwipe(endPoint = null) {
    if (!activeSwipe) return;
    const swipe = activeSwipe;
    activeSwipe = null;
    swipeTrail?.setActiveSwipe?.(null);

    if (getGameState() !== 'PLAYING') return;

    const pts = swipe.points;
    if (endPoint) {
      const last = pts[pts.length - 1];
      if (Math.hypot(endPoint.x - last.x, endPoint.y - last.y) >= 1) {
        pts.push(endPoint);
      }
    }

    const ctx = resolveTargetContext(swipe.buttonType, pts);
    const { result, crossedEnemy, crossPoint, targetFacing } = ctx;

    const moveDef = MOVES[result.moveKey];
    const damage = estimateSwipeDamage(moveDef, result.metrics, getPlayer());

    if (result.isSwipe) {
      swipeTrail?.commitSwipe?.({
        points: pts,
        button: swipe.buttonType,
        power: result.metrics.power,
        tier: result.metrics.tier,
        damage,
        moveName: moveDef ? moveDef.name : result.moveKey,
        crossPoint
      });
      dispatchMouseAttack(
        result.moveKey,
        {
          fromSwipe: true,
          swipeMetrics: result.metrics,
          targetEnemy: crossedEnemy,
          forcedFacing: targetFacing
        },
        swipe.buttonType
      );
    } else {
      const accepted = dispatchMouseAttack(
        result.moveKey,
        {
          fromClick: true,
          targetEnemy: crossedEnemy
        },
        swipe.buttonType
      );
      if (accepted) {
        const fallbackPt = endPoint || pts[pts.length - 1];
        swipeTrail?.spawnClickRing?.(fallbackPt.x, fallbackPt.y, swipe.buttonType, damage);
      }
    }
  }

  function updatePlayerControl(dt) {
    if (activeSwipe && activeSwipe.isSwipe && (performance.now() - activeSwipe.startTime) >= SWIPE_MAX_HOLD_MS) {
      finalizeActiveSwipe();
    }

    const player = getPlayer();
    if (!player || ['ATTACK', 'HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD', 'ROLL', 'BACKFLIP', 'FRONTFLIP'].includes(player.state)) {
      return;
    }

    const holdingBlock = !!(keys['KeyL'] || keys['KeyC'] || mouseButtons.middle);
    if (holdingBlock && player.isGrounded()) {
      player.state = 'BLOCK';
      player.vel.x *= 0.6;
      player.vel.z *= 0.6;
      player.runBlend = 0;
      player.sustainMoveTime = 0;
      return;
    } else if (player.state === 'BLOCK') {
      player.state = 'IDLE';
    }

    let mx = 0;
    let mz = 0;
    if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
    if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) mz += 1;

    const sprintHeld = !!(keys['ShiftLeft'] || keys['ShiftRight']);
    player.applyGroundMovement(mx, mz, sprintHeld, dt);
  }

  window.addEventListener('keydown', (e) => {
    const state = getGameState();
    if (state === 'DISABLED') return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F3', 'Tab'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'F3' && !e.repeat) {
      onToggleDebugHitboxes?.();
      return;
    }
    if ((state === 'PLAYING' || state === 'SKILL_TREE' || state === 'UPGRADES' || state === 'DEFEAT') && !e.repeat) {
      if (e.code === 'KeyT') {
        onToggleSkillTree?.();
        return;
      }
      if (e.code === 'KeyB' || e.code === 'Tab') {
        onToggleUpgrades?.();
        return;
      }
    }
    if (state === 'INTRO_COMIC' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') && !e.repeat) {
      onIntroComicSkip?.();
      return;
    }
    if (state === 'STORY' && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
      onStoryConfirm?.();
      return;
    }
    if (state === 'DEFEAT' && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
      onDefeatConfirm?.();
      return;
    }
    if (e.code === 'Escape' && !e.repeat) {
      onToggleMoveList?.();
      return;
    }
    if (!e.repeat) {
      keys[e.code] = true;
      handleActionPress(e.code);
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  window.addEventListener('contextmenu', (e) => {
    if (!isUiTarget(e.target)) e.preventDefault();
  });

  window.addEventListener('mousedown', (e) => {
    if (getGameState() !== 'PLAYING' || isUiTarget(e.target)) return;
    ensureAudio();

    if (e.button === 0 || e.button === 2) {
      const buttonType = e.button === 0 ? 'punch' : 'kick';
      if (e.button === 0) mouseButtons.left = true;
      else mouseButtons.right = true;
      activeSwipe = {
        buttonCode: e.button,
        buttonType,
        startTime: performance.now(),
        isSwipe: false,
        points: [{ x: e.clientX, y: e.clientY, t: performance.now() }],
        crossedEnemy: null,
        crossedEnemyBox: null,
        crossPoint: null
      };
    } else if (e.button === 1) {
      e.preventDefault();
      mouseButtons.middle = true;
      handleActionPress('KeyL');
    } else if (e.button === 3 || e.button === 4) {
      e.preventDefault();
      handleActionPress('KeyI');
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (!activeSwipe || getGameState() !== 'PLAYING') return;
    const pts = activeSwipe.points;
    const last = pts[pts.length - 1];
    if (Math.hypot(e.clientX - last.x, e.clientY - last.y) >= 4) {
      pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      if (pts.length > 120) pts.shift();
    }

    const ctx = resolveTargetContext(activeSwipe.buttonType, pts);
    activeSwipe.isSwipe = ctx.result.isSwipe;
    activeSwipe.crossedEnemy = ctx.crossedEnemy;
    activeSwipe.crossedEnemyBox = ctx.crossedEnemyBox;
    activeSwipe.crossPoint = ctx.crossPoint;

    if (ctx.result.metrics.isMaxCharged) {
      finalizeActiveSwipe();
      return;
    }

    const moveDef = MOVES[ctx.result.moveKey];
    const damage = estimateSwipeDamage(moveDef, ctx.result.metrics, getPlayer());
    swipeTrail?.setActiveSwipe?.({
      points: pts,
      button: activeSwipe.buttonType,
      isSwipe: ctx.result.isSwipe,
      power: ctx.result.metrics.power,
      tier: ctx.result.metrics.tier,
      damage,
      moveName: moveDef ? moveDef.name : ctx.result.moveKey,
      crossedEnemyBox: ctx.crossedEnemyBox,
      crossPoint: ctx.crossPoint
    });
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouseButtons.left = false;
    if (e.button === 2) mouseButtons.right = false;
    if (e.button === 1) mouseButtons.middle = false;

    if (!activeSwipe || e.button !== activeSwipe.buttonCode) return;
    finalizeActiveSwipe({ x: e.clientX, y: e.clientY, t: performance.now() });
  });

  window.addEventListener('blur', () => {
    clearInputs();
  });

  window.addEventListener('wheel', (e) => {
    if (getGameState() !== 'PLAYING' || isUiTarget(e.target)) return;
    const now = performance.now();
    if (now - lastWheelTime < 180) return;
    lastWheelTime = now;
    if (e.deltaY < 0) handleActionPress('KeyU');
    else if (e.deltaY > 0) handleActionPress('KeyO');
  }, { passive: true });

  // Touch bindings
  document.querySelectorAll('#touch-controls button').forEach((btn) => {
    const k = btn.dataset.key;
    const act = btn.dataset.action;
    const hold = btn.dataset.hold;
    btn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      ensureAudio();
      if (k) { keys[k] = true; handleActionPress(k); }
      if (act) handleActionPress(act);
      if (hold) { keys[hold] = true; handleActionPress(hold); }
    }, { passive: false });
    btn.addEventListener('touchend', (e) => {
      e.preventDefault();
      if (k) keys[k] = false;
      if (hold) keys[hold] = false;
    }, { passive: false });
  });

  return {
    keys,
    clearInputs,
    isHoldingHorizontal,
    executePlayerComboAction,
    updatePlayerControl
  };
}
