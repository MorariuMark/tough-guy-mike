// =========================================================================
// Sifu 3rd-Person Combat Engine
// Fluid Pak Mei Flow | Structure/Posture | Deflect/Parry | High & Low Avoid
// Takedowns | Directional Shove | Weapons | Crosshair Throw | Aging | 360° AI
// =========================================================================
import * as THREE from 'three';
import { PALETTES } from '../config/constants.js';
import {
  applySifuDeath,
  getAgingStats,
  SIFU_ARENA_RADIUS,
  SIFU_HEAVY_CHAIN,
  SIFU_LIGHT_CHAIN,
  SIFU_MOVES,
  SIFU_START_AGE,
  SIFU_TIMING,
  SIFU_WAVES
} from '../config/sifuConfig.js';
import { computeRageGainOnDeal, computeRageGainOnTaken } from '../config/rage.js';
import { createTracksuitFighterRig } from '../rendering/rigs.js';
import { createEnemyRig } from '../rendering/enemyRigs.js';
import { Fighter } from './fighter.js';
import { getFighterHurtbox, resolveAttacks, resolveBodySeparation } from './physics.js';

/**
 * Pure, testable Sifu damage/posture/deflect/avoid resolution.
 * Returns an event descriptor describing what happened.
 */
export function resolveSifuHit({
  target,
  attacker,
  move,
  amount,
  contactPos = null,
  onDeflect = null,
  onAvoid = null,
  onStructureBreak = null,
  onPlayerFatal = null,
  onShoveBowling = null,
  onWeaponUsed = null
}) {
  if (!target || target.state === 'DEAD' || target.state === 'TAKEDOWN') {
    return { outcome: 'ignored' };
  }
  if (target.invulnTimer > 0) {
    return { outcome: 'invuln' };
  }

  const sparkPos = contactPos || target.pos.clone().add(new THREE.Vector3(0, 1.25, 0));
  const attackHeight = move?.attackHeight || 'high';
  const fwd = attacker?.getForwardVector
    ? attacker.getForwardVector()
    : { x: Math.sin(attacker?.yaw || 0), z: Math.cos(attacker?.yaw || 0) };

  // 1. Directional Step-Dash invulnerability
  if (target.state === 'DASH') {
    target.ctx?.vfx?.showFloatingCallout?.(
      target.pos.clone().add(new THREE.Vector3(0, 2.05, 0)),
      'STEP DODGE',
      '#d8e2ff'
    );
    return { outcome: 'dash_dodge' };
  }

  // 2. High / Low Avoid (Spot Weave) — Sifu's signature defense!
  const matchedHighAvoid = target.state === 'AVOID_HIGH' && attackHeight !== 'low';
  const matchedLowAvoid = target.state === 'AVOID_LOW' && attackHeight === 'low';
  if (matchedHighAvoid || matchedLowAvoid) {
    const structRelief = matchedLowAvoid ? 26 : 22;
    target.structure = Math.max(0, target.structure - structRelief);
    target.counterWindow = 0.95;
    target.invulnTimer = Math.max(target.invulnTimer, 0.18);
    target.ctx?.sfx?.avoid?.();
    target.ctx?.vfx?.spawnShockwave?.(
      target.pos.clone().add(new THREE.Vector3(0, 0.9, 0)),
      matchedLowAvoid ? 0x00e5ff : 0x38ff7a,
      1.8
    );
    target.ctx?.vfx?.showFloatingCallout?.(
      target.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
      matchedLowAvoid ? 'LOW AVOID! COUNTER!' : 'AVOID! COUNTER!',
      matchedLowAvoid ? '#00e5ff' : '#38ff7a'
    );
    onAvoid?.({ target, attacker, kind: matchedLowAvoid ? 'low' : 'high' });
    return { outcome: matchedLowAvoid ? 'avoid_low' : 'avoid_high' };
  }

  // 3. Guard & Easy Parry / Deflect
  // Player RMB reliably blocks ALL attacks (high, low, heavy) with 0 HP damage & never breaks guard!
  if (target.isPlayer && target.state === 'BLOCK') {
    if (target.parryWindow > 0) {
      target.counterWindow = 1.0;

      const reflectStruct = Math.round((move?.structureDamage || 24) * 1.65 + 22);
      attacker.structure = Math.min(attacker.maxStructure, attacker.structure + reflectStruct);
      attacker.structureRecoverTimer = SIFU_TIMING.structureRecoverDelay;

      target.ctx?.sfx?.deflect?.();
      target.ctx?.triggerHitstop?.(0.045);
      target.ctx?.addCameraShake?.(0.2);
      target.ctx?.vfx?.spawnSparks?.(sparkPos, 0xffd166, 20, 9.0);
      target.ctx?.vfx?.spawnShockwave?.(sparkPos, 0x00f5ff, 2.4);
      target.ctx?.vfx?.showFloatingCallout?.(
        target.pos.clone().add(new THREE.Vector3(0, 2.3, 0)),
        'PARRY!',
        '#ffd166'
      );

      attacker.currentMove = null;
      attacker.currentMoveKey = null;
      attacker.moveWindupTimer = 0;
      attacker.pendingMoveLaunch = false;
      attacker.prevEffectorPos = null;
      attacker.comboQueue = [];
      attacker.vel.x = -fwd.x * 4.2;
      attacker.vel.z = -fwd.z * 4.2;

      if (attacker.structure >= attacker.maxStructure) {
        attacker.state = 'STAGGERED';
        attacker.staggerTimer = SIFU_TIMING.staggerDuration;
        target.ctx?.sfx?.structureBreak?.();
        target.ctx?.vfx?.spawnShockwave?.(attacker.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xffbe0b, 3.2);
        target.ctx?.vfx?.showFloatingCallout?.(
          attacker.pos.clone().add(new THREE.Vector3(0, 2.4, 0)),
          'STAGGERED! [F / LMB]',
          '#ffd166'
        );
        onStructureBreak?.({ broken: attacker, breaker: target });
      } else {
        attacker.state = 'HITSTUN';
        attacker.stateTimer = 0.8;
      }

      onDeflect?.({ target, attacker, reflectStruct });
      return { outcome: 'deflect' };
    }

    // Forgiving standard Block: 0 HP damage, never breaks player guard!
    const kb = (move?.knockback || 2.0) * 0.25;
    target.vel.x = fwd.x * kb;
    target.vel.z = fwd.z * kb;
    target.ctx?.sfx?.block?.();
    target.ctx?.vfx?.spawnSparks?.(sparkPos, 0xd8e2ff, 8, 4.4);
    target.ctx?.vfx?.showFloatingCallout?.(
      target.pos.clone().add(new THREE.Vector3(0, 2.05, 0)),
      'BLOCKED',
      '#c8d6ff'
    );
    return { outcome: 'block' };
  }

  // Enemy Block (shattered automatically by heavy / unblockable LMB combo finishers #4 & #5, or Aggression Rage!)
  const ignoreEnemyBlock = !target.isPlayer && attacker?.isPlayer && attacker.hasRageEffect?.('ignoreEnemyBlock');
  if (!target.isPlayer && target.state === 'BLOCK' && ignoreEnemyBlock) {
    target.ctx?.sfx?.structureBreak?.();
    target.ctx?.vfx?.spawnSparks?.(sparkPos, 0xff3b20, 16, 8.2);
    target.ctx?.vfx?.showFloatingCallout?.(
      target.pos.clone().add(new THREE.Vector3(0, 2.4, 0)),
      'BLOCK PIERCED!',
      '#ff3b20'
    );
  } else if (!target.isPlayer && target.state === 'BLOCK' && !move?.unblockable && !move?.heavy) {
    attacker?.gainRage?.(computeRageGainOnDeal(amount, { heavy: !!move?.heavy, blocked: true }));
    const blockStruct = move?.blockStructureDamage || 16;
    target.structure = Math.min(target.maxStructure, target.structure + blockStruct);
    target.structureRecoverTimer = SIFU_TIMING.structureRecoverDelay;

    const kb = (move?.knockback || 2.0) * 0.35;
    target.vel.x = fwd.x * kb;
    target.vel.z = fwd.z * kb;

    target.ctx?.sfx?.block?.();
    target.ctx?.vfx?.spawnSparks?.(sparkPos, 0xd8e2ff, 9, 4.8);

    if (target.structure >= target.maxStructure) {
      target.ctx?.sfx?.structureBreak?.();
      target.ctx?.triggerHitstop?.(0.045);
      target.ctx?.addCameraShake?.(0.24);
      target.ctx?.vfx?.spawnShockwave?.(target.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xff5a36, 3.0);
      target.state = 'STAGGERED';
      target.staggerTimer = SIFU_TIMING.staggerDuration;
      target.ctx?.vfx?.showFloatingCallout?.(
        target.pos.clone().add(new THREE.Vector3(0, 2.4, 0)),
        'GUARD BREAK! [F / LMB]',
        '#ffd166'
      );
      onStructureBreak?.({ broken: target, breaker: attacker });
      return { outcome: 'guard_break' };
    }

    target.ctx?.vfx?.showFloatingCallout?.(
      target.pos.clone().add(new THREE.Vector3(0, 2.05, 0)),
      'GUARD',
      '#c8d6ff'
    );
    return { outcome: 'block' };
  }

  // Heavy / Unblockable player hit against a blocking enemy breaks their guard cleanly
  if (!target.isPlayer && target.state === 'BLOCK' && (move?.unblockable || move?.heavy)) {
    target.ctx?.sfx?.structureBreak?.();
    target.ctx?.vfx?.showFloatingCallout?.(
      target.pos.clone().add(new THREE.Vector3(0, 2.4, 0)),
      'GUARD CRUSH!',
      '#ff9f1c'
    );
  }

  // 4. Direct Hit
  const dmg = Math.max(1, Math.round(amount));
  const wepStructMult = (attacker?.isPlayer && attacker?.weapon && !move?.isThrown) ? attacker.weapon.structureBonus : 1.0;
  const structDmg = Math.round((move?.structureDamage || 16) * wepStructMult);

  target.hp = Math.max(0, target.hp - dmg);
  if (!target.isPlayer && attacker?.isPlayer) {
    attacker.gainRage?.(computeRageGainOnDeal(dmg, { heavy: !!move?.heavy, blocked: false }));
  } else if (target.isPlayer) {
    target.gainRage?.(computeRageGainOnTaken(dmg, { blocked: false }));
  }
  if (!target.isPlayer) {
    target.structure = Math.min(target.maxStructure, target.structure + structDmg);
    target.structureRecoverTimer = SIFU_TIMING.structureRecoverDelay;
  }
  target.flashTimer = 0.12;
  target.flashOverride = 'hit';
  target.currentMove = null;
  target.currentMoveKey = null;
  target.moveWindupTimer = 0;
  target.pendingMoveLaunch = false;
  target.prevEffectorPos = null;
  target.comboQueue = [];

  if (attacker?.isPlayer && attacker?.weapon && !move?.isThrown) {
    onWeaponUsed?.(attacker);
  }

  // Snappy beat-'em-up impact feedback (ultra-fast hitstop so LMB spam feels silky!)
  if (move?.heavy || move?.isThrown || dmg >= 22) {
    if (attacker?.isPlayer && (attacker?.weapon || move?.isThrown)) target.ctx?.sfx?.weaponHit?.();
    else target.ctx?.sfx?.hitHeavy?.();
    target.ctx?.triggerHitstop?.(0.04);
    target.ctx?.addCameraShake?.(0.24);
    target.ctx?.vfx?.spawnSparks?.(sparkPos, move?.trailColor || 0xffbe0b, 20, 8.6);
    target.ctx?.vfx?.spawnImpactFlash?.(sparkPos, move?.trailColor || 0xffbe0b, 1.15);
    target.ctx?.vfx?.spawnShockwave?.(sparkPos, move?.trailColor || 0xffbe0b, 2.1);
  } else {
    if (attacker?.isPlayer && attacker?.weapon) target.ctx?.sfx?.weaponHit?.();
    else target.ctx?.sfx?.hitLight?.();
    target.ctx?.triggerHitstop?.(0.02);
    target.ctx?.addCameraShake?.(0.11);
    target.ctx?.vfx?.spawnSparks?.(sparkPos, 0xffd166, 11, 6.0);
  }

  target.ctx?.vfx?.showFloatingCallout?.(
    target.pos.clone().add(new THREE.Vector3(0, 2.0, 0)),
    `-${dmg}`,
    attacker?.isPlayer ? '#ffbe0b' : '#ff2a55'
  );

  if (attacker?.isPlayer) {
    target.ctx?.onPlayerHit?.(target, move?.heavy ? 180 : 100);
  }

  // Fatal blow check
  if (target.hp <= 0) {
    if (target.isPlayer && onPlayerFatal) {
      const revived = onPlayerFatal(target, attacker);
      if (revived) return { outcome: 'revived' };
    }
    target.die(attacker);
    return { outcome: 'ko' };
  }

  // Shove / Palm Push crowd bowling
  if (move?.isShove && !target.isPlayer) {
    target.ctx?.sfx?.shove?.();
    onShoveBowling?.(target, fwd);
  }

  // Enemy Structure Break -> STAGGERED (Takedown Window!)
  if (!target.isPlayer && target.structure >= target.maxStructure && target.state !== 'STAGGERED') {
    target.state = 'STAGGERED';
    target.staggerTimer = SIFU_TIMING.staggerDuration;
    target.vel.x = fwd.x * 2.5;
    target.vel.z = fwd.z * 2.5;
    target.ctx?.sfx?.structureBreak?.();
    target.ctx?.triggerHitstop?.(0.045);
    target.ctx?.vfx?.spawnShockwave?.(target.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xffd166, 3.0);
    target.ctx?.vfx?.showFloatingCallout?.(
      target.pos.clone().add(new THREE.Vector3(0, 2.45, 0)),
      'STAGGERED! [F / LMB]',
      '#ffd166'
    );
    onStructureBreak?.({ broken: target, breaker: attacker });
    return { outcome: 'structure_break' };
  }

  // Knockdown (Sweep / Launcher) vs Stun / Hitstun
  const kb = move?.knockback || 2.2;
  if (move?.isSweep || (move?.launchY || 0) > 2.4) {
    target.state = 'LAUNCHED';
    target.launchedTimer = 0;
    target.bounceCount = 0;
    target.vel.x = fwd.x * Math.max(2.6, kb * 0.72);
    target.vel.z = fwd.z * Math.max(2.6, kb * 0.72);
    target.setAirborne(Math.max(4.0, move?.launchY || 4.4));
    target.groundBouncePending = !!move?.groundBounce;
  } else {
    target.state = 'HITSTUN';
    target.stateTimer = move?.causesStun || (move?.heavy ? 0.5 : 0.32);
    target.vel.x = fwd.x * kb;
    target.vel.z = fwd.z * kb;
  }

  return { outcome: 'hit' };
}

/**
 * Attaches a 3D improvised weapon mesh to the fighter's right hand effector.
 */
function attachWeaponVisual(fighter, weaponDef) {
  detachWeaponVisual(fighter);
  if (!fighter?.rig?.effectors?.handR || !weaponDef) return;
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(weaponDef.radius, weaponDef.radius * 1.08, weaponDef.length, 8),
    new THREE.MeshLambertMaterial({ color: weaponDef.color })
  );
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(0, -0.02, weaponDef.length * 0.32);
  mesh.castShadow = true;
  fighter.rig.effectors.handR.add(mesh);
  fighter.weaponMesh = mesh;
}

function detachWeaponVisual(fighter) {
  if (fighter?.weaponMesh && fighter?.rig?.effectors?.handR) {
    fighter.rig.effectors.handR.remove(fighter.weaponMesh);
  }
  if (fighter) fighter.weaponMesh = null;
}

/**
 * 360° Sifu Open Field Enemy AI — lively continuous strafing, circling,
 * short chain link delays, and crisp telegraphed martial arts combos.
 */
export function updateSifuEnemyAI({
  enemy,
  player,
  enemies,
  isPrimary,
  slotIndex,
  slotTotal,
  waveCfg,
  globalCooldown,
  onEnemyAttack,
  dt = 0.016
}) {
  if (!enemy || !player || player.state === 'DEAD') {
    if (enemy && enemy.state === 'WALK') enemy.state = 'IDLE';
    return;
  }
  if (['ATTACK', 'HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'STAGGERED', 'TAKEDOWN', 'DEAD'].includes(enemy.state)) {
    return;
  }

  // Initialize persistent strafe state so enemies never freeze in place
  if (typeof enemy.strafeDir !== 'number') {
    enemy.strafeDir = Math.random() < 0.5 ? -1 : 1;
    enemy.strafeSwitchTimer = 1.6 + Math.random() * 1.2;
    enemy.aiBlockCalmTimer = 0;
  }
  enemy.strafeSwitchTimer -= dt;
  if (enemy.strafeSwitchTimer <= 0) {
    enemy.strafeDir *= -1;
    enemy.strafeSwitchTimer = 1.6 + Math.random() * 1.2;
  }

  const dx = player.pos.x - enemy.pos.x;
  const dz = player.pos.z - enemy.pos.z;
  const dist = Math.hypot(dx, dz);
  const nx = dist > 0.01 ? dx / dist : 0;
  const nz = dist > 0.01 ? dz / dist : 1;
  // Perpendicular tangent for smooth lateral circling/strafing
  const tx = -nz * enemy.strafeDir;
  const tz = nx * enemy.strafeDir;
  enemy.facePoint(player.pos.x, player.pos.z);

  // Resume queued combo string if enemy is mid-chain and within lunge reach
  if (enemy.comboQueue && enemy.comboQueue.length > 0) {
    if (dist > 3.2) {
      enemy.comboQueue = [];
    } else if (enemy.aiCooldown <= 0) {
      const nextMove = enemy.comboQueue.shift();
      enemy.startMove(nextMove, { targetEnemy: player });
      if (enemy.comboQueue.length > 0) {
        // Fast combo link between strikes in the same chain!
        enemy.aiCooldown = 0.12;
      } else {
        // Longer recovery pause only AFTER finishing the full combo chain
        enemy.aiCooldown = enemy.isBoss
          ? (0.65 + Math.random() * 0.35)
          : (0.78 + Math.random() * 0.45);
      }
      return;
    }
  }

  // Give player breathing space while knocked down or executing a takedown (keep circling actively)
  if (player.state === 'KNOCKDOWN' || player.state === 'GETUP' || player.state === 'TAKEDOWN') {
    if (dist < 3.6) {
      enemy.vel.x = (-nx * 0.65 + tx * 0.75) * enemy.speed * 0.68;
      enemy.vel.z = (-nz * 0.65 + tz * 0.75) * enemy.speed * 0.68;
    } else {
      enemy.vel.x = tx * enemy.speed * 0.52;
      enemy.vel.z = tz * enemy.speed * 0.52;
    }
    enemy.runBlend = 0.15;
    enemy.state = 'WALK';
    return;
  }

  // Drop guard early if player stops attacking so enemies don't stand frozen blocking
  if (enemy.state === 'BLOCK') {
    if (player.state !== 'ATTACK') {
      enemy.aiBlockCalmTimer = (enemy.aiBlockCalmTimer || 0) + dt;
    } else {
      enemy.aiBlockCalmTimer = 0;
    }
    if (enemy.aiCooldown <= 0 || enemy.aiBlockCalmTimer > 0.25) {
      enemy.state = 'IDLE';
      enemy.aiBlockCalmTimer = 0;
    }
    return;
  }

  // Rare defensive guard so LMB brawling stays fun & aggressive
  if (
    player.state === 'ATTACK' &&
    dist < 2.25 &&
    enemy.aiCooldown < 0.22 &&
    enemy.structure < enemy.maxStructure * 0.75 &&
    Math.random() < (enemy.isBoss ? 0.1 : 0.04)
  ) {
    enemy.state = 'BLOCK';
    enemy.aiCooldown = 0.34;
    enemy.aiBlockCalmTimer = 0;
    return;
  }

  // Non-primary enemies continuously prowl & orbit closer around Mike
  if (!isPrimary) {
    const desiredRadius = enemy.isBoss ? 3.2 : 3.3 + (slotIndex % 2) * 0.85;
    const baseAngle =
      (slotIndex / Math.max(1, slotTotal)) * Math.PI * 2 +
      enemy.animTime * 0.55 * (slotIndex % 2 === 0 ? 1 : -1);
    const targetX = player.pos.x + Math.sin(baseAngle) * desiredRadius;
    const targetZ = player.pos.z + Math.cos(baseAngle) * desiredRadius;
    const toSlotX = targetX - enemy.pos.x;
    const toSlotZ = targetZ - enemy.pos.z;
    const slotDist = Math.hypot(toSlotX, toSlotZ);
    const slotPullX = slotDist > 0.1 ? toSlotX / slotDist : 0;
    const slotPullZ = slotDist > 0.1 ? toSlotZ / slotDist : 0;
    const radialBias = dist > desiredRadius + 0.8 ? 0.55 : dist < desiredRadius - 0.7 ? -0.45 : 0.0;

    // Blend orbiting tangent + slot pull so they never stall at slotDist <= 0.55
    const moveX = slotPullX * 0.55 + tx * 0.65 + nx * radialBias;
    const moveZ = slotPullZ * 0.55 + tz * 0.65 + nz * radialBias;
    const moveLen = Math.max(0.01, Math.hypot(moveX, moveZ));
    enemy.vel.x = (moveX / moveLen) * enemy.speed * 0.74;
    enemy.vel.z = (moveZ / moveLen) * enemy.speed * 0.74;
    enemy.runBlend = dist > 5.5 ? 0.6 : 0.2;
    enemy.state = 'WALK';
    return;
  }

  // Primary attacker closes into close-quarters martial arts / weapon range
  const isWeaponCarrier = [
    'skater', 'shielder', 'acrobat', 'bladesman', 'thrower',
    'boxer', 'grappler', 'juggernaut', 'toxifier', 'lurker',
    'spiker', 'switchman', 'stoker'
  ].includes(enemy.archetype);
  const strikeRange = enemy.isBoss ? 1.85 : isWeaponCarrier ? 1.8 : 1.6;
  if (dist > strikeRange) {
    const sprint = dist > 4.4;
    enemy.vel.x = nx * enemy.speed * (sprint ? 1.24 : 1.02) + tx * enemy.speed * 0.12;
    enemy.vel.z = nz * enemy.speed * (sprint ? 1.24 : 1.02) + tz * enemy.speed * 0.12;
    enemy.runBlend = sprint ? 0.88 : 0.28;
    enemy.state = 'WALK';
  } else {
    const activeAttackers = enemies.filter((e) => e.state === 'ATTACK').length;
    const maxAtk = waveCfg?.maxAttackers || 2;
    if (enemy.aiCooldown <= 0 && activeAttackers < maxAtk && globalCooldown <= 0) {
      let chains = [
        ['ENEMY_JAB', 'ENEMY_CROSS'],
        ['ENEMY_JAB', 'ENEMY_HEAVY_HOOK'],
        ['ENEMY_CROSS']
      ];
      if (enemy.archetype === 'kickboxer') {
        chains = [
          ['ENEMY_JAB', 'ENEMY_LOW_SWEEP'],
          ['ENEMY_ROUNDHOUSE', 'ENEMY_LOW_SWEEP'],
          ['ENEMY_ROUNDHOUSE', 'ENEMY_HEAVY_AXE']
        ];
      } else if (enemy.archetype === 'striker') {
        chains = [
          ['ENEMY_JAB', 'ENEMY_CROSS', 'ENEMY_SPIN_KICK'],
          ['ENEMY_LOW_SWEEP', 'ENEMY_ROUNDHOUSE'],
          ['ENEMY_CROSS', 'ENEMY_HEAVY_HOOK']
        ];
      } else if (enemy.archetype === 'skater') {
        chains = [
          ['ENEMY_BAT_SWING', 'ENEMY_LOW_SWEEP'],
          ['ENEMY_BAT_SWING', 'ENEMY_BAT_SWING'],
          ['ENEMY_JAB', 'ENEMY_BAT_SWING']
        ];
      } else if (enemy.archetype === 'shielder') {
        chains = [
          ['ENEMY_SHIELD_CHARGE'],
          ['ENEMY_CROSS', 'ENEMY_SHIELD_CHARGE'],
          ['ENEMY_HEAVY_HOOK', 'ENEMY_HEAVY_AXE']
        ];
      } else if (enemy.archetype === 'acrobat') {
        chains = [
          ['ENEMY_VOLT_SLAM'],
          ['ENEMY_JAB', 'ENEMY_VOLT_SLAM'],
          ['ENEMY_ROUNDHOUSE', 'ENEMY_LOW_SWEEP']
        ];
      } else if (enemy.archetype === 'bladesman') {
        chains = [
          ['ENEMY_KATANA_SLASH', 'ENEMY_IAIDO_SLASH'],
          ['ENEMY_KATANA_SLASH', 'ENEMY_SPIN_KICK'],
          ['ENEMY_IAIDO_SLASH']
        ];
      } else if (enemy.archetype === 'thrower') {
        chains = [
          ['ENEMY_CROWBAR_SWING', 'ENEMY_HEAVY_HOOK'],
          ['ENEMY_CROWBAR_SWING', 'ENEMY_CROSS'],
          ['ENEMY_LOW_SWEEP', 'ENEMY_CROWBAR_SWING']
        ];
      } else if (enemy.archetype === 'boxer') {
        chains = [
          ['ENEMY_BOXER_FLURRY', 'ENEMY_CROSS'],
          ['ENEMY_JAB', 'ENEMY_BOXER_FLURRY'],
          ['ENEMY_CROSS', 'ENEMY_HEAVY_HOOK']
        ];
      } else if (enemy.archetype === 'grappler') {
        chains = [
          ['ENEMY_CHAIN_LARIAT'],
          ['ENEMY_HEAVY_HOOK', 'ENEMY_CHAIN_LARIAT'],
          ['ENEMY_CROSS', 'ENEMY_HEAVY_AXE']
        ];
      } else if (enemy.archetype === 'juggernaut') {
        chains = [
          ['ENEMY_MAUL_QUAKE'],
          ['ENEMY_HEAVY_HOOK', 'ENEMY_MAUL_QUAKE'],
          ['ENEMY_HEAVY_AXE']
        ];
      } else if (enemy.archetype === 'toxifier') {
        chains = [
          ['ENEMY_SLUDGE_SWEEP', 'ENEMY_CROSS'],
          ['ENEMY_SLUDGE_SWEEP', 'ENEMY_LOW_SWEEP'],
          ['ENEMY_JAB', 'ENEMY_SLUDGE_SWEEP']
        ];
      } else if (enemy.archetype === 'lurker') {
        chains = [
          ['ENEMY_LURKER_POUNCE'],
          ['ENEMY_LOW_SWEEP', 'ENEMY_LURKER_POUNCE'],
          ['ENEMY_JAB', 'ENEMY_SPIN_KICK']
        ];
      } else if (enemy.archetype === 'spiker') {
        chains = [
          ['ENEMY_SPIKE_DRIVER'],
          ['ENEMY_HEAVY_HOOK', 'ENEMY_SPIKE_DRIVER'],
          ['ENEMY_CROSS', 'ENEMY_HEAVY_AXE']
        ];
      } else if (enemy.archetype === 'switchman') {
        chains = [
          ['ENEMY_LANTERN_WHIP', 'ENEMY_LOW_SWEEP'],
          ['ENEMY_LANTERN_WHIP', 'ENEMY_CROSS'],
          ['ENEMY_JAB', 'ENEMY_LANTERN_WHIP']
        ];
      } else if (enemy.archetype === 'stoker') {
        chains = [
          ['ENEMY_STEAM_CHARGE'],
          ['ENEMY_HEAVY_HOOK', 'ENEMY_STEAM_CHARGE'],
          ['ENEMY_CROSS', 'ENEMY_HEAVY_AXE']
        ];
      } else if (enemy.archetype === 'elite') {
        chains = [
          ['ENEMY_JAB', 'ENEMY_CROSS', 'ENEMY_HEAVY_HOOK'],
          ['ENEMY_ROUNDHOUSE', 'ENEMY_LOW_SWEEP'],
          ['ENEMY_CROSS', 'ENEMY_HEAVY_AXE']
        ];
      } else if (enemy.archetype === 'boss') {
        chains = [
          ['ENEMY_JAB', 'ENEMY_LOW_SWEEP', 'ENEMY_HEAVY_AXE'],
          ['ENEMY_CROSS', 'ENEMY_ROUNDHOUSE', 'ENEMY_SPIN_KICK'],
          ['ENEMY_JAB', 'ENEMY_CROSS', 'ENEMY_HEAVY_HOOK']
        ];
      }

      const chain = chains[Math.floor(Math.random() * chains.length)].slice();
      const firstMove = chain.shift();
      enemy.comboQueue = chain;
      enemy.startMove(firstMove, { targetEnemy: player });
      if (chain.length > 0) {
        // Short link delay for combo follow-ups
        enemy.aiCooldown = 0.12;
      } else {
        enemy.aiCooldown = enemy.isBoss
          ? (0.68 + Math.random() * 0.35)
          : (0.82 + Math.random() * 0.45);
      }
      onEnemyAttack(waveCfg?.globalGap || 0.5);
    } else {
      // Never stand frozen in IDLE while waiting in range — prowl & strafe laterally!
      const radialAdjust = dist < strikeRange * 0.72 ? -0.35 : dist > strikeRange * 0.95 ? 0.25 : 0.0;
      const sx = tx + nx * radialAdjust;
      const sz = tz + nz * radialAdjust;
      const sl = Math.max(0.01, Math.hypot(sx, sz));
      enemy.vel.x = (sx / sl) * enemy.speed * 0.58;
      enemy.vel.z = (sz / sl) * enemy.speed * 0.58;
      enemy.runBlend = 0.15;
      enemy.state = 'WALK';
    }
  }
}

/**
 * Full Sifu Third-Person Mode Controller.
 * Manages state, player/enemies, Aging, Waves, Weapons, Crosshair Throws & Input.
 */
export function createSifuModeController({
  scene,
  camera,
  canvas,
  sifuCamera,
  openFieldStage,
  sfx,
  vfx,
  onBanner,
  onMoveCallout,
  onVictory,
  onDefeat,
  onTogglePause,
  onToggleDebug
}) {
  let active = false;
  let player = null;
  let enemies = [];
  let lockedTarget = null;
  let lastHitEnemy = null;

  // Sifu progression & stats
  let waveIdx = 0;
  let waveClearTimer = 0;
  let age = SIFU_START_AGE;
  let deathCounter = 0;
  let avoidSlowTimer = 0;
  let hitstopTimer = 0;
  let cameraShake = 0;
  let enemyGlobalCooldown = 0;

  let score = 0;
  let comboCount = 0;
  let comboTimer = 0;
  let maxCombo = 0;
  let stats = {
    deflects: 0,
    avoids: 0,
    takedowns: 0,
    kos: 0
  };

  // Cinematic takedown state
  let takedownState = null;

  // Shoved flying enemies (crowd bowling)
  const bowlingEnemies = new Set();

  // MMB Throwing Crosshair & 3D Projectile system
  let aimingThrow = false;
  let mmbDownTime = 0;
  let mmbOpenedThisPress = false;
  let throwCooldown = 0;
  const thrownProjectiles = [];
  const raycaster = new THREE.Raycaster();
  const ndcCenter = new THREE.Vector2(0, 0);
  const stoneGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x9b9588 });

  // Input state (isolated to Sifu mode)
  const keys = {};
  let guardHeld = false;
  let isDraggingOrbit = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  function triggerHitstop(sec) {
    hitstopTimer = Math.max(hitstopTimer, sec);
  }

  function addCameraShake(amt) {
    cameraShake = Math.min(1.0, cameraShake + amt);
  }

  function cancelAttackForDefense() {
    if (!player || player.state !== 'ATTACK') return;
    player.currentMove = null;
    player.currentMoveKey = null;
    player.moveWindupTimer = 0;
    player.moveWindupDuration = 0;
    player.pendingMoveLaunch = false;
    player.activeMoveTarget = null;
    player.prevEffectorPos = null;
    player.inputBuffer = null;
  }

  function clearProjectiles() {
    while (thrownProjectiles.length > 0) {
      const pr = thrownProjectiles.pop();
      scene.remove(pr.mesh);
    }
  }

  function handlePlayerFatal(p) {
    const res = applySifuDeath(age, deathCounter);
    if (res.diedPermanently) {
      age = res.newAge;
      deathCounter = res.newDeathCounter;
      return false; // Let normal die() run -> Defeat screen
    }

    // TALISMAN REVIVAL!
    age = res.newAge;
    deathCounter = res.newDeathCounter;
    const ag = res.stats;
    p.maxHp = ag.maxHp;
    p.hp = ag.maxHp;
    p.maxStructure = ag.maxStructure;
    p.structure = 0;
    p.sifuDmgMult = ag.dmgMult;
    p.state = 'IDLE';
    p.grounded = true;
    p.pos.y = 0;
    p.vel.set(0, 0, 0);
    p.invulnTimer = 2.0;
    p.flashTimer = 0.5;
    p.flashOverride = 'secondwind';
    aimingThrow = false;

    sfx.ageUp();
    triggerHitstop(0.14);
    addCameraShake(0.45);
    vfx.spawnShockwave(p.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 0xffd166, 6.2);
    vfx.spawnSparks(p.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xffd166, 30, 10.0);
    vfx.spawnScreenFlash('rgba(255, 209, 102, 0.34)', 220);

    // Push surrounding enemies back on revival
    enemies.forEach((e) => {
      if (e.state === 'DEAD') return;
      const dx = e.pos.x - p.pos.x;
      const dz = e.pos.z - p.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 5.5 && d > 0.01) {
        e.vel.x = (dx / d) * 9.5;
        e.vel.z = (dz / d) * 9.5;
        e.state = 'HITSTUN';
        e.stateTimer = 0.8;
        e.currentMove = null;
        e.comboQueue = [];
      }
    });

    onBanner?.(
      `TALISMAN REVIVAL · AGE ${age}`,
      `DEATH COUNTER +${deathCounter} · DMG ${Math.round(ag.dmgMult * 100)}% · MAX HP ${ag.maxHp}`,
      2.6
    );
    return true;
  }

  function handleWeaponUsed(attacker) {
    if (!attacker.weapon) return;
    attacker.weapon.durabilityLeft--;
    if (attacker.weapon.durabilityLeft <= 0) {
      const name = attacker.weapon.name;
      attacker.weapon = null;
      detachWeaponVisual(attacker);
      sfx.weaponBreak();
      vfx.spawnDebris(attacker.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), [0xc98b4b, 0xffe07d, 0x705030], 14, 6.5);
      vfx.showFloatingCallout(
        attacker.pos.clone().add(new THREE.Vector3(0, 2.35, 0)),
        `${name} BROKE!`,
        '#ff9f1c'
      );
    }
  }

  function sifuDamageCallback(target, amount, attacker, move, contactPos) {
    resolveSifuHit({
      target,
      attacker,
      move,
      amount,
      contactPos,
      onDeflect: () => {
        stats.deflects++;
        score += 220;
        onMoveCallout?.('DEFLECT! COUNTER [LMB] OR SHOVE [R]');
      },
      onAvoid: ({ kind }) => {
        stats.avoids++;
        score += 180;
        avoidSlowTimer = 0.14;
        onMoveCallout?.(kind === 'low' ? 'LOW AVOID! COUNTER [LMB]!' : 'HIGH AVOID! COUNTER [LMB]!');
      },
      onStructureBreak: ({ broken }) => {
        if (!broken.isPlayer) {
          score += 250;
          onMoveCallout?.('STRUCTURE BROKEN! PRESS [F] FOR TAKEDOWN!');
        }
      },
      onPlayerFatal: handlePlayerFatal,
      onShoveBowling: (shovedEnemy) => {
        bowlingEnemies.add(shovedEnemy);
      },
      onWeaponUsed: handleWeaponUsed
    });
  }

  const fighterCtx = {
    scene,
    sfx,
    vfx,
    getEnemies: () => enemies,
    triggerHitstop,
    addCameraShake,
    onMoveCallout: (text) => onMoveCallout?.(text),
    onPlayerHit: (enemy, pts) => {
      lastHitEnemy = enemy;
      comboCount++;
      comboTimer = 2.6;
      if (comboCount > maxCombo) maxCombo = comboCount;
      score += pts + comboCount * 20;
    },
    onEnemyKilled: (enemy) => {
      stats.kos++;
      score += enemy.isBoss ? 2500 : enemy.isElite ? 900 : 400;
      if (player && player.state !== 'DEAD') {
        player.hp = Math.min(player.maxHp, player.hp + SIFU_TIMING.koHeal);
        vfx.showFloatingCallout(
          player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
          `K.O.! +${SIFU_TIMING.koHeal} HP`,
          '#38ff7a'
        );
      }
      if (lockedTarget === enemy) lockedTarget = null;
      if (enemy.isElite && deathCounter > 0) {
        deathCounter = Math.max(0, deathCounter - 1);
        vfx.showFloatingCallout(
          player.pos.clone().add(new THREE.Vector3(0, 2.55, 0)),
          `DEATH COUNTER -1 (${deathCounter})`,
          '#38ff7a'
        );
      }
    }
  };

  function clearEntities() {
    if (player) {
      detachWeaponVisual(player);
      player.destroy();
      player = null;
    }
    enemies.forEach((e) => e.destroy());
    enemies = [];
    lockedTarget = null;
    lastHitEnemy = null;
    bowlingEnemies.clear();
    takedownState = null;
    clearProjectiles();
    vfx.clearAll();
  }

  function spawnWave(idx) {
    waveIdx = idx;
    const wave = SIFU_WAVES[idx];
    if (!wave) return;

    wave.spawns.forEach((sp) => {
      const rig = createEnemyRig(sp.visual || 'hoodie', sp.scale || 1.0);
      const px = player ? player.pos.x : 0;
      const pz = player ? player.pos.z : 0;
      let sx = px + Math.sin(sp.angle) * sp.dist;
      let sz = pz + Math.cos(sp.angle) * sp.dist;
      const r = Math.hypot(sx, sz);
      if (r > SIFU_ARENA_RADIUS - 1.5) {
        const k = (SIFU_ARENA_RADIUS - 1.5) / r;
        sx *= k;
        sz *= k;
      }

      const pal = PALETTES[sp.type] || PALETTES.brawler;
      const e = new Fighter({
        name: sp.name,
        isPlayer: false,
        archetype: sp.type,
        hp: sp.hp,
        speed: sp.speed,
        scale: sp.scale || 1.0,
        palette: pal,
        x: sx,
        z: sz,
        rig,
        ctx: fighterCtx,
        mode3D: true,
        arenaRadius: SIFU_ARENA_RADIUS,
        maxStructure: sp.structure || 90
      });
      e.isElite = !!sp.isElite;
      e.isBoss = !!sp.isBoss;
      e.strafeDir = Math.random() < 0.5 ? -1 : 1;
      e.strafeSwitchTimer = 1.6 + Math.random() * 1.2;
      e.aiBlockCalmTimer = 0;
      e.aiCooldown = 0.25 + Math.random() * 0.45;
      e.sifuCustomDamageHandler = sifuDamageCallback;
      if (player) e.facePoint(player.pos.x, player.pos.z);
      e.syncTransform(1.0);
      enemies.push(e);
    });

    // Drop a fresh weapon on waves 3 and 5
    if (idx === 2 || idx === 4) {
      const a = Math.random() * Math.PI * 2;
      openFieldStage.spawnWeaponPickup(idx === 4 ? 'staff' : 'pipe', Math.sin(a) * 8.5, Math.cos(a) * 8.5);
    }

    onBanner?.(wave.title, wave.sub, 2.5);
  }

  function start() {
    clearEntities();
    active = true;
    age = SIFU_START_AGE;
    deathCounter = 0;
    avoidSlowTimer = 0;
    hitstopTimer = 0;
    cameraShake = 0;
    enemyGlobalCooldown = 0.35;
    waveClearTimer = 0;
    aimingThrow = false;
    throwCooldown = 0;
    score = 0;
    comboCount = 0;
    comboTimer = 0;
    maxCombo = 0;
    stats = { deflects: 0, avoids: 0, takedowns: 0, kos: 0 };
    Object.keys(keys).forEach((k) => { keys[k] = false; });
    guardHeld = false;

    const ag = getAgingStats(age);
    const rig = createTracksuitFighterRig(1.0);
    player = new Fighter({
      name: 'MIKE',
      isPlayer: true,
      archetype: 'player',
      hp: ag.maxHp,
      speed: 5.8,
      scale: 1.0,
      palette: PALETTES.player,
      x: 0,
      z: 3.5,
      rig,
      ctx: fighterCtx,
      mode3D: true,
      yaw: Math.PI, // Facing -Z into the center of the open field
      arenaRadius: SIFU_ARENA_RADIUS,
      maxStructure: ag.maxStructure
    });
    player.sifuDmgMult = ag.dmgMult;
    player.sifuCustomDamageHandler = sifuDamageCallback;
    player.syncTransform(1.0);

    openFieldStage.spawnInitialWeapons();
    sifuCamera.reset(player.pos, 0);
    spawnWave(0);
    onMoveCallout?.('SPAM LMB: ATTACK · RMB: BLOCK / PARRY · SPACE: DODGE · SHIFT: SPRINT · MMB: THROW');
  }

  function stop() {
    active = false;
    aimingThrow = false;
    guardHeld = false;
    Object.keys(keys).forEach((k) => { keys[k] = false; });
    if (document.pointerLockElement === canvas) {
      document.exitPointerLock?.();
    }
    clearEntities();
  }

  // Find best combat target in movement/camera direction (Sifu soft-lock)
  function findSoftTarget(maxRange = 5.4) {
    if (lockedTarget && lockedTarget.state !== 'DEAD') return lockedTarget;
    if (!player) return null;

    const camFwd = sifuCamera.getCameraForwardXZ();
    const camRight = sifuCamera.getCameraRightXZ();
    let aimX = camFwd.x;
    let aimZ = camFwd.z;
    const inX = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
    const inZ = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);
    if (inX !== 0 || inZ !== 0) {
      aimX = camFwd.x * inZ + camRight.x * inX;
      aimZ = camFwd.z * inZ + camRight.z * inX;
      const l = Math.hypot(aimX, aimZ);
      if (l > 0.01) { aimX /= l; aimZ /= l; }
    }

    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.state === 'DEAD') continue;
      const dx = e.pos.x - player.pos.x;
      const dz = e.pos.z - player.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > maxRange) continue;
      const dot = (dx * aimX + dz * aimZ) / Math.max(0.01, d);
      const sc = d - dot * 1.9;
      if (sc < bestScore) {
        bestScore = sc;
        best = e;
      }
    }
    return best;
  }

  // -----------------------------------------------------------------------
  // Throwing Crosshair Raycast & 3D Projectile Launcher (MMB Scroll Button)
  // -----------------------------------------------------------------------
  function getCrosshairAimTarget() {
    camera.updateMatrixWorld(true);
    raycaster.setFromCamera(ndcCenter, camera);
    const ray = raycaster.ray;

    let bestEnemy = null;
    let bestDistToRay = 0.92;
    let bestProjDist = Infinity;
    const torso = new THREE.Vector3();

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.state === 'DEAD') continue;
      torso.set(e.pos.x, e.pos.y + 1.15 * (e.scale || 1), e.pos.z);
      const along = torso.clone().sub(ray.origin).dot(ray.direction);
      if (along < 1.2 || along > 38) continue;
      const closestPt = ray.origin.clone().addScaledVector(ray.direction, along);
      const perpDist = closestPt.distanceTo(torso);
      if (perpDist <= bestDistToRay && along < bestProjDist) {
        bestDistToRay = perpDist;
        bestProjDist = along;
        bestEnemy = e;
      }
    }

    if (bestEnemy) {
      return {
        enemy: bestEnemy,
        aimPoint: new THREE.Vector3(
          bestEnemy.pos.x,
          bestEnemy.pos.y + 1.22 * (bestEnemy.scale || 1),
          bestEnemy.pos.z
        )
      };
    }

    // Fallback: intersect horizontal ground plane (y = 0.5) or point far along camera ray
    let aimPoint;
    if (ray.direction.y < -0.05) {
      const t = (0.5 - ray.origin.y) / ray.direction.y;
      if (t > 1 && t < 32) {
        aimPoint = ray.origin.clone().addScaledVector(ray.direction, t);
      }
    }
    if (!aimPoint) {
      aimPoint = ray.origin.clone().addScaledVector(ray.direction, 28);
    }
    return { enemy: null, aimPoint };
  }

  function fireCrosshairThrow() {
    if (!player || throwCooldown > 0) return false;
    if (['HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD', 'TAKEDOWN'].includes(player.state)) return false;

    const { aimPoint } = getCrosshairAimTarget();
    aimingThrow = false;
    throwCooldown = SIFU_TIMING.throwCooldown;

    const startPos = new THREE.Vector3(player.pos.x, player.pos.y + 1.35, player.pos.z);
    player.facePoint(aimPoint.x, aimPoint.z);

    const dir = aimPoint.clone().sub(startPos);
    if (dir.lengthSq() < 0.001) {
      const f = player.getForwardVector();
      dir.set(f.x, 0, f.z);
    }
    dir.normalize();

    const hasWeapon = !!player.weapon;
    let mesh;
    let projectileData;

    if (hasWeapon) {
      const wep = player.weapon;
      player.weapon = null;
      detachWeaponVisual(player);
      mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(wep.radius, wep.radius * 1.08, wep.length, 8),
        new THREE.MeshLambertMaterial({ color: wep.color })
      );
      mesh.castShadow = true;
      projectileData = {
        kind: 'weapon',
        name: wep.name,
        color: wep.color,
        damage: 28,
        structureDamage: 48,
        causesStun: 0.95,
        gravity: 2.2
      };
      onMoveCallout?.(`THREW ${wep.name}!`);
    } else {
      mesh = new THREE.Mesh(stoneGeo, stoneMat);
      mesh.castShadow = true;
      projectileData = {
        kind: 'stone',
        name: 'STONE',
        color: 0xbcb5a6,
        damage: 14,
        structureDamage: 28,
        causesStun: 0.85,
        gravity: 6.5
      };
      onMoveCallout?.('THREW STONE!');
    }

    mesh.position.copy(startPos);
    scene.add(mesh);
    sfx.whoosh();

    // Subtle crisp throw swing feedback
    if (player.state === 'IDLE' || player.state === 'WALK' || player.state === 'BLOCK') {
      player.startMove('SIFU_LIGHT_1', { forcedYaw: player.yaw });
    }

    thrownProjectiles.push({
      mesh,
      pos: startPos.clone(),
      vel: dir.multiplyScalar(SIFU_TIMING.throwSpeed),
      life: 1.6,
      ...projectileData
    });
    return true;
  }

  function findTakedownCandidate() {
    if (!player) return null;
    let best = null;
    let bestD = SIFU_TIMING.takedownRange;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.state === 'DEAD') continue;
      const canTakedown = e.state === 'STAGGERED' || (e.hp <= e.maxHp * 0.22 && e.state === 'HITSTUN');
      if (!canTakedown) continue;
      const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  function findDownedCandidate() {
    if (!player) return null;
    let best = null;
    let bestD = SIFU_TIMING.groundPunishRange;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.state !== 'KNOCKDOWN') continue;
      const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  function triggerTakedown() {
    if (!player || takedownState) return false;
    aimingThrow = false;
    const cand = findTakedownCandidate();
    if (!cand) {
      const downed = findDownedCandidate();
      if (downed) {
        player.facePoint(downed.pos.x, downed.pos.z);
        player.startMove('SIFU_GROUND_POUND', { targetEnemy: downed });
        onMoveCallout?.('MOVE: GROUND PUNISH!');
        return true;
      }
      return false;
    }

    // Snap Mike right in front of the staggered foe for a cinematic finisher
    const dx = cand.pos.x - player.pos.x;
    const dz = cand.pos.z - player.pos.z;
    const d = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / d;
    const nz = dz / d;
    player.pos.x = cand.pos.x - nx * 0.95;
    player.pos.z = cand.pos.z - nz * 0.95;
    player.vel.set(0, 0, 0);
    player.facePoint(cand.pos.x, cand.pos.z);
    cand.facePoint(player.pos.x, player.pos.z);

    player.state = 'TAKEDOWN';
    player.takedownTimer = 0.56;
    player.invulnTimer = 0.72;
    player.currentMove = null;
    cand.state = 'HITSTUN';
    cand.stateTimer = 0.6;
    cand.vel.set(0, 0, 0);

    takedownState = {
      target: cand,
      elapsed: 0,
      duration: 0.56,
      hit1Done: false,
      finished: false
    };

    sfx.takedown();
    addCameraShake(0.32);
    onMoveCallout?.(`TAKEDOWN! ${cand.name} (+${SIFU_TIMING.takedownHeal} HP)`);
    return true;
  }

  function triggerShove() {
    if (!player || ['HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD', 'TAKEDOWN'].includes(player.state)) return;
    aimingThrow = false;
    const target = findSoftTarget(SIFU_TIMING.shoveRange + 1.4);
    player.startMove('SIFU_PALM_STRIKE', { targetEnemy: target });
    onMoveCallout?.('MOVE: PALM PUSH SHOVE');
  }

  function triggerWeaponAction() {
    if (!player || ['HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD', 'TAKEDOWN'].includes(player.state)) return;
    if (player.weapon) {
      fireCrosshairThrow();
      return;
    }

    const nearby = openFieldStage.findNearbyWeapon(player.pos, 2.3);
    if (nearby) {
      const taken = openFieldStage.takeWeapon(nearby);
      if (taken) {
        player.weapon = taken;
        attachWeaponVisual(player, taken);
        sfx.pickup();
        vfx.showFloatingCallout(
          player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
          `EQUIPPED ${taken.name}`,
          '#ffe07d'
        );
        onMoveCallout?.(`EQUIPPED ${taken.name} (${taken.durabilityLeft} HITS · MMB: AIM THROW)`);
      }
    }
  }

  function enterGuard() {
    if (!player) return;
    if (['HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD', 'TAKEDOWN', 'DASH'].includes(player.state)) return;
    // Defensive cancel right out of active attack frames!
    if (player.state === 'ATTACK') {
      cancelAttackForDefense();
    }
    player.state = 'BLOCK';
    player.parryWindow = SIFU_TIMING.deflectWindow;
  }

  function triggerAvoid(kind, side = 1) {
    if (!player || player.avoidCooldown > 0) return false;
    if (['HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD', 'TAKEDOWN'].includes(player.state)) return false;

    if (player.state === 'ATTACK') {
      cancelAttackForDefense();
    }
    player.state = kind === 'low' ? 'AVOID_LOW' : 'AVOID_HIGH';
    player.avoidTimer = kind === 'low' ? SIFU_TIMING.avoidLowWindow : SIFU_TIMING.avoidHighWindow;
    player.avoidCooldown = SIFU_TIMING.avoidCooldown;
    player.avoidSide = side;
    player.vel.x *= 0.25;
    player.vel.z *= 0.25;
    sfx.whoosh();
    return true;
  }

  function triggerStepDash() {
    if (!player || player.dashCooldown > 0) return;
    if (['HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD', 'TAKEDOWN'].includes(player.state)) return;

    if (player.state === 'ATTACK') {
      cancelAttackForDefense();
    }
    aimingThrow = false;

    const camFwd = sifuCamera.getCameraForwardXZ();
    const camRight = sifuCamera.getCameraRightXZ();
    const inX = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
    const inZ = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);

    let dx = 0;
    let dz = 0;
    if (inX !== 0 || inZ !== 0) {
      dx = camFwd.x * inZ + camRight.x * inX;
      dz = camFwd.z * inZ + camRight.z * inX;
    } else {
      const f = player.getForwardVector();
      dx = -f.x;
      dz = -f.z;
    }
    const len = Math.max(0.01, Math.hypot(dx, dz));
    dx /= len;
    dz /= len;

    player.state = 'DASH';
    player.dashTimer = SIFU_TIMING.dashDuration;
    player.dashCooldown = SIFU_TIMING.dashCooldown;
    player.invulnTimer = Math.max(player.invulnTimer, 0.26);
    player.vel.x = dx * 12.2;
    player.vel.z = dz * 12.2;
    if (!lockedTarget) {
      player.yaw = Math.atan2(dx, dz);
    }
    sfx.dash();
    vfx.spawnDust(player.pos, 6);
  }

  function triggerAttack(kind = 'light') {
    if (!player) return;
    if (['HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD', 'TAKEDOWN'].includes(player.state)) return;

    // Buffer attack if currently swinging for effortless LMB spam flow
    if (player.state === 'ATTACK') {
      player.inputBuffer = kind === 'heavy' ? 'SIFU_HEAVY' : 'SIFU_LIGHT';
      return;
    }

    const target = findSoftTarget(5.8);

    // Generous magnetic gap-closer lunge toward nearest enemy (1.3..4.4 units)
    if (target && target.state !== 'DEAD') {
      const dx = target.pos.x - player.pos.x;
      const dz = target.pos.z - player.pos.z;
      const d = Math.hypot(dx, dz);
      player.facePoint(target.pos.x, target.pos.z);
      if (d > 1.3 && d < 4.4) {
        const pull = Math.min(d - 1.15, 1.15);
        player.pos.x += (dx / d) * pull;
        player.pos.z += (dz / d) * pull;
      }
    }

    // Sprinting Flying Knee gap-closer!
    if (kind === 'light' && player.isSprinting) {
      player.isSprinting = false;
      player.runBlend = 0;
      player.startMove('SIFU_SPRINT_KNEE', { targetEnemy: target });
      onMoveCallout?.('MOVE: SPRINTING FLYING KNEE!');
      return;
    }

    // Quick Ground Punish when attacking right over a knocked-down foe
    if (kind === 'light') {
      const downed = findDownedCandidate();
      if (downed && (!target || target === downed)) {
        player.startMove('SIFU_GROUND_POUND', { targetEnemy: downed });
        onMoveCallout?.('MOVE: GROUND PUNISH!');
        return;
      }
    }

    // Spamming LMB on a staggered enemy delivers a juicy heavy counter finisher!
    if (kind === 'light' && target && target.state === 'STAGGERED') {
      const d = Math.hypot(target.pos.x - player.pos.x, target.pos.z - player.pos.z);
      if (d < 3.6) {
        player.counterWindow = 0;
        player.startMove('SIFU_COUNTER_STRIKE', { targetEnemy: target });
        onMoveCallout?.('MOVE: STAGGER CRUSH!');
        return;
      }
    }

    // Instant Counter-Strike right after a Parry!
    if (player.counterWindow > 0 && kind === 'light') {
      player.counterWindow = 0;
      player.startMove('SIFU_COUNTER_STRIKE', { targetEnemy: target });
      onMoveCallout?.('MOVE: PARRY COUNTER!');
      return;
    }

    let moveKey;
    if (kind === 'light') {
      if (player.comboWindow <= 0) player.punchStep = 0;
      moveKey = SIFU_LIGHT_CHAIN[player.punchStep % SIFU_LIGHT_CHAIN.length];
      player.punchStep = (player.punchStep + 1) % SIFU_LIGHT_CHAIN.length;
    } else {
      // Optional keyboard K heavy / Iron Sweep mix-up
      if (player.comboWindow > 0 && ['SIFU_LIGHT_2', 'SIFU_LIGHT_3'].includes(player.currentMoveKey)) {
        moveKey = 'SIFU_SWEEP';
      } else {
        if (player.comboWindow <= 0) player.kickStep = 0;
        moveKey = SIFU_HEAVY_CHAIN[player.kickStep % SIFU_HEAVY_CHAIN.length];
        player.kickStep = (player.kickStep + 1) % SIFU_HEAVY_CHAIN.length;
      }
    }

    player.startMove(moveKey, { targetEnemy: target });
  }

  function toggleLockOn() {
    const alive = enemies.filter((e) => e.state !== 'DEAD');
    if (alive.length === 0) {
      lockedTarget = null;
      return;
    }
    if (!lockedTarget || lockedTarget.state === 'DEAD') {
      lockedTarget = findSoftTarget(18.0) || alive[0];
      sfx.uiClick();
    } else if (alive.length === 1) {
      lockedTarget = null;
      sfx.uiClick();
    } else {
      const idx = alive.indexOf(lockedTarget);
      lockedTarget = alive[(idx + 1) % alive.length];
      sfx.uiClick();
    }
  }

  // Handle buffered combos inside Fighter.update via ctx callback
  fighterCtx.executeComboAction = (code) => {
    if (code === 'SIFU_LIGHT') triggerAttack('light');
    else if (code === 'SIFU_HEAVY') triggerAttack('heavy');
  };

  // -----------------------------------------------------------------------
  // Input Listeners (only fire when Sifu mode is active & playing)
  // -----------------------------------------------------------------------
  function isUiTarget(el) {
    return !!(el && el.closest && el.closest('button, .overlay-screen, .hud-center'));
  }

  function handleKeyDown(e, isPlaying) {
    if (!active) return;
    if (e.code === 'F3' && !e.repeat) {
      e.preventDefault();
      onToggleDebug?.();
      return;
    }
    if (e.code === 'Escape' && !e.repeat) {
      if (aimingThrow) {
        aimingThrow = false;
        sfx.uiClick();
        return;
      }
      onTogglePause?.();
      return;
    }
    if (!isPlaying) return;

    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }

    if (e.repeat) return;
    keys[e.code] = true;

    // Keyboard Guard / Deflect fallback (C)
    if (e.code === 'KeyC') {
      guardHeld = true;
      enterGuard();
      return;
    }

    // Shift cancels Guard so player immediately breaks into Sprint!
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && player && player.state === 'BLOCK') {
      player.state = 'IDLE';
    }

    if (e.code === 'Space') { triggerStepDash(); return; }
    if (e.code === 'KeyF') { triggerTakedown(); return; }
    if (e.code === 'KeyR' || e.code === 'KeyV') { triggerShove(); return; }
    if (e.code === 'KeyE') { triggerWeaponAction(); return; }
    if (e.code === 'KeyX') { player?.activateRage?.(); return; }
    if (e.code === 'Tab') { toggleLockOn(); return; }

    // Keyboard attack fallbacks (J = Light flow, K = Heavy / Sweep mix-up)
    if (e.code === 'KeyJ') { triggerAttack('light'); return; }
    if (e.code === 'KeyK') { triggerAttack('heavy'); return; }
  }

  function handleKeyUp(e) {
    if (!active) return;
    keys[e.code] = false;
    if (e.code === 'KeyC') {
      guardHeld = !!(keys['__RMB'] || keys['KeyC']);
      if (!guardHeld && player && player.state === 'BLOCK') {
        player.state = 'IDLE';
      }
    }
  }

  function handleMouseDown(e, isPlaying) {
    if (!active || !isPlaying || isUiTarget(e.target)) return;
    if (e.button === 1) {
      e.preventDefault();
    }
    // Engage Pointer Lock on canvas click for smooth 3rd-person mouse camera orbit
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
      try { canvas.requestPointerLock(); } catch (_) {}
    }

    if (e.button === 0) {
      // LMB: Throw if crosshair aiming, otherwise Attack!
      if (aimingThrow) {
        fireCrosshairThrow();
      } else {
        triggerAttack('light');
      }
    } else if (e.button === 2) {
      // RMB: Cancel crosshair aim if active, otherwise Block / Deflect!
      if (aimingThrow) {
        aimingThrow = false;
        sfx.uiClick();
      } else {
        keys['__RMB'] = true;
        guardHeld = true;
        enterGuard();
      }
    } else if (e.button === 1) {
      // MMB (Scroll wheel click): Throwing Crosshair (tap to toggle, hold >220ms & release to throw)
      mmbDownTime = performance.now();
      if (!aimingThrow) {
        aimingThrow = true;
        mmbOpenedThisPress = true;
        sfx.uiClick();
        const heldLabel = player?.weapon ? player.weapon.name : 'STONE';
        onMoveCallout?.(`THROW AIM: ${heldLabel} · [LMB / RELEASE MMB] THROW · [RMB] CANCEL`);
      } else {
        mmbOpenedThisPress = false;
      }
    }
  }

  function handleMouseMove(e, isPlaying) {
    if (!active || !isPlaying) return;
    if (document.pointerLockElement === canvas) {
      sifuCamera.applyMouseDelta(e.movementX || 0, e.movementY || 0);
    } else if (isDraggingOrbit) {
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      sifuCamera.applyMouseDelta(dx, dy);
    }
  }

  function handleMouseUp(e) {
    isDraggingOrbit = false;
    if (!active || !e) return;

    if (e.button === 2) {
      keys['__RMB'] = false;
      guardHeld = !!keys['KeyC'];
      if (!guardHeld && player && player.state === 'BLOCK') {
        player.state = 'IDLE';
      }
    } else if (e.button === 1) {
      const heldMs = performance.now() - mmbDownTime;
      if (aimingThrow) {
        if (heldMs >= 220) {
          fireCrosshairThrow();
        } else if (!mmbOpenedThisPress) {
          aimingThrow = false;
          sfx.uiClick();
        }
      }
    }
  }

  function handleBlur() {
    Object.keys(keys).forEach((k) => { keys[k] = false; });
    guardHeld = false;
    aimingThrow = false;
    isDraggingOrbit = false;
  }

  // -----------------------------------------------------------------------
  // Main Sifu Frame Update
  // -----------------------------------------------------------------------
  function update(rawDt, timeSec) {
    if (!active || !player) return;

    if (comboTimer > 0) {
      comboTimer -= rawDt;
      if (comboTimer <= 0) comboCount = 0;
    }
    if (throwCooldown > 0) throwCooldown = Math.max(0, throwCooldown - rawDt);

    // Keyboard camera turn fallback (ArrowLeft / ArrowRight)
    if (keys['ArrowLeft']) sifuCamera.rotateBy(2.2 * rawDt, 0);
    if (keys['ArrowRight']) sifuCamera.rotateBy(-2.2 * rawDt, 0);

    // Time scaling: Hitstop > Avoid Micro-Slow
    let dt = rawDt;
    if (hitstopTimer > 0) {
      hitstopTimer -= rawDt;
      dt = rawDt * 0.08;
    } else if (avoidSlowTimer > 0) {
      avoidSlowTimer -= rawDt;
      dt = rawDt * 0.38;
    } else if (player.state === 'DEAD') {
      dt = rawDt * 0.35;
    }

    if (enemyGlobalCooldown > 0) enemyGlobalCooldown -= dt;

    // Cinematic Takedown progression
    if (takedownState) {
      takedownState.elapsed += rawDt;
      const tgt = takedownState.target;
      if (!takedownState.hit1Done && takedownState.elapsed >= 0.2) {
        takedownState.hit1Done = true;
        const pos = tgt.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
        vfx.spawnSparks(pos, 0xffd166, 22, 8.5);
        vfx.spawnShockwave(pos, 0xffd166, 2.2);
        addCameraShake(0.24);
      }
      if (!takedownState.finished && takedownState.elapsed >= takedownState.duration) {
        takedownState.finished = true;
        stats.takedowns++;
        score += 500;
        player.hp = Math.min(player.maxHp, player.hp + SIFU_TIMING.takedownHeal);
        player.structure = Math.max(0, player.structure - 35);
        tgt.hp = 0;
        tgt.die(player);
        vfx.showFloatingCallout(
          player.pos.clone().add(new THREE.Vector3(0, 2.35, 0)),
          `TAKEDOWN! +${SIFU_TIMING.takedownHeal} HP`,
          '#38ff7a'
        );
        takedownState = null;
      }
    }

    // 1. Player camera-relative 360° movement, Shift Sprint & RMB Guard state
    const sprintHeld = !!(keys['ShiftLeft'] || keys['ShiftRight']);
    if (!['ATTACK', 'HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD', 'AVOID_HIGH', 'AVOID_LOW', 'DASH', 'TAKEDOWN'].includes(player.state)) {
      if (guardHeld && player.grounded && !aimingThrow) {
        player.state = 'BLOCK';
        player.vel.x *= 0.65;
        player.vel.z *= 0.65;
        player.runBlend = 0;
        player.isSprinting = false;
        const soft = findSoftTarget(6.0);
        if (soft) player.facePoint(soft.pos.x, soft.pos.z);
      } else {
        if (player.state === 'BLOCK') player.state = 'IDLE';
        const camFwd = sifuCamera.getCameraForwardXZ();
        const camRight = sifuCamera.getCameraRightXZ();
        const inX = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
        const inZ = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);
        const dirX = camFwd.x * inZ + camRight.x * inX;
        const dirZ = camFwd.z * inZ + camRight.z * inX;
        player.applyGroundMovement3D(dirX, dirZ, sprintHeld && !aimingThrow, dt, aimingThrow ? null : lockedTarget);
        if (aimingThrow && (inX === 0 && inZ === 0)) {
          player.yaw = Math.atan2(camFwd.x, camFwd.z);
        }
      }
    }

    // 2. Enemy 360° Crowd AI (always active & circling — never frozen!)
    const waveCfg = SIFU_WAVES[waveIdx] || SIFU_WAVES[0];
    const aliveList = enemies
      .filter((e) => !['DEAD', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'STAGGERED'].includes(e.state))
      .sort((a, b) => a.pos.distanceTo(player.pos) - b.pos.distanceTo(player.pos));
    const primarySet = new Set(aliveList.slice(0, waveCfg.maxAttackers));

    let nonPrimaryIdx = 0;
    const nonPrimaryTotal = Math.max(1, aliveList.length - primarySet.size);
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const isPrim = primarySet.has(e);
      updateSifuEnemyAI({
        enemy: e,
        player,
        enemies,
        isPrimary: isPrim,
        slotIndex: isPrim ? 0 : nonPrimaryIdx++,
        slotTotal: nonPrimaryTotal,
        waveCfg,
        globalCooldown: enemyGlobalCooldown,
        onEnemyAttack: (gap) => { enemyGlobalCooldown = gap; },
        dt
      });
    }

    // 3. Structure recovery for calm fighters
    const allFighters = [player, ...enemies];
    for (let i = 0; i < allFighters.length; i++) {
      const f = allFighters[i];
      if (f.state === 'DEAD' || f.state === 'STAGGERED') continue;
      if (f.structureRecoverTimer > 0) {
        f.structureRecoverTimer -= dt;
      } else if (f.structure > 0 && f.state !== 'BLOCK') {
        const rate = f.isPlayer ? SIFU_TIMING.structureRecoverRate : SIFU_TIMING.structureRecoverRate * 0.65;
        f.structure = Math.max(0, f.structure - rate * dt);
      }
    }

    // 4. Update Fighter Physics & Animation
    player.update(dt, -SIFU_ARENA_RADIUS, SIFU_ARENA_RADIUS);
    for (let i = enemies.length - 1; i >= 0; i--) {
      enemies[i].update(dt, -SIFU_ARENA_RADIUS, SIFU_ARENA_RADIUS);
    }

    // 4b. Step thrown 3D projectiles (Weapons & Stones)
    for (let i = thrownProjectiles.length - 1; i >= 0; i--) {
      const pr = thrownProjectiles[i];
      pr.life -= dt;
      pr.vel.y -= pr.gravity * dt;
      pr.pos.addScaledVector(pr.vel, dt);
      pr.mesh.position.copy(pr.pos);
      if (pr.kind === 'weapon') {
        pr.mesh.rotation.x += dt * 16.0;
        pr.mesh.rotation.z += dt * 6.0;
      } else {
        pr.mesh.rotation.x += dt * 10.0;
        pr.mesh.rotation.y += dt * 8.0;
      }
      if (Math.random() < 0.65) {
        vfx.spawnTrailNode(pr.pos, pr.color);
      }

      let hitSomething = false;
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (e.state === 'DEAD') continue;
        const torsoX = e.pos.x;
        const torsoY = e.pos.y + 1.15 * (e.scale || 1);
        const torsoZ = e.pos.z;
        const dist = Math.hypot(pr.pos.x - torsoX, pr.pos.y - torsoY, pr.pos.z - torsoZ);
        if (dist < 0.85 * (e.scale || 1)) {
          hitSomething = true;
          const contactPos = new THREE.Vector3(torsoX, torsoY, torsoZ);
          vfx.spawnSparks(contactPos, pr.color, 18, 8.0);
          vfx.spawnDebris(contactPos, [pr.color, 0xffffff], 8, 5.2);
          resolveSifuHit({
            target: e,
            attacker: player,
            move: {
              name: `${pr.name} THROW`,
              attackHeight: 'high',
              damage: pr.damage,
              structureDamage: pr.structureDamage,
              knockback: pr.kind === 'weapon' ? 5.0 : 3.2,
              heavy: true,
              isThrown: true,
              causesStun: pr.causesStun,
              trailColor: pr.color
            },
            amount: Math.round(pr.damage * player.sifuDmgMult),
            contactPos,
            onStructureBreak: () => {
              score += 250;
              onMoveCallout?.(`${pr.name} STAGGER! PRESS [F] TAKEDOWN!`);
            }
          });
          break;
        }
      }

      if (hitSomething || pr.pos.y <= 0.1 || pr.life <= 0) {
        if (!hitSomething && pr.pos.y <= 0.1) {
          vfx.spawnDust(new THREE.Vector3(pr.pos.x, 0.1, pr.pos.z), 5);
        }
        scene.remove(pr.mesh);
        thrownProjectiles.splice(i, 1);
      }
    }

    // 5. Shoved enemy Crowd Bowling collision
    for (const bowler of bowlingEnemies) {
      const spd = Math.hypot(bowler.vel.x, bowler.vel.z);
      if (spd < 3.0 || bowler.state === 'DEAD') {
        bowlingEnemies.delete(bowler);
        continue;
      }
      for (let i = 0; i < enemies.length; i++) {
        const other = enemies[i];
        if (other === bowler || other.state === 'DEAD' || other.state === 'HITSTUN') continue;
        if (other.pos.distanceTo(bowler.pos) < 1.25) {
          other.state = 'HITSTUN';
          other.stateTimer = 0.72;
          other.structure = Math.min(other.maxStructure, other.structure + 26);
          other.vel.x = bowler.vel.x * 0.65;
          other.vel.z = bowler.vel.z * 0.65;
          sfx.hitLight();
          vfx.spawnSparks(other.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0x00f5ff, 12, 6.0);
          vfx.showFloatingCallout(
            other.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
            'CROWD BOWL!',
            '#00f5ff'
          );
          score += 150;
          bowlingEnemies.delete(bowler);
          break;
        }
      }
    }

    // 6. Solid 3D Body Separation inside Circular Open Field
    resolveBodySeparation(allFighters, -SIFU_ARENA_RADIUS, SIFU_ARENA_RADIUS, SIFU_ARENA_RADIUS);

    // 7. Sync matrices before strict 3D limb hitbox resolution
    for (let i = 0; i < allFighters.length; i++) {
      allFighters[i].syncTransform(dt);
      allFighters[i].rig.root.updateMatrixWorld(true);
    }

    if (vfx.isDebugEnabled()) {
      vfx.clearDebugFrame();
      for (let i = 0; i < allFighters.length; i++) {
        if (allFighters[i].state !== 'DEAD') {
          vfx.drawDebugHurtbox(getFighterHurtbox(allFighters[i]));
        }
      }
    }

    // 8. Strict 3D Limb-to-Capsule Hitbox Resolution
    resolveAttacks(player, enemies, vfx);
    for (let i = 0; i < enemies.length; i++) {
      resolveAttacks(enemies[i], [player], vfx);
    }

    // Remove finished dead enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      if (enemies[i].state === 'DEAD' && enemies[i].stateTimer <= 0 && enemies[i].grounded) {
        if (lockedTarget === enemies[i]) lockedTarget = null;
        enemies[i].destroy();
        enemies.splice(i, 1);
      }
    }

    // Check permanent player defeat
    if (player.state === 'DEAD' && player.stateTimer <= 0 && player.grounded) {
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      onDefeat?.(getSummaryStats());
      return;
    }

    // Wave progression check
    const aliveCount = enemies.filter((e) => e.state !== 'DEAD').length;
    if (aliveCount === 0 && !takedownState) {
      if (waveClearTimer <= 0) {
        waveClearTimer = 1.9;
        sfx.zoneClear();
        const heal = 22;
        player.hp = Math.min(player.maxHp, player.hp + heal);
        player.structure = 0;
        if (waveIdx < SIFU_WAVES.length - 1) {
          onBanner?.(`WAVE ${waveIdx + 1} CLEARED!`, `+${heal} HP · PREPARE FOR NEXT WAVE`, 1.7);
        }
      } else {
        waveClearTimer -= rawDt;
        if (waveClearTimer <= 0) {
          if (waveIdx < SIFU_WAVES.length - 1) {
            spawnWave(waveIdx + 1);
          } else {
            if (document.pointerLockElement === canvas) document.exitPointerLock?.();
            sfx.levelClear();
            onVictory?.(getSummaryStats());
            return;
          }
        }
      }
    }

    // Camera shake decay & elevated 3rd-person camera update
    if (cameraShake > 0) cameraShake = Math.max(0, cameraShake - rawDt * 2.5);
    const visualTarget = lockedTarget || findSoftTarget(6.5);
    const staggeredTarget = findTakedownCandidate();

    sifuCamera.update(rawDt, {
      player,
      lockedTarget: lockedTarget && lockedTarget.state !== 'DEAD' ? lockedTarget : null,
      aimingActive: aimingThrow,
      sprinting: !!(player.isSprinting && player.state === 'WALK'),
      takedownActive: !!takedownState,
      cameraShake
    });

    openFieldStage.update(dt, timeSec, {
      lockedTarget: visualTarget,
      staggeredTarget
    });
    vfx.update(dt, player);
  }

  function getRearThreatInfo() {
    if (!player) return { active: false, isHeavy: false, isLow: false };
    const camFwd = sifuCamera.getCameraForwardXZ();
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.state !== 'ATTACK' || !e.currentMove) continue;
      if (e.moveWindupTimer <= 0 && e.moveTime > e.currentMove.hitEnd) continue;
      const dx = e.pos.x - player.pos.x;
      const dz = e.pos.z - player.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 5.2) continue;
      const dot = (dx * camFwd.x + dz * camFwd.z) / Math.max(0.01, d);
      if (dot < 0.25) {
        return {
          active: true,
          isHeavy: !!e.currentMove.isOrangeHeavy,
          isLow: e.currentMove.attackHeight === 'low'
        };
      }
    }
    return { active: false, isHeavy: false, isLow: false };
  }

  function getHudState() {
    const ag = getAgingStats(age);
    const activeTarget = (lockedTarget && lockedTarget.state !== 'DEAD')
      ? lockedTarget
      : (lastHitEnemy && lastHitEnemy.state !== 'DEAD' && enemies.includes(lastHitEnemy))
        ? lastHitEnemy
        : findSoftTarget(8.0);
    const takedownCand = findTakedownCandidate();
    const nearbyWeapon = player && !player.weapon ? openFieldStage.findNearbyWeapon(player.pos, 2.3) : null;
    const wave = SIFU_WAVES[waveIdx] || SIFU_WAVES[0];
    const crosshairHasTarget = aimingThrow ? !!getCrosshairAimTarget().enemy : false;

    return {
      player,
      age,
      deathCounter,
      coinsLeft: ag.coinsLeft,
      dmgMult: ag.dmgMult,
      waveNum: waveIdx + 1,
      waveTotal: SIFU_WAVES.length,
      waveTitle: wave.title,
      enemiesLeft: enemies.filter((e) => e.state !== 'DEAD').length,
      score,
      comboCount,
      comboTimer,
      activeTarget,
      isLocked: !!(lockedTarget && lockedTarget === activeTarget),
      takedownCandidate: takedownCand,
      nearbyWeapon,
      rearThreat: getRearThreatInfo(),
      pointerLocked: document.pointerLockElement === canvas,
      aimingThrow,
      crosshairHasTarget,
      heldWeaponName: player?.weapon ? player.weapon.name : null
    };
  }

  function getSummaryStats() {
    const rank = age <= 25 ? 'S (WUDE MASTER)' : age <= 35 ? 'A (DISCIPLE)' : age <= 50 ? 'B (WARRIOR)' : 'C (SURVIVOR)';
    return {
      score,
      age,
      deathCounter,
      wavesCleared: Math.min(SIFU_WAVES.length, waveIdx + (enemies.filter((e) => e.state !== 'DEAD').length === 0 ? 1 : 0)),
      waveTotal: SIFU_WAVES.length,
      maxCombo,
      deflects: stats.deflects,
      avoids: stats.avoids,
      takedowns: stats.takedowns,
      rank
    };
  }

  return {
    start,
    stop,
    update,
    isActive: () => active,
    getPlayer: () => player,
    getEnemies: () => enemies,
    getHudState,
    getSummaryStats,
    handleKeyDown,
    handleKeyUp,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleBlur,
    fireCrosshairThrow
  };
}
