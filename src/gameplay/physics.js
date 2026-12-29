// =========================================================================
// Strict 3D Rigid-Body Physics: Capsule Hurtboxes, Swept Limb Hitboxes,
// Segment-to-Segment Distance, and Solid Fighter Body Separation
// =========================================================================
import * as THREE from 'three';
import {
  BODY_SEPARATION_RADIUS,
  BODY_VERTICAL_OVERLAP,
  HITBOX_Z_FORGIVENESS,
  HURTBOX_DOWNED_RADIUS,
  HURTBOX_STANDING_RADIUS,
  LANE_MAX_Z,
  LANE_MIN_Z
} from '../config/constants.js';

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vD = new THREE.Vector3();

function clamp01(t) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

/**
 * Computes closest points between two 3D line segments (p1->q1) and (p2->q2)
 * using the standard Real-Time Collision Detection algorithm (Ericson).
 * Returns { distXY, distZ, dist3D, closestA, closestB }.
 */
export function segmentDistance25D(p1, q1, p2, q2) {
  const d1x = q1.x - p1.x, d1y = q1.y - p1.y, d1z = q1.z - p1.z;
  const d2x = q2.x - p2.x, d2y = q2.y - p2.y, d2z = q2.z - p2.z;
  const rx = p1.x - p2.x, ry = p1.y - p2.y, rz = p1.z - p2.z;

  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;

  const EPS = 1e-6;
  let s = 0;
  let t = 0;

  if (a <= EPS && e <= EPS) {
    s = 0;
    t = 0;
  } else if (a <= EPS) {
    s = 0;
    t = clamp01(f / e);
  } else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= EPS) {
      t = 0;
      s = clamp01(-c / a);
    } else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z;
      const denom = a * e - b * b;
      if (denom !== 0) {
        s = clamp01((b * f - c * e) / denom);
      } else {
        s = 0;
      }
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = clamp01(-c / a);
      } else if (t > 1) {
        t = 1;
        s = clamp01((b - c) / a);
      }
    }
  }

  const ax = p1.x + d1x * s, ay = p1.y + d1y * s, az = p1.z + d1z * s;
  const bx = p2.x + d2x * t, by = p2.y + d2y * t, bz = p2.z + d2z * t;

  const dx = ax - bx;
  const dy = ay - by;
  const dz = az - bz;

  return {
    distXY: Math.hypot(dx, dy),
    distZ: Math.abs(dz),
    dist3D: Math.hypot(dx, dy, dz),
    closestA: new THREE.Vector3(ax, ay, az),
    closestB: new THREE.Vector3(bx, by, bz)
  };
}

/**
 * Closest distance between a point and a 3D line segment (a -> b).
 */
export function pointToSegmentDistance(p, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const lenSq = abx * abx + aby * aby + abz * abz;
  let t = 0;
  if (lenSq > 1e-6) {
    t = clamp01(((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / lenSq);
  }
  const cx = a.x + abx * t;
  const cy = a.y + aby * t;
  const cz = a.z + abz * t;
  return {
    closest: new THREE.Vector3(cx, cy, cz),
    distXZ: Math.hypot(p.x - cx, p.z - cz),
    dy: Math.abs(p.y - cy),
    dist3D: Math.hypot(p.x - cx, p.y - cy, p.z - cz)
  };
}

/**
 * Builds the live world-space capsule hurtbox of a fighter from its actual rigged joints.
 * Requires fighter.rig.root.updateMatrixWorld(true) to have been called first.
 */
export function getFighterHurtbox(fighter) {
  const scale = fighter.scale || 1.0;
  const hipsJoint = fighter.rig.joints.hips;
  const headJoint = fighter.rig.joints.head;

  hipsJoint.getWorldPosition(_vA);
  headJoint.getWorldPosition(_vB);

  const isDowned = fighter.state === 'KNOCKDOWN' || fighter.state === 'DEAD';
  if (isDowned) {
    // Low horizontal capsule lying on the ground — high punches/kicks naturally whiff over it
    const a = new THREE.Vector3(_vA.x, Math.max(0.16, Math.min(0.36, _vA.y)), _vA.z);
    const b = new THREE.Vector3(_vB.x, Math.max(0.16, Math.min(0.36, _vB.y)), _vB.z);
    return {
      a,
      b,
      radius: HURTBOX_DOWNED_RADIUS * scale,
      isDowned: true
    };
  }

  // Standing / airborne vertical-tilted capsule covering legs through top of head
  const a = new THREE.Vector3(_vA.x, Math.max(0.05, _vA.y - 0.72 * scale), _vA.z);
  const b = new THREE.Vector3(_vB.x, _vB.y + 0.26 * scale, _vB.z);
  return {
    a,
    b,
    radius: HURTBOX_STANDING_RADIUS * scale,
    isDowned: false
  };
}

/**
 * Builds the live world-space attack hitbox for the attacker's active move.
 */
export function getAttackHitbox(attacker, move) {
  const scale = attacker.scale || 1.0;

  if (move.aoe) {
    const eff = attacker.rig.effectors[move.limb];
    const effY = eff ? eff.getWorldPosition(_vC).y : (attacker.pos.y + 0.9 * scale);
    const centerY = move.name.includes('METEOR')
      ? Math.max(0.45, effY * 0.65)
      : Math.max(0.65, effY);
    return {
      isAoe: true,
      center: new THREE.Vector3(attacker.pos.x, centerY, attacker.pos.z),
      radius: (move.aoeRadius || 1.55) * scale,
      height: (move.aoeHeight || 1.15) * scale
    };
  }

  const eff = attacker.rig.effectors[move.limb];
  const orig = attacker.rig.effectors[move.limbOrigin] || eff;
  if (!eff || !orig) return null;

  const curr = new THREE.Vector3();
  const origin = new THREE.Vector3();
  eff.getWorldPosition(curr);
  orig.getWorldPosition(origin);

  const weaponReach = attacker.getWeaponReachBonus ? attacker.getWeaponReachBonus() : 0;
  const totalExtend = (move.reachExtend || 0) + weaponReach;
  if (totalExtend > 0) {
    _vD.subVectors(curr, origin);
    if (_vD.lengthSq() > 1e-5) {
      _vD.normalize();
    } else if (attacker.mode3D && attacker.getForwardVector) {
      const fwd = attacker.getForwardVector();
      _vD.set(fwd.x, 0, fwd.z);
    } else {
      _vD.set(attacker.facing || 1, 0, 0);
    }
    curr.addScaledVector(_vD, totalExtend * scale);
  }

  const prev = attacker.prevEffectorPos ? attacker.prevEffectorPos.clone() : curr.clone();
  return {
    isAoe: false,
    origin,
    curr,
    prev,
    radius: (move.hitboxRadius || 0.24) * scale
  };
}

/**
 * Tests strict physical intersection between an attack hitbox and a target hurtbox capsule.
 * Returns { hit: boolean, contactPos: THREE.Vector3 | null }.
 */
export function checkHitboxVsHurtbox(hitbox, hurtbox, mode3D = false) {
  if (!hitbox || !hurtbox) return { hit: false, contactPos: null };

  if (hitbox.isAoe) {
    const halfH = hitbox.height * 0.5;
    const minY = hitbox.center.y - halfH;
    const maxY = hitbox.center.y + halfH;
    // Clamp sample height to the hurtbox vertical range
    const sampleY = Math.max(
      Math.min(hurtbox.a.y, hurtbox.b.y),
      Math.min(Math.max(hurtbox.a.y, hurtbox.b.y), hitbox.center.y)
    );
    const testPt = new THREE.Vector3(hitbox.center.x, sampleY, hitbox.center.z);
    const res = pointToSegmentDistance(testPt, hurtbox.a, hurtbox.b);

    const cylMinY = Math.min(hurtbox.a.y, hurtbox.b.y) - hurtbox.radius;
    const cylMaxY = Math.max(hurtbox.a.y, hurtbox.b.y) + hurtbox.radius;
    const verticalOverlap = cylMaxY >= minY && cylMinY <= maxY;
    const hit = verticalOverlap && res.distXZ <= hitbox.radius + hurtbox.radius;
    return {
      hit,
      contactPos: hit ? res.closest : null
    };
  }

  // Test both live limb segment (origin -> curr) and swept frame segment (prev -> curr)
  const resLimb = segmentDistance25D(hitbox.origin, hitbox.curr, hurtbox.a, hurtbox.b);
  const resSweep = segmentDistance25D(hitbox.prev, hitbox.curr, hurtbox.a, hurtbox.b);

  let limbHit = false;
  let sweepHit = false;

  if (mode3D) {
    // Full 360° 3D combat uses isotropic 3D capsule distance
    const tol3D = hitbox.radius + hurtbox.radius + HITBOX_Z_FORGIVENESS;
    limbHit = resLimb.dist3D <= tol3D;
    sweepHit = resSweep.dist3D <= tol3D;
  } else {
    const xyTol = hitbox.radius + hurtbox.radius;
    const zTol = hitbox.radius + hurtbox.radius + HITBOX_Z_FORGIVENESS;
    limbHit = resLimb.distXY <= xyTol && resLimb.distZ <= zTol;
    sweepHit = resSweep.distXY <= xyTol && resSweep.distZ <= zTol;
  }

  if (!limbHit && !sweepHit) {
    return { hit: false, contactPos: null };
  }

  const best = (limbHit && (!sweepHit || resLimb.dist3D <= resSweep.dist3D)) ? resLimb : resSweep;
  return {
    hit: true,
    contactPos: best.closestA.clone().lerp(best.closestB, 0.45)
  };
}

/**
 * Horizontal solid-body cylinder separation so grounded fighters cannot pass
 * through each other like ghosts. Evade rolls, backflips, frontflips, dashes, and high
 * jumps pass cleanly through/over foes.
 */
export function resolveBodySeparation(fighters, arenaMinX, arenaMaxX, circularRadius = null) {
  const passThroughStates = new Set(['DEAD', 'ROLL', 'BACKFLIP', 'FRONTFLIP', 'KNOCKDOWN', 'DASH', 'TAKEDOWN']);

  for (let i = 0; i < fighters.length; i++) {
    const a = fighters[i];
    if (!a || passThroughStates.has(a.state)) continue;

    for (let j = i + 1; j < fighters.length; j++) {
      const b = fighters[j];
      if (!b || passThroughStates.has(b.state)) continue;

      // Allow jumping cleanly over another fighter's head
      if (Math.abs(a.pos.y - b.pos.y) >= BODY_VERTICAL_OVERLAP) continue;

      const dx = b.pos.x - a.pos.x;
      const dz = b.pos.z - a.pos.z;
      const minDist = (BODY_SEPARATION_RADIUS * (a.scale || 1)) + (BODY_SEPARATION_RADIUS * (b.scale || 1));
      const dist = Math.hypot(dx, dz);

      if (dist >= minDist) continue;

      let nx = 1;
      let nz = 0;
      if (dist > 1e-4) {
        nx = dx / dist;
        nz = dz / dist;
      } else {
        nx = (a.isPlayer ? -1 : 1);
        nz = 0;
      }

      const overlap = minDist - dist;
      const pushA = a.isPlayer && b.state === 'ATTACK' ? 0.6 : 0.5;
      const pushB = 1 - pushA;

      const zFactor = circularRadius ? 1.0 : 0.7;
      a.pos.x -= nx * overlap * pushA;
      a.pos.z -= nz * overlap * pushA * zFactor;
      b.pos.x += nx * overlap * pushB;
      b.pos.z += nz * overlap * pushB * zFactor;

      if (circularRadius) {
        [a, b].forEach((f) => {
          const r = Math.hypot(f.pos.x, f.pos.z);
          if (r > circularRadius) {
            const k = circularRadius / r;
            f.pos.x *= k;
            f.pos.z *= k;
          }
        });
      } else {
        a.pos.x = Math.max(arenaMinX, Math.min(arenaMaxX, a.pos.x));
        b.pos.x = Math.max(arenaMinX, Math.min(arenaMaxX, b.pos.x));
        a.pos.z = Math.max(LANE_MIN_Z, Math.min(LANE_MAX_Z, a.pos.z));
        b.pos.z = Math.max(LANE_MIN_Z, Math.min(LANE_MAX_Z, b.pos.z));
      }
    }
  }
}

/**
 * Resolves solid AABB-vs-cylinder collisions between fighters and static street
 * obstacles (parked street cars & dumpsters). High-jumping fighters clear over them.
 */
export function resolveObstacleCollisions(fighters, obstacles, arenaMinX, arenaMaxX) {
  if (!obstacles || obstacles.length === 0) return;

  for (let i = 0; i < fighters.length; i++) {
    const f = fighters[i];
    if (!f) continue;
    const fRad = BODY_SEPARATION_RADIUS * (f.scale || 1);

    for (let j = 0; j < obstacles.length; j++) {
      const obs = obstacles[j];
      if (!obs) continue;

      // Allow high jumps, backflips, and frontflips to vault cleanly over dumpsters/cars
      if (f.pos.y >= obs.height - 0.12) continue;

      const ex = obs.halfW + fRad;
      const ez = obs.halfD + fRad;
      const dx = f.pos.x - obs.x;
      const dz = f.pos.z - obs.z;

      if (Math.abs(dx) >= ex || Math.abs(dz) >= ez) continue;

      const penX = ex - Math.abs(dx);
      const penZ = ez - Math.abs(dz);

      const pushXSign = dx >= 0 ? 1 : -1;
      const pushZSign = dz >= 0 ? 1 : -1;
      const targetZ = obs.z + pushZSign * ez;
      const zOutOfBounds = targetZ < LANE_MIN_Z + 0.05 || targetZ > LANE_MAX_Z - 0.05;

      if (zOutOfBounds) {
        const oppZ = obs.z - pushZSign * ez;
        const oppInBounds = oppZ >= LANE_MIN_Z + 0.05 && oppZ <= LANE_MAX_Z - 0.05;
        const oppPenZ = ex > 0 ? Math.abs(f.pos.z - oppZ) : Infinity;
        if (oppInBounds && oppPenZ < penX) {
          f.pos.z = oppZ;
          if (Math.sign(f.vel.z) === pushZSign) f.vel.z = 0;
        } else {
          f.pos.x = obs.x + pushXSign * ex;
          if (Math.sign(f.vel.x) === -pushXSign) f.vel.x = 0;
        }
      } else if (penX < penZ) {
        f.pos.x = obs.x + pushXSign * ex;
        if (Math.sign(f.vel.x) === -pushXSign) f.vel.x = 0;
      } else {
        f.pos.z = targetZ;
        if (Math.sign(f.vel.z) === -pushZSign) f.vel.z = 0;
      }

      f.pos.x = Math.max(arenaMinX, Math.min(arenaMaxX, f.pos.x));
      f.pos.z = Math.max(LANE_MIN_Z, Math.min(LANE_MAX_Z, f.pos.z));
    }
  }
}

/**
 * Resolves all active strikes from an attacker against a list of target fighters.
 * Requires updateMatrixWorld(true) to have already run on all fighters this frame.
 */
export function resolveAttacks(attacker, targets, vfx = null) {
  if (attacker.state !== 'ATTACK' || !attacker.currentMove) {
    attacker.prevEffectorPos = null;
    return;
  }

  const m = attacker.currentMove;
  const eff = attacker.rig.effectors[m.limb];

  // Never register hits while loading/winding up a charged swipe move
  if (attacker.moveWindupTimer > 0) {
    if (eff) {
      if (!attacker.prevEffectorPos) attacker.prevEffectorPos = new THREE.Vector3();
      eff.getWorldPosition(attacker.prevEffectorPos);
    }
    return;
  }

  // Track previous effector position before/during active frames so fast swings never tunnel
  if (attacker.moveTime < m.hitStart) {
    if (eff) {
      if (!attacker.prevEffectorPos) attacker.prevEffectorPos = new THREE.Vector3();
      eff.getWorldPosition(attacker.prevEffectorPos);
    }
    return;
  }

  if (attacker.moveTime > m.hitEnd) {
    attacker.prevEffectorPos = null;
    return;
  }

  const hitbox = getAttackHitbox(attacker, m);
  if (!hitbox) return;

  if (vfx && vfx.isDebugEnabled()) {
    vfx.drawDebugHitbox(hitbox);
  }

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    if (!t || t.state === 'DEAD' || attacker.hasHitTargets.has(t)) continue;
    if (!t.isPlayer && !t.grounded && t.airHitProtected) continue;

    const hurtbox = getFighterHurtbox(t);
    const res = checkHitboxVsHurtbox(hitbox, hurtbox, !!attacker.mode3D);
    if (res.hit) {
      attacker.hasHitTargets.add(t);
      const dmg = attacker.computeMoveDamage ? attacker.computeMoveDamage(m) : m.damage;
      const kb = attacker.computeMoveKnockback ? attacker.computeMoveKnockback(m) : m.knockback;
      const scaledMove = (kb === m.knockback) ? m : { ...m, knockback: kb };
      t.takeDamage(dmg, attacker, scaledMove, res.contactPos);
    }
  }

  // Save current effector position for next frame's sweep test
  if (eff && !hitbox.isAoe) {
    if (!attacker.prevEffectorPos) attacker.prevEffectorPos = new THREE.Vector3();
    attacker.prevEffectorPos.copy(hitbox.curr);
  }
}
