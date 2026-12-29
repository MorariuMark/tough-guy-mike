// =========================================================================
// Sculpted Retro Pixel-Art Civilian Rigs (Matches Mike & Enemy Art Style)
// Everyday city pedestrians & spectators — friendly, non-combat silhouettes
// Safe headless Node.js fallback (no canvas textures required in Node)
// =========================================================================
import * as THREE from 'three';
import { createLoftedGeometry, makePixelTexture } from './rigs.js';

export const CIVILIAN_STYLES = ['denim', 'hoodie', 'cardigan', 'polo', 'apron', 'puffer'];
export const HOMELESS_STYLES = ['hobo_coat', 'hobo_blanket', 'hobo_ragged'];
export const STREET_THUG_STYLES = ['thug_hoodie', 'thug_jersey', 'thug_bomber'];
export const WAREHOUSE_WORKER_STYLES = ['worker_vest', 'worker_overalls', 'worker_foreman'];
export const SEWER_CREW_STYLES = ['sewer_tech', 'sewer_hazmat', 'sewer_scavenger'];
export const RAIL_CREW_STYLES = ['rail_engineer', 'rail_brakeman', 'rail_flagman'];

const SKIN_TONES = [
  { base: '#ecc29f', shade: '#c79772', hi: '#f6d7bc' },
  { base: '#d29a70', shade: '#a8724c', hi: '#e3b088' },
  { base: '#9e6847', shade: '#784b31', hi: '#b8805d' },
  { base: '#f0cdb0', shade: '#cfa382', hi: '#fae0c8' },
  { base: '#6e4730', shade: '#503220', hi: '#885c42' }
];

const STYLE_CONFIGS = {
  denim:        { top: '#4a7099', topShade: '#345170', inner: '#e8e4da', pants: '#3e4752', shoes: '#eceae4', hat: null, hair: '#2e221b', backpack: false, faceKind: 'friendly' },
  hoodie:       { top: '#c45b43', topShade: '#943e2c', inner: '#c45b43', pants: '#324861', shoes: '#2c3138', hat: 'beanie', hatCol: '#434a54', hair: '#241c17', backpack: true, faceKind: 'friendly' },
  cardigan:     { top: '#5a8a6e', topShade: '#3f664f', inner: '#f0ede4', pants: '#6b5e4c', shoes: '#543c2c', hat: null, hair: '#4a2e20', backpack: false, faceKind: 'friendly' },
  polo:         { top: '#d99e32', topShade: '#ab791e', inner: '#d99e32', pants: '#3b4a5e', shoes: '#f0f0ec', hat: 'cap', hatCol: '#2c5075', hair: '#1f1916', backpack: false, faceKind: 'friendly' },
  apron:        { top: '#f0ece1', topShade: '#c8c2b4', inner: '#3d6952', pants: '#32363c', shoes: '#29292b', hat: 'cap', hatCol: '#3d6952', hair: '#2b2019', backpack: false, faceKind: 'friendly' },
  puffer:       { top: '#5b6682', topShade: '#3f475e', inner: '#d8d4ca', pants: '#2f3e52', shoes: '#b84b44', hat: 'beanie', hatCol: '#b8533b', hair: '#29201b', backpack: true, faceKind: 'friendly' },

  // Homeless NPC styles
  hobo_coat:    { top: '#5c5243', topShade: '#3e372d', inner: '#8a7c66', pants: '#3b3730', shoes: '#2b241e', hat: 'beanie', hatCol: '#594235', hair: '#3d332c', backpack: true, faceKind: 'homeless', bundle: true },
  hobo_blanket: { top: '#784e3d', topShade: '#523428', inner: '#b8a991', pants: '#383b36', shoes: '#362e26', hat: 'cap', hatCol: '#4a473e', hair: '#453b32', backpack: false, faceKind: 'homeless', bundle: true },
  hobo_ragged:  { top: '#4e594c', topShade: '#353d33', inner: '#9e9584', pants: '#33302b', shoes: '#292522', hat: 'beanie', hatCol: '#3d423e', hair: '#3a342e', backpack: true, faceKind: 'homeless', bundle: false },

  // Loitering street thug NPC styles
  thug_hoodie:  { top: '#2b2a30', topShade: '#19181c', inner: '#d6d2c7', pants: '#2b323d', shoes: '#e8e5dc', hat: 'beanie', hatCol: '#782226', hair: '#1c1614', backpack: false, faceKind: 'thug' },
  thug_jersey:  { top: '#8c2828', topShade: '#5c1818', inner: '#e8e4da', pants: '#242933', shoes: '#29282c', hat: 'cap_back', hatCol: '#202226', hair: '#1c1614', backpack: false, faceKind: 'thug', chain: true },
  thug_bomber:     { top: '#3c4536', topShade: '#262c22', inner: '#ece8dc', pants: '#2c3038', shoes: '#d9d6ce', hat: 'dorag', hatCol: '#1f1d24', hair: '#1c1614', backpack: false, faceKind: 'thug', chain: true },

  // Warehouse dock worker NPC styles
  worker_vest:     { top: '#e86a17', topShade: '#b54e0f', inner: '#353b42', pants: '#353b42', shoes: '#4d331d', hat: 'hardhat', hatCol: '#f2b705', hair: '#2b2019', backpack: false, faceKind: 'friendly' },
  worker_overalls: { top: '#3b5c7d', topShade: '#263e54', inner: '#c9c2b2', pants: '#324e6b', shoes: '#543922', hat: 'hardhat', hatCol: '#e87a1e', hair: '#382a20', backpack: false, faceKind: 'friendly' },
  worker_foreman:  { top: '#4a5562', topShade: '#313942', inner: '#e8edf2', pants: '#2f353d', shoes: '#2c251f', hat: 'hardhat', hatCol: '#edf2f7', hair: '#3a322c', backpack: false, faceKind: 'thug' },

  // Sewer maintenance crew NPC styles
  sewer_tech:      { top: '#c49b27', topShade: '#917018', inner: '#33423a', pants: '#2b3d35', shoes: '#1f2422', hat: 'hardhat', hatCol: '#e0b828', hair: '#2b2019', backpack: true, faceKind: 'friendly' },
  sewer_hazmat:    { top: '#8fa82b', topShade: '#667a1c', inner: '#2e3830', pants: '#7d9424', shoes: '#222624', hat: 'hardhat', hatCol: '#a8c434', hair: '#2b2019', backpack: true, faceKind: 'thug' },
  sewer_scavenger: { top: '#425c4c', topShade: '#2c3d33', inner: '#8a826c', pants: '#323833', shoes: '#24201c', hat: 'beanie', hatCol: '#5c4e38', hair: '#3a3028', backpack: true, faceKind: 'homeless' },

  // Railway crew NPC styles
  rail_engineer:   { top: '#4a6b8a', topShade: '#314961', inner: '#e6e0cf', pants: '#354f6b', shoes: '#3d281a', hat: 'cap', hatCol: '#354f6b', hair: '#2b2019', backpack: false, faceKind: 'friendly' },
  rail_brakeman:   { top: '#d9961e', topShade: '#a66f12', inner: '#2d333b', pants: '#2d333b', shoes: '#2c221a', hat: 'hardhat', hatCol: '#f2be22', hair: '#382a20', backpack: false, faceKind: 'friendly' },
  rail_flagman:    { top: '#24354c', topShade: '#182436', inner: '#ece8dc', pants: '#1f2833', shoes: '#1c1c20', hat: 'cap', hatCol: '#9e302b', hair: '#241c17', backpack: true, faceKind: 'thug' }
};

// Cached shared lofted geometries (reused across all civilians)
let sharedGeos = null;
function getSharedGeos() {
  if (sharedGeos) return sharedGeos;

  const torso = createLoftedGeometry([
    { y: 0.0,  rx: 0.145, rz: 0.105 },
    { y: 0.14, rx: 0.16,  rz: 0.115 },
    { y: 0.34, rx: 0.185, rz: 0.125 },
    { y: 0.48, rx: 0.195, rz: 0.115 },
    { y: 0.56, rx: 0.095, rz: 0.085 }
  ], 10, true, true);

  const head = createLoftedGeometry([
    { y: -0.02, rx: 0.085, rz: 0.085 },
    { y: 0.06,  rx: 0.135, rz: 0.13 },
    { y: 0.16,  rx: 0.145, rz: 0.14 },
    { y: 0.25,  rx: 0.125, rz: 0.125 },
    { y: 0.29,  rx: 0.06,  rz: 0.06 }
  ], 10, true, true);

  const arm = createLoftedGeometry([
    { y: -0.46, rx: 0.048, rz: 0.048 },
    { y: -0.34, rx: 0.056, rz: 0.056 },
    { y: -0.18, rx: 0.062, rz: 0.062 },
    { y: -0.03, rx: 0.068, rz: 0.068 },
    { y: 0.03,  rx: 0.05,  rz: 0.05 }
  ], 8, true, true);

  const leg = createLoftedGeometry([
    { y: -0.68, rx: 0.058, rz: 0.062 },
    { y: -0.42, rx: 0.068, rz: 0.072 },
    { y: -0.14, rx: 0.082, rz: 0.086 },
    { y: 0.02,  rx: 0.085, rz: 0.088 }
  ], 8, true, true);

  const shoe = new THREE.BoxGeometry(0.13, 0.1, 0.24);
  const hand = new THREE.SphereGeometry(0.056, 7, 6);
  const capDome = new THREE.SphereGeometry(0.148, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const capBrim = new THREE.BoxGeometry(0.18, 0.032, 0.13);
  const hairShell = new THREE.SphereGeometry(0.148, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const backpack = new THREE.BoxGeometry(0.24, 0.32, 0.14);
  const pelvis = new THREE.BoxGeometry(0.29, 0.14, 0.19);
  const shadow = new THREE.CircleGeometry(0.32, 10);
  shadow.rotateX(-Math.PI / 2);

  sharedGeos = { torso, head, arm, leg, shoe, hand, capDome, capBrim, hairShell, backpack, pelvis, shadow };
  return sharedGeos;
}

const matCache = new Map();

function getFaceMat(skinIdx, faceKind = 'friendly') {
  const safeIdx = ((Math.floor(skinIdx) % SKIN_TONES.length) + SKIN_TONES.length) % SKIN_TONES.length;
  const key = `face_${safeIdx}_${faceKind}`;
  if (matCache.has(key)) return matCache.get(key);
  const skin = SKIN_TONES[safeIdx];
  let mat;
  if (typeof document !== 'undefined') {
    const tex = makePixelTexture(64, 64, (ctx, w, h) => {
      ctx.fillStyle = skin.base;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = skin.shade;
      ctx.fillRect(0, 0, w, 12);
      ctx.fillRect(0, h - 10, w, 10);
      ctx.fillStyle = skin.hi;
      ctx.fillRect(22, 22, 20, 10);

      if (faceKind === 'homeless') {
        // Tired weathered eyes & heavy furrowed brows
        ctx.fillStyle = '#3b2e26';
        ctx.fillRect(19, 22, 8, 3);
        ctx.fillRect(37, 22, 8, 3);
        ctx.fillStyle = '#221c18';
        ctx.fillRect(21, 27, 5, 3);
        ctx.fillRect(38, 27, 5, 3);
        ctx.fillStyle = skin.shade;
        ctx.fillRect(20, 31, 6, 2);
        ctx.fillRect(38, 31, 6, 2);
        ctx.fillRect(30, 31, 4, 5);
        // Scruffy full beard & mustache
        ctx.fillStyle = '#4a3d35';
        ctx.fillRect(16, 36, 32, 26);
        ctx.fillStyle = '#635349';
        ctx.fillRect(20, 38, 24, 6);
        ctx.fillStyle = '#2e241f';
        ctx.fillRect(24, 42, 16, 2);
      } else if (faceKind === 'thug') {
        // Stern angled eyebrows & scowl + dark shades
        ctx.fillStyle = '#181414';
        ctx.fillRect(18, 20, 10, 3);
        ctx.fillRect(36, 20, 10, 3);
        ctx.fillRect(19, 25, 11, 6);
        ctx.fillRect(34, 25, 11, 6);
        ctx.fillRect(30, 26, 4, 2);
        ctx.fillStyle = '#5c7185';
        ctx.fillRect(21, 26, 3, 2);
        ctx.fillRect(36, 26, 3, 2);
        ctx.fillStyle = skin.shade;
        ctx.fillRect(30, 31, 4, 5);
        ctx.fillStyle = '#3b241d';
        ctx.fillRect(25, 42, 14, 2);
      } else {
        // Friendly neutral/smiling eyes (front faces +Z which maps near center u=0.5)
        ctx.fillStyle = '#221c18';
        ctx.fillRect(21, 26, 5, 4);
        ctx.fillRect(38, 26, 5, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(22, 26, 2, 2);
        ctx.fillRect(39, 26, 2, 2);

        // Relaxed eyebrows
        ctx.fillStyle = '#3b2e26';
        ctx.fillRect(20, 22, 7, 2);
        ctx.fillRect(37, 22, 7, 2);

        // Subtle nose & friendly smile
        ctx.fillStyle = skin.shade;
        ctx.fillRect(30, 31, 4, 5);
        ctx.fillStyle = '#874c3e';
        ctx.fillRect(26, 40, 12, 2);
        ctx.fillStyle = skin.hi;
        ctx.fillRect(27, 42, 10, 1);
      }
    });
    mat = new THREE.MeshLambertMaterial({ map: tex });
  } else {
    mat = new THREE.MeshLambertMaterial({ color: skin.base });
  }
  matCache.set(key, mat);
  return mat;
}

function getTorsoMat(style) {
  const key = `torso_${style}`;
  if (matCache.has(key)) return matCache.get(key);
  const cfg = STYLE_CONFIGS[style];
  let mat;
  if (typeof document !== 'undefined') {
    const tex = makePixelTexture(64, 64, (ctx, w, h) => {
      ctx.fillStyle = cfg.top;
      ctx.fillRect(0, 0, w, h);

      // Vertical shading along sides
      ctx.fillStyle = cfg.topShade;
      ctx.fillRect(0, 0, 10, h);
      ctx.fillRect(w - 10, 0, 10, h);
      ctx.fillRect(0, h - 8, w, 8);

      if (style === 'denim' || style === 'cardigan') {
        // Open jacket showing inner tee + lapel buttons
        ctx.fillStyle = cfg.inner;
        ctx.fillRect(25, 0, 14, h);
        ctx.fillStyle = cfg.topShade;
        ctx.fillRect(23, 0, 2, h);
        ctx.fillRect(39, 0, 2, h);
        ctx.fillStyle = '#d4c37a';
        for (let by = 14; by < 52; by += 12) {
          ctx.fillRect(21, by, 2, 2);
        }
      } else if (style === 'hoodie') {
        // Drawstrings & front pocket
        ctx.fillStyle = '#ece9e2';
        ctx.fillRect(27, 4, 2, 18);
        ctx.fillRect(35, 4, 2, 18);
        ctx.fillStyle = cfg.topShade;
        ctx.fillRect(18, 38, 28, 16);
      } else if (style === 'apron') {
        // Deli apron straps over shirt
        ctx.fillStyle = cfg.inner;
        ctx.fillRect(0, 0, w, 14);
        ctx.fillStyle = '#e8e4da';
        ctx.fillRect(20, 12, 24, 52);
        ctx.fillRect(18, 0, 4, 16);
        ctx.fillRect(42, 0, 4, 16);
        ctx.fillStyle = '#b5aea0';
        ctx.fillRect(24, 38, 16, 12);
      } else if (style === 'puffer') {
        // Horizontal quilted stitch bands + zipper
        ctx.fillStyle = cfg.topShade;
        for (let qy = 10; qy < h; qy += 12) {
          ctx.fillRect(0, qy, w, 2);
        }
        ctx.fillStyle = cfg.inner;
        ctx.fillRect(30, 0, 4, h);
      } else if (style === 'polo') {
        // Collar & button placket
        ctx.fillStyle = '#f2ead7';
        ctx.fillRect(26, 0, 12, 14);
        ctx.fillStyle = cfg.topShade;
        ctx.fillRect(31, 4, 2, 12);
      } else if (style === 'hobo_coat') {
        // Tattered long overcoat with stitched patches & scarf
        ctx.fillStyle = cfg.inner;
        ctx.fillRect(24, 0, 16, h);
        ctx.fillStyle = '#6e4e3a';
        ctx.fillRect(10, 28, 12, 12);
        ctx.fillRect(44, 40, 10, 10);
        ctx.fillStyle = '#8c2d2d';
        ctx.fillRect(18, 0, 28, 10);
      } else if (style === 'hobo_blanket') {
        // Draped plaid blanket poncho
        ctx.fillStyle = '#9e3f35';
        ctx.fillRect(0, 10, w, 10);
        ctx.fillRect(0, 34, w, 10);
        ctx.fillStyle = '#c4a46c';
        for (let x = 8; x < w; x += 14) ctx.fillRect(x, 0, 4, h);
        ctx.fillStyle = cfg.topShade;
        ctx.fillRect(0, h - 10, w, 10);
      } else if (style === 'hobo_ragged') {
        // Torn faded utility hoodie with dirt stains
        ctx.fillStyle = '#6b5e4c';
        ctx.fillRect(14, 18, 16, 12);
        ctx.fillRect(36, 40, 14, 12);
        ctx.fillStyle = cfg.inner;
        ctx.fillRect(26, 0, 12, 14);
      } else if (style === 'thug_hoodie') {
        // Dark street hoodie with white drawstrings & front pocket
        ctx.fillStyle = '#e8e4da';
        ctx.fillRect(26, 4, 2, 18);
        ctx.fillRect(36, 4, 2, 18);
        ctx.fillStyle = cfg.topShade;
        ctx.fillRect(16, 38, 32, 16);
      } else if (style === 'thug_jersey') {
        // Sleeveless street jersey with bold number & side trim
        ctx.fillStyle = '#e8e4da';
        ctx.fillRect(0, 0, 6, h);
        ctx.fillRect(w - 6, 0, 6, h);
        ctx.fillRect(22, 18, 20, 24);
        ctx.fillStyle = cfg.top;
        ctx.fillRect(26, 22, 12, 16);
        ctx.fillStyle = '#f4c430';
        ctx.fillRect(20, 6, 24, 4);
      } else if (style === 'thug_bomber') {
        // Puffy olive bomber jacket over white tee
        ctx.fillStyle = cfg.inner;
        ctx.fillRect(24, 0, 16, h);
        ctx.fillStyle = cfg.topShade;
        for (let qy = 14; qy < h; qy += 14) ctx.fillRect(0, qy, w, 2);
        ctx.fillStyle = '#d4dbe6';
        ctx.fillRect(23, 0, 2, h);
        ctx.fillRect(39, 0, 2, h);
      } else if (style === 'worker_vest') {
        // High-vis orange safety vest with silver reflective stripes
        ctx.fillStyle = cfg.inner;
        ctx.fillRect(26, 0, 12, h);
        ctx.fillStyle = '#e8edf2';
        ctx.fillRect(0, 28, w, 7);
        ctx.fillRect(0, 46, w, 7);
        ctx.fillRect(14, 0, 6, h);
        ctx.fillRect(44, 0, 6, h);
      } else if (style === 'worker_overalls') {
        // Rugged denim overalls over thermal undershirt
        ctx.fillStyle = cfg.inner;
        ctx.fillRect(0, 0, w, 22);
        ctx.fillStyle = cfg.top;
        ctx.fillRect(16, 16, 32, 48);
        ctx.fillRect(14, 0, 6, 20);
        ctx.fillRect(44, 0, 6, 20);
        ctx.fillStyle = '#d9b343';
        ctx.fillRect(16, 16, 3, 3);
        ctx.fillRect(45, 16, 3, 3);
      } else if (style === 'worker_foreman') {
        // Dark industrial foreman jacket with chest radio badge & reflective band
        ctx.fillStyle = cfg.inner;
        ctx.fillRect(26, 0, 12, 26);
        ctx.fillStyle = '#f2be22';
        ctx.fillRect(0, 40, w, 6);
        ctx.fillStyle = '#24292e';
        ctx.fillRect(10, 18, 10, 14);
        ctx.fillStyle = '#e8edf2';
        ctx.fillRect(42, 18, 12, 8);
      } else if (style === 'rail_engineer') {
        // Striped denim engineer overalls over cream shirt
        ctx.fillStyle = cfg.inner;
        ctx.fillRect(0, 0, w, 18);
        ctx.fillStyle = cfg.top;
        ctx.fillRect(14, 16, 36, 48);
        ctx.fillStyle = '#dce4eb';
        for (let x = 18; x < 48; x += 6) ctx.fillRect(x, 16, 2, 48);
        ctx.fillStyle = '#b82e2a';
        ctx.fillRect(22, 0, 20, 12);
      } else if (style === 'rail_brakeman') {
        // High-vis amber brakeman vest with silver reflective rail stripes
        ctx.fillStyle = cfg.inner;
        ctx.fillRect(26, 0, 12, h);
        ctx.fillStyle = '#eef2f5';
        ctx.fillRect(0, 26, w, 6);
        ctx.fillRect(0, 44, w, 6);
      } else if (style === 'rail_flagman') {
        // Navy railman coat with amber safety band & badge
        ctx.fillStyle = '#f2be22';
        ctx.fillRect(0, 38, w, 7);
        ctx.fillStyle = '#d99b26';
        ctx.fillRect(12, 16, 8, 8);
      }
    });
    mat = new THREE.MeshLambertMaterial({ map: tex });
  } else {
    mat = new THREE.MeshLambertMaterial({ color: cfg.top });
  }
  matCache.set(key, mat);
  return mat;
}

function getSolidMat(hex) {
  const key = `solid_${hex}`;
  if (matCache.has(key)) return matCache.get(key);
  const mat = new THREE.MeshLambertMaterial({ color: hex });
  matCache.set(key, mat);
  return mat;
}

export function createCivilianRig(style = 'denim', skinIdx = 0, scale = 0.96) {
  const safeStyle = STYLE_CONFIGS[style] ? style : 'denim';
  const cfg = STYLE_CONFIGS[safeStyle];
  const safeIdx = ((Math.floor(skinIdx) % SKIN_TONES.length) + SKIN_TONES.length) % SKIN_TONES.length;
  const skin = SKIN_TONES[safeIdx];
  const g = getSharedGeos();

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Soft ground contact shadow disc
  const shadow = new THREE.Mesh(
    g.shadow,
    new THREE.MeshBasicMaterial({ color: 0x20242a, transparent: true, opacity: 0.28, depthWrite: false })
  );
  shadow.position.y = 0.015;
  root.add(shadow);

  const hips = new THREE.Group();
  hips.position.y = 0.78;
  root.add(hips);

  const pantsMat = getSolidMat(cfg.pants);
  const sleeveMat = getSolidMat(cfg.top);
  const shoeMat = getSolidMat(cfg.shoes);
  const skinMat = getSolidMat(skin.base);

  const pelvisMesh = new THREE.Mesh(g.pelvis, pantsMat);
  pelvisMesh.castShadow = true;
  hips.add(pelvisMesh);

  const torso = new THREE.Group();
  torso.position.y = 0.06;
  hips.add(torso);

  const torsoMesh = new THREE.Mesh(g.torso, getTorsoMat(safeStyle));
  torsoMesh.castShadow = true;
  torso.add(torsoMesh);

  if (cfg.backpack) {
    const pack = new THREE.Mesh(g.backpack, getSolidMat(cfg.faceKind === 'homeless' ? '#5c4e3e' : '#3d4248'));
    pack.position.set(0, 0.28, -0.16);
    pack.castShadow = true;
    torso.add(pack);
  }
  if (cfg.bundle) {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 8), getSolidMat('#7d6b52'));
    roll.rotation.z = Math.PI / 2;
    roll.position.set(0, 0.45, -0.18);
    torso.add(roll);
  }
  if (cfg.chain) {
    const chain = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.03), getSolidMat('#f4c430'));
    chain.position.set(0, 0.42, 0.13);
    torso.add(chain);
  }

  // Head
  const head = new THREE.Group();
  head.position.y = 0.54;
  torso.add(head);

  const headMesh = new THREE.Mesh(g.head, getFaceMat(safeIdx, cfg.faceKind || 'friendly'));
  headMesh.castShadow = true;
  head.add(headMesh);

  if (cfg.hat === 'cap') {
    const hatMat = getSolidMat(cfg.hatCol);
    const dome = new THREE.Mesh(g.capDome, hatMat);
    dome.position.y = 0.16;
    head.add(dome);
    const brim = new THREE.Mesh(g.capBrim, hatMat);
    brim.position.set(0, 0.19, 0.15);
    head.add(brim);
  } else if (cfg.hat === 'cap_back') {
    const hatMat = getSolidMat(cfg.hatCol);
    const dome = new THREE.Mesh(g.capDome, hatMat);
    dome.position.y = 0.16;
    head.add(dome);
    const brim = new THREE.Mesh(g.capBrim, hatMat);
    brim.position.set(0, 0.19, -0.15);
    head.add(brim);
  } else if (cfg.hat === 'beanie') {
    const dome = new THREE.Mesh(g.capDome, getSolidMat(cfg.hatCol));
    dome.scale.set(1.04, 1.15, 1.04);
    dome.position.y = 0.15;
    head.add(dome);
  } else if (cfg.hat === 'dorag') {
    const dome = new THREE.Mesh(g.capDome, getSolidMat(cfg.hatCol));
    dome.scale.set(1.03, 1.06, 1.06);
    dome.position.y = 0.15;
    head.add(dome);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.04), getSolidMat(cfg.hatCol));
    tail.position.set(0, 0.12, -0.14);
    tail.rotation.x = 0.25;
    head.add(tail);
  } else if (cfg.hat === 'hardhat') {
    const hatMat = getSolidMat(cfg.hatCol);
    const dome = new THREE.Mesh(g.capDome, hatMat);
    dome.scale.set(1.08, 1.12, 1.08);
    dome.position.y = 0.16;
    head.add(dome);
    const brim = new THREE.Mesh(g.capBrim, hatMat);
    brim.scale.set(1.18, 1.0, 1.1);
    brim.position.set(0, 0.19, 0.15);
    head.add(brim);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.22), hatMat);
    ridge.position.set(0, 0.31, 0);
    head.add(ridge);
  } else {
    const hair = new THREE.Mesh(g.hairShell, getSolidMat(cfg.hair));
    hair.position.y = 0.15;
    head.add(hair);
  }

  // Arms
  const armL = new THREE.Group();
  armL.position.set(-0.225, 0.45, 0);
  torso.add(armL);
  const armLMesh = new THREE.Mesh(g.arm, sleeveMat);
  armLMesh.castShadow = true;
  armL.add(armLMesh);
  const handL = new THREE.Mesh(g.hand, skinMat);
  handL.position.y = -0.49;
  armL.add(handL);

  const armR = new THREE.Group();
  armR.position.set(0.225, 0.45, 0);
  torso.add(armR);
  const armRMesh = new THREE.Mesh(g.arm, sleeveMat);
  armRMesh.castShadow = true;
  armR.add(armRMesh);
  const handR = new THREE.Mesh(g.hand, skinMat);
  handR.position.y = -0.49;
  armR.add(handR);

  // Legs
  const legL = new THREE.Group();
  legL.position.set(-0.095, -0.04, 0);
  hips.add(legL);
  const legLMesh = new THREE.Mesh(g.leg, pantsMat);
  legLMesh.castShadow = true;
  legL.add(legLMesh);
  const shoeL = new THREE.Mesh(g.shoe, shoeMat);
  shoeL.position.set(0, -0.71, 0.04);
  shoeL.castShadow = true;
  legL.add(shoeL);

  const legR = new THREE.Group();
  legR.position.set(0.095, -0.04, 0);
  hips.add(legR);
  const legRMesh = new THREE.Mesh(g.leg, pantsMat);
  legRMesh.castShadow = true;
  legR.add(legRMesh);
  const shoeR = new THREE.Mesh(g.shoe, shoeMat);
  shoeR.position.set(0, -0.71, 0.04);
  shoeR.castShadow = true;
  legR.add(shoeR);

  return { root, hips, torso, head, armL, armR, legL, legR, style: safeStyle, faceKind: cfg.faceKind || 'friendly' };
}

// =========================================================================
// Retro 3D Wire Shopping Cart Piled With Salvage & Trash Bags
// =========================================================================
export function createShoppingCart() {
  const cart = new THREE.Group();
  const metalMat = getSolidMat('#8c949c');
  const darkMetalMat = getSolidMat('#363b42');
  const handleMat = getSolidMat('#b83b35');
  const bagMat = getSolidMat('#202422');
  const bagMat2 = getSolidMat('#364238');
  const cardMat = getSolidMat('#9e7e56');
  const bottleMat = getSolidMat('#4a7c4d');

  const addBar = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    cart.add(m);
    return m;
  };

  // 4 caster wheels
  const wheelGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.04, 8);
  wheelGeo.rotateX(Math.PI / 2);
  [[-0.24, 0.18], [0.24, 0.18], [-0.24, -0.18], [0.24, -0.18]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, darkMetalMat);
    w.position.set(wx, 0.065, wz);
    cart.add(w);
  });

  // Lower tray & vertical legs
  addBar(0.58, 0.04, 0.38, metalMat, 0, 0.15, 0);
  addBar(0.04, 0.72, 0.04, metalMat, -0.26, 0.51, 0.17);
  addBar(0.04, 0.72, 0.04, metalMat, -0.26, 0.51, -0.17);
  addBar(0.04, 0.58, 0.04, metalMat, 0.28, 0.44, 0.17);
  addBar(0.04, 0.58, 0.04, metalMat, 0.28, 0.44, -0.17);

  // Red handle bar at rear (-X)
  addBar(0.055, 0.055, 0.42, handleMat, -0.32, 0.86, 0);
  addBar(0.1, 0.04, 0.04, metalMat, -0.29, 0.86, 0.17);
  addBar(0.1, 0.04, 0.04, metalMat, -0.29, 0.86, -0.17);

  // Basket rim & wire grid slats
  addBar(0.62, 0.035, 0.42, metalMat, 0.02, 0.74, 0);
  addBar(0.6, 0.035, 0.4, metalMat, 0.02, 0.42, 0);
  for (let bx = -0.22; bx <= 0.26; bx += 0.12) {
    addBar(0.025, 0.32, 0.025, metalMat, bx, 0.58, 0.19);
    addBar(0.025, 0.32, 0.025, metalMat, bx, 0.58, -0.19);
  }
  [-0.1, 0, 0.1].forEach((bz) => {
    addBar(0.025, 0.32, 0.025, metalMat, 0.3, 0.58, bz);
  });

  // Piled trash bags, cardboard box & bottle inside basket
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), bagMat);
  b1.scale.set(1.15, 0.9, 1.0);
  b1.position.set(0.06, 0.66, 0.02);
  b1.castShadow = true;
  cart.add(b1);

  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), bagMat2);
  b2.position.set(-0.12, 0.72, -0.05);
  cart.add(b2);

  addBar(0.22, 0.18, 0.2, cardMat, 0.14, 0.8, -0.04);
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.16, 6), bottleMat);
  bottle.position.set(-0.04, 0.84, 0.08);
  bottle.rotation.z = 0.4;
  cart.add(bottle);

  return cart;
}

// =========================================================================
// Retro 3D Red Steel Hand-Truck Loaded With Shipping Crates
// =========================================================================
export function createCargoHandTruck() {
  const truck = new THREE.Group();
  const redMat = getSolidMat('#b8352e');
  const darkMetalMat = getSolidMat('#2e3338');
  const woodMat = getSolidMat('#b0844e');
  const woodDarkMat = getSolidMat('#825e34');
  const cardMat = getSolidMat('#c49f70');

  const addBox = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    truck.add(m);
    return m;
  };

  // Two rubber wheels at base (-X side)
  const wheelGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.07, 10);
  wheelGeo.rotateX(Math.PI / 2);
  [-0.22, 0.22].forEach((wz) => {
    const w = new THREE.Mesh(wheelGeo, darkMetalMat);
    w.position.set(-0.18, 0.12, wz);
    truck.add(w);
  });

  // Upright tubular red steel frame + crossbar + handle
  addBox(0.05, 1.05, 0.05, redMat, -0.18, 0.6, -0.17);
  addBox(0.05, 1.05, 0.05, redMat, -0.18, 0.6, 0.17);
  addBox(0.05, 0.05, 0.4, redMat, -0.18, 1.12, 0);
  addBox(0.04, 0.04, 0.34, redMat, -0.18, 0.62, 0);
  addBox(0.04, 0.04, 0.34, redMat, -0.18, 0.34, 0);

  // Lower steel toe plate (+X forward)
  addBox(0.46, 0.04, 0.42, darkMetalMat, 0.05, 0.08, 0);

  // Loaded wooden shipping crate & taped cardboard box
  addBox(0.38, 0.38, 0.4, woodMat, 0.06, 0.29, 0);
  addBox(0.4, 0.04, 0.42, woodDarkMat, 0.06, 0.48, 0);
  addBox(0.32, 0.28, 0.34, cardMat, 0.04, 0.64, 0);

  return truck;
}

// =========================================================================
// Retro 3D Rusted Sewer Utility Cart Loaded With Glowing Biohazard Drum
// =========================================================================
export function createSewerUtilityCart() {
  const cart = new THREE.Group();
  const rustMat = getSolidMat('#5c4234');
  const darkMetalMat = getSolidMat('#282e2b');
  const drumMat = getSolidMat('#4a6e34');
  const oozeMat = new THREE.MeshBasicMaterial({ color: 0x6bff38 });
  const valveRedMat = getSolidMat('#c93830');
  const hoseMat = getSolidMat('#2e3833');

  const addBox = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    cart.add(m);
    return m;
  };

  // 4 iron caster wheels
  const wheelGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8);
  wheelGeo.rotateX(Math.PI / 2);
  [[-0.24, 0.19], [0.24, 0.19], [-0.24, -0.19], [0.24, -0.19]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, darkMetalMat);
    w.position.set(wx, 0.08, wz);
    cart.add(w);
  });

  // Flatbed chassis & upright push handle (-X)
  addBox(0.66, 0.06, 0.44, rustMat, 0, 0.18, 0);
  addBox(0.04, 0.72, 0.04, rustMat, -0.3, 0.56, 0.18);
  addBox(0.04, 0.72, 0.04, rustMat, -0.3, 0.56, -0.18);
  addBox(0.05, 0.05, 0.4, darkMetalMat, -0.3, 0.9, 0);

  // Glowing green biohazard drum + rim ooze
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.52, 10), drumMat);
  drum.position.set(0.06, 0.47, 0);
  drum.castShadow = true;
  cart.add(drum);
  const ooze = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 10), oozeMat);
  ooze.position.set(0.06, 0.73, 0);
  cart.add(ooze);

  // Coiled drainage hose & red valve wheel
  const hose = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 6, 12), hoseMat);
  hose.rotation.x = Math.PI / 2;
  hose.position.set(-0.14, 0.25, 0.05);
  cart.add(hose);
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 8), valveRedMat);
  valve.rotation.z = Math.PI / 2;
  valve.position.set(0.28, 0.46, 0.12);
  cart.add(valve);

  return cart;
}

// =========================================================================
// Retro 3D Steel Rail-Inspection Trolley Loaded With Tools & Signal Lantern
// =========================================================================
export function createRailToolCart() {
  const cart = new THREE.Group();
  const frameMat = getSolidMat('#424850');
  const woodMat = getSolidMat('#9e7244');
  const kegMat = getSolidMat('#5c4636');
  const brassMat = getSolidMat('#d9a82b');
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b });

  const addBox = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    cart.add(m);
    return m;
  };

  // 4 flanged steel rail wheels
  const wheelGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.05, 8);
  wheelGeo.rotateX(Math.PI / 2);
  [[-0.26, 0.2], [0.26, 0.2], [-0.26, -0.2], [0.26, -0.2]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, frameMat);
    w.position.set(wx, 0.085, wz);
    cart.add(w);
  });

  // Heavy flatbed deck & push handle (-X)
  addBox(0.7, 0.06, 0.46, frameMat, 0, 0.19, 0);
  addBox(0.04, 0.72, 0.04, frameMat, -0.32, 0.56, 0.19);
  addBox(0.04, 0.72, 0.04, frameMat, -0.32, 0.56, -0.19);
  addBox(0.05, 0.05, 0.42, brassMat, -0.32, 0.9, 0);

  // Wooden tool crate & iron spike keg
  addBox(0.32, 0.28, 0.34, woodMat, 0.12, 0.36, 0);
  const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 8), kegMat);
  keg.position.set(-0.15, 0.38, -0.06);
  keg.castShadow = true;
  cart.add(keg);

  // Glowing amber signal lantern mounted on front corner
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8), brassMat);
  lBase.position.set(0.28, 0.52, 0.14);
  const lCore = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 8), glowMat);
  lCore.position.set(0.28, 0.6, 0.14);
  cart.add(lBase, lCore);

  return cart;
}
