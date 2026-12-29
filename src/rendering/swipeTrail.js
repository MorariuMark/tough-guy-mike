// =========================================================================
// 2D Visual Swipe Trail, Enemy Slash Reticle & Charge Gauge Overlay
// =========================================================================
import { getDamageSwipeColor } from '../gameplay/swipe.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function getSwipeColor(state) {
  const dmg = state?.damage ?? (10 + (state?.power || 0) * 32);
  return getDamageSwipeColor(dmg).css;
}

export function createSwipeTrailRenderer(canvas) {
  const ctx = canvas ? canvas.getContext('2d') : null;
  let activeSwipe = null;
  const fadingStrokes = [];
  const sparks = [];
  const clickRings = [];
  let elapsed = 0;

  function resize() {
    if (!canvas) return;
    canvas.width = Math.max(1, window.innerWidth);
    canvas.height = Math.max(1, window.innerHeight);
  }

  resize();
  window.addEventListener('resize', resize);

  function setActiveSwipe(state) {
    activeSwipe = state;
  }

  function spawnSparkBurst(x, y, color, count = 8, speed = 170) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.random() * 4,
        color,
        life: 0.22 + Math.random() * 0.16,
        maxLife: 0.38
      });
    }
  }

  function commitSwipe(state) {
    if (!state || !state.points || state.points.length < 2) return;
    const pts = state.points.map((p) => ({ x: p.x, y: p.y }));
    const dmg = state.damage ?? (10 + (state.power || 0) * 32);
    const col = getSwipeColor(state);
    const dmgNorm = Math.max(0, Math.min(1, (dmg - 8) / 40));
    fadingStrokes.push({
      points: pts,
      button: state.button,
      power: state.power || 0,
      damage: dmg,
      color: col,
      crossPoint: state.crossPoint ? { ...state.crossPoint } : null,
      life: 0.24,
      maxLife: 0.24
    });

    // Scatter retro square slash sparks scaled by actual damage
    const step = Math.max(1, Math.floor(pts.length / 8));
    const perSampleCount = Math.round(lerp(2, 5, dmgNorm));
    const sparkSpeed = lerp(120, 290, dmgNorm);
    for (let i = 0; i < pts.length; i += step) {
      spawnSparkBurst(pts[i].x, pts[i].y, i % (step * 2) === 0 ? '#ffffff' : col, perSampleCount, sparkSpeed);
    }
    if (state.crossPoint) {
      const crossCount = dmg >= 26 ? 20 : 12;
      spawnSparkBurst(state.crossPoint.x, state.crossPoint.y, col, crossCount, sparkSpeed + 40);
      spawnSparkBurst(state.crossPoint.x, state.crossPoint.y, '#ffffff', dmg >= 26 ? 10 : 6, sparkSpeed - 20);
    }
  }

  function spawnClickRing(x, y, _button, damage = 6) {
    clickRings.push({
      x,
      y,
      color: getDamageSwipeColor(damage).css,
      life: 0.16,
      maxLife: 0.16
    });
  }

  function clear() {
    activeSwipe = null;
    fadingStrokes.length = 0;
    sparks.length = 0;
    clickRings.length = 0;
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function drawTaperedRibbon(points, baseWidth, color, alpha, whiteCoreAlpha = 0.9) {
    if (points.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const n = points.length - 1;
    // Outer neon glow
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n;
      const w = Math.max(2, lerp(2, baseWidth, t));
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha * (0.28 + 0.72 * t);
      ctx.lineWidth = w * 1.45;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(points[i].x, points[i].y);
      ctx.lineTo(points[i + 1].x, points[i + 1].y);
      ctx.stroke();
    }

    // Crisp inner white core
    ctx.shadowBlur = 0;
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n;
      const w = Math.max(1, lerp(1, baseWidth * 0.45, t));
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = whiteCoreAlpha * alpha * (0.25 + 0.75 * t);
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(points[i].x, points[i].y);
      ctx.lineTo(points[i + 1].x, points[i + 1].y);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawArrowHead(points, color, size) {
    if (points.length < 2) return;
    const tip = points[points.length - 1];
    // Walk back a little to get a stable tangent
    let prev = points[points.length - 2];
    for (let i = points.length - 2; i >= 0; i--) {
      if (Math.hypot(tip.x - points[i].x, tip.y - points[i].y) >= 8) {
        prev = points[i];
        break;
      }
    }
    const ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(ang);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(size * 0.9, 0);
    ctx.lineTo(-size * 0.7, -size * 0.65);
    ctx.lineTo(-size * 0.35, 0);
    ctx.lineTo(-size * 0.7, size * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawTargetLock(rect, crossPoint, color) {
    const pulse = Math.sin(elapsed * 18) * 4;
    const pad = 6 + pulse;
    const minX = rect.minX - pad;
    const maxX = rect.maxX + pad;
    const minY = rect.minY - pad;
    const maxY = rect.maxY + pad;
    const corner = 16;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;

    // 4 retro targeting corner brackets
    ctx.beginPath();
    ctx.moveTo(minX, minY + corner); ctx.lineTo(minX, minY); ctx.lineTo(minX + corner, minY);
    ctx.moveTo(maxX - corner, minY); ctx.lineTo(maxX, minY); ctx.lineTo(maxX, minY + corner);
    ctx.moveTo(minX, maxY - corner); ctx.lineTo(minX, maxY); ctx.lineTo(minX + corner, maxY);
    ctx.moveTo(maxX - corner, maxY); ctx.lineTo(maxX, maxY); ctx.lineTo(maxX, maxY - corner);
    ctx.stroke();

    // Diamond reticle at center
    const cx = (rect.minX + rect.maxX) * 0.5;
    const cy = (rect.minY + rect.maxY) * 0.5;
    const d = 10 + pulse * 0.4;
    ctx.strokeStyle = '#ffbe0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - d);
    ctx.lineTo(cx + d, cy);
    ctx.lineTo(cx, cy + d);
    ctx.lineTo(cx - d, cy);
    ctx.closePath();
    ctx.stroke();

    // Bright slash-X at cross point
    if (crossPoint) {
      const xr = 11;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(crossPoint.x - xr, crossPoint.y - xr);
      ctx.lineTo(crossPoint.x + xr, crossPoint.y + xr);
      ctx.moveTo(crossPoint.x + xr, crossPoint.y - xr);
      ctx.lineTo(crossPoint.x - xr, crossPoint.y + xr);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMoveTag(tip, state, color) {
    if (!state.moveName || state.power === undefined) return;
    const boxW = 214;
    const x = Math.max(12, Math.min(canvas.width - (boxW + 12), tip.x + 18));
    const y = Math.max(54, Math.min(canvas.height - 24, tip.y - 22));
    const dmg = Math.round(state.damage ?? (10 + (state.power || 0) * 32));
    const tierText = `${dmg} DMG`;

    ctx.save();
    // Dark arcade backing plate
    ctx.fillStyle = 'rgba(10, 6, 24, 0.88)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.fillRect(x - 6, y - 24, boxW, 40);
    ctx.strokeRect(x - 6, y - 24, boxW, 40);

    // Move Name
    ctx.font = 'bold 9px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(state.moveName, x + 2, y - 10);

    // Segmented charge bar
    const segs = 10;
    const filled = Math.max(1, Math.round(state.power * segs));
    for (let i = 0; i < segs; i++) {
      ctx.fillStyle = i < filled ? color : 'rgba(255,255,255,0.18)';
      ctx.fillRect(x + 2 + i * 10, y - 2, 8, 7);
    }

    ctx.font = 'bold 8px "Press Start 2P", monospace';
    ctx.fillStyle = color;
    ctx.fillText(tierText, x + 108, y + 6);
    ctx.restore();
  }

  function render(dt = 0.016) {
    if (!ctx || !canvas) return;
    elapsed += dt;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Expanding click tap rings
    for (let i = clickRings.length - 1; i >= 0; i--) {
      const r = clickRings[i];
      r.life -= dt;
      if (r.life <= 0) {
        clickRings.splice(i, 1);
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = 1 - prog;
      ctx.lineWidth = 3 * (1 - prog * 0.5);
      ctx.beginPath();
      ctx.arc(r.x, r.y, 8 + prog * 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Fading committed slash strokes
    for (let i = fadingStrokes.length - 1; i >= 0; i--) {
      const st = fadingStrokes[i];
      st.life -= dt;
      if (st.life <= 0) {
        fadingStrokes.splice(i, 1);
        continue;
      }
      const age = st.maxLife - st.life;
      const ratio = st.life / st.maxLife;
      const flash = age < 0.06;
      const w = (6 + st.power * 10) * (1 + (1 - ratio) * 0.45);
      drawTaperedRibbon(st.points, w, flash ? '#ffffff' : st.color, ratio, flash ? 1.0 : ratio);

      if (st.crossPoint) {
        const xr = 16 + (1 - ratio) * 14;
        ctx.save();
        ctx.strokeStyle = flash ? '#ffffff' : '#ffbe0b';
        ctx.globalAlpha = ratio;
        ctx.lineWidth = 4 * ratio + 1;
        ctx.beginPath();
        ctx.moveTo(st.crossPoint.x - xr, st.crossPoint.y - xr);
        ctx.lineTo(st.crossPoint.x + xr, st.crossPoint.y + xr);
        ctx.moveTo(st.crossPoint.x + xr, st.crossPoint.y - xr);
        ctx.lineTo(st.crossPoint.x - xr, st.crossPoint.y + xr);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Active swipe drag trail & reticle
    if (activeSwipe && activeSwipe.points && activeSwipe.points.length >= 2) {
      const col = getSwipeColor(activeSwipe);
      const width = 6 + (activeSwipe.power || 0) * 10;
      if (activeSwipe.crossedEnemyBox) {
        drawTargetLock(activeSwipe.crossedEnemyBox, activeSwipe.crossPoint, col);
      }
      drawTaperedRibbon(activeSwipe.points, width, col, 0.96, 0.95);
      drawArrowHead(activeSwipe.points, col, 10 + (activeSwipe.power || 0) * 6);
      if (activeSwipe.isSwipe) {
        const tip = activeSwipe.points[activeSwipe.points.length - 1];
        drawMoveTag(tip, activeSwipe, col);
      }
    }

    // 4. Retro square slash sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= Math.max(0, 1 - 4.5 * dt);
      sp.vy *= Math.max(0, 1 - 4.5 * dt);
      const ratio = sp.life / sp.maxLife;
      ctx.save();
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = ratio;
      const sz = sp.size * ratio;
      ctx.fillRect(sp.x - sz * 0.5, sp.y - sz * 0.5, sz, sz);
      ctx.restore();
    }
  }

  return {
    resize,
    setActiveSwipe,
    commitSwipe,
    spawnClickRing,
    clear,
    render
  };
}
