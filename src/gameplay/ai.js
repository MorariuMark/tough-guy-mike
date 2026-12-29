// =========================================================================
// Enemy Archetype & Boss AI Coordinator
// =========================================================================
import * as THREE from 'three';
import { LANE_MAX_Z, LANE_MIN_Z } from '../config/constants.js';

function applyObstacleAvoidance(enemy, player, obstacles) {
  if (!obstacles || obstacles.length === 0 || enemy.state !== 'WALK') return;
  const moveDirX = Math.sign(enemy.vel.x);
  if (moveDirX === 0) return;

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (!obs) continue;
    const obsDx = obs.x - enemy.pos.x;
    if (Math.sign(obsDx) !== moveDirX) continue;

    const faceGap = Math.abs(obsDx) - obs.halfW;
    if (faceGap < -obs.halfW || faceGap >= 1.15) continue;

    if (Math.abs(enemy.pos.z - obs.z) >= obs.halfD + 0.52) continue;

    const topZ = obs.z - obs.halfD - 0.62;
    const botZ = obs.z + obs.halfD + 0.62;
    const minValid = LANE_MIN_Z + 0.35;
    const maxValid = LANE_MAX_Z - 0.35;
    const topValid = topZ >= minValid && topZ <= maxValid;
    const botValid = botZ >= minValid && botZ <= maxValid;

    let chosenZ;
    if (topValid && botValid) {
      const distTop = Math.abs(enemy.pos.z - topZ);
      const distBot = Math.abs(enemy.pos.z - botZ);
      if (Math.abs(distTop - distBot) < 0.15) {
        chosenZ = Math.abs(player.pos.z - topZ) <= Math.abs(player.pos.z - botZ) ? topZ : botZ;
      } else {
        chosenZ = distTop <= distBot ? topZ : botZ;
      }
    } else if (topValid) {
      chosenZ = topZ;
    } else if (botValid) {
      chosenZ = botZ;
    } else {
      chosenZ = enemy.pos.z <= obs.z ? topZ : botZ;
    }

    const steerDir = Math.sign(chosenZ - enemy.pos.z) || (chosenZ <= obs.z ? -1 : 1);
    enemy.vel.z = steerDir * enemy.speed * 0.85;
    enemy.vel.x *= 0.35;
    return;
  }
}

export function updateEnemyAI({
  enemy,
  player,
  enemies,
  isPrimaryAttacker,
  diff,
  levelId,
  enemyGlobalAttackCooldown,
  onEnemyAttack,
  obstacles = []
}) {
  if (!player || player.state === 'DEAD') {
    if (enemy.state === 'WALK') enemy.state = 'IDLE';
    return;
  }
  if (['ATTACK', 'HITSTUN', 'LAUNCHED', 'KNOCKDOWN', 'GETUP', 'DEAD', 'FRONTFLIP', 'BACKFLIP'].includes(enemy.state)) return;

  const dx = player.pos.x - enemy.pos.x;
  const dz = player.pos.z - enemy.pos.z;
  const distX = Math.abs(dx);
  const distZ = Math.abs(dz);
  if (distX > 0.15) enemy.facing = dx >= 0 ? 1 : -1;

  // Hold Ronin counter-parry stance or Boxer slip stance cleanly until timer expires or hit triggers
  if (enemy.counterStanceTimer > 0 || enemy.slipTimer > 0) {
    enemy.state = 'IDLE';
    enemy.vel.x *= 0.5;
    enemy.vel.z *= 0.5;
    return;
  }

  // Give player breathing room while downed / getting up
  if (player.state === 'KNOCKDOWN' || player.state === 'GETUP') {
    if (distX < 3.4) {
      enemy.vel.x = -Math.sign(dx || 1) * enemy.speed * 0.6;
      enemy.state = 'WALK';
      applyObstacleAvoidance(enemy, player, obstacles);
    } else {
      enemy.state = 'IDLE';
    }
    return;
  }

  // Defensive reactions when player swings nearby
  if (player.state === 'ATTACK' && distX < 2.8 && distZ < 1.0) {
    // Skater: evasive backdash hop
    if (
      enemy.archetype === 'skater' &&
      enemy.abilityCooldown <= 0 &&
      distX < 2.4 &&
      enemy.grounded
    ) {
      enemy.vel.x = -Math.sign(dx || 1) * 8.2;
      enemy.setAirborne(3.4);
      enemy.state = 'JUMP';
      enemy.abilityCooldown = 3.2;
      enemy.ctx?.vfx?.spawnDust?.(enemy.pos, 6);
      enemy.ctx?.vfx?.showFloatingCallout?.(
        enemy.pos.clone().add(new THREE.Vector3(0, 2.05, 0)),
        'BACKDASH!',
        '#00e5ff'
      );
      return;
    }

    // Switchman: signal flash back-hop evade
    if (
      enemy.archetype === 'switchman' &&
      enemy.abilityCooldown <= 0 &&
      distX < 2.5 &&
      enemy.grounded
    ) {
      enemy.vel.x = -Math.sign(dx || 1) * 7.8;
      enemy.setAirborne(3.2);
      enemy.state = 'JUMP';
      enemy.abilityCooldown = 3.8;
      enemy.ctx?.vfx?.spawnSparks?.(enemy.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffbe0b, 14, 6.5);
      enemy.ctx?.vfx?.showFloatingCallout?.(
        enemy.pos.clone().add(new THREE.Vector3(0, 2.1, 0)),
        'SIGNAL FLASH!',
        '#ffbe0b'
      );
      return;
    }

    // Boxer: Bob & Weave slip stance evades & counters
    if (
      enemy.archetype === 'boxer' &&
      enemy.abilityCooldown <= 0 &&
      distX < 2.3 &&
      enemy.grounded
    ) {
      enemy.slipTimer = 0.55;
      enemy.abilityCooldown = 4.0;
      enemy.state = 'IDLE';
      enemy.vel.z = (enemy.aiStrafeDir > Math.PI ? 1 : -1) * 2.4;
      enemy.ctx?.vfx?.showFloatingCallout?.(
        enemy.pos.clone().add(new THREE.Vector3(0, 2.15, 0)),
        'WEAVE!',
        '#ffbe0b'
      );
      return;
    }

    // Bladesman: Crimson Kensei counter-parry stance
    if (
      enemy.archetype === 'bladesman' &&
      enemy.abilityCooldown <= 0 &&
      enemy.grounded &&
      Math.random() < 0.38
    ) {
      enemy.counterStanceTimer = 0.85;
      enemy.abilityCooldown = 4.8;
      enemy.state = 'IDLE';
      enemy.ctx?.vfx?.showFloatingCallout?.(
        enemy.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
        'PARRY STANCE!',
        '#ffd166'
      );
      return;
    }

    // Shielder / general block
    const blockProb = enemy.archetype === 'shielder'
      ? Math.min(0.65, diff.blockChance + 0.32)
      : diff.blockChance;
    if (distX < 2.2 && distZ < 0.95 && enemy.aiCooldown < 0.2 && Math.random() < blockProb) {
      enemy.state = 'BLOCK';
      enemy.aiCooldown = enemy.archetype === 'shielder' ? 0.72 : 0.42;
      return;
    }
  }
  if (enemy.state === 'BLOCK') {
    if (enemy.aiCooldown <= 0) enemy.state = 'IDLE';
    return;
  }

  const activeAttackers = enemies.filter((other) => other.state === 'ATTACK').length;

  // Ranged Thrower ability: Slag Demolitionist pressures with fire flasks even when non-primary
  if (
    enemy.archetype === 'thrower' &&
    enemy.abilityCooldown <= 0 &&
    enemyGlobalAttackCooldown <= 0 &&
    distX >= 3.0 &&
    distX <= 7.8 &&
    enemy.grounded
  ) {
    enemy.facing = dx >= 0 ? 1 : -1;
    enemy.pendingThrow = {
      targetX: player.pos.x,
      targetZ: player.pos.z,
      damage: Math.round(16 * diff.dmgMult)
    };
    enemy.startMove('FLASK_THROW_ANIM');
    enemy.abilityCooldown = Math.max(2.6, 4.6 * diff.cooldownMult);
    enemy.ctx?.vfx?.showFloatingCallout?.(
      enemy.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
      'FIRE FLASK!',
      '#ff6b35'
    );
    onEnemyAttack(diff.globalGap * 0.8);
    return;
  }

  // Ranged Toxifier ability: Sludge Hazmat lobs bubbling toxic sludge globs even when non-primary
  if (
    enemy.archetype === 'toxifier' &&
    enemy.abilityCooldown <= 0 &&
    enemyGlobalAttackCooldown <= 0 &&
    distX >= 3.0 &&
    distX <= 7.8 &&
    enemy.grounded
  ) {
    enemy.facing = dx >= 0 ? 1 : -1;
    enemy.pendingThrow = {
      kind: 'sludge',
      targetX: player.pos.x,
      targetZ: player.pos.z,
      damage: Math.round(15 * diff.dmgMult)
    };
    enemy.startMove('SLUDGE_THROW_ANIM');
    enemy.abilityCooldown = Math.max(2.8, 4.8 * diff.cooldownMult);
    enemy.ctx?.vfx?.showFloatingCallout?.(
      enemy.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
      'SLUDGE LOB!',
      '#6bff38'
    );
    onEnemyAttack(diff.globalGap * 0.85);
    return;
  }

  // Ranged Switchman ability: throws glowing signal flare even when non-primary
  if (
    enemy.archetype === 'switchman' &&
    enemy.abilityCooldown <= 0 &&
    enemyGlobalAttackCooldown <= 0 &&
    distX >= 2.8 &&
    distX <= 7.8 &&
    enemy.grounded
  ) {
    enemy.facing = dx >= 0 ? 1 : -1;
    enemy.pendingThrow = {
      kind: 'flare',
      targetX: player.pos.x,
      targetZ: player.pos.z,
      damage: Math.round(15 * diff.dmgMult)
    };
    enemy.startMove('FLARE_TOSS_ANIM');
    enemy.abilityCooldown = Math.max(2.6, 4.5 * diff.cooldownMult);
    enemy.ctx?.vfx?.showFloatingCallout?.(
      enemy.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
      'RAIL FLARE!',
      '#ff451a'
    );
    onEnemyAttack(diff.globalGap * 0.85);
    return;
  }

  // Iron Conductor Phase 2 ranged flare barrage
  if (
    enemy.name === 'IRON CONDUCTOR' &&
    enemy.bossPhase2 &&
    enemy.abilityCooldown <= 0 &&
    enemyGlobalAttackCooldown <= 0 &&
    distX >= 3.2 &&
    distX <= 7.8 &&
    enemy.grounded
  ) {
    enemy.facing = dx >= 0 ? 1 : -1;
    enemy.pendingThrow = {
      kind: 'flare',
      doubleFlare: true,
      targetX: player.pos.x,
      targetZ: player.pos.z,
      damage: Math.round(16 * diff.dmgMult)
    };
    enemy.startMove('FLARE_TOSS_ANIM');
    enemy.abilityCooldown = 4.6;
    enemy.ctx?.vfx?.showFloatingCallout?.(
      enemy.pos.clone().add(new THREE.Vector3(0, 2.4, 0)),
      'SIGNAL BARRAGE!',
      '#ffd166'
    );
    onEnemyAttack(diff.globalGap * 0.9);
    return;
  }

  // Non-primary enemies circle closer and strafe faster on higher levels
  if (!isPrimaryAttacker) {
    const holdDist = Math.max(2.3, (3.5 - (levelId - 1) * 0.22) + (enemy.archetype === 'boss' ? -0.4 : 0.45));
    const strafeMult = 0.3 + (levelId - 1) * 0.06;
    if (distX < holdDist - 0.5) {
      enemy.vel.x = -Math.sign(dx || 1) * enemy.speed * 0.55;
      enemy.state = 'WALK';
      applyObstacleAvoidance(enemy, player, obstacles);
    } else if (distX > holdDist + 1.1) {
      enemy.vel.x = Math.sign(dx) * enemy.speed * 0.65;
      enemy.state = 'WALK';
      applyObstacleAvoidance(enemy, player, obstacles);
    } else {
      enemy.vel.z = Math.sin(enemy.animTime * 1.4 + enemy.aiStrafeDir) * enemy.speed * strafeMult;
      enemy.state = 'IDLE';
    }
    return;
  }

  // Primary attacker mid-range signature abilities
  if (enemy.grounded && enemy.abilityCooldown <= 0) {
    // Shielder: super-armored bull charge
    if (
      enemy.archetype === 'shielder' &&
      distX >= 2.1 && distX <= 5.4 && distZ < 0.78 &&
      enemyGlobalAttackCooldown <= 0 &&
      activeAttackers < diff.maxAttackers
    ) {
      enemy.startMove('SHIELD_CHARGE');
      enemy.abilityCooldown = 4.6;
      enemy.ctx?.vfx?.showFloatingCallout?.(
        enemy.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
        'BULL CHARGE!',
        '#ffaa22'
      );
      onEnemyAttack(diff.globalGap);
      return;
    }

    // Acrobat: frontflip vault over blocking/attacking player
    if (
      enemy.archetype === 'acrobat' &&
      distX >= 1.1 && distX <= 2.8 && distZ < 0.9 &&
      (player.state === 'BLOCK' || player.state === 'ATTACK' || Math.random() < 0.25)
    ) {
      enemy.startFrontflip(Math.sign(dx || 1));
      enemy.abilityCooldown = 4.2;
      enemy.ctx?.vfx?.showFloatingCallout?.(
        enemy.pos.clone().add(new THREE.Vector3(0, 2.1, 0)),
        'VAULT!',
        '#00f5ff'
      );
      return;
    }

    // Bladesman: Iaido draw-dash slash from mid-range
    if (
      enemy.archetype === 'bladesman' &&
      distX >= 2.3 && distX <= 5.2 && distZ < 0.75 &&
      enemyGlobalAttackCooldown <= 0 &&
      activeAttackers < diff.maxAttackers
    ) {
      enemy.startMove('IAIDO_DASH_SLASH');
      enemy.abilityCooldown = 4.5;
      enemy.ctx?.vfx?.showFloatingCallout?.(
        enemy.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
        'IAIDO!',
        '#ff2a55'
      );
      onEnemyAttack(diff.globalGap);
      return;
    }

    // Grappler: super-armored rushing Chain Lariat
    if (
      enemy.archetype === 'grappler' &&
      distX >= 2.0 && distX <= 4.8 && distZ < 0.8 &&
      enemyGlobalAttackCooldown <= 0 &&
      activeAttackers < diff.maxAttackers
    ) {
      enemy.startMove('CHAIN_LARIAT');
      enemy.abilityCooldown = 4.8;
      enemy.ctx?.vfx?.showFloatingCallout?.(
        enemy.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
        'CHAIN LARIAT!',
        '#ff4d6d'
      );
      onEnemyAttack(diff.globalGap);
      return;
    }

    // Lurker: airborne tunnel pounce
    if (
      enemy.archetype === 'lurker' &&
      distX >= 2.2 && distX <= 5.6 && distZ < 0.85 &&
      enemyGlobalAttackCooldown <= 0 &&
      activeAttackers < diff.maxAttackers
    ) {
      enemy.startMove('LURKER_POUNCE');
      enemy.abilityCooldown = 4.0;
      enemy.ctx?.vfx?.showFloatingCallout?.(
        enemy.pos.clone().add(new THREE.Vector3(0, 2.15, 0)),
        'POUNCE!',
        '#7aff38'
      );
      onEnemyAttack(diff.globalGap);
      return;
    }

    // Juggernaut: seismic maul ground quake
    if (
      enemy.archetype === 'juggernaut' &&
      distX >= 1.8 && distX <= 3.6 && distZ < 1.0 &&
      enemyGlobalAttackCooldown <= 0 &&
      activeAttackers < diff.maxAttackers
    ) {
      enemy.startMove('MAUL_QUAKE');
      enemy.abilityCooldown = 4.8;
      enemy.ctx?.vfx?.showFloatingCallout?.(
        enemy.pos.clone().add(new THREE.Vector3(0, 2.3, 0)),
        'QUAKE SLAM!',
        '#ff9f1c'
      );
      onEnemyAttack(diff.globalGap);
      return;
    }

    // Spiker: heavy rail spike ground slam
    if (
      enemy.archetype === 'spiker' &&
      distX >= 1.8 && distX <= 3.8 && distZ < 0.95 &&
      enemyGlobalAttackCooldown <= 0 &&
      activeAttackers < diff.maxAttackers
    ) {
      enemy.startMove('SPIKE_DRIVER');
      enemy.abilityCooldown = 4.4;
      enemy.ctx?.vfx?.showFloatingCallout?.(
        enemy.pos.clone().add(new THREE.Vector3(0, 2.3, 0)),
        'SPIKE SLAM!',
        '#ffaa22'
      );
      onEnemyAttack(diff.globalGap);
      return;
    }

    // Stoker / Railbreaker: super-armored pressurized steam charge
    if (
      (enemy.archetype === 'stoker' || enemy.name === 'RAILBREAKER') &&
      distX >= 2.2 && distX <= 5.6 && distZ < 0.8 &&
      enemyGlobalAttackCooldown <= 0 &&
      activeAttackers < diff.maxAttackers
    ) {
      enemy.startMove('STEAM_CHARGE');
      enemy.abilityCooldown = 4.4;
      enemy.ctx?.vfx?.showFloatingCallout?.(
        enemy.pos.clone().add(new THREE.Vector3(0, 2.35, 0)),
        enemy.name === 'RAILBREAKER' ? 'RAIL CHARGE!' : 'FULL STEAM!',
        '#ff6b21'
      );
      onEnemyAttack(diff.globalGap);
      return;
    }

    // Iron Conductor signature locomotive charge & whistle blast
    if (
      enemy.name === 'IRON CONDUCTOR' &&
      enemyGlobalAttackCooldown <= 0 &&
      activeAttackers < diff.maxAttackers
    ) {
      if (distX >= 2.6 && distX <= 6.2 && distZ < 0.85) {
        enemy.startMove('CONDUCTOR_EXPRESS');
        enemy.abilityCooldown = 4.2;
        enemy.ctx?.vfx?.showFloatingCallout?.(
          enemy.pos.clone().add(new THREE.Vector3(0, 2.45, 0)),
          'EXPRESS CHARGE!',
          '#ff3b20'
        );
        onEnemyAttack(diff.globalGap);
        return;
      }
      if (distX <= 2.7 && distZ < 1.1) {
        enemy.startMove('WHISTLE_SHOCKWAVE');
        enemy.abilityCooldown = 4.6;
        enemy.ctx?.vfx?.showFloatingCallout?.(
          enemy.pos.clone().add(new THREE.Vector3(0, 2.45, 0)),
          'WHISTLE BLAST!',
          '#ffd166'
        );
        onEnemyAttack(diff.globalGap);
        return;
      }
    }
  }

  // Primary attacker closes into true physical striking range
  const desiredX = enemy.archetype === 'bladesman'
    ? 1.65
    : enemy.archetype === 'boss'
      ? 1.45
      : ['skater', 'shielder', 'acrobat', 'thrower', 'juggernaut', 'toxifier', 'lurker', 'grappler', 'spiker', 'switchman', 'stoker'].includes(enemy.archetype)
        ? 1.38
        : 1.18;

  if (distX > desiredX || distZ > 0.48) {
    const moveX = distX > desiredX ? Math.sign(dx) : 0;
    const moveZ = distZ > 0.28 ? Math.sign(dz) : 0;
    enemy.vel.x = moveX * enemy.speed;
    enemy.vel.z = moveZ * enemy.speed * 0.72;
    if (enemy.archetype === 'lurker') {
      enemy.vel.z += Math.sin(enemy.animTime * 6.5) * enemy.speed * 0.45;
    }
    enemy.state = 'WALK';
    applyObstacleAvoidance(enemy, player, obstacles);
  } else {
    enemy.state = 'IDLE';
    if (enemy.aiCooldown <= 0 && activeAttackers < diff.maxAttackers && enemyGlobalAttackCooldown <= 0) {
      let pool = ['JAB', 'CROSS', 'LOW_KICK', 'ELBOW_SMASH'];
      if (levelId >= 2 && enemy.archetype === 'brawler') pool.push('HOOK', 'UPPERCUT');
      if (levelId >= 3 && enemy.archetype === 'brawler') pool.push('HAMMER_FIST');
      if (levelId >= 4 && enemy.archetype === 'brawler') pool.push('RADIAL_PUNCH');
      if (enemy.archetype === 'kickboxer') {
        pool = ['LOW_KICK', 'FRONT_KICK', 'ROUNDHOUSE', 'SPIN_BACK_KICK'];
        if (levelId >= 3) pool.push('AXE_KICK');
        if (levelId >= 4) pool.push('ROLLDOWN_KICK');
      }
      if (enemy.archetype === 'striker') {
        pool = ['FLYING_KNEE', 'SPIN_BACKFIST', 'ROUNDHOUSE'];
        if (levelId >= 3) pool.push('DROP_KICK');
        if (levelId >= 4) pool.push('SUPERMAN');
      }
      if (enemy.archetype === 'skater') {
        pool = ['BAT_SWING', 'BAT_SWING', 'BAT_GRANDSLAM', 'LOW_KICK'];
        if (levelId >= 4) pool.push('FRONT_KICK');
      }
      if (enemy.archetype === 'shielder') {
        pool = ['WRENCH_SLAM', 'CROSS', 'HOOK', 'SHIELD_CHARGE'];
      }
      if (enemy.archetype === 'acrobat') {
        pool = ['BATON_FLURRY', 'BATON_FLURRY', 'VOLT_SLAM', 'FLYING_KNEE', 'ROUNDHOUSE'];
      }
      if (enemy.archetype === 'bladesman') {
        pool = ['KATANA_SLASH', 'KATANA_SLASH', 'IAIDO_DASH_SLASH', 'SPIN_BACKFIST'];
      }
      if (enemy.archetype === 'thrower') {
        pool = ['CROWBAR_SWING', 'CROWBAR_SWING', 'CROWBAR_HOOK', 'ELBOW_SMASH'];
      }
      if (enemy.archetype === 'boxer') {
        pool = ['BOXER_FLURRY', 'BOXER_FLURRY', 'JAB', 'CROSS', 'BOXER_UPPER'];
      }
      if (enemy.archetype === 'grappler') {
        pool = ['GRAPPLER_SLAM', 'CHAIN_LARIAT', 'HOOK', 'HAMMER_FIST'];
      }
      if (enemy.archetype === 'juggernaut') {
        pool = ['MAUL_SWING', 'MAUL_SWING', 'MAUL_QUAKE', 'HAMMER_FIST'];
      }
      if (enemy.archetype === 'toxifier') {
        pool = ['SLUDGE_SWEEP', 'SLUDGE_SWEEP', 'ELBOW_SMASH', 'LOW_KICK'];
      }
      if (enemy.archetype === 'lurker') {
        pool = ['CLAW_FRENZY', 'CLAW_FRENZY', 'LURKER_POUNCE', 'LOW_KICK'];
      }
      if (enemy.archetype === 'spiker') {
        pool = ['RAIL_SWEEP', 'RAIL_SWEEP', 'SPIKE_DRIVER', 'HAMMER_FIST'];
      }
      if (enemy.archetype === 'switchman') {
        pool = ['LANTERN_WHIP', 'LANTERN_WHIP', 'LOW_KICK', 'CROSS'];
      }
      if (enemy.archetype === 'stoker') {
        pool = ['BOILER_SWING', 'BOILER_SWING', 'STEAM_CHARGE', 'HOOK'];
      }
      if (enemy.archetype === 'boss') {
        if (enemy.name === 'RAILBREAKER') {
          pool = ['BOILER_SWING', 'SPIKE_DRIVER', 'STEAM_CHARGE', 'MAUL_QUAKE', 'HOOK', 'HAMMER_FIST'];
        } else if (enemy.name === 'IRON CONDUCTOR') {
          pool = ['WHISTLE_SHOCKWAVE', 'CONDUCTOR_EXPRESS', 'LANTERN_WHIP', 'SPIKE_DRIVER', 'RADIAL_PUNCH', 'UPPERCUT'];
        } else {
          pool = ['CROSS', 'HOOK', 'AXE_KICK', 'ROUNDHOUSE', 'UPPERCUT', 'DROP_KICK'];
          if (levelId >= 3) pool.push('SUPERMAN', 'SPIN_BACK_KICK');
          if (levelId >= 5) pool.push('RADIAL_PUNCH');
          if (levelId >= 6) pool.push('HAMMER_FIST', 'SPIN_BACKFIST');
          if (levelId >= 7) pool.push('FLYING_KNEE');
          if (levelId >= 8) pool.push('SLUDGE_SWEEP', 'MAUL_QUAKE', 'GRAPPLER_SLAM');
        }
      }
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      enemy.startMove(chosen);
      const baseCd = enemy.archetype === 'boss'
        ? (1.0 + Math.random() * 0.48)
        : (1.28 + Math.random() * 0.72);
      const minCd = Math.max(0.32, 0.48 - (levelId - 1) * 0.04);
      enemy.aiCooldown = Math.max(minCd, baseCd * diff.cooldownMult);
      onEnemyAttack(diff.globalGap);
    }
  }
}
