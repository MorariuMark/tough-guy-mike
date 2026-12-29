// =========================================================================
// Character Rigs: Sculpted Retro Tracksuit Fighter (Mike) & Stick Enemies
// Upgraded for Three.js r170 (SRGBColorSpace) + Exposed Foot Joints
// =========================================================================
import * as THREE from 'three';

export function makePixelTexture(w, h, drawFn) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function createLoftedGeometry(rings, radialSegs = 20, capBottom = true, capTop = true, shapeFn = null) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const stride = radialSegs + 1;

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    const v = r / Math.max(1, rings.length - 1);
    const ox = ring.ox || 0;
    const oz = ring.oz || 0;
    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const theta = (u - 0.5) * Math.PI * 2;
      let rx = ring.rx;
      let rz = ring.rz;
      let y = ring.y;
      if (shapeFn) {
        const mod = shapeFn(theta, r, u, v);
        if (mod) {
          if (mod.sx) rx *= mod.sx;
          if (mod.sz) rz *= mod.sz;
          if (mod.dy) y += mod.dy;
        }
      }
      const x = ox + Math.sin(theta) * rx;
      const z = oz + Math.cos(theta) * rz;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < rings.length - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  if (capBottom) {
    const r0 = rings[0];
    const centerIdx = positions.length / 3;
    positions.push(r0.ox || 0, r0.y, r0.oz || 0);
    uvs.push(0.5, 0);
    for (let s = 0; s < radialSegs; s++) {
      indices.push(centerIdx, s + 1, s);
    }
  }

  if (capTop) {
    const rLast = rings[rings.length - 1];
    const base = (rings.length - 1) * stride;
    const centerIdx = positions.length / 3;
    positions.push(rLast.ox || 0, rLast.y, rLast.oz || 0);
    uvs.push(0.5, 1);
    for (let s = 0; s < radialSegs; s++) {
      indices.push(centerIdx, base + s, base + s + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createStickRig(palette, scale = 1.0) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const bodyMat = new THREE.MeshLambertMaterial({ color: palette.body });
  const jointMat = new THREE.MeshLambertMaterial({ color: palette.accent });
  const bandMat = new THREE.MeshBasicMaterial({ color: palette.headband });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const allMats = [bodyMat, jointMat];

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.56, 14),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;

  const hips = new THREE.Group();
  hips.position.y = 0.94;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), jointMat);
  pelvis.castShadow = true;
  hips.add(pelvis);

  const spine = new THREE.Group();
  hips.add(spine);

  const lowerTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.34, 8), bodyMat);
  lowerTorso.position.y = 0.17;
  lowerTorso.castShadow = true;
  spine.add(lowerTorso);

  const chest = new THREE.Group();
  chest.position.y = 0.34;
  spine.add(chest);

  const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.36, 8), bodyMat);
  upperTorso.position.y = 0.18;
  upperTorso.castShadow = true;
  chest.add(upperTorso);

  const shoulderBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), bodyMat);
  shoulderBar.rotation.z = Math.PI / 2;
  shoulderBar.position.y = 0.32;
  chest.add(shoulderBar);

  const head = new THREE.Group();
  head.position.y = 0.42;
  chest.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), bodyMat);
  skull.position.y = 0.16;
  skull.castShadow = true;
  head.add(skull);

  const headband = new THREE.Mesh(new THREE.CylinderGeometry(0.176, 0.176, 0.055, 10), bandMat);
  headband.position.y = 0.21;
  head.add(headband);

  const visorL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.028, 0.04), eyeMat);
  visorL.position.set(-0.055, 0.16, 0.155);
  const visorR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.028, 0.04), eyeMat);
  visorR.position.set(0.055, 0.16, 0.155);
  head.add(visorL, visorR);

  const bandTail = new THREE.Group();
  bandTail.position.set(0, 0.21, -0.17);
  head.add(bandTail);
  const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.34), bandMat);
  tailMesh.position.z = -0.17;
  bandTail.add(tailMesh);

  function buildStickArm(sideSign) {
    const arm = new THREE.Group();
    arm.position.set(sideSign * 0.25, 0.32, 0);
    chest.add(arm);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), jointMat);
    arm.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.34, 8), bodyMat);
    upper.position.y = -0.17;
    upper.castShadow = true;
    arm.add(upper);

    const forearm = new THREE.Group();
    forearm.position.y = -0.34;
    arm.add(forearm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), jointMat);
    forearm.add(elbow);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.34, 8), bodyMat);
    lower.position.y = -0.17;
    lower.castShadow = true;
    forearm.add(lower);

    const hand = new THREE.Group();
    hand.position.y = -0.34;
    forearm.add(hand);

    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), jointMat);
    fist.castShadow = true;
    hand.add(fist);

    return { arm, forearm, hand };
  }

  function buildStickLeg(sideSign) {
    const thigh = new THREE.Group();
    thigh.position.set(sideSign * 0.13, -0.02, 0);
    hips.add(thigh);

    const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), jointMat);
    thigh.add(hipJoint);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.44, 8), bodyMat);
    upper.position.y = -0.22;
    upper.castShadow = true;
    thigh.add(upper);

    const shin = new THREE.Group();
    shin.position.y = -0.44;
    thigh.add(shin);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), jointMat);
    shin.add(knee);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.44, 8), bodyMat);
    lower.position.y = -0.22;
    lower.castShadow = true;
    shin.add(lower);

    const foot = new THREE.Group();
    foot.position.set(0, -0.46, 0.06);
    shin.add(foot);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.24), jointMat);
    shoe.castShadow = true;
    foot.add(shoe);

    return { thigh, shin, foot };
  }

  const leftArm = buildStickArm(-1);
  const rightArm = buildStickArm(1);
  const leftLeg = buildStickLeg(-1);
  const rightLeg = buildStickLeg(1);

  return {
    root,
    shadowDisc,
    bodyMat,
    setFlash(mode) {
      for (let i = 0; i < allMats.length; i++) {
        const m = allMats[i];
        if (mode === 'hit') m.emissive.setHex(0xffffff);
        else if (mode === 'invuln') m.emissive.setHex(0x0088aa);
        else if (mode === 'guardbreak') m.emissive.setHex(0xff5500);
        else if (mode === 'rage') m.emissive.setHex(0xb81d0a);
        else m.emissive.setHex(0x000000);
      }
    },
    joints: {
      hips, spine, chest, head, bandTail,
      armL: leftArm.arm, forearmL: leftArm.forearm,
      armR: rightArm.arm, forearmR: rightArm.forearm,
      thighL: leftLeg.thigh, shinL: leftLeg.shin, footL: leftLeg.foot,
      thighR: rightLeg.thigh, shinR: rightLeg.shin, footR: rightLeg.foot
    },
    effectors: {
      handL: leftArm.hand,
      handR: rightArm.hand,
      forearmL: leftArm.forearm,
      forearmR: rightArm.forearm,
      armL: leftArm.arm,
      armR: rightArm.arm,
      footL: leftLeg.foot,
      footR: rightLeg.foot,
      shinL: leftLeg.shin,
      shinR: rightLeg.shin,
      thighL: leftLeg.thigh,
      thighR: rightLeg.thigh
    }
  };
}

export function createTracksuitFighterRig(scale = 1.0) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const allMats = [];
  const regMat = (opts) => {
    const m = new THREE.MeshLambertMaterial(opts);
    allMats.push(m);
    return m;
  };

  const RED_BASE = '#c61e1e';
  const RED_DARK = '#961313';
  const RED_DEEP = '#750e0e';
  const RED_HI   = '#df3030';

  const headTex = makePixelTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#d59970';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#c5875e';
    ctx.fillRect(0, 0, w, 30);
    ctx.fillRect(26, 68, 76, 48);
    ctx.fillStyle = '#b47750';
    ctx.fillRect(32, 108, 64, 20);
    ctx.fillStyle = '#e5b18b';
    ctx.fillRect(48, 44, 32, 20);
    ctx.fillRect(58, 56, 12, 18);

    ctx.fillStyle = '#191b20';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillRect(0, 28, 34, 34);
    ctx.fillRect(94, 28, 34, 34);

    for (let y = 34; y < 78; y++) {
      for (let x = 0; x < w; x++) {
        const isSideBack = x < 34 || x > 93;
        const isTemple = (x >= 32 && x <= 41) || (x >= 86 && x <= 95);
        if (isSideBack && y < 74) {
          const t = (y - 34) / 40;
          const d = (x * 5 + y * 7) % 4;
          if (t < 0.28) ctx.fillStyle = d === 0 ? '#272930' : '#1b1d23';
          else if (t < 0.52) ctx.fillStyle = d < 2 ? '#3d3738' : '#584a45';
          else if (t < 0.78) ctx.fillStyle = d < 2 ? '#785e4e' : '#9c785f';
          else ctx.fillStyle = d === 0 ? '#a87d60' : '#c68d66';
          ctx.fillRect(x, y, 1, 1);
        } else if (isTemple && y < 60) {
          const t = (y - 34) / 26;
          ctx.fillStyle = t < 0.5 ? (((x + y) % 2 === 0) ? '#2f2c30' : '#5e4d45') : (((x + y) % 2 === 0) ? '#8f6c56' : '#bd8762');
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    ctx.fillStyle = '#191b20';
    ctx.fillRect(34, 29, 60, 8);
    ctx.fillRect(40, 37, 10, 6);
    ctx.fillRect(55, 37, 13, 8);
    ctx.fillRect(74, 37, 11, 6);

    ctx.fillStyle = '#151519';
    for (let i = 0; i < 16; i++) {
      const dy = Math.floor(i * 0.22);
      ctx.fillRect(42 + i, 51 + dy, 2, 4);
      ctx.fillRect(84 - i, 51 + dy, 2, 4);
    }
    ctx.fillStyle = '#996040';
    ctx.fillRect(62, 54, 4, 5);

    ctx.fillStyle = '#8b5438';
    ctx.fillRect(44, 57, 15, 2);
    ctx.fillRect(69, 57, 15, 2);
    ctx.fillStyle = '#181414';
    ctx.fillRect(45, 59, 13, 2);
    ctx.fillRect(70, 59, 13, 2);
    ctx.fillStyle = '#f5f3ee';
    ctx.fillRect(46, 61, 11, 4);
    ctx.fillRect(71, 61, 11, 4);
    ctx.fillStyle = '#1c1512';
    ctx.fillRect(50, 60, 5, 5);
    ctx.fillRect(73, 60, 5, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(51, 61, 1, 1);
    ctx.fillRect(74, 61, 1, 1);
    ctx.fillStyle = '#a86e4c';
    ctx.fillRect(46, 66, 11, 1);
    ctx.fillRect(71, 66, 11, 1);

    ctx.fillStyle = '#edb993';
    ctx.fillRect(62, 59, 4, 15);
    ctx.fillStyle = '#9c6443';
    ctx.fillRect(59, 74, 10, 3);
    ctx.fillStyle = '#7c4b30';
    ctx.fillRect(60, 76, 2, 2);
    ctx.fillRect(66, 76, 2, 2);

    for (let y = 76; y < 120; y++) {
      for (let x = 35; x < 93; x++) {
        const isSideburn = (x < 46 || x > 81) && y < 104;
        const isJawChin = y >= 86;
        const isStache = y >= 79 && y <= 84 && x >= 52 && x <= 75;
        if (!isSideburn && !isJawChin && !isStache) continue;
        if (y > 113 && (x < 44 || x > 83)) continue;
        const hash = (x * 11 + y * 17 + (x ^ y)) % 5;
        if (hash === 0) ctx.fillStyle = '#473a34';
        else if (hash === 1) ctx.fillStyle = '#5f4b3f';
        else if (hash === 2) ctx.fillStyle = '#7e604d';
        else if (hash === 3) ctx.fillStyle = '#9b745a';
        else ctx.fillStyle = '#b48363';
        ctx.fillRect(x, y, 1, 1);
      }
    }

    ctx.fillStyle = '#633a2a';
    ctx.fillRect(55, 86, 18, 3);
    ctx.fillStyle = '#4a291d';
    ctx.fillRect(54, 87, 3, 2);
    ctx.fillRect(71, 87, 3, 2);
    ctx.fillStyle = '#c48966';
    ctx.fillRect(58, 90, 12, 2);
  });

  const chestTex = makePixelTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = RED_BASE;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = RED_DARK;
    ctx.fillRect(0, 0, 22, h);
    ctx.fillRect(106, 0, 22, h);
    ctx.fillStyle = RED_HI;
    ctx.fillRect(42, 32, 16, 56);
    ctx.fillRect(70, 32, 16, 56);

    ctx.fillStyle = RED_DARK;
    for (let i = 0; i < 24; i++) {
      ctx.fillRect(28 + i, 54 + Math.floor(i * 0.45), 3, 2);
      ctx.fillRect(98 - i, 54 + Math.floor(i * 0.45), 3, 2);
      ctx.fillRect(36 + Math.floor(i * 0.6), 88 + Math.floor(i * 0.35), 2, 2);
      ctx.fillRect(90 - Math.floor(i * 0.6), 88 + Math.floor(i * 0.35), 2, 2);
    }
    ctx.fillStyle = '#e84141';
    for (let i = 0; i < 16; i++) {
      ctx.fillRect(46 + Math.floor(i * 0.4), 46 + i, 2, 2);
      ctx.fillRect(80 - Math.floor(i * 0.4), 46 + i, 2, 2);
    }

    ctx.fillStyle = '#f4f6fa';
    ctx.fillRect(22, 0, 18, 22);
    ctx.fillRect(88, 0, 18, 22);
    ctx.fillStyle = '#cfd5df';
    ctx.fillRect(22, 0, 2, 22);
    ctx.fillRect(38, 0, 2, 22);
    ctx.fillRect(88, 0, 2, 22);
    ctx.fillRect(104, 0, 2, 22);

    ctx.fillStyle = '#d59970';
    ctx.fillRect(56, 0, 16, 20);
    ctx.fillStyle = '#c2845c';
    ctx.fillRect(56, 0, 3, 20);
    ctx.fillRect(69, 0, 3, 20);
    ctx.fillStyle = '#f2f4f8';
    ctx.fillRect(55, 16, 18, 20);
    ctx.fillStyle = '#c8ced8';
    ctx.fillRect(55, 16, 18, 3);
    ctx.fillStyle = RED_DEEP;
    ctx.fillRect(53, 0, 3, 36);
    ctx.fillRect(72, 0, 3, 36);

    ctx.fillStyle = '#737a87';
    ctx.fillRect(61, 34, 6, h - 34);
    ctx.fillStyle = '#9aa2b0';
    ctx.fillRect(62, 34, 4, h - 34);
    for (let y = 36; y < h; y += 4) {
      ctx.fillStyle = '#eef2f8';
      ctx.fillRect(62, y, 2, 2);
      ctx.fillRect(64, y + 2, 2, 2);
    }
    ctx.fillStyle = '#dce2ec';
    ctx.fillRect(61, 44, 6, 8);
    ctx.fillStyle = '#eef2f8';
    ctx.fillRect(62, 52, 4, 10);
    ctx.fillStyle = '#585f6b';
    ctx.fillRect(63, 55, 2, 4);
  });

  const waistTex = makePixelTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = RED_BASE;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = RED_DARK;
    ctx.fillRect(0, 0, 22, h);
    ctx.fillRect(106, 0, 22, h);

    ctx.fillStyle = RED_HI;
    ctx.fillRect(42, 8, 14, 72);
    ctx.fillRect(72, 8, 14, 72);

    for (let i = 0; i < 28; i++) {
      const pxL = 34 + Math.floor(i * 0.45);
      const pxR = 92 - Math.floor(i * 0.45);
      const py = 26 + i;
      ctx.fillStyle = RED_DEEP;
      ctx.fillRect(pxL, py, 4, 3);
      ctx.fillRect(pxR, py, 4, 3);
      ctx.fillStyle = RED_HI;
      ctx.fillRect(pxL - 2, py, 2, 3);
      ctx.fillRect(pxR + 4, py, 2, 3);
    }

    ctx.fillStyle = '#737a87';
    ctx.fillRect(61, 0, 6, h - 26);
    ctx.fillStyle = '#9aa2b0';
    ctx.fillRect(62, 0, 4, h - 26);
    for (let y = 2; y < h - 26; y += 4) {
      ctx.fillStyle = '#eef2f8';
      ctx.fillRect(62, y, 2, 2);
      ctx.fillRect(64, y + 2, 2, 2);
    }

    ctx.fillStyle = RED_DEEP;
    ctx.fillRect(0, h - 26, w, 3);
    ctx.fillStyle = '#8b1111';
    ctx.fillRect(0, h - 23, w, 23);
    for (let x = 0; x < w; x += 4) {
      ctx.fillStyle = '#b41919';
      ctx.fillRect(x, h - 22, 2, 21);
    }
    ctx.fillStyle = '#dce2ec';
    ctx.fillRect(61, h - 24, 6, 18);
  });

  function makeLimbStripeTex(sideSign, isForearm, isShin) {
    return makePixelTexture(96, 96, (ctx, w, h) => {
      ctx.fillStyle = RED_BASE;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = RED_DARK;
      ctx.fillRect(0, 0, 14, h);
      ctx.fillRect(w - 14, 0, 14, h);
      ctx.fillStyle = RED_HI;
      ctx.fillRect(36, 6, 22, h - 12);

      ctx.fillStyle = RED_DARK;
      for (let i = 0; i < 34; i++) {
        ctx.fillRect(18 + i, 26 + Math.floor(Math.sin(i * 0.14) * 3), 2, 2);
        ctx.fillRect(42 + i, 56 + Math.floor(Math.cos(i * 0.14) * 3), 2, 2);
      }
      ctx.fillStyle = '#e63a3a';
      for (let i = 0; i < 28; i++) {
        ctx.fillRect(22 + i, 29 + Math.floor(Math.sin(i * 0.14) * 3), 2, 1);
        ctx.fillRect(46 + i, 59 + Math.floor(Math.cos(i * 0.14) * 3), 2, 1);
      }

      const stripeX = sideSign > 0 ? 64 : 16;
      const stripeW = 16;
      const stripeEndY = isForearm ? h - 22 : (isShin ? h - 12 : h);
      ctx.fillStyle = '#f4f6fa';
      ctx.fillRect(stripeX, 0, stripeW, stripeEndY);
      ctx.fillStyle = '#cfd5df';
      ctx.fillRect(stripeX, 0, 2, stripeEndY);
      ctx.fillRect(stripeX + stripeW - 2, 0, 2, stripeEndY);
      ctx.fillStyle = RED_DEEP;
      ctx.fillRect(stripeX - 2, 0, 2, stripeEndY);
      ctx.fillRect(stripeX + stripeW, 0, 2, stripeEndY);

      if (isForearm) {
        ctx.fillStyle = RED_DEEP;
        ctx.fillRect(0, h - 22, w, 2);
        ctx.fillStyle = '#8b1111';
        ctx.fillRect(0, h - 20, w, 20);
        for (let x = 0; x < w; x += 4) {
          ctx.fillStyle = '#b41919';
          ctx.fillRect(x, h - 19, 2, 18);
        }
      }

      if (isShin) {
        ctx.fillStyle = RED_HI;
        ctx.fillRect(0, h - 16, w, 3);
        ctx.fillStyle = RED_DARK;
        ctx.fillRect(0, h - 13, w, 13);
        ctx.fillStyle = RED_DEEP;
        ctx.fillRect(0, h - 5, w, 5);
      }
    });
  }

  const pelvisTex = makePixelTexture(96, 96, (ctx, w, h) => {
    ctx.fillStyle = RED_BASE;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = RED_DARK;
    ctx.fillRect(0, 0, w, 12);
    ctx.fillStyle = RED_DEEP;
    ctx.fillRect(46, 56, 4, 40);
    [16, 64].forEach((sx) => {
      ctx.fillStyle = '#f4f6fa';
      ctx.fillRect(sx, 8, 16, h - 8);
      ctx.fillStyle = '#cfd5df';
      ctx.fillRect(sx, 8, 2, h - 8);
      ctx.fillRect(sx + 14, 8, 2, h - 8);
    });
  });

  const wrapTex = makePixelTexture(96, 96, (ctx, w, h) => {
    ctx.fillStyle = '#eae4d3';
    ctx.fillRect(0, 0, w, h);
    for (let i = -96; i < 192; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 48, 96);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#c2b9a2';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 4, 0);
      ctx.lineTo(i + 52, 96);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#f8f5eb';
      ctx.stroke();
    }
    ctx.fillStyle = '#d4cbb5';
    ctx.fillRect(0, 14, w, 4);
    ctx.fillRect(0, 46, w, 4);
    ctx.fillRect(0, 74, w, 4);
  });

  const shoeTex = makePixelTexture(96, 96, (ctx, w, h) => {
    ctx.fillStyle = '#f3f5f8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a7aebc';
    ctx.fillRect(0, h - 18, w, 18);
    ctx.fillStyle = '#d7dce6';
    ctx.fillRect(0, h - 22, w, 4);
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = '#8b93a3';
      ctx.fillRect(x, h - 7, 4, 7);
    }
    [8, 62].forEach((px) => {
      ctx.fillStyle = '#c8ceda';
      ctx.fillRect(px, 34, 26, 30);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 3, 37, 20, 24);
      ctx.fillStyle = '#d5dbe6';
      ctx.fillRect(px + 6, 44, 14, 5);
    });
    ctx.fillStyle = '#b4bcc9';
    for (let tx = 40; tx <= 56; tx += 4) {
      ctx.fillRect(tx, 62, 2, 2);
      ctx.fillRect(tx, 68, 2, 2);
    }
    ctx.fillStyle = '#b0b8c6';
    ctx.fillRect(38, 10, 20, 48);
    ctx.fillStyle = '#dfe4ee';
    ctx.fillRect(41, 12, 14, 44);
    for (let y = 14; y < 54; y += 7) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(37, y, 22, 4);
      ctx.fillStyle = '#9aa3b2';
      ctx.fillRect(37, y + 4, 22, 1);
      ctx.fillStyle = '#7b8394';
      ctx.fillRect(35, y + 1, 2, 2);
      ctx.fillRect(59, y + 1, 2, 2);
    }
  });

  const headMat = regMat({ map: headTex });
  const skinMat = regMat({ color: 0xd59970 });
  const knuckleMat = regMat({ color: 0xc98b62 });
  const hairMat = regMat({ color: 0x191b20 });
  const redFabricMat = regMat({ color: 0xc61e1e });
  const chestMat = regMat({ map: chestTex });
  const waistMat = regMat({ map: waistTex });
  const pelvisMat = regMat({ map: pelvisTex });
  const wrapMat = regMat({ map: wrapTex });
  const shoeMat = regMat({ map: shoeTex });
  const soleMat = regMat({ color: 0xa2a9b8 });

  const armLMat = regMat({ map: makeLimbStripeTex(-1, false, false) });
  const forearmLMat = regMat({ map: makeLimbStripeTex(-1, true, false) });
  const armRMat = regMat({ map: makeLimbStripeTex(1, false, false) });
  const forearmRMat = regMat({ map: makeLimbStripeTex(1, true, false) });
  const thighLMat = regMat({ map: makeLimbStripeTex(-1, false, false) });
  const shinLMat = regMat({ map: makeLimbStripeTex(-1, false, true) });
  const thighRMat = regMat({ map: makeLimbStripeTex(1, false, false) });
  const shinRMat = regMat({ map: makeLimbStripeTex(1, false, true) });

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.64, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.48 })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;

  const hips = new THREE.Group();
  hips.position.y = 0.96;
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(
    createLoftedGeometry([
      { y: -0.14, rx: 0.14,  rz: 0.115 },
      { y: -0.07, rx: 0.195, rz: 0.145 },
      { y: 0.01,  rx: 0.215, rz: 0.158 },
      { y: 0.09,  rx: 0.205, rz: 0.152 },
      { y: 0.15,  rx: 0.185, rz: 0.142 }
    ], 20),
    pelvisMat
  );
  pelvisMesh.castShadow = true;
  hips.add(pelvisMesh);

  const spine = new THREE.Group();
  hips.add(spine);

  const lowerTorso = new THREE.Mesh(
    createLoftedGeometry([
      { y: -0.02, rx: 0.192, rz: 0.148 },
      { y: 0.04,  rx: 0.208, rz: 0.160 },
      { y: 0.13,  rx: 0.202, rz: 0.158 },
      { y: 0.24,  rx: 0.220, rz: 0.168 },
      { y: 0.34,  rx: 0.236, rz: 0.178 },
      { y: 0.41,  rx: 0.215, rz: 0.164 }
    ], 22),
    waistMat
  );
  lowerTorso.castShadow = true;
  spine.add(lowerTorso);

  const chest = new THREE.Group();
  chest.position.y = 0.34;
  spine.add(chest);

  const upperTorso = new THREE.Mesh(
    createLoftedGeometry([
      { y: -0.08, rx: 0.205, rz: 0.158 },
      { y: 0.01,  rx: 0.236, rz: 0.178 },
      { y: 0.12,  rx: 0.268, rz: 0.192, oz: 0.012 },
      { y: 0.24,  rx: 0.295, rz: 0.190, oz: 0.010 },
      { y: 0.33,  rx: 0.275, rz: 0.162, oz: 0.002 },
      { y: 0.39,  rx: 0.195, rz: 0.135 },
      { y: 0.43,  rx: 0.125, rz: 0.115 }
    ], 24, true, true, (theta, r) => {
      const front = Math.max(0, Math.cos(theta));
      if (r === 2 || r === 3) return { sz: 1 + front * 0.06 };
      return null;
    }),
    chestMat
  );
  upperTorso.castShadow = true;
  chest.add(upperTorso);

  const collarOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.128, 0.145, 0.12, 20, 1, true, 0.52, Math.PI * 2 - 1.04),
    regMat({ color: 0xc61e1e, side: THREE.DoubleSide })
  );
  collarOuter.position.set(0, 0.425, -0.008);
  chest.add(collarOuter);

  const collarInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.122, 0.136, 0.115, 20, 1, true, 0.52, Math.PI * 2 - 1.04),
    regMat({ color: 0x7c1010, side: THREE.BackSide })
  );
  collarInner.position.set(0, 0.425, -0.008);
  chest.add(collarInner);

  const neck = new THREE.Mesh(
    createLoftedGeometry([
      { y: 0.34, rx: 0.102, rz: 0.10 },
      { y: 0.42, rx: 0.092, rz: 0.092 },
      { y: 0.50, rx: 0.088, rz: 0.090 }
    ], 16),
    skinMat
  );
  chest.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.42;
  chest.add(head);

  const skullMesh = new THREE.Mesh(
    createLoftedGeometry([
      { y: 0.025, rx: 0.062, rz: 0.082, oz: 0.032 },
      { y: 0.075, rx: 0.115, rz: 0.132, oz: 0.026 },
      { y: 0.135, rx: 0.142, rz: 0.152, oz: 0.020 },
      { y: 0.195, rx: 0.156, rz: 0.165, oz: 0.015 },
      { y: 0.255, rx: 0.160, rz: 0.172, oz: 0.012 },
      { y: 0.315, rx: 0.158, rz: 0.170, oz: 0.002 },
      { y: 0.365, rx: 0.142, rz: 0.154, oz: -0.008 },
      { y: 0.405, rx: 0.095, rz: 0.105, oz: -0.010 }
    ], 24, true, true, (theta, r) => {
      const front = Math.max(0, Math.cos(theta));
      if (r === 4) return { sz: 1 + front * 0.045 };
      if (r === 1 || r === 2) return { sx: 1 + Math.abs(Math.sin(theta)) * 0.04 };
      return null;
    }),
    headMat
  );
  skullMesh.castShadow = true;
  head.add(skullMesh);

  const noseBridge = new THREE.Mesh(
    createLoftedGeometry([
      { y: -0.035, rx: 0.024, rz: 0.028 },
      { y: -0.010, rx: 0.022, rz: 0.032, oz: 0.006 },
      { y: 0.038,  rx: 0.014, rz: 0.016, oz: -0.008 }
    ], 8),
    skinMat
  );
  noseBridge.position.set(0, 0.20, 0.174);
  head.add(noseBridge);

  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.042, rx: 0.014, rz: 0.020 },
        { y: 0.0,    rx: 0.020, rz: 0.032 },
        { y: 0.042,  rx: 0.016, rz: 0.024 }
      ], 8),
      skinMat
    );
    ear.position.set(s * 0.158, 0.20, -0.006);
    ear.rotation.y = s * 0.25;
    head.add(ear);
  });

  const bandTail = new THREE.Group();
  bandTail.position.set(0, 0.32, 0);
  head.add(bandTail);

  const hairCap = new THREE.Mesh(
    createLoftedGeometry([
      { y: -0.015, rx: 0.165, rz: 0.176, oz: -0.004 },
      { y: 0.035,  rx: 0.168, rz: 0.178, oz: -0.008 },
      { y: 0.080,  rx: 0.145, rz: 0.155, oz: -0.010 },
      { y: 0.112,  rx: 0.090, rz: 0.100, oz: -0.010 }
    ], 20),
    hairMat
  );
  bandTail.add(hairCap);

  const spikeSpecs = [
    [0.0,   0.075, 0.155, 0.85,  0.0,   0.0,   0.052, 0.115],
    [-0.06, 0.072, 0.145, 0.78,  0.15,  0.28,  0.046, 0.105],
    [0.06,  0.072, 0.145, 0.78, -0.15, -0.28,  0.046, 0.105],
    [-0.11, 0.055, 0.110, 0.55,  0.2,   0.52,  0.044, 0.095],
    [0.11,  0.055, 0.110, 0.55, -0.2,  -0.52,  0.044, 0.095],
    [-0.135, 0.055, 0.02, 0.12,  0.0,   0.78,  0.048, 0.105],
    [0.135,  0.055, 0.02, 0.12,  0.0,  -0.78,  0.048, 0.105],
    [-0.125, 0.060,-0.07,-0.28,  0.0,   0.65,  0.048, 0.105],
    [0.125,  0.060,-0.07,-0.28,  0.0,  -0.65,  0.048, 0.105],
    [0.0,   0.115, 0.055, 0.35,  0.0,   0.0,   0.062, 0.125],
    [-0.06, 0.112, 0.01,  0.15,  0.0,   0.25,  0.056, 0.115],
    [0.06,  0.112, 0.01,  0.15,  0.0,  -0.25,  0.056, 0.115],
    [0.0,   0.108,-0.06, -0.32,  0.0,   0.0,   0.060, 0.120],
    [-0.06, 0.072,-0.14, -0.72,  0.0,   0.22,  0.052, 0.110],
    [0.06,  0.072,-0.14, -0.72,  0.0,  -0.22,  0.052, 0.110]
  ];
  spikeSpecs.forEach(([sx, sy, sz, rx, ry, rz, rad, len]) => {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 5), hairMat);
    sp.position.set(sx, sy, sz);
    sp.rotation.set(rx, ry, rz);
    bandTail.add(sp);
  });

  function buildArm(sideSign) {
    const arm = new THREE.Group();
    arm.position.set(sideSign * 0.275, 0.305, 0);
    chest.add(arm);

    const uMat = sideSign < 0 ? armLMat : armRMat;
    const fMat = sideSign < 0 ? forearmLMat : forearmRMat;

    const upper = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.41, rx: 0.068, rz: 0.068 },
        { y: -0.35, rx: 0.092, rz: 0.092 },
        { y: -0.24, rx: 0.104, rz: 0.102 },
        { y: -0.12, rx: 0.114, rz: 0.110 },
        { y: -0.02, rx: 0.120, rz: 0.114 },
        { y: 0.055, rx: 0.108, rz: 0.102, ox: -sideSign * 0.015 },
        { y: 0.105, rx: 0.068, rz: 0.066, ox: -sideSign * 0.035 }
      ], 18),
      uMat
    );
    upper.castShadow = true;
    arm.add(upper);

    const forearm = new THREE.Group();
    forearm.position.y = -0.34;
    arm.add(forearm);

    const lower = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.285, rx: 0.070, rz: 0.070 },
        { y: -0.240, rx: 0.080, rz: 0.080 },
        { y: -0.175, rx: 0.092, rz: 0.092 },
        { y: -0.080, rx: 0.098, rz: 0.098 },
        { y: 0.015,  rx: 0.094, rz: 0.094 },
        { y: 0.075,  rx: 0.072, rz: 0.072 }
      ], 18),
      fMat
    );
    lower.castShadow = true;
    forearm.add(lower);

    const hand = new THREE.Group();
    hand.position.y = -0.34;
    forearm.add(hand);

    const wristWrap = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.045, rx: 0.072, rz: 0.082 },
        { y: 0.005,  rx: 0.070, rz: 0.080 },
        { y: 0.055,  rx: 0.064, rz: 0.068 },
        { y: 0.105,  rx: 0.062, rz: 0.062 }
      ], 16),
      wrapMat
    );
    wristWrap.castShadow = true;
    hand.add(wristWrap);

    const fingerWidth = 0.028;
    for (let fi = 0; fi < 4; fi++) {
      const fx = (fi - 1.5) * 0.031;
      const finger = new THREE.Mesh(
        new THREE.BoxGeometry(fingerWidth, 0.076, 0.095),
        fi % 2 === 0 ? skinMat : knuckleMat
      );
      finger.position.set(fx, -0.058, 0.022 + (fi === 1 || fi === 2 ? 0.006 : 0));
      finger.castShadow = true;
      hand.add(finger);
    }

    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.064, 0.072), skinMat);
    thumb.position.set(-sideSign * 0.056, -0.048, 0.052);
    thumb.rotation.z = sideSign * 0.25;
    hand.add(thumb);

    return { arm, forearm, hand };
  }

  function buildLeg(sideSign) {
    const thigh = new THREE.Group();
    thigh.position.set(sideSign * 0.135, -0.02, 0);
    hips.add(thigh);

    const tMat = sideSign < 0 ? thighLMat : thighRMat;
    const sMat = sideSign < 0 ? shinLMat : shinRMat;

    const upper = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.51, rx: 0.076, rz: 0.080 },
        { y: -0.44, rx: 0.102, rz: 0.106 },
        { y: -0.30, rx: 0.118, rz: 0.124 },
        { y: -0.14, rx: 0.130, rz: 0.138 },
        { y: -0.01, rx: 0.134, rz: 0.140 },
        { y: 0.085, rx: 0.114, rz: 0.118, ox: -sideSign * 0.015 },
        { y: 0.135, rx: 0.076, rz: 0.078, ox: -sideSign * 0.030 }
      ], 18),
      tMat
    );
    upper.castShadow = true;
    thigh.add(upper);

    const shin = new THREE.Group();
    shin.position.y = -0.44;
    thigh.add(shin);

    const lower = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.435, rx: 0.084, rz: 0.090 },
        { y: -0.395, rx: 0.104, rz: 0.110 },
        { y: -0.335, rx: 0.094, rz: 0.100 },
        { y: -0.200, rx: 0.108, rz: 0.116, oz: -0.008 },
        { y: -0.060, rx: 0.104, rz: 0.108 },
        { y: 0.020,  rx: 0.102, rz: 0.106 },
        { y: 0.085,  rx: 0.078, rz: 0.082 }
      ], 18),
      sMat
    );
    lower.castShadow = true;
    shin.add(lower);

    const foot = new THREE.Group();
    foot.position.set(0, -0.46, 0.05);
    shin.add(foot);

    const shoeUpper = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.022, rx: 0.092, rz: 0.175, oz: 0.022 },
        { y: 0.015,  rx: 0.090, rz: 0.170, oz: 0.018 },
        { y: 0.048,  rx: 0.084, rz: 0.152, oz: 0.008 },
        { y: 0.078,  rx: 0.078, rz: 0.115, oz: -0.018 },
        { y: 0.102,  rx: 0.072, rz: 0.088, oz: -0.032 }
      ], 18),
      shoeMat
    );
    shoeUpper.castShadow = true;
    foot.add(shoeUpper);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.065, 0.045), shoeMat);
    tongue.position.set(0, 0.095, 0.042);
    tongue.rotation.x = -0.38;
    foot.add(tongue);

    const sole = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.048, rx: 0.095, rz: 0.180, oz: 0.022 },
        { y: -0.020, rx: 0.096, rz: 0.182, oz: 0.022 }
      ], 18),
      soleMat
    );
    foot.add(sole);

    return { thigh, shin, foot };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    root,
    shadowDisc,
    bodyMat: redFabricMat,
    setFlash(mode) {
      for (let i = 0; i < allMats.length; i++) {
        const m = allMats[i];
        if (mode === 'hit') m.emissive.setHex(0xcccccc);
        else if (mode === 'invuln') m.emissive.setHex(0x0088aa);
        else if (mode === 'secondwind') m.emissive.setHex(0xffb703);
        else if (mode === 'charge') m.emissive.setHex(0x2d6a8a);
        else if (mode === 'chargeMax') m.emissive.setHex(0x8a3855);
        else if (mode === 'poison') m.emissive.setHex(0x44cc22);
        else if (mode === 'rage') m.emissive.setHex(0xb81d0a);
        else if (mode === 'rageSoft') m.emissive.setHex(0x520c05);
        else m.emissive.setHex(0x000000);
      }
    },
    joints: {
      hips, spine, chest, head, bandTail,
      armL: leftArm.arm, forearmL: leftArm.forearm,
      armR: rightArm.arm, forearmR: rightArm.forearm,
      thighL: leftLeg.thigh, shinL: leftLeg.shin, footL: leftLeg.foot,
      thighR: rightLeg.thigh, shinR: rightLeg.shin, footR: rightLeg.foot
    },
    effectors: {
      handL: leftArm.hand,
      handR: rightArm.hand,
      forearmL: leftArm.forearm,
      forearmR: rightArm.forearm,
      armL: leftArm.arm,
      armR: rightArm.arm,
      footL: leftLeg.foot,
      footR: rightLeg.foot,
      shinL: leftLeg.shin,
      shinR: rightLeg.shin,
      thighL: leftLeg.thigh,
      thighR: rightLeg.thigh
    }
  };
}
