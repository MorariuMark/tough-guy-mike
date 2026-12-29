// =========================================================================
// Pure Swipe Gesture Engine (Zero DOM Dependencies for Node Testing)
// Maps click vs swipe angle & path length to martial arts moves & scaling
// =========================================================================

export const SWIPE_MIN_DIST = 32;
export const SWIPE_MAX_HOLD_MS = 550;
export const RADIAL_ARC_RATIO = 1.38;
export const RADIAL_MIN_PATH = 140;

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Computes swipe length, arc curvature, charge power, and scaling multipliers.
 */
export function computeSwipeMetrics(points, viewportMinDim = 720) {
  if (!Array.isArray(points) || points.length === 0) {
    return {
      dx: 0,
      dy: 0,
      netDist: 0,
      pathLength: 0,
      effectiveLen: 0,
      arcRatio: 1,
      isSwipe: false,
      isRadialArc: false,
      isMaxCharged: false,
      power: 0,
      tier: 'CLICK',
      windupTime: 0,
      durationMult: 1.0,
      damageMult: 1.0,
      knockbackMult: 1.0,
      launchMult: 1.0,
      reachMult: 1.0,
      hitboxScale: 1.0,
      reachExtend: 0
    };
  }

  const start = points[0];
  const end = points[points.length - 1];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const netDist = Math.hypot(dx, dy);

  let pathLength = 0;
  for (let i = 1; i < points.length; i++) {
    pathLength += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }

  const effectiveLen = Math.max(netDist, pathLength * 0.85);
  const isSwipe = effectiveLen >= SWIPE_MIN_DIST;
  const arcRatio = pathLength / Math.max(1, netDist);
  const isRadialArc = isSwipe && pathLength >= RADIAL_MIN_PATH && arcRatio >= RADIAL_ARC_RATIO;

  const maxLen = Math.max(190, Math.min(320, viewportMinDim * 0.32));
  const power = isSwipe ? clamp01((effectiveLen - SWIPE_MIN_DIST) / Math.max(1, maxLen - SWIPE_MIN_DIST)) : 0;
  const isMaxCharged = isSwipe && power >= 1.0;
  const tier = !isSwipe ? 'CLICK' : power >= 0.72 ? 'MAX' : power >= 0.34 ? 'HEAVY' : 'QUICK';

  return {
    dx,
    dy,
    netDist,
    pathLength,
    effectiveLen,
    arcRatio,
    isSwipe,
    isRadialArc,
    isMaxCharged,
    power,
    tier,
    windupTime: isSwipe ? (0.02 + power * 0.14) : 0,
    durationMult: isSwipe ? (0.78 + power * 0.28) : 1.0,
    damageMult: isSwipe ? (0.9 + power * 1.1) : 1.0,
    knockbackMult: isSwipe ? (0.9 + power * 0.65) : 1.0,
    launchMult: isSwipe ? (1.0 + power * 0.25) : 1.0,
    reachMult: isSwipe ? (1.05 + power * 0.8) : 1.0,
    hitboxScale: isSwipe ? (1.0 + power * 0.6) : 1.0,
    reachExtend: isSwipe ? (0.08 + power * 0.52) : 0
  };
}

/**
 * Resolves a click or swipe gesture into a concrete move key.
 * button: 'punch' | 'kick'
 */
export function resolveSwipeMove({
  button,
  points,
  targetFacing = 1,
  isGrounded = true,
  viewportMinDim = 720
}) {
  const metrics = computeSwipeMetrics(points, viewportMinDim);
  const isPunch = button === 'punch';

  if (!metrics.isSwipe) {
    const moveKey = isGrounded
      ? (isPunch ? 'QUICK_JAB' : 'QUICK_KICK')
      : (isPunch ? 'AIR_PUNCH' : 'JUMP_KICK');
    return {
      moveKey,
      isSwipe: false,
      angleDeg: 0,
      isRadialArc: false,
      metrics
    };
  }

  const relDx = metrics.dx * (targetFacing >= 0 ? 1 : -1);
  const relDy = -metrics.dy; // positive = up on screen
  const angleDeg = Math.atan2(relDy, relDx) * (180 / Math.PI);

  if (!isGrounded) {
    let moveKey;
    if (isPunch) {
      moveKey = (angleDeg >= -25 && angleDeg <= 68) ? 'SUPERMAN' : 'AIR_PUNCH';
    } else {
      if (angleDeg >= -140 && angleDeg <= -25) {
        moveKey = 'METEOR_DIVE';
      } else if (metrics.isRadialArc || Math.abs(angleDeg) > 140) {
        moveKey = 'ROLLDOWN_KICK';
      } else {
        moveKey = 'JUMP_KICK';
      }
    }
    return {
      moveKey,
      isSwipe: true,
      angleDeg,
      isRadialArc: metrics.isRadialArc,
      metrics
    };
  }

  let moveKey;
  if (metrics.isRadialArc) {
    moveKey = isPunch ? 'RADIAL_PUNCH' : 'SPIN_BACK_KICK';
  } else if (isPunch) {
    if (angleDeg >= -22 && angleDeg <= 22) moveKey = 'CROSS';
    else if (angleDeg > 22 && angleDeg <= 62) moveKey = 'SUPERMAN';
    else if (angleDeg > 62 && angleDeg <= 118) moveKey = 'UPPERCUT';
    else if (angleDeg > 118 && angleDeg <= 158) moveKey = 'HOOK';
    else if (angleDeg > 158 || angleDeg < -158) moveKey = 'RADIAL_PUNCH';
    else if (angleDeg >= -62 && angleDeg < -22) moveKey = 'ELBOW_SMASH';
    else if (angleDeg >= -118 && angleDeg < -62) moveKey = 'HAMMER_FIST';
    else moveKey = 'SPIN_BACKFIST';
  } else {
    if (angleDeg >= -22 && angleDeg <= 22) moveKey = 'FRONT_KICK';
    else if (angleDeg > 22 && angleDeg <= 62) moveKey = 'DROP_KICK';
    else if (angleDeg > 62 && angleDeg <= 118) moveKey = 'FLYING_KNEE';
    else if (angleDeg > 118 && angleDeg <= 158) moveKey = 'ROUNDHOUSE';
    else if (angleDeg > 158 || angleDeg < -158) moveKey = 'SPIN_BACK_KICK';
    else if (angleDeg >= -62 && angleDeg < -22) moveKey = 'LOW_KICK';
    else if (angleDeg >= -118 && angleDeg < -62) moveKey = 'AXE_KICK';
    else moveKey = 'ROLLDOWN_KICK';
  }

  return {
    moveKey,
    isSwipe: true,
    angleDeg,
    isRadialArc: metrics.isRadialArc,
    metrics
  };
}

/**
 * Liang-Barsky 2D segment vs axis-aligned rectangle intersection test.
 * Returns { x, y } entry/midpoint inside rect, or null if no intersection.
 */
export function segmentIntersectsRect(x1, y1, x2, y2, rect) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;

  const checks = [
    [-dx, x1 - rect.minX],
    [dx, rect.maxX - x1],
    [-dy, y1 - rect.minY],
    [dy, rect.maxY - y1]
  ];

  for (let i = 0; i < checks.length; i++) {
    const [p, q] = checks[i];
    if (p === 0) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return null;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return null;
        if (r < t1) t1 = r;
      }
    }
  }

  const tMid = (t0 + t1) * 0.5;
  return {
    x: x1 + dx * tMid,
    y: y1 + dy * tMid
  };
}

/**
 * Checks whether a polyline swipe path crosses any enemy's screen-space box.
 * enemyScreenBoxes: Array<{ enemy, rect: { minX, maxX, minY, maxY, cx, cy } }>
 */
export function findSwipedEnemy(points, enemyScreenBoxes) {
  if (!Array.isArray(points) || points.length === 0 || !Array.isArray(enemyScreenBoxes) || enemyScreenBoxes.length === 0) {
    return null;
  }

  // Handle single-point click inside box
  if (points.length === 1) {
    const pt = points[0];
    for (let j = 0; j < enemyScreenBoxes.length; j++) {
      const entry = enemyScreenBoxes[j];
      const r = entry.rect;
      if (pt.x >= r.minX && pt.x <= r.maxX && pt.y >= r.minY && pt.y <= r.maxY) {
        return { enemy: entry.enemy, rect: r, crossPoint: { x: pt.x, y: pt.y } };
      }
    }
    return null;
  }

  let best = null;
  let bestDist = Infinity;

  for (let i = 1; i < points.length; i++) {
    const p0 = points[i - 1];
    const p1 = points[i];
    for (let j = 0; j < enemyScreenBoxes.length; j++) {
      const entry = enemyScreenBoxes[j];
      const r = entry.rect;
      const hitPt = segmentIntersectsRect(p0.x, p0.y, p1.x, p1.y, r);
      if (hitPt) {
        const cx = r.cx !== undefined ? r.cx : (r.minX + r.maxX) * 0.5;
        const cy = r.cy !== undefined ? r.cy : (r.minY + r.maxY) * 0.5;
        const d = Math.hypot(hitPt.x - cx, hitPt.y - cy);
        if (!best || d < bestDist) {
          best = { enemy: entry.enemy, rect: r, crossPoint: hitPt };
          bestDist = d;
        }
      }
    }
  }

  return best;
}

/**
 * Produces a scaled clone of baseMove without mutating MOVES definitions.
 */
export function buildScaledMove(baseMove, metrics, bonusMult = 1.0) {
  return {
    ...baseMove,
    duration: baseMove.duration * metrics.durationMult,
    cancelAt: (baseMove.cancelAt || baseMove.duration) * metrics.durationMult * 0.88,
    hitStart: baseMove.hitStart * metrics.durationMult,
    hitEnd: baseMove.hitEnd * metrics.durationMult,
    damage: Math.max(1, Math.round(baseMove.damage * metrics.damageMult * bonusMult)),
    knockback: baseMove.knockback * metrics.knockbackMult,
    launchY: baseMove.launchY ? baseMove.launchY * metrics.launchMult : 0,
    stepX: baseMove.stepX !== undefined ? baseMove.stepX * metrics.reachMult : undefined,
    lungeX: baseMove.lungeX !== undefined ? baseMove.lungeX * metrics.reachMult : undefined,
    hitboxRadius: (baseMove.hitboxRadius || 0.24) * metrics.hitboxScale,
    aoeRadius: baseMove.aoeRadius !== undefined ? baseMove.aoeRadius * (1 + metrics.power * 0.42) : undefined,
    reachExtend: metrics.reachExtend,
    windupDuration: metrics.windupTime,
    heavy: baseMove.heavy || metrics.power >= 0.42,
    swipePower: metrics.power,
    swipeTier: metrics.tier,
    fromSwipe: true
  };
}

/**
 * Smoothly maps actual move damage to a high-contrast retro color palette:
 * Ice Cyan (LIGHT) -> Neon Green (MEDIUM) -> Gold (HEAVY)
 * -> Blazing Orange-Red (BRUTAL) -> Hyper Magenta (LETHAL).
 */
export function getDamageSwipeColor(damage = 10) {
  const d = Math.max(0, Number(damage) || 0);
  const stops = [
    { at: 10, rgb: [56, 232, 255] },
    { at: 18, rgb: [56, 255, 122] },
    { at: 26, rgb: [255, 190, 11] },
    { at: 36, rgb: [255, 68, 34] },
    { at: 52, rgb: [255, 32, 168] }
  ];

  let r;
  let g;
  let b;
  if (d <= stops[0].at) {
    [r, g, b] = stops[0].rgb;
  } else if (d >= stops[stops.length - 1].at) {
    [r, g, b] = stops[stops.length - 1].rgb;
  } else {
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const c = stops[i + 1];
      if (d >= a.at && d <= c.at) {
        const t = (d - a.at) / Math.max(1e-6, c.at - a.at);
        r = Math.round(a.rgb[0] + (c.rgb[0] - a.rgb[0]) * t);
        g = Math.round(a.rgb[1] + (c.rgb[1] - a.rgb[1]) * t);
        b = Math.round(a.rgb[2] + (c.rgb[2] - a.rgb[2]) * t);
        break;
      }
    }
  }

  let tier = 'LIGHT';
  if (d >= 36) tier = 'LETHAL';
  else if (d >= 26) tier = 'BRUTAL';
  else if (d >= 18) tier = 'HEAVY';
  else if (d > 10) tier = 'MEDIUM';

  return {
    r,
    g,
    b,
    css: `rgb(${r}, ${g}, ${b})`,
    hex: (r << 16) | (g << 8) | b,
    tier
  };
}

/**
 * Estimates the final damage a swipe or click will deal for the given player,
 * factoring in swipe length scaling, Skill Tree mastery bonus, and category mods.
 */
export function estimateSwipeDamage(baseMove, metrics, player = null) {
  if (!baseMove) return 6;

  if (metrics?.isSwipe) {
    const unlocked = !!(player && baseMove.unlockSkillId && player.unlockedSkills?.has?.(baseMove.unlockSkillId));
    const masteryBonus = unlocked ? 1.15 : 1.0;
    const scaled = Math.max(1, Math.round(baseMove.damage * metrics.damageMult * masteryBonus));
    return player?.computeMoveDamage
      ? player.computeMoveDamage({ ...baseMove, damage: scaled })
      : scaled;
  }

  const airMult = player && player.isGrounded && !player.isGrounded() ? 0.7 : 1.0;
  const clickDmg = Math.max(1, Math.round(baseMove.damage * airMult));
  return player?.computeMoveDamage
    ? player.computeMoveDamage({ ...baseMove, damage: clickDmg })
    : clickDmg;
}
