// =========================================================================
// Fighter State Machine — Authoritative Grounding/Fall Fix,
// Speed-Driven Walk/Run Animation, and Skill Tree Modifiers
// =========================================================================
import * as THREE from 'three';
import {
  BASE_RUN_SPEED,
  BASE_WALK_SPEED,
  CLICK_HIT_COOLDOWN,
  CLICK_SPAM_THRESHOLD,
  CLICK_SPAM_WINDOW,
  GRAVITY,
  LANE_MAX_Z,
  LANE_MIN_Z,
  MAX_AIR_HITS,
  WALK_ACCEL,
  WALK_DECEL
} from '../config/constants.js';
import { BLOCK_POSE, GUARD_POSE, MOVES } from '../config/moves.js';
import { SIFU_ARENA_RADIUS, SIFU_MOVES, SIFU_POSES } from '../config/sifuConfig.js';
import { computeSkillModifiers, isMoveUnlocked } from '../config/skillTree.js';
import {
  DEFAULT_RAGE_ABILITY_ID,
  RAGE_MAX,
  computeRageGainOnDeal,
  computeRageGainOnTaken,
  getRageAbility,
  getRageDrainRate,
  hasRageEffect
} from '../config/rage.js';
import {
  applyPoseToRig,
  computeLocomotionPose,
  lerpPose,
  normalizeAngle,
  sampleKeyframes
} from './animation.js';
import { buildScaledMove, getDamageSwipeColor } from './swipe.js';

export class Fighter {
  constructor({
    name,
    isPlayer = false,
    archetype = 'player',
    hp = 150,
    speed = 5.8,
    scale = 1.0,
    palette,
    x = 0,
    z = 0,
    rig,
    ctx = null,
    mode3D = false,
    yaw = null,
    arenaRadius = SIFU_ARENA_RADIUS,
    maxStructure = 100,
    weaponType = null,
    hasShield = false,
    hasIronPlating = false,
    anchoredFooting = false,
    weaponTag = null
  }) {
    this.name = name;
    this.isPlayer = isPlayer;
    this.archetype = archetype;
    this.baseMaxHp = hp;
    this.maxHp = hp;
    this.hp = hp;
    this.speed = speed;
    this.scale = scale;
    this.chi = 0;
    this.maxChi = 100;
    this.rage = 0;
    this.maxRage = RAGE_MAX;
    this.selectedRageAbility = DEFAULT_RAGE_ABILITY_ID;
    this.activeRageAbility = null;
    this.rageActive = false;
    this.rageActivatedFull = false;
    this.rageDrainRate = 0;
    this.ctx = ctx;

    // 3rd-Person Sifu Mode properties (unused when mode3D === false)
    this.mode3D = !!mode3D;
    this.arenaRadius = arenaRadius;
    this.yaw = yaw !== null ? yaw : (isPlayer ? Math.PI : 0);
    this.structure = 0;
    this.maxStructure = maxStructure;
    this.structureRecoverTimer = 0;
    this.avoidTimer = 0;
    this.avoidCooldown = 0;
    this.avoidSide = 1;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.staggerTimer = 0;
    this.takedownTimer = 0;
    this.sifuDmgMult = 1.0;
    this.weapon = null;
    this.weaponMesh = null;
    this.sifuCustomDamageHandler = null;
    this.isElite = false;
    this.isBoss = false;
    this.telegraphGlow = null;
    this.comboQueue = [];
    this.counterWindow = 0;

    this.pos = new THREE.Vector3(x, 0, z);
    this.vel = new THREE.Vector3();
    this.facing = isPlayer ? 1 : -1;

    this.state = 'IDLE'; // IDLE, WALK, JUMP, ATTACK, BLOCK, HITSTUN, LAUNCHED, KNOCKDOWN, GETUP, ROLL, BACKFLIP, FRONTFLIP, DEAD
    this.stateTimer = 0;
    this.animTime = Math.random() * 5;
    this.flashTimer = 0;
    this.flashOverride = null;

    // Authoritative grounding & fall state (fixes mid-fall freeze bug!)
    this.grounded = true;
    this.airborneTime = 0;
    this.bounceCount = 0;
    this.launchedTimer = 0;
    this.deathBouncesRemaining = 0;

    // Locomotion / biomechanical walk-run state
    this.walkPhase = 0;
    this.prevStepSign = 1;
    this.runBlend = 0;
    this.sustainMoveTime = 0;
    this.isSprinting = false;

    // Combat & Combo state
    this.currentMove = null;
    this.currentMoveKey = null;
    this.moveTime = 0;
    this.moveWindupTimer = 0;
    this.moveWindupDuration = 0;
    this.pendingMoveLaunch = false;
    this.activeMoveTarget = null;
    this.multiHitTimer = 0;
    this.hasHitTargets = new Set();
    this.prevEffectorPos = null;
    this.punchStep = 0;
    this.kickStep = 0;
    this.comboWindow = 0;
    this.parryWindow = 0;
    this.inputBuffer = null;
    this.groundBouncePending = false;

    // Anti-stunlock & wake-up protection
    this.invulnTimer = 0;
    this.consecutiveHitsTaken = 0;
    this.hitResetTimer = 0;
    this.airHitsTaken = 0;
    this.airHitProtected = false;

    // Anti-click-spam tracking
    this.clickCooldown = 0;
    this.consecutiveClickHits = 0;
    this.clickSpamResetTimer = 0;

    // Skill tree & upgrade modifiers (player)
    this.unlockedSkills = new Set();
    this.upgradeLevels = null;
    this.skillMods = computeSkillModifiers(this.unlockedSkills, this.upgradeLevels);
    this.secondWindUsed = false;
    this.shadowCritTimer = 0;
    this.bowlingTimer = 0;
    this.bowlingDir = 1;
    this.bowledTargets = new Set();
    this.projectileClearsDone = false;

    // Air-attack & Jump Backflip/Frontflip tracking
    this.airAttacksUsed = 0;
    this.airHopUsed = false;
    this.airFlipUsed = false;
    this.flipTime = 0;
    this.flipDuration = 0.44;
    this.flipDir = -1;
    this.flipCooldown = 0;

    // Backward Evade Roll
    this.rollDir = 0;
    this.rollTime = 0;
    this.rollDuration = 0.34;
    this.rollCooldown = 0;

    // Enemy AI timers
    this.aiCooldown = 0.6 + Math.random() * 0.7;
    this.aiStrafeDir = Math.random() * 6.28;

    // Specialist enemy weapon & ability state
    this.weaponType = weaponType;
    this.hasShield = !!hasShield;
    this.hasIronPlating = !!hasIronPlating;
    this.anchoredFooting = !!(anchoredFooting || archetype === 'spiker');
    this.steamVentUsed = false;
    this.overheated = false;
    this.bossPhase2 = false;
    this.weaponTag = weaponTag;
    this.abilityCooldown = 1.6 + Math.random() * 1.2;
    this.counterStanceTimer = 0;
    this.slipTimer = 0;
    this.enraged = false;
    this.poisonTimer = 0;
    this.poisonTickTimer = 0;
    this.poisonTickDmg = 4;
    this.pendingThrow = null;

    this.rig = rig;
    this.baseColor = palette ? palette.body : 0xffffff;
    if (this.ctx && this.ctx.scene && this.rig) {
      this.ctx.scene.add(this.rig.root);
      this.ctx.scene.add(this.rig.shadowDisc);
    }
  }

  applyUnlockedSkills(unlockedSkills, preserveHpRatio = false, upgradeLevels = undefined) {
    this.unlockedSkills = unlockedSkills;
    if (upgradeLevels !== undefined) {
      this.upgradeLevels = upgradeLevels;
    }
    const prevMax = this.maxHp;
    this.skillMods = computeSkillModifiers(unlockedSkills, this.upgradeLevels);
    this.maxHp = this.baseMaxHp + this.skillMods.bonusMaxHp;
    this.maxChi = 100 + (this.skillMods.bonusMaxChi || 0);
    this.chi = Math.min(this.maxChi, this.chi);
    if (preserveHpRatio && prevMax > 0) {
      this.hp = Math.min(this.maxHp, Math.round((this.hp / prevMax) * this.maxHp));
    } else if (this.maxHp > prevMax) {
      this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - prevMax));
    }
  }

  applyPoison(duration = 3.0, tickDmg = 4) {
    if (this.state === 'DEAD') return;
    const wasFresh = this.poisonTimer <= 0;
    this.poisonTimer = Math.max(this.poisonTimer, duration);
    this.poisonTickDmg = Math.max(this.poisonTickDmg, tickDmg);
    if (wasFresh) {
      this.poisonTickTimer = 1.0;
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.35, 0)),
        'POISONED!',
        '#6bff38'
      );
    }
  }

  getForwardVector() {
    if (this.mode3D) {
      return { x: Math.sin(this.yaw), z: Math.cos(this.yaw) };
    }
    return { x: this.facing, z: 0 };
  }

  facePoint(tx, tz) {
    const dx = tx - this.pos.x;
    const dz = tz - this.pos.z;
    if (Math.hypot(dx, dz) > 0.01) {
      this.yaw = Math.atan2(dx, dz);
      this.facing = dx >= 0 ? 1 : -1;
    }
  }

  getWeaponReachBonus() {
    return this.weapon ? (this.weapon.reachExtend || 0) : 0;
  }

  computeMoveDamage(move) {
    if (!this.isPlayer) return move.damage;
    if (this.mode3D) {
      const wepMult = this.weapon ? this.weapon.dmgBonus : 1.0;
      return Math.round(move.damage * this.sifuDmgMult * wepMult);
    }
    let mult = this.skillMods.allDmgMult || 1.0;
    if (move.category === 'punch') mult *= this.skillMods.punchDmgMult;
    if (move.category === 'kick') mult *= this.skillMods.kickDmgMult;
    if (this.shadowCritTimer > 0) mult *= 1.45;
    return Math.round(move.damage * mult);
  }

  computeMoveKnockback(move) {
    if (!this.isPlayer) return move.knockback;
    let mult = this.skillMods.kbMult || 1.0;
    if (move.category === 'punch') mult *= this.skillMods.punchKbMult;
    return move.knockback * mult;
  }

  isGrounded() {
    return this.grounded;
  }

  setAirborne(vy) {
    this.vel.y = vy;
    if (vy > 0 || this.pos.y > 0) {
      this.grounded = false;
      this.airborneTime = 0;
    }
  }

  resetSpinAngles() {
    if (!this.rig || !this.rig.joints || !this.rig.joints.hips) return;
    this.rig.joints.hips.rotation.x = normalizeAngle(this.rig.joints.hips.rotation.x);
    this.rig.joints.hips.rotation.y = normalizeAngle(this.rig.joints.hips.rotation.y);
  }

  gainChi(amount) {
    if (!this.isPlayer) return;
    const scaled = amount * (this.skillMods.chiGainMult || 1.0);
    this.chi = Math.min(this.maxChi, this.chi + scaled);
  }

  selectRageAbility(abilityId) {
    this.selectedRageAbility = getRageAbility(abilityId).id;
    return this.selectedRageAbility;
  }

  hasRageEffect(effectKey) {
    return hasRageEffect(this, effectKey);
  }

  gainRage(amount) {
    if (!this.isPlayer || this.state === 'DEAD' || this.rageActive || !(amount > 0)) return;
    const prev = this.rage;
    this.rage = Math.min(this.maxRage, this.rage + amount);
    if (prev < this.maxRage && this.rage >= this.maxRage) {
      this.ctx?.sfx?.rageReady?.();
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.55, 0)),
        'RAGE MAX! [X]',
        '#ff5a1f'
      );
    }
  }

  canActivateRage() {
    if (!this.isPlayer || this.state === 'DEAD' || this.rageActive) return false;
    const ability = getRageAbility(this.selectedRageAbility);
    return this.rage >= ability.minActivationRage;
  }

  activateRage(abilityId = this.selectedRageAbility) {
    if (!this.isPlayer || this.state === 'DEAD' || this.rageActive) return false;
    const ability = getRageAbility(abilityId);
    if (this.rage < ability.minActivationRage) {
      this.ctx?.sfx?.locked?.();
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
        'NO RAGE!',
        '#ff5a36'
      );
      return false;
    }

    const wasFull = this.rage >= this.maxRage;
    this.selectedRageAbility = ability.id;
    this.activeRageAbility = ability.id;
    this.rageActive = true;
    this.rageActivatedFull = wasFull;
    this.rageDrainRate = getRageDrainRate(ability.id, wasFull);

    this.ctx?.sfx?.rageActivate?.(wasFull);
    this.ctx?.addCameraShake?.(wasFull ? 0.28 : 0.16);
    this.ctx?.vfx?.spawnShockwave?.(
      this.pos.clone().add(new THREE.Vector3(0, 0.3, 0)),
      ability.hex,
      wasFull ? 4.4 : 2.8
    );
    this.ctx?.vfx?.spawnSparks?.(
      this.pos.clone().add(new THREE.Vector3(0, 1.15, 0)),
      ability.hex,
      wasFull ? 24 : 14,
      wasFull ? 9.0 : 6.8
    );
    this.ctx?.vfx?.spawnScreenFlash?.(
      wasFull ? 'rgba(255, 59, 32, 0.28)' : 'rgba(255, 90, 32, 0.16)',
      wasFull ? 140 : 90
    );
    this.ctx?.vfx?.showFloatingCallout?.(
      this.pos.clone().add(new THREE.Vector3(0, 2.55, 0)),
      wasFull ? `${ability.name}!` : `${ability.name}! (FAST DRAIN)`,
      wasFull ? ability.accentColor : '#ff7a45'
    );
    this.ctx?.onMoveCallout?.(
      wasFull
        ? `RAGE: ${ability.name}! BLOCKS PIERCED`
        : `RAGE: ${ability.name}! (PARTIAL · FAST DRAIN)`
    );
    return true;
  }

  deactivateRage() {
    this.rageActive = false;
    this.activeRageAbility = null;
    this.rageActivatedFull = false;
    this.rageDrainRate = 0;
  }

  startBackflip(dir = -this.facing) {
    const flipDir = dir === 1 ? 1 : -1;
    this.state = 'BACKFLIP';
    this.flipTime = 0;
    this.airFlipUsed = true;
    this.flipDir = flipDir;
    this.facing = -flipDir;
    this.currentMove = null;
    this.currentMoveKey = null;
    this.moveWindupTimer = 0;
    this.moveWindupDuration = 0;
    this.pendingMoveLaunch = false;
    this.activeMoveTarget = null;
    this.prevEffectorPos = null;
    this.inputBuffer = null;
    this.vel.x = this.flipDir * 7.2;
    this.setAirborne(8.6);
    this.vel.z *= 0.35;
    this.invulnTimer = Math.max(this.invulnTimer, 0.34);
    this.ctx?.sfx?.jump();
    this.ctx?.vfx?.spawnDust(this.pos, 7);
    if (this.isPlayer) {
      this.ctx?.onMoveCallout?.('MOVE: JUMP BACKFLIP');
      this.ctx?.vfx?.showFloatingCallout(this.pos.clone().add(new THREE.Vector3(0, 2.1, 0)), 'BACKFLIP!', '#00f5ff');
    }
  }

  startFrontflip(dir = this.facing) {
    const flipDir = dir === 1 ? 1 : -1;
    this.state = 'FRONTFLIP';
    this.flipTime = 0;
    this.airFlipUsed = true;
    this.flipDir = flipDir;
    this.facing = flipDir;
    this.currentMove = null;
    this.currentMoveKey = null;
    this.moveWindupTimer = 0;
    this.moveWindupDuration = 0;
    this.pendingMoveLaunch = false;
    this.activeMoveTarget = null;
    this.prevEffectorPos = null;
    this.inputBuffer = null;
    this.vel.x = this.flipDir * 8.4;
    this.setAirborne(8.9);
    this.vel.z *= 0.35;
    this.invulnTimer = Math.max(this.invulnTimer, 0.3);
    this.ctx?.sfx?.jump();
    this.ctx?.vfx?.spawnDust(this.pos, 7);
    if (this.isPlayer) {
      this.ctx?.onMoveCallout?.('MOVE: FRONTFLIP VAULT');
      this.ctx?.vfx?.showFloatingCallout(this.pos.clone().add(new THREE.Vector3(0, 2.1, 0)), 'FRONTFLIP!', '#38ff7a');
    }
  }

  startRollBack(dir) {
    this.state = 'ROLL';
    this.rollDir = dir === 1 ? 1 : -1;
    this.rollTime = 0;
    this.currentMove = null;
    this.currentMoveKey = null;
    this.moveWindupTimer = 0;
    this.moveWindupDuration = 0;
    this.pendingMoveLaunch = false;
    this.activeMoveTarget = null;
    this.prevEffectorPos = null;
    this.inputBuffer = null;
    this.vel.x = this.rollDir * 8.6;
    this.vel.z *= 0.3;
    this.invulnTimer = Math.max(this.invulnTimer, this.rollDuration);
    this.ctx?.sfx?.roll();
    this.ctx?.vfx?.spawnDust(this.pos, 8);
    if (this.isPlayer) {
      this.ctx?.onMoveCallout?.('MOVE: EVADE ROLL BACK');
    }
  }

  applyMoveLaunchImpulse(move) {
    if (!move) return;
    if (move.isPlayerProjectile) {
      this.ctx?.onPlayerFireChiWave?.(this, move);
    }
    const fwd = this.getForwardVector();
    if (move.lungeX) {
      this.vel.x = fwd.x * move.lungeX;
      if (this.mode3D) this.vel.z = fwd.z * move.lungeX;
    } else if (move.stepX) {
      this.vel.x = fwd.x * move.stepX;
      if (this.mode3D) this.vel.z = fwd.z * move.stepX;
    }

    if (move.lungeY) {
      if (move.lungeY > 0) {
        this.setAirborne(move.lungeY);
      } else {
        this.vel.y = move.lungeY;
      }
    } else if (move.airHopY && !this.airHopUsed) {
      this.setAirborne(Math.max(this.vel.y, move.airHopY));
      this.airHopUsed = true;
    }

    if (move.fromSwipe && this.ctx?.sfx?.slashRelease) {
      this.ctx.sfx.slashRelease(move.swipePower || 0);
    } else {
      this.ctx?.sfx?.whoosh();
    }
  }

  startMove(moveKey, options = null) {
    const move = SIFU_MOVES[moveKey] || MOVES[moveKey];
    if (!move) return false;

    const fromSwipe = !!options?.fromSwipe;
    const isSimpleClick = !!(options?.fromClick || move.isSimpleClick);
    const moveUnlocked = isMoveUnlocked(move, this.unlockedSkills);

    if (this.isPlayer && isSimpleClick && this.clickCooldown > 0) {
      return false;
    }

    // Gate non-swipe player moves behind Skill Tree unlocks; swipes allow immediate use
    // and grant a +15% mastery bonus when the corresponding Skill Tree node is unlocked.
    if (this.isPlayer && !fromSwipe && !moveUnlocked) {
      this.ctx?.sfx?.locked?.();
      this.ctx?.vfx?.showFloatingCallout(
        this.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
        'LOCKED! SKILL TREE',
        '#ffbe0b'
      );
      return false;
    }

    // Check EX CHI cost
    if (move.exCost) {
      if (this.chi < move.exCost) {
        if (this.isPlayer) {
          this.ctx?.vfx?.showFloatingCallout(
            this.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
            `NEED ${move.exCost} CHI!`,
            '#ff2a85'
          );
        }
        return false;
      }
      this.chi -= move.exCost;
      this.ctx?.sfx?.ex();
      this.ctx?.vfx?.spawnShockwave(this.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), move.trailColor, 3.0);
      this.ctx?.addCameraShake?.(0.22);
    }

    // Cap mid-air attacks per jump (upgraded by Rolldown & Meteor skill)
    const maxAir = this.isPlayer ? this.skillMods.maxAirAttacks : 2;
    if (!this.grounded && ['AIR_PUNCH', 'JUMP_KICK', 'METEOR_DIVE'].includes(moveKey)) {
      if (this.airAttacksUsed >= maxAir) return false;
      this.airAttacksUsed++;
    }

    let effectiveMove = move;
    if (options?.swipeMetrics?.isSwipe) {
      const masteryBonus = (this.isPlayer && move.unlockSkillId && moveUnlocked) ? 1.15 : 1.0;
      effectiveMove = buildScaledMove(move, options.swipeMetrics, masteryBonus);
    } else if (options?.fromClick && !this.grounded) {
      effectiveMove = {
        ...move,
        damage: Math.max(1, Math.round(move.damage * 0.7)),
        heavy: false
      };
    }

    if (this.isPlayer && !this.mode3D) {
      if (isSimpleClick) {
        effectiveMove = { ...effectiveMove, fromClick: true, isSimpleClick: true };
        this.clickCooldown = CLICK_HIT_COOLDOWN;
      } else {
        this.consecutiveClickHits = 0;
        this.clickSpamResetTimer = 0;
      }
      // Sync 3D limb trail, charge particles & shockwave color to actual move damage
      const finalDmg = this.computeMoveDamage(effectiveMove);
      effectiveMove = { ...effectiveMove, trailColor: getDamageSwipeColor(finalDmg).hex };
    }

    // Target facing & Z-alignment
    this.activeMoveTarget = null;
    if (this.mode3D) {
      if (options?.targetEnemy && options.targetEnemy.state !== 'DEAD') {
        this.activeMoveTarget = options.targetEnemy;
        this.facePoint(options.targetEnemy.pos.x, options.targetEnemy.pos.z);
      } else if (typeof options?.forcedYaw === 'number') {
        this.yaw = options.forcedYaw;
      }
    } else if (options?.targetEnemy && options.targetEnemy.state !== 'DEAD') {
      const targetEnemy = options.targetEnemy;
      this.activeMoveTarget = targetEnemy;
      this.facing = targetEnemy.pos.x >= this.pos.x ? 1 : -1;
      const dzToTarget = targetEnemy.pos.z - this.pos.z;
      if (Math.abs(dzToTarget) > 0.12 && Math.abs(dzToTarget) < 1.9) {
        this.vel.z = Math.sign(dzToTarget) * Math.min(4.2, Math.abs(dzToTarget) * 5.0);
      }
    } else if (options?.forcedFacing) {
      this.facing = options.forcedFacing >= 0 ? 1 : -1;
    } else {
      // Light melee facing snap & gentle close-quarters Z-alignment
      const enemies = this.ctx?.getEnemies?.() || [];
      let targetEnemy = null;
      if (this.isPlayer && enemies.length > 0) {
        let bestScore = Infinity;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (e.state === 'DEAD') continue;
          const dx = e.pos.x - this.pos.x;
          const dz = e.pos.z - this.pos.z;
          if (Math.abs(dx) > 2.2 || Math.abs(dz) > 1.15) continue;
          const score = Math.abs(dx) + Math.abs(dz) * 1.4;
          if (score < bestScore) {
            bestScore = score;
            targetEnemy = e;
          }
        }
        if (targetEnemy) {
          const holdingDir = this.ctx?.isHoldingHorizontal?.() || false;
          if (!holdingDir) {
            this.facing = targetEnemy.pos.x >= this.pos.x ? 1 : -1;
          }
          const dzToTarget = targetEnemy.pos.z - this.pos.z;
          if (Math.abs(dzToTarget) > 0.12 && Math.abs(dzToTarget) < 1.0) {
            this.vel.z = Math.sign(dzToTarget) * Math.min(3.8, Math.abs(dzToTarget) * 4.8);
          }
        }
      }
    }

    this.state = 'ATTACK';
    this.currentMove = effectiveMove;
    this.currentMoveKey = moveKey;
    this.moveTime = 0;
    this.multiHitTimer = 0;
    this.hasHitTargets.clear();
    this.prevEffectorPos = null;
    this.comboWindow = 0.55;
    this.projectileClearsDone = false;
    if (effectiveMove.invulnOnStart > 0) {
      this.invulnTimer = Math.max(this.invulnTimer, effectiveMove.invulnOnStart);
    }

    if (effectiveMove.windupDuration > 0 || (this.mode3D && !this.isPlayer && effectiveMove.telegraphTime > 0)) {
      const wd = effectiveMove.windupDuration > 0 ? effectiveMove.windupDuration : effectiveMove.telegraphTime;
      this.moveWindupDuration = wd;
      this.moveWindupTimer = wd;
      this.pendingMoveLaunch = true;
      if (effectiveMove.windupDuration > 0) {
        this.ctx?.sfx?.charge?.(effectiveMove.swipePower || 0);
      }
      if (this.isPlayer) {
        this.ctx?.onMoveCallout?.(`MOVE: ${effectiveMove.name} [${effectiveMove.swipeTier} CHARGE]`);
      }
    } else {
      this.moveWindupDuration = 0;
      this.moveWindupTimer = 0;
      this.pendingMoveLaunch = false;
      this.applyMoveLaunchImpulse(effectiveMove);
      if (this.isPlayer) {
        this.ctx?.onMoveCallout?.(`MOVE: ${effectiveMove.name}`);
      }
    }
    return true;
  }

  triggerClickSpamCounter(attacker, sparkPos) {
    attacker.consecutiveClickHits = 0;
    attacker.clickSpamResetTimer = 0;

    // Snap enemy toward player and launch a visual counter HOOK without double-hitting
    this.facing = attacker.pos.x >= this.pos.x ? 1 : -1;
    this.state = 'IDLE';
    this.stateTimer = 0;
    this.flashTimer = 0.2;
    this.flashOverride = 'guardbreak';
    this.startMove('HOOK');
    this.hasHitTargets.add(attacker);

    // Cancel player's active attack/wind-up/buffer
    attacker.currentMove = null;
    attacker.currentMoveKey = null;
    attacker.moveWindupTimer = 0;
    attacker.moveWindupDuration = 0;
    attacker.pendingMoveLaunch = false;
    attacker.activeMoveTarget = null;
    attacker.prevEffectorPos = null;
    attacker.inputBuffer = null;

    const diff = this.ctx?.getLevelDifficulty?.() || { dmgMult: 1.0 };
    const counterDmg = Math.max(8, Math.round(14 * diff.dmgMult));
    attacker.hp = Math.max(0, attacker.hp - counterDmg);
    attacker.gainRage?.(computeRageGainOnTaken(counterDmg, { blocked: false }));
    attacker.flashTimer = 0.18;
    attacker.flashOverride = 'hit';

    const hitPos = sparkPos || attacker.pos.clone().add(new THREE.Vector3(0, 1.25, 0));
    this.ctx?.sfx?.hitHeavy?.();
    this.ctx?.sfx?.guardBreak?.();
    this.ctx?.triggerHitstop?.(0.08);
    this.ctx?.addCameraShake?.(0.32);
    this.ctx?.vfx?.spawnSparks?.(hitPos, 0xff2a85, 18, 8.2);
    this.ctx?.vfx?.spawnShockwave?.(this.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), 0xff2a85, 3.0);
    this.ctx?.vfx?.showFloatingCallout?.(
      this.pos.clone().add(new THREE.Vector3(0, 2.35, 0)),
      'COUNTER!',
      '#ff2a85'
    );
    this.ctx?.vfx?.showFloatingCallout?.(
      attacker.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
      `-${counterDmg} KNOCKED DOWN!`,
      '#ff2a85'
    );

    if (attacker.hp <= 0) {
      if (attacker.isPlayer && attacker.skillMods.secondWind && !attacker.secondWindUsed) {
        attacker.secondWindUsed = true;
        attacker.hp = Math.max(1, Math.round(attacker.maxHp * 0.4));
        attacker.chi = Math.min(attacker.maxChi, attacker.chi + 50);
        attacker.invulnTimer = 1.6;
        attacker.flashTimer = 0.45;
        attacker.flashOverride = 'secondwind';
        attacker.state = 'IDLE';
        attacker.grounded = true;
        attacker.pos.y = 0;
        attacker.vel.set(0, 0, 0);
        this.ctx?.sfx?.secondWind?.();
        this.ctx?.vfx?.spawnShockwave?.(attacker.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 0xffd166, 5.2);
        this.ctx?.vfx?.showFloatingCallout?.(
          attacker.pos.clone().add(new THREE.Vector3(0, 2.5, 0)),
          'SECOND WIND!',
          '#ffd166'
        );
      } else {
        attacker.die(this);
      }
      return;
    }

    // Knock player back and drop them flat to the ground
    attacker.vel.x = this.facing * 6.8;
    attacker.setAirborne(5.2);
    attacker.state = 'LAUNCHED';
    attacker.launchedTimer = 0;
    attacker.bounceCount = 0;
    attacker.groundBouncePending = false;
  }

  takeDamage(amount, attacker, move, contactPos) {
    if (this.state === 'DEAD') return;

    if (this.mode3D && this.sifuCustomDamageHandler) {
      this.sifuCustomDamageHandler(this, amount, attacker, move, contactPos);
      return;
    }

    if (this.isPlayer && (this.state === 'KNOCKDOWN' || this.state === 'GETUP' || this.invulnTimer > 0)) {
      return;
    }

    // Prevent infinite air juggles: once an enemy has taken MAX_AIR_HITS in air,
    // ignore further airborne hits until they finish falling to the ground.
    if (!this.isPlayer && !this.grounded && this.airHitProtected) {
      return;
    }

    // Invulnerability frames during roll / backflip / frontflip
    if (this.state === 'ROLL' || this.state === 'BACKFLIP' || this.state === 'FRONTFLIP') {
      this.gainChi(12);
      if (this.isPlayer && this.skillMods.shadowCounter) {
        this.shadowCritTimer = 2.5;
        this.ctx?.vfx?.showFloatingCallout(
          this.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
          'SHADOW CRIT READY!',
          '#2de38a'
        );
      } else {
        this.ctx?.vfx?.showFloatingCallout(
          this.pos.clone().add(new THREE.Vector3(0, 2.1, 0)),
          'DODGED! +CHI',
          '#00f5ff'
        );
      }
      return;
    }

    const diff = this.ctx?.getLevelDifficulty?.() || { dmgMult: 1.0 };
    const rageMult = (!attacker.isPlayer && attacker.enraged) ? 1.2 : 1.0;
    const enemyDmgScale = (attacker.archetype === 'boss' ? 0.56 : 0.44) * diff.dmgMult * rageMult;
    let scaledAmount = attacker.isPlayer
      ? amount
      : Math.max(3, Math.round(amount * enemyDmgScale * (this.isPlayer ? (this.skillMods.dmgTakenMult || 1.0) : 1.0)));

    const sparkPos = contactPos || this.pos.clone().add(new THREE.Vector3(0, 1.25, 0));
    const isSimpleClickHit = !!(move && (move.fromClick || move.isSimpleClick));

    // Boxer Bob & Weave Slip Counter: evades incoming close strike and retaliates with BOXER_UPPER
    if (!this.isPlayer && this.slipTimer > 0) {
      this.slipTimer = 0;
      this.ctx?.sfx?.whoosh?.();
      this.ctx?.vfx?.spawnSparks?.(sparkPos, 0xffd166, 14, 7.2);
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
        'SLIP COUNTER!',
        '#ffd166'
      );
      if (attacker) this.facing = attacker.pos.x >= this.pos.x ? 1 : -1;
      this.startMove('BOXER_UPPER');
      return;
    }

    // Juggernaut Iron Plating: reduces light hits by 25% with metallic sparks
    if (
      !this.isPlayer &&
      this.hasIronPlating &&
      !move?.heavy &&
      !(move?.launchY > 2.2) &&
      !move?.unblockable
    ) {
      scaledAmount = Math.max(2, Math.round(scaledAmount * 0.75));
      this.ctx?.vfx?.spawnSparks?.(sparkPos, 0xd8dce4, 8, 4.8);
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
        'PLATED!',
        '#cfd6e0'
      );
    }

    // Spiker Anchored Footing: resists light flinch during heavy wind-up (75% dmg)
    if (
      !this.isPlayer &&
      this.anchoredFooting &&
      this.grounded &&
      this.state === 'ATTACK' &&
      this.moveWindupTimer > 0 &&
      this.currentMove?.heavy &&
      !move?.heavy &&
      !(move?.launchY > 2.2) &&
      !move?.unblockable
    ) {
      const anchoredDmg = Math.max(2, Math.round(scaledAmount * 0.75));
      this.hp = Math.max(0, this.hp - anchoredDmg);
      this.flashTimer = 0.1;
      this.flashOverride = 'hit';
      this.ctx?.vfx?.spawnSparks?.(sparkPos, 0xd99b26, 10, 5.0);
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.15, 0)),
        `-${anchoredDmg} ANCHORED!`,
        '#ffaa22'
      );
      if (attacker?.isPlayer) {
        attacker.gainChi(5);
        this.ctx?.onPlayerHit?.(this, 100);
      }
      if (this.hp <= 0) this.die(attacker);
      return;
    }

    if (!this.isPlayer && attacker?.isPlayer && attacker.shadowCritTimer > 0) {
      attacker.shadowCritTimer = 0;
      this.ctx?.vfx?.spawnSparks?.(sparkPos, 0x2de38a, 14, 7.5);
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.38, 0)),
        'SHADOW CRIT!',
        '#2de38a'
      );
    }

    let isExecutionHit = false;
    if (!this.isPlayer && attacker?.isPlayer && attacker.skillMods.executioner && this.hp <= this.maxHp * 0.3) {
      scaledAmount = Math.round(scaledAmount * 1.35);
      isExecutionHit = true;
    }

    if (!this.isPlayer && attacker && attacker.isPlayer && !isSimpleClickHit) {
      attacker.consecutiveClickHits = 0;
      attacker.clickSpamResetTimer = 0;
    }

    // Block, Guard Break, Counter-Parry Stance & Perfect Parry
    const ignoreEnemyBlock = !this.isPlayer && attacker?.isPlayer && attacker.hasRageEffect('ignoreEnemyBlock');

    // Ronin Counter-Parry Stance (deflects frontal light attacks and retaliates with COUNTER_SLASH)
    if (!this.isPlayer && this.counterStanceTimer > 0) {
      if (ignoreEnemyBlock) {
        this.counterStanceTimer = 0;
        this.ctx?.sfx?.guardBreak?.();
        this.ctx?.vfx?.spawnSparks?.(sparkPos, 0xff3b20, 16, 8.2);
        this.ctx?.vfx?.showFloatingCallout?.(
          this.pos.clone().add(new THREE.Vector3(0, 2.3, 0)),
          'BLOCK PIERCED!',
          '#ff3b20'
        );
      } else {
        const attackerDir = attacker ? Math.sign(attacker.pos.x - this.pos.x || this.facing) : this.facing;
        const fromFront = attackerDir === this.facing;
        const isLightBlockable = !move?.heavy && !(move?.launchY > 2.2) && !move?.unblockable;
        this.counterStanceTimer = 0;
        if (fromFront && isLightBlockable) {
          this.ctx?.sfx?.parry?.();
          this.ctx?.vfx?.spawnSparks?.(sparkPos, 0xffd166, 16, 7.6);
          this.ctx?.vfx?.showFloatingCallout?.(
            this.pos.clone().add(new THREE.Vector3(0, 2.3, 0)),
            'DEFLECTED!',
            '#ffd166'
          );
          if (attacker) this.facing = attacker.pos.x >= this.pos.x ? 1 : -1;
          this.startMove('COUNTER_SLASH');
          return;
        }
        this.ctx?.vfx?.showFloatingCallout?.(
          this.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
          'STANCE BROKEN!',
          '#ff9f1c'
        );
      }
    }

    if (this.state === 'AVOID_HIGH') {
      const side = this.avoidSide || 1;
      applyPoseToRig(this.rig, {
        ...SIFU_POSES.AVOID_HIGH,
        hips: [0.36, -0.35 * side, -0.24 * side],
        spine: [0.32, 0.25 * side, -0.15 * side]
      }, Math.min(1, 30 * dt));
      return;
    }

    if (this.state === 'AVOID_LOW') {
      applyPoseToRig(this.rig, SIFU_POSES.AVOID_LOW, Math.min(1, 30 * dt));
      return;
    }

    if (this.state === 'STAGGERED') {
      const sway = Math.sin(this.animTime * 9.5) * 0.22;
      const bob = Math.abs(Math.sin(this.animTime * 4.75)) * 0.08;
      applyPoseToRig(this.rig, {
        ...SIFU_POSES.STAGGERED,
        hipsY: 0.74 - bob,
        hips: [0.28, sway, 0.14 + sway * 0.75],
        chest: [0.25, -sway * 0.6, sway * 0.4],
        head: [0.46, -sway * 1.1, sway * 0.5],
        armL: [-0.25 + sway * 0.8, 0.35, 0.72],
        armR: [-0.2 - sway * 0.8, -0.35, -0.72]
      }, Math.min(1, 18 * dt));
      return;
    }

    if (this.state === 'DASH') {
      applyPoseToRig(this.rig, SIFU_POSES.DASH, Math.min(1, 28 * dt));
      return;
    }

    if (this.state === 'TAKEDOWN') {
      const p = Math.sin(this.animTime * 22);
      applyPoseToRig(this.rig, {
        ...GUARD_POSE,
        hipsY: 0.9,
        hips: [0.16, p * 0.55, 0],
        chest: [0.14, p * 0.65, 0],
        armR: [-1.5, p * 0.2, -0.1],
        forearmR: [-0.25 - Math.abs(p) * 0.4, 0, 0],
        armL: [-1.4, -p * 0.2, 0.1],
        forearmL: [-0.35 - Math.abs(p) * 0.3, 0, 0]
      }, Math.min(1, 32 * dt));
      return;
    }

    if (this.state === 'BLOCK' && ignoreEnemyBlock) {
      this.ctx?.sfx?.guardBreak?.();
      this.ctx?.vfx?.spawnSparks?.(sparkPos, 0xff3b20, 16, 8.2);
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
        'BLOCK PIERCED!',
        '#ff3b20'
      );
    } else if (this.state === 'BLOCK') {
      // Welder Hatch Shield: blocks light strikes cleanly with 0 chip, shatters on heavy/launchers/charged swipes
      if (!this.isPlayer && this.hasShield) {
        const breaksShield = !!(
          move?.heavy ||
          move?.unblockable ||
          (move?.launchY > 2.2) ||
          (move?.swipePower || 0) >= 0.4 ||
          attacker?.skillMods?.guardBreakHeavy
        );
        if (breaksShield) {
          this.state = 'HITSTUN';
          this.stateTimer = 0.85;
          this.flashTimer = 0.24;
          this.flashOverride = 'guardbreak';
          this.vel.x = (attacker?.facing || 1) * 5.0;
          this.ctx?.sfx?.guardBreak?.();
          this.ctx?.triggerHitstop?.(0.07);
          this.ctx?.addCameraShake?.(0.24);
          this.ctx?.vfx?.spawnSparks?.(sparkPos, 0xff7a1a, 18, 8.0);
          this.ctx?.vfx?.showFloatingCallout?.(
            this.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
            'SHIELD BREAK!',
            '#ff7a1a'
          );
          const shieldDmg = Math.round(scaledAmount * 0.7 * (attacker?.skillMods?.shieldDmgMult || 1.0));
          this.hp = Math.max(0, this.hp - shieldDmg);
          if (attacker?.isPlayer) {
            attacker.gainRage(computeRageGainOnDeal(shieldDmg, { heavy: !!move?.heavy, blocked: false }));
          }
          if (this.hp <= 0) this.die(attacker);
          return;
        }
        if (attacker?.isPlayer) {
          attacker.gainRage(computeRageGainOnDeal(scaledAmount, { heavy: !!move?.heavy, blocked: true }));
        }
        this.vel.x = (attacker?.facing || 1) * ((move?.knockback || 2.0) * 0.2);
        this.ctx?.sfx?.block?.();
        this.ctx?.vfx?.spawnSparks?.(sparkPos, 0xffbe0b, 9, 4.8);
        this.ctx?.vfx?.showFloatingCallout?.(
          this.pos.clone().add(new THREE.Vector3(0, 2.15, 0)),
          'SHIELD!',
          '#ffbe0b'
        );
        return;
      }

      // Player's EX Dragon Flurry / Guard Crusher upgrade or unblockable move shatters enemy guard!
      if (!this.isPlayer && attacker.isPlayer && (move?.unblockable || (move.heavy && attacker.skillMods.guardBreakHeavy))) {
        this.state = 'HITSTUN';
        this.stateTimer = 0.9;
        this.flashTimer = 0.22;
        this.flashOverride = 'guardbreak';
        this.vel.x = attacker.facing * 5.2;
        this.ctx?.sfx?.guardBreak?.();
        this.ctx?.triggerHitstop?.(0.075);
        this.ctx?.addCameraShake?.(0.24);
        this.ctx?.vfx?.spawnSparks(sparkPos, 0xff5500, 18, 8.0);
        this.ctx?.vfx?.showFloatingCallout(
          this.pos.clone().add(new THREE.Vector3(0, 2.25, 0)),
          'GUARD BREAK!',
          '#ff5c38'
        );
        // Apply 65% damage through the broken guard
        const guardBreakDmg = Math.round(scaledAmount * 0.65);
        this.hp = Math.max(0, this.hp - guardBreakDmg);
        attacker.gainRage(computeRageGainOnDeal(guardBreakDmg, { heavy: true, blocked: false }));
        if (this.hp <= 0) this.die(attacker);
        return;
      }

      if (this.isPlayer && this.parryWindow > 0) {
        this.ctx?.sfx?.parry();
        this.gainChi(22);
        if (this.skillMods.parryHeal > 0) {
          this.hp = Math.min(this.maxHp, this.hp + this.skillMods.parryHeal);
        }
        this.ctx?.triggerHitstop?.(0.085);
        this.ctx?.addCameraShake?.(0.24);
        this.ctx?.vfx?.spawnSparks(sparkPos, 0x00f5ff, 18, 8.5);
        this.ctx?.vfx?.spawnShockwave(this.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 0x00f5ff, 3.0);
        const label = this.skillMods.parryHeal > 0
          ? `PARRY! +${this.skillMods.parryHeal} HP`
          : 'PERFECT PARRY!';
        this.ctx?.vfx?.showFloatingCallout(
          this.pos.clone().add(new THREE.Vector3(0, 2.3, 0)),
          label,
          '#00f5ff'
        );
        attacker.state = 'HITSTUN';
        attacker.stateTimer = 0.85;
        attacker.currentMove = null;
        attacker.prevEffectorPos = null;
        attacker.vel.x = -attacker.facing * 4.5;
        this.ctx?.onPlayerParry?.(this, attacker);
        if (this.skillMods.shockwaveParry) {
          this.ctx?.vfx?.spawnShockwave(this.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 0x00f5ff, 3.8);
          const nearby = this.ctx?.getEnemies?.() || [];
          nearby.forEach((en) => {
            if (en !== attacker && en.state !== 'DEAD' && en.pos.distanceTo(this.pos) <= 3.6) {
              en.state = 'HITSTUN';
              en.stateTimer = 0.75;
              en.currentMove = null;
              en.prevEffectorPos = null;
              en.vel.x = Math.sign(en.pos.x - this.pos.x || 1) * 6.5;
            }
          });
        }
        return;
      }

      // Standard Block (90% damage reduction)
      if (!this.isPlayer && attacker && attacker.isPlayer && isSimpleClickHit) {
        attacker.consecutiveClickHits++;
        attacker.clickSpamResetTimer = CLICK_SPAM_WINDOW;
        if (this.hp > 0 && this.grounded && attacker.consecutiveClickHits >= CLICK_SPAM_THRESHOLD) {
          this.triggerClickSpamCounter(attacker, sparkPos);
          return;
        }
      }
      const chip = Math.max(1, Math.round(scaledAmount * 0.1));
      this.hp = Math.max(0, this.hp - chip);
      if (this.isPlayer) {
        this.gainRage(computeRageGainOnTaken(chip, { blocked: true }));
      } else if (attacker?.isPlayer) {
        attacker.gainRage(computeRageGainOnDeal(scaledAmount, { heavy: !!move?.heavy, blocked: true }));
      }
      this.vel.x = attacker.facing * (move.knockback * 0.35);
      this.ctx?.sfx?.block();
      this.ctx?.vfx?.spawnSparks(sparkPos, 0xffffff, 8, 4.5);
      this.ctx?.vfx?.showFloatingCallout(
        this.pos.clone().add(new THREE.Vector3(0, 2.1, 0)),
        'BLOCKED',
        '#c8d6ff'
      );
      if (this.hp <= 0) this.die(attacker);
      return;
    }

    // Welder Super Armor during active SHIELD_CHARGE resists light flinch (broken by heavy/launcher/unblockable)
    if (
      !this.isPlayer &&
      this.state === 'ATTACK' &&
      this.currentMove?.superArmor &&
      this.moveWindupTimer <= 0 &&
      !move?.heavy &&
      !(move?.launchY > 2.2) &&
      !move?.unblockable
    ) {
      const armorDmg = Math.max(2, Math.round(scaledAmount * 0.6));
      this.hp = Math.max(0, this.hp - armorDmg);
      this.flashTimer = 0.1;
      this.flashOverride = 'hit';
      this.ctx?.sfx?.block?.();
      this.ctx?.vfx?.spawnSparks?.(sparkPos, 0xffaa22, 10, 5.2);
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.05, 0)),
        `-${armorDmg} ARMOR!`,
        '#ffaa22'
      );
      if (attacker?.isPlayer) {
        attacker.gainChi(5);
        this.ctx?.onPlayerHit?.(this, 100);
      }
      if (this.hp <= 0) this.die(attacker);
      return;
    }

    // Direct hit
    this.hp = Math.max(0, this.hp - scaledAmount);
    if (!this.isPlayer && attacker?.isPlayer) {
      attacker.gainRage(computeRageGainOnDeal(scaledAmount, { heavy: !!move?.heavy, blocked: false }));
    } else if (this.isPlayer) {
      this.gainRage(computeRageGainOnTaken(scaledAmount, { blocked: false }));
    }
    this.flashTimer = 0.12;
    this.flashOverride = 'hit';
    this.currentMove = null;
    this.currentMoveKey = null;
    this.moveWindupTimer = 0;
    this.moveWindupDuration = 0;
    this.pendingMoveLaunch = false;
    this.pendingThrow = null;
    this.counterStanceTimer = 0;
    this.slipTimer = 0;
    this.activeMoveTarget = null;
    this.prevEffectorPos = null;

    // Toxic melee attack applies poison DoT to Mike
    if (move?.poisonEffect && this.isPlayer && this.hp > 0) {
      this.applyPoison(3.0, 4);
    }

    // Grappler Unstoppable Rage below 50% HP
    if (
      !this.isPlayer &&
      this.archetype === 'grappler' &&
      !this.enraged &&
      this.hp > 0 &&
      this.hp <= this.maxHp * 0.5
    ) {
      this.enraged = true;
      this.speed *= 1.2;
      this.ctx?.vfx?.spawnShockwave?.(this.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), 0xff2a55, 3.0);
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.45, 0)),
        'ENRAGED!',
        '#ff2a55'
      );
    }

    // Stoker / Railbreaker Pressurized Steam Vent below 45% HP
    if (
      !this.isPlayer &&
      (this.archetype === 'stoker' || this.name === 'RAILBREAKER') &&
      !this.steamVentUsed &&
      this.hp > 0 &&
      this.hp <= this.maxHp * 0.45
    ) {
      this.steamVentUsed = true;
      this.overheated = true;
      this.speed *= 1.18;
      this.ctx?.sfx?.steamBurst?.();
      this.ctx?.vfx?.spawnShockwave?.(this.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0xff8c24, 3.4);
      this.ctx?.vfx?.spawnSmokePlume?.(this.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 8, 0xe8edf2);
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.45, 0)),
        'STEAM VENT!',
        '#ffaa22'
      );
      if (attacker && Math.abs(attacker.pos.x - this.pos.x) <= 2.6) {
        attacker.vel.x = Math.sign(attacker.pos.x - this.pos.x || 1) * 7.5;
      }
    }

    // Iron Conductor Phase 2 (FULL THROTTLE!) below 50% HP
    if (
      !this.isPlayer &&
      this.name === 'IRON CONDUCTOR' &&
      !this.bossPhase2 &&
      this.hp > 0 &&
      this.hp <= this.maxHp * 0.5
    ) {
      this.bossPhase2 = true;
      this.speed *= 1.2;
      this.ctx?.sfx?.trainHorn?.();
      this.ctx?.vfx?.spawnShockwave?.(this.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xffd166, 4.2);
      this.ctx?.vfx?.spawnShockwave?.(this.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xff3b20, 3.0);
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.6, 0)),
        'FULL THROTTLE!',
        '#ffd166'
      );
      if (attacker && Math.abs(attacker.pos.x - this.pos.x) <= 2.8) {
        attacker.vel.x = Math.sign(attacker.pos.x - this.pos.x || 1) * 8.2;
      }
    }

    if (attacker.isPlayer) {
      attacker.gainChi(move.heavy ? 9 : 5);
      this.ctx?.onPlayerHit?.(this, move.heavy ? 180 : 100);
      if (!this.isPlayer && isSimpleClickHit) {
        attacker.consecutiveClickHits++;
        attacker.clickSpamResetTimer = CLICK_SPAM_WINDOW;
        if (this.hp > 0 && this.grounded && attacker.consecutiveClickHits >= CLICK_SPAM_THRESHOLD) {
          this.triggerClickSpamCounter(attacker, sparkPos);
          return;
        }
      }
    } else if (this.isPlayer) {
      this.consecutiveHitsTaken++;
      this.hitResetTimer = 1.6;
      if (this.consecutiveHitsTaken >= 3 && this.hp > 0) {
        this.consecutiveHitsTaken = 0;
        this.invulnTimer = 0.85;
        this.state = 'IDLE';
        this.ctx?.sfx?.parry();
        this.ctx?.vfx?.spawnShockwave(this.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 0x38ff7a, 3.8);
        this.ctx?.vfx?.showFloatingCallout(
          this.pos.clone().add(new THREE.Vector3(0, 2.3, 0)),
          'BREAK FREE!',
          '#38ff7a'
        );
        const enemies = this.ctx?.getEnemies?.() || [];
        enemies.forEach((en) => {
          if (en.state !== 'DEAD' && en.pos.distanceTo(this.pos) < 3.4) {
            en.vel.x = Math.sign(en.pos.x - this.pos.x || 1) * 7.2;
            en.state = 'HITSTUN';
            en.stateTimer = 0.55;
            en.currentMove = null;
            en.prevEffectorPos = null;
          }
        });
        return;
      }
    }

    if (move?.weaponMove) {
      this.ctx?.sfx?.weaponHit?.();
    }
    if (move?.shockEffect) {
      this.ctx?.vfx?.spawnSparks?.(sparkPos, 0x00f5ff, 16, 7.6);
      this.ctx?.vfx?.spawnShockwave?.(sparkPos, 0x00f5ff, 1.8);
    }

    if (move.heavy || scaledAmount >= 24) {
      const heavyShake = 0.28 + Math.min(0.32, scaledAmount * 0.008);
      this.ctx?.sfx?.hitHeavy();
      this.ctx?.triggerHitstop?.(0.062);
      this.ctx?.addCameraShake?.(heavyShake);
      this.ctx?.vfx?.spawnSparks(sparkPos, move.trailColor || 0xffbe0b, 22, 9.0);
      this.ctx?.vfx?.spawnImpactFlash?.(sparkPos, move.trailColor || 0xffbe0b, 1.25);
      this.ctx?.vfx?.spawnShockwave(sparkPos, move.trailColor || 0xff2a85, 2.3);
      this.ctx?.vfx?.spawnShockwave(sparkPos, 0xffffff, 1.65);
      if (scaledAmount >= 32) {
        this.ctx?.vfx?.spawnScreenFlash?.('rgba(255, 225, 160, 0.2)', 95);
      }
    } else {
      const lightShake = 0.14 + Math.min(0.16, scaledAmount * 0.005);
      this.ctx?.sfx?.hitLight();
      this.ctx?.triggerHitstop?.(0.032);
      this.ctx?.addCameraShake?.(lightShake);
      this.ctx?.vfx?.spawnSparks(sparkPos, 0xffbe0b, 12, 6.2);
      this.ctx?.vfx?.spawnImpactFlash?.(sparkPos, 0xfff3b0, 0.75);
    }

    this.ctx?.vfx?.showFloatingCallout(
      this.pos.clone().add(new THREE.Vector3(0, 2.0, 0)),
      `-${scaledAmount}`,
      attacker.isPlayer ? '#ffbe0b' : '#ff2a85'
    );

    if (this.hp <= 0) {
      // Second Wind skill: survive lethal hit once per level
      if (this.isPlayer && this.skillMods.secondWind && !this.secondWindUsed) {
        this.secondWindUsed = true;
        this.hp = Math.max(1, Math.round(this.maxHp * 0.4));
        this.chi = Math.min(this.maxChi, this.chi + 50);
        this.invulnTimer = 1.6;
        this.flashTimer = 0.45;
        this.flashOverride = 'secondwind';
        this.state = 'IDLE';
        this.grounded = true;
        this.pos.y = 0;
        this.vel.set(0, 0, 0);
        this.ctx?.sfx?.secondWind?.();
        this.ctx?.triggerHitstop?.(0.12);
        this.ctx?.addCameraShake?.(0.36);
        this.ctx?.vfx?.spawnShockwave(this.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 0xffd166, 5.2);
        this.ctx?.vfx?.spawnSparks(this.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xffd166, 26, 9.5);
        this.ctx?.vfx?.showFloatingCallout(
          this.pos.clone().add(new THREE.Vector3(0, 2.5, 0)),
          'SECOND WIND!',
          '#ffd166'
        );
        const enemies = this.ctx?.getEnemies?.() || [];
        enemies.forEach((en) => {
          if (en.state !== 'DEAD' && en.pos.distanceTo(this.pos) < 4.5) {
            en.vel.x = Math.sign(en.pos.x - this.pos.x || 1) * 9.5;
            en.setAirborne(6.5);
            en.state = 'LAUNCHED';
            en.launchedTimer = 0;
            en.currentMove = null;
          }
        });
        return;
      }
      if (this.hp <= 0) {
        if (isExecutionHit && attacker?.isPlayer) {
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + 12);
          this.ctx?.vfx?.showFloatingCallout?.(
            attacker.pos.clone().add(new THREE.Vector3(0, 2.35, 0)),
            'EXECUTE! +12 HP',
            '#ffd166'
          );
        }
        this.die(attacker);
        return;
      }
      this.die(attacker);
      return;
    }

    // Activate crowd bowling when shoved or shoulder-thrown
    if (!this.isPlayer && (move?.isShove || move?.isThrow)) {
      this.bowlingTimer = 0.55;
      this.bowlingDir = attacker?.facing || 1;
      this.bowledTargets = new Set([this]);
    }

    // Launch vs Hitstun
    const kbDir = attacker.facing;
    if (move.launchY > 2.2 || !this.grounded) {
      const wasAirborne = !this.grounded;
      this.state = 'LAUNCHED';
      this.launchedTimer = 0;
      this.bounceCount = 0;

      if (!this.isPlayer && wasAirborne) {
        this.airHitsTaken++;
        if (this.airHitsTaken >= MAX_AIR_HITS) {
          this.airHitProtected = true;
          this.groundBouncePending = false;
          this.vel.x = kbDir * Math.max(2.5, move.knockback * 0.65);
          this.vel.y = Math.min(this.vel.y, -4.5);
          this.grounded = false;
          return;
        }
      } else if (!wasAirborne) {
        this.airHitsTaken = 0;
        this.airHitProtected = false;
      }

      const effLaunchY = (!this.isPlayer && this.archetype === 'grappler' && this.enraged)
        ? Math.max(3.2, move.launchY * 0.6)
        : Math.max(4.4, move.launchY);
      this.vel.x = kbDir * Math.max(2.5, move.knockback * 0.72);
      this.setAirborne(effLaunchY);
      this.groundBouncePending = !!move.groundBounce;
    } else {
      this.state = 'HITSTUN';
      this.stateTimer = move.heavy ? 0.42 : 0.28;
      const kbScale = (!this.isPlayer && this.anchoredFooting) ? 0.55 : 1.0;
      this.vel.x = kbDir * move.knockback * kbScale;
    }
  }

  takeHazardDamage({
    damage,
    dirX = 0,
    knockback = 5.0,
    launchY = 4.5,
    heavy = true,
    groundBounce = false,
    unblockable = false,
    label = '',
    color = '#ff5c38',
    contactPos = null
  }) {
    if (this.state === 'DEAD') return false;

    if (this.isPlayer && (this.state === 'KNOCKDOWN' || this.state === 'GETUP' || this.invulnTimer > 0)) {
      return false;
    }

    // Invulnerability frames during roll / backflip / frontflip dodge hazards cleanly
    if (this.state === 'ROLL' || this.state === 'BACKFLIP' || this.state === 'FRONTFLIP') {
      this.gainChi(12);
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.1, 0)),
        'DODGED! +CHI',
        '#00f5ff'
      );
      return false;
    }

    const kbDir = dirX || -this.facing || 1;
    const sparkPos = contactPos || this.pos.clone().add(new THREE.Vector3(0, 1.15, 0));

    // Blocking reduces blockable hazard damage to 40% chip
    if (this.state === 'BLOCK' && !unblockable) {
      const chip = Math.max(1, Math.round(damage * 0.4));
      this.hp = Math.max(0, this.hp - chip);
      if (this.isPlayer) {
        this.gainRage(computeRageGainOnTaken(chip, { blocked: true }));
      }
      this.vel.x = kbDir * (knockback * 0.35);
      this.ctx?.sfx?.block?.();
      this.ctx?.vfx?.spawnSparks?.(sparkPos, 0xffffff, 8, 4.5);
      this.ctx?.vfx?.showFloatingCallout?.(
        this.pos.clone().add(new THREE.Vector3(0, 2.1, 0)),
        `BLOCKED -${chip}`,
        '#c8d6ff'
      );
      if (this.hp <= 0) {
        this.die({ facing: kbDir });
      }
      return true;
    }

    // Direct hazard hit
    const mitigatedDamage = this.isPlayer
      ? Math.max(1, Math.round(damage * (this.skillMods.dmgTakenMult || 1.0)))
      : damage;
    this.hp = Math.max(0, this.hp - mitigatedDamage);
    if (this.isPlayer) {
      this.gainRage(computeRageGainOnTaken(mitigatedDamage, { blocked: false }));
    }
    this.flashTimer = 0.16;
    this.flashOverride = 'hit';
    this.currentMove = null;
    this.currentMoveKey = null;
    this.moveWindupTimer = 0;
    this.moveWindupDuration = 0;
    this.pendingMoveLaunch = false;
    this.activeMoveTarget = null;
    this.prevEffectorPos = null;
    this.inputBuffer = null;

    this.ctx?.triggerHitstop?.(heavy ? 0.08 : 0.048);
    this.ctx?.addCameraShake?.(heavy ? 0.58 : 0.34);
    this.ctx?.vfx?.spawnSparks?.(sparkPos, heavy ? 0xff3b30 : 0xffbe0b, heavy ? 26 : 16, heavy ? 9.5 : 6.8);
    this.ctx?.vfx?.spawnImpactFlash?.(sparkPos, heavy ? 0xff5a36 : 0xffbe0b, heavy ? 1.45 : 1.0);
    this.ctx?.vfx?.spawnSmokePlume?.(sparkPos, heavy ? 6 : 4, heavy ? 0x9aa0aa : 0xd8dce4);
    this.ctx?.vfx?.spawnShockwave?.(sparkPos, heavy ? 0xff3b30 : 0xffbe0b, heavy ? 3.2 : 2.1);
    if (heavy) {
      this.ctx?.vfx?.spawnShockwave?.(sparkPos, 0xffd166, 2.1);
      this.ctx?.vfx?.spawnScreenFlash?.('rgba(255, 42, 42, 0.32)', 130);
    } else {
      this.ctx?.vfx?.spawnScreenFlash?.('rgba(255, 190, 11, 0.2)', 95);
    }
    this.ctx?.vfx?.showFloatingCallout?.(
      this.pos.clone().add(new THREE.Vector3(0, 2.1, 0)),
      label ? `-${mitigatedDamage} ${label}` : `-${mitigatedDamage}`,
      color
    );

    if (this.hp <= 0) {
      if (this.isPlayer && this.skillMods.secondWind && !this.secondWindUsed) {
        this.secondWindUsed = true;
        this.hp = Math.max(1, Math.round(this.maxHp * 0.4));
        this.chi = Math.min(this.maxChi, this.chi + 50);
        this.invulnTimer = 1.6;
        this.flashTimer = 0.45;
        this.flashOverride = 'secondwind';
        this.state = 'IDLE';
        this.grounded = true;
        this.pos.y = 0;
        this.vel.set(0, 0, 0);
        this.ctx?.sfx?.secondWind?.();
        this.ctx?.triggerHitstop?.(0.12);
        this.ctx?.addCameraShake?.(0.36);
        this.ctx?.vfx?.spawnShockwave?.(this.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 0xffd166, 5.2);
        this.ctx?.vfx?.spawnSparks?.(this.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xffd166, 26, 9.5);
        this.ctx?.vfx?.showFloatingCallout?.(
          this.pos.clone().add(new THREE.Vector3(0, 2.5, 0)),
          'SECOND WIND!',
          '#ffd166'
        );
        const enemies = this.ctx?.getEnemies?.() || [];
        enemies.forEach((en) => {
          if (en.state !== 'DEAD' && en.pos.distanceTo(this.pos) < 4.5) {
            en.vel.x = Math.sign(en.pos.x - this.pos.x || 1) * 9.5;
            en.setAirborne(6.5);
            en.state = 'LAUNCHED';
            en.launchedTimer = 0;
            en.currentMove = null;
          }
        });
        return true;
      }
      this.die({ facing: kbDir });
      return true;
    }

    if (launchY > 2.2 || !this.grounded) {
      this.state = 'LAUNCHED';
      this.launchedTimer = 0;
      this.bounceCount = 0;
      this.vel.x = kbDir * Math.max(2.5, knockback * 0.8);
      this.setAirborne(Math.max(4.2, launchY));
      this.groundBouncePending = !!groundBounce;
    } else {
      this.state = 'HITSTUN';
      this.stateTimer = heavy ? 0.42 : 0.28;
      this.vel.x = kbDir * knockback;
    }
    return true;
  }

  die(attacker) {
    this.state = 'DEAD';
    this.stateTimer = this.isPlayer ? 1.45 : 1.15;
    this.currentMove = null;
    this.moveWindupTimer = 0;
    this.moveWindupDuration = 0;
    this.pendingMoveLaunch = false;
    this.pendingThrow = null;
    this.counterStanceTimer = 0;
    this.slipTimer = 0;
    this.activeMoveTarget = null;
    this.prevEffectorPos = null;
    this.airHitsTaken = 0;
    this.airHitProtected = false;
    this.deathBouncesRemaining = 0;
    if (this.mode3D) {
      const fwd = attacker ? attacker.getForwardVector() : { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw) };
      this.vel.x = fwd.x * 6.2;
      this.vel.z = fwd.z * 6.2;
    } else {
      this.vel.x = (attacker ? attacker.facing : -this.facing) * 6.2;
    }
    this.setAirborne(6.5);
    this.ctx?.sfx?.ko();
    this.ctx?.triggerHitstop?.(0.12);
    this.ctx?.addCameraShake?.(0.62);
    const koPos = this.pos.clone().add(new THREE.Vector3(0, 1.1, 0));
    this.ctx?.vfx?.spawnSparks(koPos, 0xff2a85, 34, 10.5);
    this.ctx?.vfx?.spawnImpactFlash?.(koPos, 0xff2a85, 1.65);
    this.ctx?.vfx?.spawnSmokePlume?.(koPos, 7, 0xe8d5e8);
    this.ctx?.vfx?.spawnShockwave?.(koPos, 0xff2a85, 3.6);
    this.ctx?.vfx?.spawnShockwave?.(koPos, 0xffbe0b, 2.4);
    this.ctx?.vfx?.spawnScreenFlash?.('rgba(255, 42, 133, 0.26)', 130);
    if (!this.isPlayer) {
      if (this.archetype === 'toxifier') {
        this.ctx?.vfx?.spawnShockwave?.(koPos, 0x6bff38, 3.2);
        this.ctx?.vfx?.spawnSparks?.(koPos, 0x6bff38, 22, 8.2);
        this.ctx?.onToxifierRupture?.(this);
      }
      this.ctx?.onEnemyKilled?.(this);
      this.ctx?.vfx?.showFloatingCallout(
        this.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
        'K.O.!',
        '#ff2a85'
      );
    }
  }

  update(dt, minX, maxX) {
    this.animTime += dt;
    if (this.comboWindow > 0) this.comboWindow -= dt;
    if (this.parryWindow > 0) this.parryWindow -= dt;
    if (this.rollCooldown > 0) this.rollCooldown -= dt;
    if (this.flipCooldown > 0) this.flipCooldown -= dt;
    if (this.avoidCooldown > 0) this.avoidCooldown -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.counterWindow > 0) this.counterWindow -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.clickCooldown > 0) this.clickCooldown = Math.max(0, this.clickCooldown - dt);
    if (this.aiCooldown > 0) this.aiCooldown -= dt;
    if (this.abilityCooldown > 0) this.abilityCooldown -= dt;
    if (this.counterStanceTimer > 0) this.counterStanceTimer = Math.max(0, this.counterStanceTimer - dt);
    if (this.slipTimer > 0) this.slipTimer = Math.max(0, this.slipTimer - dt);
    if (this.rageActive) {
      if (this.state === 'DEAD') {
        this.deactivateRage();
      } else {
        this.rage = Math.max(0, this.rage - this.rageDrainRate * dt);
        if (this.ctx?.vfx && Math.random() < (this.rageActivatedFull ? 0.42 : 0.62)) {
          const ab = getRageAbility(this.activeRageAbility);
          this.ctx.vfx.spawnTrailNode(
            this.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.5 + Math.random() * 1.1, (Math.random() - 0.5) * 0.4)),
            this.rageActivatedFull ? ab.hex : 0xff7a22
          );
        }
        if (this.rage <= 0) {
          this.deactivateRage();
        }
      }
    }
    if (this.poisonTimer > 0 && this.state !== 'DEAD') {
      this.poisonTimer = Math.max(0, this.poisonTimer - dt);
      this.poisonTickTimer -= dt;
      if (this.poisonTickTimer <= 0) {
        this.poisonTickTimer = 1.0;
        this.hp = Math.max(0, this.hp - this.poisonTickDmg);
        if (this.isPlayer) {
          this.gainRage(computeRageGainOnTaken(this.poisonTickDmg, { blocked: true }));
        }
        this.flashTimer = Math.max(this.flashTimer, 0.1);
        this.flashOverride = 'poison';
        this.ctx?.vfx?.showFloatingCallout?.(
          this.pos.clone().add(new THREE.Vector3(0, 2.05, 0)),
          `-${this.poisonTickDmg} TOXIC`,
          '#6bff38'
        );
        if (this.hp <= 0) this.die({ facing: -this.facing });
      }
    }
    if (this.shadowCritTimer > 0) this.shadowCritTimer = Math.max(0, this.shadowCritTimer - dt);
    if (this.bowlingTimer > 0) {
      this.bowlingTimer = Math.max(0, this.bowlingTimer - dt);
      if (!this.isPlayer) {
        const allEnemies = this.ctx?.getEnemies?.() || [];
        for (let i = 0; i < allEnemies.length; i++) {
          const other = allEnemies[i];
          if (!other || other === this || other.state === 'DEAD' || this.bowledTargets.has(other)) continue;
          if (Math.hypot(other.pos.x - this.pos.x, other.pos.z - this.pos.z) <= 0.95) {
            this.bowledTargets.add(other);
            other.hp = Math.max(0, other.hp - 14);
            other.state = 'HITSTUN';
            other.stateTimer = 0.52;
            other.vel.x = this.bowlingDir * 5.8;
            other.flashTimer = 0.14;
            other.flashOverride = 'hit';
            this.ctx?.vfx?.spawnSparks?.(other.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xffbe0b, 12, 6.2);
            this.ctx?.vfx?.showFloatingCallout?.(
              other.pos.clone().add(new THREE.Vector3(0, 2.15, 0)),
              'STRIKE! -14',
              '#ffbe0b'
            );
            if (other.hp <= 0) other.die({ facing: this.bowlingDir });
          }
        }
      }
    }
    if (this.hitResetTimer > 0) {
      this.hitResetTimer -= dt;
      if (this.hitResetTimer <= 0) this.consecutiveHitsTaken = 0;
    }
    if (this.clickSpamResetTimer > 0) {
      this.clickSpamResetTimer -= dt;
      if (this.clickSpamResetTimer <= 0) this.consecutiveClickHits = 0;
    }

    // Visual flash, swipe charge glow & wake-up invulnerability blink
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      this.rig.setFlash(this.flashOverride || 'hit');
    } else if (this.counterStanceTimer > 0 || this.slipTimer > 0) {
      this.rig.setFlash('counter');
    } else if (this.enraged && Math.floor(this.animTime * 8) % 2 === 0) {
      this.rig.setFlash('rage');
    } else if ((this.overheated || this.bossPhase2) && Math.floor(this.animTime * 9) % 2 === 0) {
      this.rig.setFlash('overheat');
    } else if (this.poisonTimer > 0 && Math.floor(this.animTime * 10) % 2 === 0) {
      this.rig.setFlash('poison');
    } else if (this.state === 'ATTACK' && this.moveWindupTimer > 0) {
      if (this.pendingThrow) {
        this.rig.setFlash('throw');
      } else if (this.mode3D && !this.isPlayer && this.currentMove?.telegraphType) {
        const tt = this.currentMove.telegraphType;
        this.rig.setFlash(tt === 'heavy' ? 'guardbreak' : tt === 'low' ? 'charge' : 'invuln');
      } else {
        this.rig.setFlash((this.currentMove?.swipePower || 0) >= 0.65 ? 'chargeMax' : 'charge');
      }
    } else if (this.state === 'ATTACK' && this.currentMove?.superArmor && this.moveWindupTimer <= 0) {
      this.rig.setFlash('armor');
    } else if (this.state === 'STAGGERED' && Math.floor(this.animTime * 14) % 2 === 0) {
      this.rig.setFlash('secondwind');
    } else if (this.isPlayer && this.invulnTimer > 0 && Math.floor(this.animTime * 22) % 2 === 0) {
      this.rig.setFlash('invuln');
    } else if (this.isPlayer && this.rageActive) {
      const pulseHz = this.rageActivatedFull ? 10 : 18;
      this.rig.setFlash(Math.floor(this.animTime * pulseHz) % 2 === 0 ? 'rage' : 'rageSoft');
    } else {
      this.rig.setFlash('none');
    }

    // Horizontal damping for non-controlled movement states
    const drag = this.grounded ? 10.5 : 2.4;
    if (!['WALK', 'ROLL', 'BACKFLIP', 'FRONTFLIP', 'DASH'].includes(this.state)) {
      this.vel.x *= Math.max(0, 1 - drag * dt);
    }
    if (!['WALK', 'DASH'].includes(this.state)) {
      this.vel.z *= Math.max(0, 1 - (this.mode3D ? drag : 10) * dt);
      this.runBlend = Math.max(0, this.runBlend - dt * 5.0);
      this.sustainMoveTime = 0;
      this.isSprinting = false;
    }

    // Position integration
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    this.pos.y += this.vel.y * dt;

    // Authoritative gravity & landing resolution
    if (!this.grounded || this.pos.y > 0 || this.vel.y > 0) {
      this.vel.y -= GRAVITY * dt;
      this.airborneTime += dt;
    }

    if (this.pos.y <= 0) {
      this.pos.y = 0;
      if (this.vel.y <= 0) {
        const justLanded = !this.grounded;
        this.vel.y = 0;
        this.grounded = true;
        this.airAttacksUsed = 0;
        this.airHopUsed = false;
        this.airFlipUsed = false;

        if (justLanded) {
          this.ctx?.vfx?.spawnDust(this.pos, 6);
        }

        // Unconditional landing state resolution (never skipped on tiny edge heights!)
        if (this.state === 'DEAD' && this.deathBouncesRemaining > 0) {
          this.deathBouncesRemaining--;
          const bounceVy = 1.7 + this.deathBouncesRemaining * 1.45;
          this.vel.x *= 0.72;
          this.setAirborne(bounceVy);
          this.ctx?.sfx?.bounce?.();
          this.ctx?.vfx?.spawnDust?.(this.pos, 7);
          this.ctx?.vfx?.spawnShockwave?.(this.pos.clone().add(new THREE.Vector3(0, 0.1, 0)), 0xffbe0b, 1.5);
          this.ctx?.addCameraShake?.(0.14);
        } else if (this.state === 'LAUNCHED') {
          if (this.groundBouncePending && this.bounceCount < 1) {
            this.groundBouncePending = false;
            this.bounceCount++;
            this.setAirborne(6.8);
            this.ctx?.sfx?.bounce();
            this.ctx?.vfx?.spawnShockwave(this.pos.clone().add(new THREE.Vector3(0, 0.12, 0)), 0xffbe0b, 2.5);
            this.ctx?.addCameraShake?.(0.2);
          } else {
            this.state = 'KNOCKDOWN';
            this.stateTimer = this.isPlayer ? 0.45 : (this.archetype === 'lurker' ? 0.30 : 0.68);
            this.bounceCount = 0;
            this.launchedTimer = 0;
            this.groundBouncePending = false;
            this.airHitsTaken = 0;
            this.airHitProtected = false;
            if (justLanded) this.ctx?.addCameraShake?.(0.18);
          }
        } else if (
          (this.state === 'JUMP' || this.state === 'BACKFLIP' || this.state === 'FRONTFLIP') &&
          this.airborneTime > 0.06
        ) {
          this.resetSpinAngles();
          this.state = 'IDLE';
          this.airborneTime = 0;
          this.airHitsTaken = 0;
          this.airHitProtected = false;
        } else if (justLanded) {
          this.airborneTime = 0;
          this.airHitsTaken = 0;
          this.airHitProtected = false;
        }
      }
    }

    // Failsafe watchdog so LAUNCHED can never hang forever
    if (this.state === 'LAUNCHED') {
      this.launchedTimer += dt;
      if (this.launchedTimer > 3.5 || (this.grounded && this.pos.y <= 0.001)) {
        this.pos.y = 0;
        this.vel.y = 0;
        this.grounded = true;
        this.groundBouncePending = false;
        this.bounceCount = 0;
        this.launchedTimer = 0;
        this.airHitsTaken = 0;
        this.airHitProtected = false;
        this.state = 'KNOCKDOWN';
        this.stateTimer = this.isPlayer ? 0.45 : 0.68;
      }
    } else {
      this.launchedTimer = 0;
    }

    // Clamp to arena bounds
    if (this.mode3D) {
      const r = Math.hypot(this.pos.x, this.pos.z);
      if (r > this.arenaRadius) {
        const k = this.arenaRadius / r;
        this.pos.x *= k;
        this.pos.z *= k;
      }
    } else {
      this.pos.x = Math.max(minX, Math.min(maxX, this.pos.x));
      this.pos.z = Math.max(LANE_MIN_Z, Math.min(LANE_MAX_Z, this.pos.z));
    }

    // State timers
    const evadeCdMult = this.isPlayer ? this.skillMods.evadeCdMult : 1.0;

    if (this.state === 'BACKFLIP' || this.state === 'FRONTFLIP') {
      this.flipTime += dt;
      if (Math.random() < 0.55) {
        const trailCol = this.state === 'FRONTFLIP' ? 0x38ff7a : 0x00f5ff;
        this.ctx?.vfx?.spawnTrailNode(this.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), trailCol);
      }
      if (this.flipTime >= this.flipDuration) {
        this.resetSpinAngles();
        this.flipCooldown = 0.25 * evadeCdMult;
        this.state = this.grounded ? 'IDLE' : 'JUMP';
      }
    } else if (this.state === 'ROLL') {
      this.rollTime += dt;
      if (Math.random() < 0.6) {
        this.ctx?.vfx?.spawnTrailNode(this.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0x00f5ff);
      }
      if (this.rollTime >= this.rollDuration) {
        this.resetSpinAngles();
        this.rollCooldown = 0.36 * evadeCdMult;
        this.state = 'IDLE';
      }
    } else if (this.state === 'ATTACK' && this.currentMove) {
      if (this.moveWindupTimer > 0) {
        this.moveWindupTimer = Math.max(0, this.moveWindupTimer - dt);
        if (this.mode3D && !this.isPlayer && this.activeMoveTarget && this.activeMoveTarget.state !== 'DEAD') {
          this.facePoint(this.activeMoveTarget.pos.x, this.activeMoveTarget.pos.z);
          const dx = this.activeMoveTarget.pos.x - this.pos.x;
          const dz = this.activeMoveTarget.pos.z - this.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 1.35) {
            const fwd = this.getForwardVector();
            this.vel.x = fwd.x * 1.8;
            this.vel.z = fwd.z * 1.8;
          } else {
            this.vel.x *= Math.max(0, 1 - 12 * dt);
            this.vel.z *= Math.max(0, 1 - 12 * dt);
          }
        } else {
          this.vel.x *= Math.max(0, 1 - 12 * dt);
          if (this.activeMoveTarget && this.activeMoveTarget.state !== 'DEAD') {
            if (this.mode3D) {
              this.facePoint(this.activeMoveTarget.pos.x, this.activeMoveTarget.pos.z);
            } else {
              this.facing = this.activeMoveTarget.pos.x >= this.pos.x ? 1 : -1;
              const dz = this.activeMoveTarget.pos.z - this.pos.z;
              if (Math.abs(dz) > 0.1 && Math.abs(dz) < 1.9) {
                this.vel.z = Math.sign(dz) * Math.min(4.2, Math.abs(dz) * 5.0);
              }
            }
          }
        }

        const chargeProg = 1 - this.moveWindupTimer / Math.max(0.001, this.moveWindupDuration);
        const eff = this.rig.effectors[this.currentMove.limb];
        if (eff && this.ctx?.vfx && Math.random() < 0.25 + chargeProg * 0.55) {
          const wp = new THREE.Vector3();
          eff.getWorldPosition(wp);
          let col = (this.currentMove.swipePower || 0) >= 0.65 ? 0xff2a85 : (this.currentMove.trailColor || 0x00f5ff);
          if (this.mode3D && !this.isPlayer && this.currentMove.telegraphType) {
            col = this.currentMove.telegraphType === 'heavy'
              ? 0xff451a
              : this.currentMove.telegraphType === 'low'
                ? 0x00e5ff
                : 0xffe8a3;
          }
          this.ctx.vfx.spawnTrailNode(wp, col);
        }

        if (this.moveWindupTimer <= 0 && this.pendingMoveLaunch) {
          this.pendingMoveLaunch = false;
          if (this.pendingThrow) {
            const throwCfg = this.pendingThrow;
            this.pendingThrow = null;
            this.ctx?.onEnemyThrowProjectile?.(this, throwCfg);
          }
          if (this.activeMoveTarget && this.activeMoveTarget.state !== 'DEAD') {
            if (this.mode3D) {
              this.facePoint(this.activeMoveTarget.pos.x, this.activeMoveTarget.pos.z);
            } else {
              this.facing = this.activeMoveTarget.pos.x >= this.pos.x ? 1 : -1;
            }
          }
          this.applyMoveLaunchImpulse(this.currentMove);
          if ((this.currentMove.swipePower || 0) >= 0.45) {
            this.ctx?.vfx?.spawnDust(this.pos, 7, 1.15);
            this.ctx?.vfx?.spawnShockwave(
              this.pos.clone().add(new THREE.Vector3(0, 0.12, 0)),
              this.currentMove.trailColor || 0x00f5ff,
              1.6 + (this.currentMove.swipePower || 0) * 1.4
            );
          }
        }
      } else {
        this.moveTime += dt;

        if (this.currentMove.clearsProjectiles && !this.projectileClearsDone && this.moveTime >= this.currentMove.hitStart) {
          this.projectileClearsDone = true;
          this.ctx?.onClearEnemyProjectiles?.(this.pos, this.currentMove.aoeRadius || 2.8);
        }

        if (this.currentMove.multiHitInterval) {
          this.multiHitTimer += dt;
          if (this.multiHitTimer >= this.currentMove.multiHitInterval) {
            this.multiHitTimer = 0;
            this.hasHitTargets.clear();
          }
        }

        if (this.moveTime >= this.currentMove.hitStart && this.moveTime <= this.currentMove.hitEnd) {
          const eff = this.rig.effectors[this.currentMove.limb];
          if (eff && this.ctx?.vfx) {
            const wp = new THREE.Vector3();
            eff.getWorldPosition(wp);
            const tCol = this.currentMove.trailColor || 0x00f5ff;
            this.ctx.vfx.spawnTrailNode(wp, tCol);
            if ((this.currentMove.swipePower || 0) >= 0.4) {
              const orig = this.rig.effectors[this.currentMove.limbOrigin];
              if (orig) {
                const op = new THREE.Vector3();
                orig.getWorldPosition(op);
                this.ctx.vfx.spawnTrailNode(op.lerp(wp, 0.55), tCol);
              }
            }
          }
        }

        if (this.isPlayer && this.inputBuffer && this.moveTime >= (this.currentMove.cancelAt || this.currentMove.duration)) {
          const nextAction = this.inputBuffer;
          this.inputBuffer = null;
          if (typeof nextAction === 'object' && nextAction.type === 'swipe') {
            this.startMove(nextAction.moveKey, nextAction.options);
          } else {
            this.ctx?.executeComboAction?.(nextAction);
          }
        } else if (this.moveTime >= this.currentMove.duration) {
          this.currentMove = null;
          this.currentMoveKey = null;
          this.moveWindupTimer = 0;
          this.moveWindupDuration = 0;
          this.pendingMoveLaunch = false;
          this.activeMoveTarget = null;
          this.prevEffectorPos = null;
          this.resetSpinAngles();
          this.state = this.grounded ? 'IDLE' : 'JUMP';
        }
      }
    } else if (this.state === 'AVOID_HIGH' || this.state === 'AVOID_LOW') {
      this.avoidTimer -= dt;
      if (this.avoidTimer <= 0) {
        this.state = 'IDLE';
      }
    } else if (this.state === 'DASH') {
      this.dashTimer -= dt;
      if (Math.random() < 0.55) {
        this.ctx?.vfx?.spawnTrailNode?.(this.pos.clone().add(new THREE.Vector3(0, 0.85, 0)), 0xffe4a0);
      }
      if (this.dashTimer <= 0) {
        this.state = 'IDLE';
      }
    } else if (this.state === 'STAGGERED') {
      this.staggerTimer -= dt;
      if (this.staggerTimer <= 0) {
        this.structure = Math.round(this.maxStructure * 0.55);
        this.state = 'IDLE';
      }
    } else if (this.state === 'TAKEDOWN') {
      this.takedownTimer -= dt;
      if (this.takedownTimer <= 0) {
        this.state = 'IDLE';
      }
    } else if (this.state === 'HITSTUN') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.state = 'IDLE';
    } else if (this.state === 'KNOCKDOWN') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'GETUP';
        if (!this.isPlayer && this.archetype === 'lurker') {
          this.stateTimer = 0.16;
          this.ctx?.vfx?.showFloatingCallout?.(
            this.pos.clone().add(new THREE.Vector3(0, 1.95, 0)),
            'SPRING UP!',
            '#b8ff38'
          );
        } else {
          this.stateTimer = 0.32;
        }
        if (this.isPlayer) this.invulnTimer = 0.9;
      }
    } else if (this.state === 'GETUP') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.state = 'IDLE';
    } else if (this.state === 'DEAD') {
      // Single authoritative decrement (fixes double-decrement bug!)
      this.stateTimer -= dt;
    }

    // Drive locomotion stride phase strictly from actual horizontal displacement
    if (this.state === 'WALK' && this.grounded) {
      const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
      const strideFreq = 2.0 + this.runBlend * 0.45;
      this.walkPhase += horizSpeed * strideFreq * dt;
      const stepSign = Math.sin(this.walkPhase) >= 0 ? 1 : -1;
      if (stepSign !== this.prevStepSign) {
        this.prevStepSign = stepSign;
        if (this.runBlend > 0.38) {
          this.ctx?.vfx?.spawnDust(this.pos, 2, 0.7);
          if (this.isPlayer) this.ctx?.sfx?.footstep?.();
        }
      }
    }

    // Sync Three.js transform with subtle diagonal Z-lane facing tilt while walking/running
    this.syncTransform(dt);
    this.updateAnimationPose(dt);
  }

  syncTransform(dt = 0.016) {
    if (!this.rig) return;
    this.rig.root.position.copy(this.pos);
    if (this.mode3D) {
      const diff = normalizeAngle(this.yaw - this.rig.root.rotation.y);
      this.rig.root.rotation.y += diff * Math.min(1, 20 * dt);
    } else {
      const baseYaw = this.facing === 1 ? Math.PI / 2 : -Math.PI / 2;
      let zTilt = 0;
      if (this.state === 'WALK' && Math.abs(this.vel.z) > 0.25) {
        const dirSign = this.facing === 1 ? -1 : 1;
        zTilt = dirSign * Math.sign(this.vel.z) * Math.min(0.24, Math.abs(this.vel.z) * 0.06);
      }
      const targetYaw = baseYaw + zTilt;
      this.rig.root.rotation.y += (targetYaw - this.rig.root.rotation.y) * Math.min(1, 22 * dt);
    }

    this.rig.shadowDisc.position.set(this.pos.x, 0.03, this.pos.z);
    const shadowScale = Math.max(0.35, 1 - this.pos.y * 0.14) * this.scale;
    this.rig.shadowDisc.scale.setScalar(shadowScale);

    const speedMag = Math.hypot(this.vel.x, this.vel.z);
    this.rig.joints.bandTail.rotation.x = Math.sin(this.animTime * 11) * 0.22 - Math.min(0.45, speedMag * 0.06);
    this.rig.joints.bandTail.rotation.y = Math.cos(this.animTime * 8) * 0.16;
  }

  applyGroundMovement(mx, mz, sprintHeld, dt) {
    const speedMult = this.isPlayer ? this.skillMods.moveSpeedMult : 1.0;
    const walkSpeed = (this.isPlayer ? BASE_WALK_SPEED : this.speed) * speedMult;
    const runSpeed = (this.isPlayer ? BASE_RUN_SPEED : this.speed * 1.32) * speedMult;

    if (mx !== 0 || mz !== 0) {
      const len = Math.hypot(mx, mz);
      mx /= len;
      mz /= len;

      this.sustainMoveTime += dt;
      const autoRun = this.isPlayer && this.grounded && this.sustainMoveTime > 0.45;
      this.isSprinting = this.isPlayer && this.grounded && (sprintHeld || autoRun);
      const targetRunBlend = this.isSprinting ? 1.0 : 0.0;
      this.runBlend += (targetRunBlend - this.runBlend) * Math.min(1, 6.5 * dt);

      const moveSpeed = (walkSpeed + (runSpeed - walkSpeed) * this.runBlend) * (this.grounded ? 1.0 : 0.85);
      const targetVx = mx * moveSpeed;
      const targetVz = mz * moveSpeed * 0.72;
      const accel = Math.min(1, WALK_ACCEL * dt);
      this.vel.x += (targetVx - this.vel.x) * accel;
      this.vel.z += (targetVz - this.vel.z) * accel;

      if (Math.abs(mx) > 0.05) this.facing = mx > 0 ? 1 : -1;
      if (this.grounded) this.state = 'WALK';
    } else {
      this.sustainMoveTime = 0;
      this.isSprinting = false;
      this.runBlend = Math.max(0, this.runBlend - dt * 6.0);
      const decel = Math.min(1, WALK_DECEL * dt);
      this.vel.x *= (1 - decel);
      this.vel.z *= (1 - decel);
      if (this.grounded && Math.hypot(this.vel.x, this.vel.z) < 0.25) {
        this.vel.x = 0;
        this.vel.z = 0;
        this.state = 'IDLE';
      }
    }
  }

  applyGroundMovement3D(dirX, dirZ, sprintHeld, dt, lockedTarget = null) {
    const walkSpeed = this.isPlayer ? 5.1 : this.speed;
    const runSpeed = this.isPlayer ? 8.8 : this.speed * 1.35;

    if (dirX !== 0 || dirZ !== 0) {
      const len = Math.hypot(dirX, dirZ);
      dirX /= len;
      dirZ /= len;

      this.sustainMoveTime += dt;
      this.isSprinting = this.isPlayer && this.grounded && !!sprintHeld;
      const targetRunBlend = this.isSprinting ? 1.0 : 0.0;
      this.runBlend += (targetRunBlend - this.runBlend) * Math.min(1, 9.0 * dt);

      const moveSpeed = (walkSpeed + (runSpeed - walkSpeed) * this.runBlend) * (this.grounded ? 1.0 : 0.85);
      const targetVx = dirX * moveSpeed;
      const targetVz = dirZ * moveSpeed;
      const accel = Math.min(1, WALK_ACCEL * dt);
      this.vel.x += (targetVx - this.vel.x) * accel;
      this.vel.z += (targetVz - this.vel.z) * accel;

      if (lockedTarget && lockedTarget.state !== 'DEAD') {
        this.facePoint(lockedTarget.pos.x, lockedTarget.pos.z);
      } else {
        this.yaw = Math.atan2(dirX, dirZ);
        this.facing = dirX >= 0 ? 1 : -1;
      }
      if (this.grounded) this.state = 'WALK';
    } else {
      this.sustainMoveTime = 0;
      this.isSprinting = false;
      this.runBlend = Math.max(0, this.runBlend - dt * 6.0);
      const decel = Math.min(1, WALK_DECEL * dt);
      this.vel.x *= (1 - decel);
      this.vel.z *= (1 - decel);
      if (lockedTarget && lockedTarget.state !== 'DEAD') {
        this.facePoint(lockedTarget.pos.x, lockedTarget.pos.z);
      }
      if (this.grounded && Math.hypot(this.vel.x, this.vel.z) < 0.25) {
        this.vel.x = 0;
        this.vel.z = 0;
        this.state = 'IDLE';
      }
    }
  }

  updateAnimationPose(dt) {
    const blend = Math.min(1, 18 * dt);

    if (this.state === 'BACKFLIP' || this.state === 'FRONTFLIP') {
      const isFront = this.state === 'FRONTFLIP';
      const prog = Math.min(1, this.flipTime / this.flipDuration);
      const tuck = Math.sin(prog * Math.PI);
      applyPoseToRig(this.rig, {
        ...GUARD_POSE,
        hipsY: 1.05,
        spine: [(isFront ? 0.35 : -0.25) * tuck, 0, 0],
        chest: [(isFront ? 0.25 : -0.15) * tuck, 0, 0],
        head: [(isFront ? 0.35 : -0.35) * tuck, 0, 0],
        armL: [-1.15, 0.25, 0.45],
        forearmL: [-1.6, 0, 0],
        armR: [-1.15, -0.25, -0.45],
        forearmR: [-1.6, 0, 0],
        thighL: [-1.4 * tuck - 0.2, 0, 0.1],
        shinL: [2.0 * tuck + 0.3, 0, 0],
        thighR: [-1.4 * tuck - 0.2, 0, -0.1],
        shinR: [2.0 * tuck + 0.3, 0, 0]
      }, Math.min(1, 28 * dt));
      this.rig.joints.hips.rotation.x = (isFront ? 1 : -1) * prog * Math.PI * 2;
      return;
    }

    if (this.state === 'ROLL') {
      const prog = Math.min(1, this.rollTime / this.rollDuration);
      applyPoseToRig(this.rig, {
        ...GUARD_POSE,
        hipsY: 0.56,
        spine: [0.45, 0, 0],
        thighL: [-1.6, 0, 0.1],
        shinL: [2.1, 0, 0],
        thighR: [-1.6, 0, -0.1],
        shinR: [2.1, 0, 0]
      }, Math.min(1, 26 * dt));
      this.rig.joints.hips.rotation.x = -prog * Math.PI * 2;
      return;
    }

    if (this.state === 'ATTACK' && this.currentMove) {
      if (this.moveWindupTimer > 0) {
        const chargeProg = 1 - this.moveWindupTimer / Math.max(0.001, this.moveWindupDuration);
        const kfs = this.currentMove.keyframes;
        const chamberPose = kfs.length >= 4 ? kfs[1].p : sampleKeyframes(kfs, 0.16);
        const pose = lerpPose(GUARD_POSE, chamberPose, 0.45 + 0.55 * chargeProg);
        const tremor = Math.sin(this.animTime * 52) * 0.025 * chargeProg;
        pose.hipsY = (pose.hipsY ?? 0.94) - 0.06 * chargeProg;
        pose.hips = [pose.hips[0], pose.hips[1] + tremor, pose.hips[2]];
        pose.chest = [pose.chest[0] + tremor, pose.chest[1] - tremor, pose.chest[2]];
        applyPoseToRig(this.rig, pose, Math.min(1, 32 * dt));
        return;
      }
      const normT = Math.min(1, this.moveTime / this.currentMove.duration);
      const pose = sampleKeyframes(this.currentMove.keyframes, normT);
      applyPoseToRig(this.rig, pose, Math.min(1, 36 * dt));
      return;
    }

    if (this.state === 'AVOID_HIGH') {
      const side = this.avoidSide || 1;
      applyPoseToRig(this.rig, {
        ...SIFU_POSES.AVOID_HIGH,
        hips: [0.36, -0.35 * side, -0.24 * side],
        spine: [0.32, 0.25 * side, -0.15 * side]
      }, Math.min(1, 30 * dt));
      return;
    }

    if (this.state === 'AVOID_LOW') {
      applyPoseToRig(this.rig, SIFU_POSES.AVOID_LOW, Math.min(1, 30 * dt));
      return;
    }

    if (this.state === 'STAGGERED') {
      const sway = Math.sin(this.animTime * 9.5) * 0.22;
      const bob = Math.abs(Math.sin(this.animTime * 4.75)) * 0.08;
      applyPoseToRig(this.rig, {
        ...SIFU_POSES.STAGGERED,
        hipsY: 0.74 - bob,
        hips: [0.28, sway, 0.14 + sway * 0.75],
        chest: [0.25, -sway * 0.6, sway * 0.4],
        head: [0.46, -sway * 1.1, sway * 0.5],
        armL: [-0.25 + sway * 0.8, 0.35, 0.72],
        armR: [-0.2 - sway * 0.8, -0.35, -0.72]
      }, Math.min(1, 18 * dt));
      return;
    }

    if (this.state === 'DASH') {
      applyPoseToRig(this.rig, SIFU_POSES.DASH, Math.min(1, 28 * dt));
      return;
    }

    if (this.state === 'TAKEDOWN') {
      const p = Math.sin(this.animTime * 22);
      applyPoseToRig(this.rig, {
        ...GUARD_POSE,
        hipsY: 0.9,
        hips: [0.16, p * 0.55, 0],
        chest: [0.14, p * 0.65, 0],
        armR: [-1.5, p * 0.2, -0.1],
        forearmR: [-0.25 - Math.abs(p) * 0.4, 0, 0],
        armL: [-1.4, -p * 0.2, 0.1],
        forearmL: [-0.35 - Math.abs(p) * 0.3, 0, 0]
      }, Math.min(1, 32 * dt));
      return;
    }

    if (this.state === 'BLOCK') {
      if (this.hasShield) {
        applyPoseToRig(this.rig, {
          ...BLOCK_POSE,
          hipsY: 0.84,
          hips: [0.1, -0.25, 0],
          chest: [0.1, -0.22, 0],
          armL: [-1.42, 0.52, 0.14],
          forearmL: [-1.45, 0.1, 0],
          armR: [-0.75, -0.35, -0.45],
          forearmR: [-1.25, 0, 0]
        }, blend);
        return;
      }
      applyPoseToRig(this.rig, BLOCK_POSE, blend);
      return;
    }

    if (this.counterStanceTimer > 0 && this.state === 'IDLE') {
      applyPoseToRig(this.rig, {
        ...GUARD_POSE,
        hipsY: 0.76,
        hips: [0.22, 0.52, 0],
        spine: [0.18, 0.12, 0],
        chest: [0.14, 0.34, 0],
        head: [-0.14, -0.58, 0],
        armR: [-0.72, 0.78, -0.18],
        forearmR: [-1.48, 0, 0],
        armL: [-0.95, 0.32, 0.28],
        forearmL: [-1.35, 0, 0],
        thighL: [-0.78, 0.1, 0.12],
        shinL: [1.08, 0, 0],
        thighR: [0.28, -0.1, -0.12],
        shinR: [0.82, 0, 0]
      }, blend);
      return;
    }

    if (this.state === 'HITSTUN') {
      applyPoseToRig(this.rig, {
        ...GUARD_POSE,
        hipsY: 0.9,
        hips: [-0.28, -0.2, 0],
        chest: [-0.24, -0.25, 0],
        head: [-0.35, 0, 0],
        armL: [-0.3, 0.5, 0.8],
        armR: [-0.3, -0.5, -0.8]
      }, Math.min(1, 24 * dt));
      return;
    }

    if (this.state === 'LAUNCHED') {
      applyPoseToRig(this.rig, {
        ...GUARD_POSE,
        hipsY: 0.96,
        hips: [-1.05, 0, 0.15],
        armL: [-2.2, 0.3, 0.6],
        armR: [-2.2, -0.3, -0.6],
        thighL: [-0.6, 0, 0.15],
        shinL: [0.8, 0, 0],
        thighR: [0.2, 0, -0.15],
        shinR: [0.5, 0, 0]
      }, Math.min(1, 16 * dt));
      return;
    }

    if (this.state === 'KNOCKDOWN' || this.state === 'DEAD') {
      applyPoseToRig(this.rig, {
        ...GUARD_POSE,
        hipsY: 0.24,
        hips: [-1.52, 0, 0],
        spine: [0, 0, 0],
        chest: [0, 0, 0],
        head: [0.2, 0, 0],
        armL: [-0.2, 0.4, 1.1],
        forearmL: [-0.2, 0, 0],
        armR: [-0.2, -0.4, -1.1],
        forearmR: [-0.2, 0, 0],
        thighL: [0.1, 0, 0.15],
        shinL: [0.15, 0, 0],
        thighR: [0.1, 0, -0.15],
        shinR: [0.15, 0, 0]
      }, Math.min(1, 14 * dt));
      return;
    }

    if (this.state === 'GETUP') {
      applyPoseToRig(this.rig, {
        ...GUARD_POSE,
        hipsY: 0.68,
        hips: [0.42, 0, 0],
        thighL: [-1.1, 0, 0.1],
        shinL: [1.4, 0, 0],
        thighR: [-0.9, 0, -0.1],
        shinR: [1.3, 0, 0]
      }, blend);
      return;
    }

    if (this.state === 'JUMP') {
      applyPoseToRig(this.rig, {
        ...GUARD_POSE,
        hipsY: 1.02,
        hips: [0.14, 0.1, 0],
        armL: [-1.1, 0.3, 0.45],
        armR: [-1.1, -0.3, -0.45],
        thighL: [-0.9, 0, 0.1],
        shinL: [1.25, 0, 0],
        thighR: [-0.45, 0, -0.1],
        shinR: [0.85, 0, 0]
      }, blend);
      return;
    }

    if (this.state === 'WALK') {
      const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
      const refSpeed = this.isPlayer ? BASE_WALK_SPEED : Math.max(2.5, this.speed);
      const speedRatio = Math.min(1.15, horizSpeed / refSpeed);
      const pose = computeLocomotionPose(this.walkPhase, this.runBlend, speedRatio);
      applyPoseToRig(this.rig, pose, Math.min(1, 20 * dt));
      return;
    }

    // Breathing Idle Fighting Stance
    const b = Math.sin(this.animTime * 4.4);
    applyPoseToRig(this.rig, {
      ...GUARD_POSE,
      hipsY: 0.93 + b * 0.025,
      chest: [0.06 + b * 0.03, 0.12, 0],
      armL: [-0.95 + b * 0.05, 0.25, 0.28],
      armR: [-0.85 - b * 0.05, -0.2, -0.32]
    }, blend);
  }

  destroy() {
    if (this.ctx && this.ctx.scene && this.rig) {
      this.ctx.scene.remove(this.rig.root);
      this.ctx.scene.remove(this.rig.shadowDisc);
    }
  }
}
