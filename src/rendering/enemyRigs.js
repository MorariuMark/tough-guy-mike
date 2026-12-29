// =========================================================================
// 22 Detailed Sculpted Retro Pixel-Art 3D Enemy Rigs
// Lineup: biker, punk, hoodie, brute, flannel, merc, thug, loader,
//         skater, welder, spark, ronin, pyro,
//         boxer, grappler, juggernaut, hazmat, lurker,
//         spiker, switchman, stoker, conductor
// =========================================================================
import * as THREE from 'three';
import { createLoftedGeometry, makePixelTexture } from './rigs.js';

export const ENEMY_VISUAL_TYPES = [
  'biker', 'punk', 'hoodie', 'brute', 'flannel', 'merc', 'thug', 'loader',
  'skater', 'welder', 'spark', 'ronin', 'pyro',
  'boxer', 'grappler', 'juggernaut', 'hazmat', 'lurker',
  'spiker', 'switchman', 'stoker', 'conductor'
];

export const ENEMY_WEAPON_TYPES = {
  skater: 'bat',
  welder: 'wrench_shield',
  spark: 'arc_batons',
  ronin: 'katana',
  pyro: 'crowbar_flasks',
  boxer: 'boxing_gloves',
  grappler: 'iron_chain',
  juggernaut: 'steel_maul',
  hazmat: 'sludge_sprayer',
  lurker: 'rebar_claws',
  spiker: 'rail_sledge',
  switchman: 'signal_lantern',
  stoker: 'steam_lance',
  conductor: 'piston_scepter'
};

const PROPORTIONS = {
  biker:      { chestW: 1.16, waistW: 1.18, armW: 1.18, legW: 1.14, headS: 1.02 },
  punk:       { chestW: 0.90, waistW: 0.86, armW: 0.86, legW: 0.88, headS: 0.98 },
  hoodie:     { chestW: 0.96, waistW: 0.95, armW: 0.94, legW: 0.96, headS: 1.00 },
  brute:      { chestW: 1.28, waistW: 1.14, armW: 1.32, legW: 1.22, headS: 1.04 },
  flannel:    { chestW: 0.96, waistW: 0.94, armW: 0.94, legW: 0.95, headS: 1.00 },
  merc:       { chestW: 1.10, waistW: 1.04, armW: 1.08, legW: 1.08, headS: 1.00 },
  thug:       { chestW: 1.08, waistW: 1.06, armW: 1.08, legW: 1.08, headS: 1.00 },
  loader:     { chestW: 1.18, waistW: 1.12, armW: 1.20, legW: 1.14, headS: 1.02 },
  skater:     { chestW: 0.92, waistW: 0.88, armW: 0.90, legW: 0.94, headS: 0.98 },
  welder:     { chestW: 1.24, waistW: 1.18, armW: 1.24, legW: 1.18, headS: 1.04 },
  spark:      { chestW: 0.90, waistW: 0.84, armW: 0.88, legW: 0.92, headS: 0.97 },
  ronin:      { chestW: 1.06, waistW: 0.92, armW: 1.00, legW: 1.04, headS: 1.00 },
  pyro:       { chestW: 1.14, waistW: 1.10, armW: 1.12, legW: 1.10, headS: 1.02 },
  boxer:      { chestW: 1.04, waistW: 0.90, armW: 1.06, legW: 0.96, headS: 0.99 },
  grappler:   { chestW: 1.32, waistW: 1.20, armW: 1.34, legW: 1.24, headS: 1.04 },
  juggernaut: { chestW: 1.36, waistW: 1.22, armW: 1.36, legW: 1.26, headS: 1.06 },
  hazmat:     { chestW: 1.16, waistW: 1.12, armW: 1.12, legW: 1.10, headS: 1.04 },
  lurker:     { chestW: 0.90, waistW: 0.84, armW: 0.94, legW: 0.90, headS: 0.98 },
  spiker:     { chestW: 1.24, waistW: 1.16, armW: 1.26, legW: 1.18, headS: 1.02 },
  switchman:  { chestW: 0.96, waistW: 0.90, armW: 0.94, legW: 0.96, headS: 1.00 },
  stoker:     { chestW: 1.30, waistW: 1.20, armW: 1.28, legW: 1.22, headS: 1.04 },
  conductor:  { chestW: 1.28, waistW: 1.14, armW: 1.22, legW: 1.18, headS: 1.04 }
};

// Shared texture cache per enemy visualType so canvases are only painted once
const textureCache = new Map();

// Helper: deterministic noise hash
function h2(x, y) {
  return (Math.imul(x, 374761393) + Math.imul(y, 668265263)) >>> 0;
}

function drawTattooCluster(ctx, cx, cy, rx, ry, color = '#2a3338') {
  ctx.fillStyle = color;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * rx * (0.4 + ((i * 7) % 5) * 0.14));
    const y = Math.round(cy + Math.sin(a) * ry * (0.4 + ((i * 3) % 5) * 0.14));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillRect(cx - rx + 2, cy, rx * 2 - 4, 2);
  ctx.fillRect(cx - 2, cy - ry + 2, 2, ry * 2 - 4);
}

function drawBaseFace(ctx, skin, skinShade, skinHi, opts = {}) {
  const w = 128, h = 128;
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, w, h);

  // Subtle anatomical shading
  ctx.fillStyle = skinShade;
  ctx.fillRect(0, 0, w, 28);
  ctx.fillRect(0, 68, 30, 60);
  ctx.fillRect(98, 68, 30, 60);
  ctx.fillRect(32, 108, 64, 20);
  ctx.fillStyle = skinHi;
  ctx.fillRect(48, 44, 32, 18);
  ctx.fillRect(58, 56, 12, 16);

  // Furrowed angry eyebrows
  ctx.fillStyle = opts.browColor || '#1e1916';
  for (let i = 0; i < 16; i++) {
    const dy = Math.floor(i * 0.25);
    ctx.fillRect(41 + i, 50 + dy, 2, 4);
    ctx.fillRect(85 - i, 50 + dy, 2, 4);
  }
  ctx.fillStyle = skinShade;
  ctx.fillRect(62, 54, 4, 6);

  // Eyes (left: 45..58, right: 70..83)
  ctx.fillStyle = '#181312';
  ctx.fillRect(44, 58, 15, 2);
  ctx.fillRect(69, 58, 15, 2);
  ctx.fillStyle = '#f2efe8';
  ctx.fillRect(46, 60, 12, 4);
  ctx.fillRect(70, 60, 12, 4);
  ctx.fillStyle = opts.eyeColor || '#1b1614';
  ctx.fillRect(50, 60, 5, 4);
  ctx.fillRect(73, 60, 5, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(51, 61, 1, 1);
  ctx.fillRect(74, 61, 1, 1);

  // Nose
  ctx.fillStyle = skinHi;
  ctx.fillRect(62, 58, 4, 15);
  ctx.fillStyle = skinShade;
  ctx.fillRect(59, 73, 10, 3);
  ctx.fillStyle = '#5c3422';
  ctx.fillRect(60, 75, 2, 2);
  ctx.fillRect(66, 75, 2, 2);

  // Optional stubble
  if (opts.stubble) {
    for (let y = 76; y < 118; y++) {
      for (let x = 35; x < 93; x++) {
        const isJaw = y >= 85;
        const isStache = y >= 78 && y <= 84 && x >= 50 && x <= 77;
        const isSide = (x < 45 || x > 82) && y < 102;
        if (!isJaw && !isStache && !isSide) continue;
        if ((h2(x, y) % 5) < 3) {
          ctx.fillStyle = opts.stubbleColor || '#4d3d35';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  // Mouth
  if (opts.snarl) {
    ctx.fillStyle = '#241414';
    ctx.fillRect(51, 84, 26, 8);
    ctx.fillStyle = '#f2efe6';
    ctx.fillRect(53, 85, 22, 3);
    ctx.fillRect(53, 89, 22, 2);
    ctx.fillStyle = '#543535';
    for (let tx = 56; tx < 74; tx += 4) ctx.fillRect(tx, 85, 1, 6);
  } else {
    ctx.fillStyle = '#543025';
    ctx.fillRect(54, 86, 20, 3);
    ctx.fillStyle = '#3d2119';
    ctx.fillRect(53, 87, 3, 2);
    ctx.fillRect(72, 87, 3, 2);
  }

  // Optional battle scar
  if (opts.scar) {
    ctx.fillStyle = '#9e5348';
    for (let i = 0; i < 16; i++) {
      ctx.fillRect(70 + Math.floor(i * 0.45), 48 + i, 2, 1);
    }
  }
}

function drawLeatherBootTex(baseCol, shadeCol, laceCol, toeCapCol = null) {
  return makePixelTexture(96, 96, (ctx, w, h) => {
    ctx.fillStyle = baseCol;
    ctx.fillRect(0, 0, w, h);

    // Side seam panels & wear scuffs
    ctx.fillStyle = shadeCol;
    ctx.fillRect(0, 0, 14, h);
    ctx.fillRect(w - 14, 0, 14, h);
    ctx.fillRect(26, 36, 44, 3);

    // Chunky lugged outsole
    ctx.fillStyle = '#1d1c1e';
    ctx.fillRect(0, h - 20, w, 20);
    ctx.fillStyle = '#343238';
    ctx.fillRect(0, h - 22, w, 3);
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = '#111012';
      ctx.fillRect(x, h - 8, 4, 8);
    }

    // Steel toe cap (for Brute) or white rubber toe (for Flannel sneakers)
    if (toeCapCol) {
      ctx.fillStyle = toeCapCol;
      ctx.fillRect(28, h - 38, 40, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(34, h - 36, 28, 4);
    }

    // Tongue & laces
    ctx.fillStyle = shadeCol;
    ctx.fillRect(38, 6, 20, 50);
    for (let y = 12; y < 52; y += 7) {
      ctx.fillStyle = laceCol;
      ctx.fillRect(36, y, 24, 3);
      ctx.fillStyle = '#6c6f78';
      ctx.fillRect(34, y, 2, 2);
      ctx.fillRect(60, y, 2, 2);
    }
  });
}

function drawClothWrapTex(baseCol, shadeCol, hiCol, studs = false) {
  return makePixelTexture(96, 96, (ctx, w, h) => {
    ctx.fillStyle = baseCol;
    ctx.fillRect(0, 0, w, h);
    for (let i = -96; i < 192; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 46, 96);
      ctx.lineWidth = 4;
      ctx.strokeStyle = shadeCol;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 4, 0);
      ctx.lineTo(i + 50, 96);
      ctx.lineWidth = 2;
      ctx.strokeStyle = hiCol;
      ctx.stroke();
    }
    ctx.fillStyle = shadeCol;
    ctx.fillRect(0, 16, w, 4);
    ctx.fillRect(0, 50, w, 4);
    ctx.fillRect(0, 78, w, 4);
    if (studs) {
      // Metallic knuckle studs/rings for Brute
      for (let x = 22; x <= 74; x += 13) {
        ctx.fillStyle = '#5c626e';
        ctx.fillRect(x, 34, 8, 8);
        ctx.fillStyle = '#dfe5ee';
        ctx.fillRect(x + 2, 36, 4, 4);
      }
    }
  });
}

function drawJeansTex(baseCol, darkCol, hiCol, ripped = false, skinCol = '#d2946a') {
  return makePixelTexture(96, 96, (ctx, w, h) => {
    ctx.fillStyle = baseCol;
    ctx.fillRect(0, 0, w, h);

    // Denim grain & seam fades
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        if ((h2(x, y) % 7) === 0) {
          ctx.fillStyle = darkCol;
          ctx.fillRect(x, y, 2, 2);
        } else if ((h2(x + 5, y) % 11) === 0) {
          ctx.fillStyle = hiCol;
          ctx.fillRect(x, y, 2, 1);
        }
      }
    }

    ctx.fillStyle = darkCol;
    ctx.fillRect(0, 0, 12, h);
    ctx.fillRect(w - 12, 0, 12, h);

    // Vertical stitching down sides
    ctx.fillStyle = hiCol;
    ctx.fillRect(22, 0, 2, h);
    ctx.fillRect(72, 0, 2, h);

    if (ripped) {
      // Torn knee hole showing bare skin & frayed threads
      ctx.fillStyle = '#232024';
      ctx.fillRect(30, 34, 36, 22);
      ctx.fillStyle = skinCol;
      ctx.fillRect(33, 37, 30, 16);
      ctx.fillStyle = '#e8e4da';
      for (let rx = 31; rx < 65; rx += 5) {
        ctx.fillRect(rx, 35, 3, 2);
        ctx.fillRect(rx + 1, 52, 3, 2);
      }
      for (let ry = 40; ry < 50; ry += 4) {
        ctx.fillRect(33, ry, 30, 1);
      }
    }
  });
}

function drawCamoTex() {
  return makePixelTexture(96, 96, (ctx, w, h) => {
    const palette = ['#5a6242', '#3f472e', '#786e4e', '#2d281e'];
    ctx.fillStyle = palette[0];
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 65; i++) {
      const col = palette[(i % 3) + 1];
      const bx = (h2(i, 13) % w);
      const by = (h2(i, 29) % h);
      const bw = 10 + (h2(i, 7) % 18);
      const bh = 6 + (h2(i, 19) % 14);
      ctx.fillStyle = col;
      ctx.fillRect(bx, by, bw, bh);
      if (bx + bw > w) ctx.fillRect(0, by, bx + bw - w, bh);
    }
    // Cargo pocket flap
    ctx.fillStyle = '#2c2b21';
    ctx.fillRect(14, 28, 22, 3);
    ctx.fillRect(60, 28, 22, 3);
    ctx.fillRect(14, 28, 22, 22);
    ctx.fillStyle = '#4c5438';
    ctx.fillRect(16, 31, 18, 17);
  });
}

function buildEnemyTextures(type) {
  if (textureCache.has(type)) return textureCache.get(type);
  let t = null;

  if (type === 'biker') {
    const skin = '#d19268', skinShade = '#ab6e49', skinHi = '#e4ad86';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#4b2d1b', stubble: false });
      // Red patterned bandana across forehead & scalp
      ctx.fillStyle = '#a81f24';
      ctx.fillRect(0, 0, 128, 46);
      ctx.fillStyle = '#cf3034';
      ctx.fillRect(0, 22, 128, 14);
      ctx.fillStyle = '#731114';
      ctx.fillRect(0, 42, 128, 5);
      for (let x = 6; x < 126; x += 14) {
        ctx.fillStyle = '#e8c7b8';
        ctx.fillRect(x, 26, 4, 4);
        ctx.fillRect(x + 6, 32, 2, 2);
      }
      // Thick bushy brown beard & mustache
      ctx.fillStyle = '#4c2c19';
      ctx.fillRect(36, 76, 56, 44);
      ctx.fillStyle = '#381e10';
      ctx.fillRect(42, 92, 44, 30);
      ctx.fillStyle = '#633c24';
      for (let x = 40; x < 86; x += 4) ctx.fillRect(x, 78, 2, 24);
      ctx.fillStyle = '#3d2212';
      ctx.fillRect(48, 79, 32, 8);
      ctx.fillStyle = '#5a3620';
      ctx.fillRect(52, 80, 24, 3);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 128, 128);
      // Chest hair + tribal biker tattoo across bare chest
      ctx.fillStyle = '#4f3322';
      for (let x = 48; x < 80; x += 3) {
        for (let y = 32; y < 86; y += 4) {
          if ((h2(x, y) % 3) === 0) ctx.fillRect(x, y, 2, 2);
        }
      }
      drawTattooCluster(ctx, 64, 54, 16, 12, '#2d3b3f');
      // Open black leather vest on both sides & full back
      ctx.fillStyle = '#1b1b20';
      ctx.fillRect(0, 0, 44, 128);
      ctx.fillRect(84, 0, 44, 128);
      ctx.fillStyle = '#2d2d36';
      ctx.fillRect(38, 0, 8, 128);
      ctx.fillRect(82, 0, 8, 128);
      // Silver studs along vest lapels
      ctx.fillStyle = '#c8d0dc';
      for (let y = 16; y < 118; y += 16) {
        ctx.fillRect(40, y, 4, 4);
        ctx.fillRect(84, y, 4, 4);
      }
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 128, 128);
      drawTattooCluster(ctx, 64, 48, 18, 16, '#2f3d42');
      // Open vest edges
      ctx.fillStyle = '#1b1b20';
      ctx.fillRect(0, 0, 42, 128);
      ctx.fillRect(86, 0, 42, 128);
      // Black leather belt + heavy silver buckle at bottom
      ctx.fillStyle = '#171417';
      ctx.fillRect(0, 102, 128, 26);
      ctx.fillStyle = '#9aa2b0';
      ctx.fillRect(52, 104, 24, 20);
      ctx.fillStyle = '#2b282c';
      ctx.fillRect(57, 109, 14, 10);
    });
    const pelvis = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#3d6385';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#171417';
      ctx.fillRect(0, 0, 96, 16);
      ctx.fillStyle = '#9aa2b0';
      ctx.fillRect(39, 2, 18, 12);
      // Silver hip chain
      ctx.fillStyle = '#cfd6e0';
      for (let i = 0; i < 10; i++) ctx.fillRect(10 + i * 3, 24 + Math.floor(Math.sin(i * 0.5) * 6), 3, 3);
    });
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 96);
      drawTattooCluster(ctx, 48, 46, 22, 18, '#2b393e');
    });
    const forearm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 96);
      drawTattooCluster(ctx, 48, 30, 18, 14, '#2b393e');
      // Spiked black leather wrist bracer
      ctx.fillStyle = '#18181c';
      ctx.fillRect(0, 62, 96, 28);
      ctx.fillStyle = '#d4dbe6';
      for (let x = 8; x < 92; x += 14) ctx.fillRect(x, 72, 6, 6);
    });
    t = {
      head, chest, waist, pelvis,
      armL: arm, armR: arm, forearmL: forearm, forearmR: forearm,
      thighL: drawJeansTex('#3d6385', '#27425c', '#6a90b3', false, skin),
      thighR: drawJeansTex('#3d6385', '#27425c', '#6a90b3', false, skin),
      shinL: drawJeansTex('#3d6385', '#27425c', '#6a90b3', true, skin),
      shinR: drawJeansTex('#3d6385', '#27425c', '#6a90b3', true, skin),
      hand: makePixelTexture(64, 64, (ctx) => { ctx.fillStyle = skin; ctx.fillRect(0, 0, 64, 64); ctx.fillStyle = skinShade; ctx.fillRect(0, 44, 64, 20); }),
      shoe: drawLeatherBootTex('#3b2d22', '#261b14', '#16110d'),
      skinColor: 0xd19268,
      soleColor: 0x1d1c1e,
      bandColor: 0xa81f24
    };
  } else if (type === 'punk') {
    const skin = '#deb08e', skinShade = '#b98562', skinHi = '#efc7a8';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#2d2624', snarl: true });
      // Shaved sides stubble
      for (let y = 18; y < 74; y++) {
        for (let x = 0; x < 128; x++) {
          if (x < 34 || x > 94) {
            if ((h2(x, y) % 3) === 0) {
              ctx.fillStyle = '#5e4b40';
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
      }
      // Magenta mohawk root line along center top
      ctx.fillStyle = '#d6287e';
      ctx.fillRect(54, 0, 20, 26);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Dirty torn beige undershirt
      ctx.fillStyle = '#c9be9e';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#9c312e';
      ctx.fillRect(54, 72, 16, 12); // Grime / paint splatter
      ctx.fillStyle = skin;
      ctx.fillRect(54, 0, 20, 22);
      // Blue distressed denim vest on sides & back
      ctx.fillStyle = '#36587a';
      ctx.fillRect(0, 0, 44, 128);
      ctx.fillRect(84, 0, 44, 128);
      ctx.fillStyle = '#243c54';
      ctx.fillRect(38, 0, 8, 128);
      ctx.fillRect(82, 0, 8, 128);
      // Silver studs & punk patch
      ctx.fillStyle = '#d4dbe6';
      for (let y = 14; y < 110; y += 14) {
        ctx.fillRect(28, y, 4, 4);
        ctx.fillRect(96, y, 4, 4);
      }
      ctx.fillStyle = '#d62839';
      ctx.fillRect(88, 56, 16, 16);
      ctx.fillStyle = '#f5f5f5';
      ctx.fillRect(92, 60, 8, 8);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#c9be9e';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#36587a';
      ctx.fillRect(0, 0, 42, 110);
      ctx.fillRect(86, 0, 42, 110);
      ctx.fillStyle = '#18161a';
      ctx.fillRect(0, 106, 128, 22);
      ctx.fillStyle = '#d4dbe6';
      for (let x = 8; x < 120; x += 14) ctx.fillRect(x, 112, 6, 6);
    });
    const pelvis = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#332925';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#18161a';
      ctx.fillRect(0, 0, 96, 16);
      ctx.fillStyle = '#d4dbe6';
      for (let i = 0; i < 12; i++) ctx.fillRect(8 + i * 3, 26 + Math.floor(Math.sin(i * 0.45) * 9), 3, 3);
    });
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 96);
      drawTattooCluster(ctx, 48, 50, 18, 14, '#2f3d42');
    });
    const forearm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 96);
      // Studded black wristband
      ctx.fillStyle = '#1a181e';
      ctx.fillRect(0, 68, 96, 22);
      ctx.fillStyle = '#dfe5ee';
      for (let x = 6; x < 92; x += 12) ctx.fillRect(x, 76, 5, 5);
    });
    t = {
      head, chest, waist, pelvis,
      armL: arm, armR: arm, forearmL: forearm, forearmR: forearm,
      thighL: drawJeansTex('#332925', '#1f1916', '#54453d', false, skin),
      thighR: drawJeansTex('#332925', '#1f1916', '#54453d', false, skin),
      shinL: drawJeansTex('#332925', '#1f1916', '#54453d', true, skin),
      shinR: drawJeansTex('#332925', '#1f1916', '#54453d', true, skin),
      hand: makePixelTexture(64, 64, (ctx) => {
        ctx.fillStyle = '#1b191e';
        ctx.fillRect(0, 0, 64, 64);
        ctx.fillStyle = '#d4dbe6';
        for (let x = 8; x < 58; x += 14) ctx.fillRect(x, 22, 6, 6);
      }),
      shoe: drawLeatherBootTex('#1f1d22', '#121014', '#3d3a42'),
      skinColor: 0xdeb08e,
      soleColor: 0x161418,
      bandColor: 0xd6287e
    };
  } else if (type === 'hoodie') {
    const skin = '#cf9773', skinShade = '#a6714f', skinHi = '#e3b28e';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#241a15' });
      // Dark hoodie interior framing top/sides & messy brown hair bangs
      ctx.fillStyle = '#2d2a28';
      ctx.fillRect(0, 0, 128, 34);
      ctx.fillRect(0, 0, 32, 128);
      ctx.fillRect(96, 0, 32, 128);
      ctx.fillStyle = '#3d281c';
      ctx.fillRect(36, 26, 56, 14);
      ctx.fillRect(42, 38, 10, 10);
      ctx.fillRect(58, 38, 12, 12);
      ctx.fillRect(76, 38, 8, 9);
      // Black skull balaclava mask over lower face
      ctx.fillStyle = '#19181a';
      ctx.fillRect(28, 72, 72, 56);
      // White skull nose cavity & crisp grinning jaw teeth
      ctx.fillStyle = '#e8e8e4';
      ctx.fillRect(60, 74, 8, 7);
      ctx.fillStyle = '#19181a';
      ctx.fillRect(63, 76, 2, 5);
      // Cheekbone contours
      ctx.fillStyle = '#dcdcd6';
      ctx.fillRect(38, 80, 16, 6);
      ctx.fillRect(74, 80, 16, 6);
      // Jawline & vertical tooth bars
      ctx.fillStyle = '#f0f0ec';
      ctx.fillRect(44, 88, 40, 18);
      ctx.fillStyle = '#19181a';
      ctx.fillRect(44, 96, 40, 2);
      for (let tx = 48; tx < 82; tx += 6) {
        ctx.fillRect(tx, 88, 2, 18);
      }
      ctx.fillStyle = '#19181a';
      ctx.fillRect(44, 106, 40, 22);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#383432';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#272423';
      ctx.fillRect(0, 0, 22, 128);
      ctx.fillRect(106, 0, 22, 128);
      ctx.fillStyle = '#4a4542';
      ctx.fillRect(42, 26, 44, 52);
      // Fabric creases
      ctx.fillStyle = '#242120';
      for (let i = 0; i < 20; i++) {
        ctx.fillRect(30 + i, 56 + Math.floor(i * 0.4), 3, 2);
        ctx.fillRect(96 - i, 56 + Math.floor(i * 0.4), 3, 2);
      }
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#383432';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#2b2826';
      // Front kangaroo pocket
      ctx.fillRect(34, 42, 60, 44);
      ctx.fillStyle = '#474240';
      ctx.fillRect(38, 46, 52, 36);
      // Ribbed bottom hem
      ctx.fillStyle = '#242120';
      ctx.fillRect(0, 104, 128, 24);
    });
    const pelvis = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#685f4b';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#2b2620';
      ctx.fillRect(0, 0, 96, 12);
    });
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#383432';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#262321';
      ctx.fillRect(0, 74, 96, 22);
    });
    const forearmWrap = drawClothWrapTex('#dcd4bd', '#a89f88', '#f2ecdb', false);
    const cargo = drawJeansTex('#685f4b', '#494233', '#847961', false, skin);
    const cargoRight = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#685f4b';
      ctx.fillRect(0, 0, 96, 96);
      // Dark tactical thigh holster straps
      ctx.fillStyle = '#22201d';
      ctx.fillRect(0, 24, 96, 10);
      ctx.fillRect(0, 56, 96, 10);
      ctx.fillRect(58, 20, 20, 50);
    });
    t = {
      head, chest, waist, pelvis,
      armL: arm, armR: arm, forearmL: forearmWrap, forearmR: forearmWrap,
      thighL: cargo, thighR: cargoRight, shinL: cargo, shinR: cargo,
      hand: forearmWrap,
      shoe: drawLeatherBootTex('#4e3b2b', '#33261b', '#221811'),
      skinColor: 0xcf9773,
      soleColor: 0x1e1a18,
      bandColor: 0x2d2a28
    };
  } else if (type === 'brute') {
    const skin = '#cf926b', skinShade = '#a66d4a', skinHi = '#e4af8b';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#4a3529', stubble: true, stubbleColor: '#5c4b41', scar: true });
      // Subtle bald scalp highlight
      ctx.fillStyle = '#ebb995';
      ctx.fillRect(46, 16, 36, 16);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 128, 128);
      // Off-white dirty ribbed tank top
      ctx.fillStyle = '#d4ceb8';
      ctx.fillRect(36, 30, 56, 98);
      // Tank straps over shoulders
      ctx.fillRect(36, 0, 14, 34);
      ctx.fillRect(78, 0, 14, 34);
      // Back coverage
      ctx.fillRect(0, 30, 22, 98);
      ctx.fillRect(106, 30, 22, 98);
      // Subtle rib lines & dirt stains
      ctx.fillStyle = '#bdb59d';
      for (let x = 38; x < 90; x += 6) ctx.fillRect(x, 34, 2, 94);
      ctx.fillStyle = '#998b70';
      ctx.fillRect(58, 74, 18, 14);
      ctx.fillRect(44, 96, 12, 10);
      // Muscular chest shadow on bare collarbone
      ctx.fillStyle = skinShade;
      ctx.fillRect(52, 22, 24, 6);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#d4ceb8';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#bdb59d';
      for (let x = 4; x < 124; x += 6) ctx.fillRect(x, 0, 2, 104);
      ctx.fillStyle = '#998b70';
      ctx.fillRect(48, 38, 28, 18);
      // Thick brown leather belt with heavy silver buckle
      ctx.fillStyle = '#472c1a';
      ctx.fillRect(0, 102, 128, 26);
      ctx.fillStyle = '#b4bcc9';
      ctx.fillRect(50, 104, 28, 22);
      ctx.fillStyle = '#3d2415';
      ctx.fillRect(56, 110, 16, 10);
    });
    const pelvis = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#625646';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#472c1a';
      ctx.fillRect(0, 0, 96, 16);
      ctx.fillStyle = '#b4bcc9';
      ctx.fillRect(38, 2, 20, 12);
    });
    const bareArm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = skinShade;
      ctx.fillRect(0, 0, 14, 96);
      ctx.fillRect(82, 0, 14, 96);
      ctx.fillStyle = '#a6574c';
      ctx.fillRect(40, 30, 14, 2);
      ctx.fillRect(52, 62, 10, 2);
    });
    const wrapForearm = drawClothWrapTex('#dcd5be', '#a69e85', '#f4efe0', false);
    const wrapKnuckle = drawClothWrapTex('#dcd5be', '#a69e85', '#f4efe0', true);
    const workPant = drawJeansTex('#625646', '#42392d', '#7c6e5b', false, skin);
    t = {
      head, chest, waist, pelvis,
      armL: bareArm, armR: bareArm, forearmL: wrapForearm, forearmR: wrapForearm,
      thighL: workPant, thighR: workPant, shinL: workPant, shinR: workPant,
      hand: wrapKnuckle,
      shoe: drawLeatherBootTex('#7d4f28', '#523217', '#3a2210', '#8f96a3'),
      skinColor: 0xcf926b,
      soleColor: 0x26211e,
      bandColor: 0xcf926b
    };
  } else if (type === 'flannel') {
    const skin = '#d39770', skinShade = '#ab704c', skinHi = '#e8b38f';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#2e2017', stubble: true, stubbleColor: '#4f3a2e' });
      // Dark brown shaggy hairline & sideburns
      ctx.fillStyle = '#2d1e15';
      ctx.fillRect(0, 0, 128, 34);
      ctx.fillRect(0, 28, 36, 56);
      ctx.fillRect(92, 28, 36, 56);
    });
    const drawPlaid = (ctx, w, h, startX = 0, endX = w) => {
      ctx.fillStyle = '#8d3f26';
      ctx.fillRect(startX, 0, endX - startX, h);
      for (let x = startX; x < endX; x += 16) {
        ctx.fillStyle = '#241814';
        ctx.fillRect(x, 0, 5, h);
        ctx.fillStyle = '#b9693b';
        ctx.fillRect(x + 8, 0, 3, h);
      }
      for (let y = 0; y < h; y += 16) {
        ctx.fillStyle = 'rgba(28, 18, 14, 0.72)';
        ctx.fillRect(startX, y, endX - startX, 5);
        ctx.fillStyle = 'rgba(218, 152, 86, 0.55)';
        ctx.fillRect(startX, y + 8, endX - startX, 2);
      }
    };
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Torn dirty beige undershirt in front center
      ctx.fillStyle = '#c9bf9d';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = skin;
      ctx.fillRect(54, 0, 20, 22);
      // Open plaid flannel sides + back
      drawPlaid(ctx, 128, 128, 0, 44);
      drawPlaid(ctx, 128, 128, 84, 128);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#c9bf9d';
      ctx.fillRect(0, 0, 128, 128);
      // Ragged frayed bottom shirt hem
      ctx.fillStyle = '#8d8165';
      for (let x = 44; x < 84; x += 6) ctx.fillRect(x, 114, 3, 14);
      drawPlaid(ctx, 128, 128, 0, 44);
      drawPlaid(ctx, 128, 128, 84, 128);
    });
    const pelvis = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#314b69';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#241c16';
      ctx.fillRect(0, 0, 96, 12);
    });
    const arm = makePixelTexture(96, 96, (ctx) => {
      drawPlaid(ctx, 96, 96, 0, 96);
      ctx.fillStyle = '#241814';
      ctx.fillRect(0, 82, 96, 14);
    });
    const forearm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = skinShade;
      ctx.fillRect(0, 0, 12, 96);
      ctx.fillRect(84, 0, 12, 96);
    });
    const wrap = drawClothWrapTex('#ebe5d5', '#b8ae96', '#ffffff', false);
    const denim = drawJeansTex('#314b69', '#1e3045', '#557396', false, skin);
    t = {
      head, chest, waist, pelvis,
      armL: arm, armR: arm, forearmL: forearm, forearmR: forearm,
      thighL: denim, thighR: denim, shinL: denim, shinR: denim,
      hand: wrap,
      shoe: drawLeatherBootTex('#7d674d', '#544330', '#f2efe6', '#e8e6de'),
      skinColor: 0xd39770,
      soleColor: 0xd4d0c5,
      bandColor: 0x2d1e15
    };
  } else if (type === 'thug') {
    // 'thug' — South Side Street Thug (backward cap, gold chain, bomber jacket, baggy jeans)
    const skin = '#8f5d3e', skinShade = '#6b4229', skinHi = '#aa7452';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#1b1412', stubble: true, stubbleColor: '#2c1f1a', snarl: true });
      // Dark bandana / cap band across forehead
      ctx.fillStyle = '#201e24';
      ctx.fillRect(0, 0, 128, 42);
      ctx.fillStyle = '#7c2026';
      ctx.fillRect(0, 32, 128, 10);
      // Goatee stubble
      ctx.fillStyle = '#1f1613';
      ctx.fillRect(48, 86, 32, 26);
      ctx.fillStyle = '#33241f';
      ctx.fillRect(52, 88, 24, 6);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // White ribbed tank top underneath
      ctx.fillStyle = '#e6e2d6';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#ccc7b8';
      for (let x = 44; x < 84; x += 6) ctx.fillRect(x, 20, 2, 108);
      ctx.fillStyle = skin;
      ctx.fillRect(48, 0, 32, 26);
      // Painted gold chain links draping over collarbone
      ctx.fillStyle = '#f4c430';
      for (let i = 0; i < 11; i++) {
        const cx = 44 + i * 4;
        const cy = 24 + Math.round(Math.sin((i / 10) * Math.PI) * 20);
        ctx.fillRect(cx, cy, 3, 5);
      }
      ctx.fillStyle = '#b88614';
      ctx.fillRect(60, 48, 8, 10);
      // Open charcoal/maroon puffy bomber jacket on sides & back
      ctx.fillStyle = '#2c2930';
      ctx.fillRect(0, 0, 44, 128);
      ctx.fillRect(84, 0, 44, 128);
      ctx.fillStyle = '#6e2329';
      ctx.fillRect(0, 16, 36, 94);
      ctx.fillRect(92, 16, 36, 94);
      // Horizontal bomber quilting
      ctx.fillStyle = '#1b191f';
      for (let y = 24; y < 116; y += 22) {
        ctx.fillRect(0, y, 42, 3);
        ctx.fillRect(86, y, 42, 3);
      }
      // Bomber zipper lapels
      ctx.fillStyle = '#c4ccd6';
      ctx.fillRect(40, 8, 3, 120);
      ctx.fillRect(85, 8, 3, 120);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      // White tank base
      ctx.fillStyle = '#e6e2d6';
      ctx.fillRect(0, 0, 128, 82);
      // Open bomber hem & ribbed waistband
      ctx.fillStyle = '#2c2930';
      ctx.fillRect(0, 0, 42, 74);
      ctx.fillRect(86, 0, 42, 74);
      ctx.fillStyle = '#1b191f';
      ctx.fillRect(0, 62, 42, 14);
      ctx.fillRect(86, 62, 42, 14);
      // Plaid boxer edge peeking above sagging jeans
      ctx.fillStyle = '#3b6485';
      ctx.fillRect(0, 78, 128, 18);
      ctx.fillStyle = '#d9e0e6';
      for (let x = 0; x < 128; x += 12) ctx.fillRect(x, 78, 3, 18);
      // Heavy studded leather belt
      ctx.fillStyle = '#181518';
      ctx.fillRect(0, 96, 128, 32);
      ctx.fillStyle = '#d4dbe6';
      for (let x = 8; x < 120; x += 14) ctx.fillRect(x, 108, 6, 6);
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(52, 100, 24, 22);
      ctx.fillStyle = '#2b2418';
      ctx.fillRect(57, 105, 14, 12);
    });
    const baggyDenim = drawJeansTex('#2a303b', '#191d24', '#4a5363', false, skin);
    const arm = makePixelTexture(96, 96, (ctx) => {
      // Dark bomber jacket sleeve
      ctx.fillStyle = '#2c2930';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#6e2329';
      ctx.fillRect(0, 12, 96, 62);
      ctx.fillStyle = '#1b191f';
      ctx.fillRect(0, 38, 96, 4);
      ctx.fillRect(0, 78, 96, 18);
    });
    const forearm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = skinShade;
      ctx.fillRect(0, 0, 12, 96);
      ctx.fillRect(84, 0, 12, 96);
      drawTattooCluster(ctx, 48, 42, 18, 16, '#1f262b');
    });
    const wrap = drawClothWrapTex('#ebe5d5', '#b5ac94', '#ffffff', false);
    const sneaker = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#232228';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#8f2428';
      ctx.fillRect(0, 36, 96, 16);
      ctx.fillStyle = '#e6e3da';
      ctx.fillRect(0, 74, 96, 22);
      ctx.fillStyle = '#f0eee8';
      for (let y = 12; y < 52; y += 8) ctx.fillRect(36, y, 24, 3);
      ctx.fillStyle = '#141318';
      ctx.fillRect(0, 88, 96, 8);
    });
    t = {
      head, chest, waist, pelvis: baggyDenim,
      armL: arm, armR: arm, forearmL: forearm, forearmR: forearm,
      thighL: baggyDenim, thighR: baggyDenim, shinL: baggyDenim, shinR: baggyDenim,
      hand: wrap,
      shoe: sneaker,
      skinColor: 0x8f5d3e,
      soleColor: 0xe6e3da,
      bandColor: 0x7c2026
    };
  } else if (type === 'loader') {
    // 'loader' — Warehouse Dock Loader (hard hat, high-vis vest, tool belt, work gloves)
    const skin = '#cf9670', skinShade = '#a6704c', skinHi = '#e3b18c';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#3a2b22', stubble: true, stubbleColor: '#524036', scar: true, snarl: true });
      // Hard hat shadow & strap band along forehead
      ctx.fillStyle = '#24211c';
      ctx.fillRect(0, 0, 128, 36);
      ctx.fillStyle = '#f2b705';
      ctx.fillRect(0, 0, 128, 28);
      ctx.fillStyle = '#a87c04';
      ctx.fillRect(0, 28, 128, 6);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Dark charcoal work henley underneath
      ctx.fillStyle = '#2f343b';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = skin;
      ctx.fillRect(48, 0, 32, 24);
      // Bright high-vis orange/amber safety vest
      ctx.fillStyle = '#e86a17';
      ctx.fillRect(0, 14, 128, 114);
      ctx.fillRect(22, 0, 28, 22);
      ctx.fillRect(78, 0, 28, 22);
      // Open vest center strip showing charcoal shirt & zipper
      ctx.fillStyle = '#2f343b';
      ctx.fillRect(50, 14, 28, 114);
      ctx.fillStyle = '#8b949e';
      ctx.fillRect(62, 14, 4, 114);
      // Crisp silver-white reflective stripes (horizontal + vertical)
      ctx.fillStyle = '#e8edf2';
      ctx.fillRect(0, 62, 50, 14);
      ctx.fillRect(78, 62, 50, 14);
      ctx.fillRect(0, 96, 50, 14);
      ctx.fillRect(78, 96, 50, 14);
      ctx.fillRect(26, 12, 12, 116);
      ctx.fillRect(90, 12, 12, 116);
      ctx.fillStyle = '#aeb8c2';
      ctx.fillRect(0, 68, 50, 2);
      ctx.fillRect(78, 68, 50, 2);
      ctx.fillRect(0, 102, 50, 2);
      ctx.fillRect(78, 102, 50, 2);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      // Lower vest hem
      ctx.fillStyle = '#e86a17';
      ctx.fillRect(0, 0, 128, 84);
      ctx.fillStyle = '#2f343b';
      ctx.fillRect(50, 0, 28, 84);
      ctx.fillStyle = '#e8edf2';
      ctx.fillRect(0, 28, 50, 14);
      ctx.fillRect(78, 28, 50, 14);
      // Heavy brown leather industrial tool belt + steel buckle
      ctx.fillStyle = '#4f321c';
      ctx.fillRect(0, 82, 128, 46);
      ctx.fillStyle = '#362112';
      ctx.fillRect(10, 88, 24, 34);
      ctx.fillRect(94, 88, 24, 34);
      ctx.fillStyle = '#b8c0c9';
      ctx.fillRect(50, 90, 28, 24);
      ctx.fillStyle = '#3b2617';
      ctx.fillRect(56, 96, 16, 12);
    });
    const workPants = drawJeansTex('#353b42', '#22262b', '#545d66', false, skin);
    const arm = makePixelTexture(96, 96, (ctx) => {
      // Rolled dark charcoal work henley sleeve
      ctx.fillStyle = '#2f343b';
      ctx.fillRect(0, 0, 96, 68);
      ctx.fillStyle = '#1f2328';
      ctx.fillRect(0, 62, 96, 10);
      ctx.fillStyle = skin;
      ctx.fillRect(0, 72, 96, 24);
    });
    const forearm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = skinShade;
      ctx.fillRect(0, 0, 12, 96);
      ctx.fillRect(84, 0, 12, 96);
      // Dark industrial wrist tape
      ctx.fillStyle = '#24272b';
      ctx.fillRect(0, 70, 96, 22);
    });
    const workGlove = makePixelTexture(64, 64, (ctx) => {
      ctx.fillStyle = '#c9973e';
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillStyle = '#8f6722';
      ctx.fillRect(0, 42, 64, 22);
      ctx.fillStyle = '#e0b35c';
      ctx.fillRect(8, 12, 48, 12);
    });
    t = {
      head, chest, waist, pelvis: workPants,
      armL: arm, armR: arm, forearmL: forearm, forearmR: forearm,
      thighL: workPants, thighR: workPants, shinL: workPants, shinR: workPants,
      hand: workGlove,
      shoe: drawLeatherBootTex('#5c3c22', '#3b2514', '#26180d', '#9ba3ad'),
      skinColor: 0xcf9670,
      soleColor: 0x1d1c1e,
      bandColor: 0xf2b705
    };
  } else if (type === 'skater') {
    // 'skater' — Neon Vandal Skater (teal/coral windbreaker, cyan goggles, respirator, aluminum bat)
    const skin = '#e2b08b', skinShade = '#bd8562', skinHi = '#f3caab';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#25313a', eyeColor: '#144452' });
      // Dark hair under backward teal cap rim
      ctx.fillStyle = '#1b2630';
      ctx.fillRect(0, 0, 128, 34);
      ctx.fillStyle = '#1fb6aa';
      ctx.fillRect(0, 14, 128, 14);
      // Cyan visor goggles strap & rim
      ctx.fillStyle = '#0d1a22';
      ctx.fillRect(0, 44, 128, 22);
      ctx.fillStyle = '#00e5ff';
      ctx.fillRect(36, 48, 56, 14);
      ctx.fillStyle = '#9cf8ff';
      ctx.fillRect(42, 50, 18, 4);
      ctx.fillRect(72, 50, 12, 3);
      // Half-face street respirator with coral trim
      ctx.fillStyle = '#262930';
      ctx.fillRect(34, 76, 60, 44);
      ctx.fillStyle = '#ff5c8a';
      ctx.fillRect(46, 84, 36, 12);
      ctx.fillStyle = '#1fb6aa';
      ctx.fillRect(54, 96, 20, 14);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // 90s teal & coral chevron color-block windbreaker
      ctx.fillStyle = '#189e93';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#ff5c8a';
      for (let y = 26; y < 86; y++) {
        const w = Math.max(8, 128 - Math.abs(y - 56) * 2.2);
        ctx.fillRect(64 - w / 2, y, w, 2);
      }
      ctx.fillStyle = '#1e242c';
      ctx.fillRect(0, 74, 128, 54);
      // Crisp white chevron stripe + central zip
      ctx.fillStyle = '#f2f7f9';
      ctx.fillRect(10, 68, 108, 6);
      ctx.fillRect(61, 0, 6, 128);
      // Graffiti neon yellow splatter accent
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(20, 32, 8, 8);
      ctx.fillRect(28, 38, 6, 6);
      ctx.fillRect(94, 48, 10, 6);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#1e242c';
      ctx.fillRect(0, 0, 128, 128);
      // Spray-paint splatters
      ctx.fillStyle = '#00e5ff';
      ctx.fillRect(18, 22, 10, 10);
      ctx.fillStyle = '#ff5c8a';
      ctx.fillRect(88, 34, 12, 8);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(48, 52, 8, 8);
      // Utility strap belt with cyan buckle
      ctx.fillStyle = '#12151a';
      ctx.fillRect(0, 92, 128, 28);
      ctx.fillStyle = '#00e5ff';
      ctx.fillRect(52, 96, 24, 20);
      ctx.fillStyle = '#1b2026';
      ctx.fillRect(58, 101, 12, 10);
    });
    const jogger = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#252932';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#1a1d24';
      ctx.fillRect(0, 0, 14, 96);
      ctx.fillRect(82, 0, 14, 96);
      // Coral side stripe
      ctx.fillStyle = '#ff5c8a';
      ctx.fillRect(16, 0, 8, 96);
      ctx.fillRect(72, 0, 8, 96);
      // Cuffed elastic ankle band
      ctx.fillStyle = '#14171c';
      ctx.fillRect(0, 80, 96, 16);
    });
    const armLeft = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#189e93';
      ctx.fillRect(0, 0, 96, 44);
      ctx.fillStyle = '#ff5c8a';
      ctx.fillRect(0, 44, 96, 24);
      ctx.fillStyle = '#1e242c';
      ctx.fillRect(0, 68, 96, 28);
    });
    const armRight = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#189e93';
      ctx.fillRect(0, 0, 96, 56);
      ctx.fillStyle = '#f2f7f9';
      ctx.fillRect(0, 56, 96, 12);
      ctx.fillStyle = skin;
      ctx.fillRect(0, 68, 96, 28);
    });
    const forearmLeft = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#1e242c';
      ctx.fillRect(0, 0, 96, 68);
      ctx.fillStyle = '#00e5ff';
      ctx.fillRect(0, 68, 96, 16);
      ctx.fillStyle = skin;
      ctx.fillRect(0, 84, 96, 12);
    });
    const forearmRight = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 96);
      // White elbow pad & cyan grip tape
      ctx.fillStyle = '#e8eef2';
      ctx.fillRect(20, 6, 56, 24);
      ctx.fillStyle = '#ff5c8a';
      ctx.fillRect(0, 66, 96, 20);
    });
    const skateShoe = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#1b1d24';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#00e5ff';
      ctx.fillRect(0, 42, 96, 14);
      ctx.fillStyle = '#ff5c8a';
      ctx.fillRect(10, 56, 76, 8);
      ctx.fillStyle = '#f2f5f7';
      ctx.fillRect(0, 72, 96, 24);
      ctx.fillRect(28, 56, 40, 20);
      ctx.fillStyle = '#14161a';
      ctx.fillRect(0, 90, 96, 6);
    });
    t = {
      head, chest, waist, pelvis: jogger,
      armL: armLeft, armR: armRight, forearmL: forearmLeft, forearmR: forearmRight,
      thighL: jogger, thighR: jogger, shinL: jogger, shinR: jogger,
      hand: drawClothWrapTex('#1d222b', '#12151a', '#00e5ff', false),
      shoe: skateShoe,
      skinColor: 0xe2b08b,
      soleColor: 0xf2f5f7,
      bandColor: 0x00e5ff
    };
  } else if (type === 'welder') {
    // 'welder' — Harbor Rivet Welder (welding hood, scorched leather apron, hatch shield, pipe wrench)
    const skin = '#c98e68', skinShade = '#9d6847', skinHi = '#e0aa84';
    const head = makePixelTexture(128, 128, (ctx) => {
      // Dark gunmetal steel welding hood enveloping head
      ctx.fillStyle = '#2d3238';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#434a54';
      ctx.fillRect(16, 12, 96, 88);
      // Glowing amber visor slit
      ctx.fillStyle = '#17191c';
      ctx.fillRect(24, 46, 80, 22);
      ctx.fillStyle = '#ffaa22';
      ctx.fillRect(30, 51, 68, 12);
      ctx.fillStyle = '#ffe588';
      ctx.fillRect(36, 53, 30, 4);
      // Corner rivets
      ctx.fillStyle = '#a6b0bc';
      ctx.fillRect(22, 22, 6, 6);
      ctx.fillRect(100, 22, 6, 6);
      ctx.fillRect(22, 82, 6, 6);
      ctx.fillRect(100, 82, 6, 6);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Slate industrial work shirt
      ctx.fillStyle = '#3b424d';
      ctx.fillRect(0, 0, 128, 128);
      // Heavy scorched brown/copper leather welding apron
      ctx.fillStyle = '#6e3d20';
      ctx.fillRect(18, 22, 92, 106);
      ctx.fillStyle = '#8c4f2b';
      ctx.fillRect(28, 28, 72, 92);
      // Leather harness straps & steel buckles
      ctx.fillStyle = '#3a2214';
      ctx.fillRect(28, 0, 16, 36);
      ctx.fillRect(84, 0, 16, 36);
      ctx.fillStyle = '#b8c2cf';
      ctx.fillRect(28, 26, 16, 10);
      ctx.fillRect(84, 26, 16, 10);
      // Weld scorch marks
      ctx.fillStyle = '#382018';
      ctx.fillRect(46, 54, 22, 14);
      ctx.fillRect(66, 86, 18, 16);
      // Warning chevron pocket patch
      ctx.fillStyle = '#d99b1e';
      ctx.fillRect(36, 74, 26, 12);
      ctx.fillStyle = '#1b1d20';
      ctx.fillRect(42, 74, 6, 12);
      ctx.fillRect(54, 74, 6, 12);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#6e3d20';
      ctx.fillRect(0, 0, 128, 100);
      ctx.fillStyle = '#8c4f2b';
      ctx.fillRect(14, 0, 100, 92);
      ctx.fillStyle = '#2d3238';
      ctx.fillRect(0, 94, 128, 34);
      ctx.fillStyle = '#c8d2de';
      ctx.fillRect(50, 98, 28, 24);
      ctx.fillStyle = '#404650';
      ctx.fillRect(56, 104, 16, 12);
    });
    const slatePants = drawJeansTex('#353d47', '#20262e', '#525c69', false, skin);
    const armLeft = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#3b424d';
      ctx.fillRect(0, 0, 96, 96);
      // Copper-riveted armor sleeve plate
      ctx.fillStyle = '#9c5c30';
      ctx.fillRect(10, 12, 76, 52);
      ctx.fillStyle = '#cfd6e0';
      ctx.fillRect(16, 18, 6, 6);
      ctx.fillRect(74, 18, 6, 6);
      ctx.fillRect(16, 52, 6, 6);
      ctx.fillRect(74, 52, 6, 6);
    });
    const armRight = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#3b424d';
      ctx.fillRect(0, 0, 96, 68);
      ctx.fillStyle = '#262b33';
      ctx.fillRect(0, 68, 96, 28);
    });
    const gauntlet = makePixelTexture(96, 96, (ctx) => {
      // Heavy crimson heat-resistant welding gauntlet
      ctx.fillStyle = '#8f2920';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#b83c30';
      ctx.fillRect(14, 10, 68, 72);
      ctx.fillStyle = '#d9a441';
      ctx.fillRect(0, 18, 96, 8);
      ctx.fillRect(0, 74, 96, 8);
    });
    const greaveShin = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#353d47';
      ctx.fillRect(0, 0, 96, 96);
      // Bolted steel shin plate
      ctx.fillStyle = '#5a6370';
      ctx.fillRect(18, 14, 60, 70);
      ctx.fillStyle = '#3b424d';
      ctx.fillRect(24, 22, 48, 54);
      ctx.fillStyle = '#d9e2ec';
      ctx.fillRect(22, 18, 5, 5);
      ctx.fillRect(69, 18, 5, 5);
      ctx.fillRect(22, 74, 5, 5);
      ctx.fillRect(69, 74, 5, 5);
    });
    t = {
      head, chest, waist, pelvis: slatePants,
      armL: armLeft, armR: armRight, forearmL: gauntlet, forearmR: gauntlet,
      thighL: slatePants, thighR: slatePants, shinL: greaveShin, shinR: greaveShin,
      hand: gauntlet,
      shoe: drawLeatherBootTex('#3b322b', '#221c18', '#141210', '#96a0ac'),
      skinColor: 0xc98e68,
      soleColor: 0x1a191b,
      bandColor: 0xffaa22
    };
  } else if (type === 'spark') {
    // 'spark' — Volt Acrobat (midnight-indigo tech vest, cyan circuit piping, twin arc-stun batons)
    const skin = '#d9a585', skinShade = '#b27b5b', skinHi = '#edc0a3';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#1a1e38', eyeColor: '#00b8e6' });
      // Dark indigo swept hair
      ctx.fillStyle = '#1f1d3b';
      ctx.fillRect(0, 0, 128, 38);
      ctx.fillRect(0, 28, 34, 42);
      ctx.fillRect(94, 28, 34, 42);
      // Glowing neon-cyan cheek streak paint
      ctx.fillStyle = '#00f5ff';
      ctx.fillRect(36, 70, 20, 4);
      ctx.fillRect(72, 70, 20, 4);
      ctx.fillStyle = '#ff2a85';
      ctx.fillRect(38, 75, 14, 3);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Crisp white compression undershirt
      ctx.fillStyle = '#e8ecf2';
      ctx.fillRect(0, 0, 128, 128);
      // Cropped midnight-indigo tech-vest
      ctx.fillStyle = '#2d236b';
      ctx.fillRect(0, 0, 128, 102);
      ctx.fillStyle = '#4b38b3';
      ctx.fillRect(22, 16, 84, 74);
      // Glowing electric-cyan circuit piping
      ctx.fillStyle = '#00f5ff';
      ctx.fillRect(20, 16, 4, 78);
      ctx.fillRect(104, 16, 4, 78);
      ctx.fillRect(42, 42, 44, 4);
      ctx.fillRect(62, 16, 4, 62);
      ctx.fillStyle = '#ff2a85';
      ctx.fillRect(54, 48, 20, 12);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#e8ecf2';
      ctx.fillRect(0, 0, 128, 52);
      ctx.fillStyle = '#1e1c36';
      ctx.fillRect(0, 52, 128, 76);
      ctx.fillStyle = '#00f5ff';
      ctx.fillRect(0, 88, 128, 6);
      ctx.fillStyle = '#ff2a85';
      ctx.fillRect(50, 82, 28, 20);
    });
    const parkourPants = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#1e2038';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#33365e';
      ctx.fillRect(20, 0, 56, 96);
      // Magenta thigh/harness straps & cyan accents
      ctx.fillStyle = '#ff2a85';
      ctx.fillRect(0, 28, 96, 10);
      ctx.fillStyle = '#00f5ff';
      ctx.fillRect(18, 0, 4, 96);
      ctx.fillRect(74, 0, 4, 96);
    });
    const sparkShin = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#1e2038';
      ctx.fillRect(0, 0, 96, 96);
      // Cyan knee plate
      ctx.fillStyle = '#00f5ff';
      ctx.fillRect(24, 10, 48, 24);
      ctx.fillStyle = '#1c2c44';
      ctx.fillRect(30, 14, 36, 16);
      // Wraps above ankle
      ctx.fillStyle = '#383d66';
      ctx.fillRect(0, 68, 96, 28);
    });
    const sleeve = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#1d1c33';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#00f5ff';
      ctx.fillRect(0, 32, 96, 8);
      ctx.fillRect(0, 68, 96, 8);
    });
    const tabiShoe = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#1a1b2e';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#00f5ff';
      ctx.fillRect(0, 54, 96, 12);
      ctx.fillStyle = '#ff2a85';
      ctx.fillRect(32, 24, 32, 16);
      ctx.fillStyle = '#dce6f2';
      ctx.fillRect(0, 76, 96, 20);
    });
    t = {
      head, chest, waist, pelvis: parkourPants,
      armL: sleeve, armR: sleeve, forearmL: sleeve, forearmR: sleeve,
      thighL: parkourPants, thighR: parkourPants, shinL: sparkShin, shinR: sparkShin,
      hand: drawClothWrapTex('#242742', '#151729', '#00f5ff', false),
      shoe: tabiShoe,
      skinColor: 0xd9a585,
      soleColor: 0xdce6f2,
      bandColor: 0xff2a85
    };
  } else if (type === 'ronin') {
    // 'ronin' — Crimson Kensei (lacquered Oni half-mask, silver topknot, haori & hakama, crimson katana)
    const skin = '#d8ae8d', skinShade = '#ad7e5d', skinHi = '#ecc5a7';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#c8cfd9', eyeColor: '#1a1214', scar: true });
      // Silver-white hairline
      ctx.fillStyle = '#dce3eb';
      ctx.fillRect(0, 0, 128, 34);
      ctx.fillStyle = '#a4b0bf';
      ctx.fillRect(0, 26, 128, 8);
      // Ivory & crimson lacquered Oni half-mask over lower face
      ctx.fillStyle = '#efe9dc';
      ctx.fillRect(26, 72, 76, 54);
      ctx.fillStyle = '#9e1b2d';
      ctx.fillRect(30, 82, 68, 22);
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(30, 74, 68, 4);
      ctx.fillRect(30, 106, 68, 4);
      // Painted fangs
      ctx.fillStyle = '#efe9dc';
      ctx.fillRect(42, 86, 6, 14);
      ctx.fillRect(80, 86, 6, 14);
      ctx.fillStyle = '#1d1618';
      ctx.fillRect(54, 90, 20, 6);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Deep crimson inner Syndicate vest
      ctx.fillStyle = '#8e1828';
      ctx.fillRect(0, 0, 128, 128);
      // Gold diamond Syndicate crest centered on chest
      ctx.fillStyle = '#f4c430';
      for (let i = 0; i < 16; i++) {
        ctx.fillRect(64 - i, 42 + i, i * 2, 2);
        ctx.fillRect(64 - (15 - i), 58 + i, (15 - i) * 2, 2);
      }
      ctx.fillStyle = '#1a1920';
      ctx.fillRect(60, 54, 8, 8);
      // Open charcoal tailored haori lapels & back
      ctx.fillStyle = '#242329';
      ctx.fillRect(0, 0, 40, 128);
      ctx.fillRect(88, 0, 40, 128);
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(38, 0, 4, 128);
      ctx.fillRect(86, 0, 4, 128);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#242329';
      ctx.fillRect(0, 0, 128, 128);
      // Broad gold & crimson woven obi sash
      ctx.fillStyle = '#9e1b2d';
      ctx.fillRect(0, 46, 128, 56);
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(0, 56, 128, 8);
      ctx.fillRect(0, 84, 128, 8);
      ctx.fillStyle = '#1a181f';
      ctx.fillRect(46, 48, 36, 52);
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(54, 62, 20, 24);
    });
    const hakama = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#222128';
      ctx.fillRect(0, 0, 96, 96);
      // Crisp pleated vertical folds
      ctx.fillStyle = '#33313d';
      for (let x = 8; x < 96; x += 16) ctx.fillRect(x, 0, 6, 96);
      ctx.fillStyle = '#9e1b2d';
      ctx.fillRect(0, 0, 96, 10);
    });
    const hakamaShin = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#222128';
      ctx.fillRect(0, 0, 96, 48);
      // Crimson shin bindings
      ctx.fillStyle = '#8e1828';
      ctx.fillRect(0, 48, 96, 48);
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(0, 58, 96, 4);
      ctx.fillRect(0, 78, 96, 4);
    });
    const haoriArm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#242329';
      ctx.fillRect(0, 0, 96, 76);
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(0, 72, 96, 8);
      ctx.fillStyle = '#8e1828';
      ctx.fillRect(0, 80, 96, 16);
    });
    const wrapForearm = drawClothWrapTex('#ebe4d8', '#b8aea0', '#9e1b2d', false);
    const tabiBoot = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#1c1b20';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#9e1b2d';
      ctx.fillRect(0, 26, 96, 12);
      ctx.fillStyle = '#e8e2d5';
      ctx.fillRect(0, 76, 96, 20);
    });
    t = {
      head, chest, waist, pelvis: hakama,
      armL: haoriArm, armR: haoriArm, forearmL: wrapForearm, forearmR: wrapForearm,
      thighL: hakama, thighR: hakama, shinL: hakamaShin, shinR: hakamaShin,
      hand: drawClothWrapTex('#8e1828', '#5e0f1a', '#f4c430', false),
      shoe: tabiBoot,
      skinColor: 0xd8ae8d,
      soleColor: 0xe8e2d5,
      bandColor: 0x9e1b2d
    };
  } else if (type === 'pyro') {
    // 'pyro' — Slag Demolitionist (gas mask, orange goggles, caution stripe vest, fire flasks & crowbar)
    const skin = '#b88668', skinShade = '#8f6147', skinHi = '#cf9e80';
    const head = makePixelTexture(128, 128, (ctx) => {
      // Soot-darkened tactical balaclava
      ctx.fillStyle = '#242622';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#363830';
      ctx.fillRect(20, 14, 88, 36);
      // Glowing orange dual gas-mask goggles
      ctx.fillStyle = '#171815';
      ctx.fillRect(28, 46, 72, 26);
      ctx.fillStyle = '#ff6b1a';
      ctx.fillRect(36, 51, 22, 16);
      ctx.fillRect(70, 51, 22, 16);
      ctx.fillStyle = '#ffd27a';
      ctx.fillRect(40, 53, 8, 5);
      ctx.fillRect(74, 53, 8, 5);
      // Brass/charcoal gas-mask respirator frame
      ctx.fillStyle = '#403f38';
      ctx.fillRect(38, 76, 52, 42);
      ctx.fillStyle = '#b58d38';
      ctx.fillRect(48, 86, 32, 22);
      ctx.fillStyle = '#1c1b18';
      ctx.fillRect(54, 92, 20, 10);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Scorched olive-drab foundry trench vest
      ctx.fillStyle = '#4f5732';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#383e24';
      ctx.fillRect(0, 0, 22, 128);
      ctx.fillRect(106, 0, 22, 128);
      // Diagonal leather flask bandolier strap
      ctx.fillStyle = '#2c2218';
      for (let i = 0; i < 110; i++) {
        const bx = 20 + Math.round(i * 0.78);
        ctx.fillRect(bx, 6 + i, 18, 3);
      }
      // 3 glowing amber flask dots across chest
      ctx.fillStyle = '#ff9f1c';
      ctx.fillRect(36, 26, 12, 18);
      ctx.fillRect(58, 54, 12, 18);
      ctx.fillRect(80, 82, 12, 18);
      ctx.fillStyle = '#ffe082';
      ctx.fillRect(38, 28, 4, 12);
      ctx.fillRect(60, 56, 4, 12);
      ctx.fillRect(82, 84, 4, 12);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#4f5732';
      ctx.fillRect(0, 0, 128, 72);
      // Black & yellow hazard caution stripe along waist hem
      ctx.fillStyle = '#f2b705';
      ctx.fillRect(0, 72, 128, 28);
      ctx.fillStyle = '#1b1b18';
      for (let x = -20; x < 140; x += 24) {
        for (let y = 0; y < 28; y++) {
          ctx.fillRect(x + Math.round(y * 0.5), 72 + y, 10, 1);
        }
      }
      // Heavy soot-stained utility belt
      ctx.fillStyle = '#2a241d';
      ctx.fillRect(0, 100, 128, 28);
      ctx.fillStyle = '#d48228';
      ctx.fillRect(52, 104, 24, 20);
    });
    const cargo = drawJeansTex('#313230', '#1d1e1c', '#4c4e4a', false, skin);
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#4f5732';
      ctx.fillRect(0, 0, 96, 72);
      ctx.fillStyle = '#242622';
      ctx.fillRect(0, 72, 96, 24);
    });
    const forearmRight = makePixelTexture(96, 96, (ctx) => {
      // Scorched-orange heat-resistant throwing gauntlet
      ctx.fillStyle = '#b84b1b';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#e06c24';
      ctx.fillRect(14, 12, 68, 70);
      ctx.fillStyle = '#29221c';
      ctx.fillRect(0, 26, 96, 8);
      ctx.fillRect(0, 68, 96, 8);
    });
    const forearmLeft = drawClothWrapTex('#4a4942', '#2c2b26', '#6e6d62', false);
    t = {
      head, chest, waist, pelvis: cargo,
      armL: arm, armR: arm, forearmL: forearmLeft, forearmR: forearmRight,
      thighL: cargo, thighR: cargo, shinL: cargo, shinR: cargo,
      hand: forearmRight,
      shoe: drawLeatherBootTex('#3b2d20', '#241b13', '#16110c', '#6c7075'),
      skinColor: 0xb88668,
      soleColor: 0x1a1917,
      bandColor: 0xff6b1a
    };
  } else if (type === 'merc' || !['boxer', 'grappler', 'juggernaut', 'hazmat', 'lurker'].includes(type)) {
    const skin = '#cf916a', skinShade = '#a66c47', skinHi = '#e4ab87';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#2d2520', stubble: true, stubbleColor: '#544337' });
      // High-and-tight military buzzcut
      ctx.fillStyle = '#382a21';
      ctx.fillRect(0, 0, 128, 34);
      for (let y = 34; y < 58; y++) {
        for (let x = 0; x < 128; x++) {
          if (x < 34 || x > 94) {
            if ((h2(x, y) % 3) === 0) {
              ctx.fillStyle = '#574336';
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
      }
      // Diagonal black eyepatch strap & patch over left eye
      ctx.fillStyle = '#151518';
      ctx.beginPath();
      ctx.moveTo(30, 44);
      ctx.lineTo(96, 62);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#151518';
      ctx.stroke();
      ctx.fillRect(43, 55, 17, 13);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Dark olive tee
      ctx.fillStyle = '#363b2d';
      ctx.fillRect(0, 0, 128, 128);
      // Olive-drab MOLLE tactical plate carrier vest
      ctx.fillStyle = '#585c42';
      ctx.fillRect(24, 16, 80, 112);
      ctx.fillRect(24, 0, 18, 22);
      ctx.fillRect(86, 0, 18, 22);
      // Horizontal MOLLE webbing rows
      ctx.fillStyle = '#3e422e';
      for (let y = 32; y < 120; y += 14) {
        ctx.fillRect(28, y, 72, 4);
      }
      // Front patch slot
      ctx.fillStyle = '#2d3023';
      ctx.fillRect(50, 40, 28, 12);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#585c42';
      ctx.fillRect(0, 0, 128, 102);
      // 3 stitched magazine pouches across lower front
      ctx.fillStyle = '#3e422e';
      ctx.fillRect(30, 14, 20, 74);
      ctx.fillRect(54, 14, 20, 74);
      ctx.fillRect(78, 14, 20, 74);
      ctx.fillStyle = '#6c7052';
      ctx.fillRect(32, 18, 16, 66);
      ctx.fillRect(56, 18, 16, 66);
      ctx.fillRect(80, 18, 16, 66);
      // Heavy tactical utility belt
      ctx.fillStyle = '#26241f';
      ctx.fillRect(0, 102, 128, 26);
      ctx.fillStyle = '#4e5044';
      ctx.fillRect(52, 105, 24, 18);
    });
    const camo = drawCamoTex();
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#363b2d';
      ctx.fillRect(0, 0, 96, 62);
      ctx.fillStyle = skin;
      ctx.fillRect(0, 62, 96, 34);
    });
    const forearm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 96);
      drawTattooCluster(ctx, 48, 36, 16, 12, '#2d3b3f');
    });
    t = {
      head, chest, waist, pelvis: camo,
      armL: arm, armR: arm, forearmL: forearm, forearmR: forearm,
      thighL: camo, thighR: camo, shinL: camo, shinR: camo,
      hand: makePixelTexture(64, 64, (ctx) => {
        ctx.fillStyle = '#242522';
        ctx.fillRect(0, 0, 64, 64);
        ctx.fillStyle = '#474a40';
        ctx.fillRect(10, 20, 44, 14);
      }),
      shoe: drawLeatherBootTex('#353028', '#221e18', '#14120e'),
      skinColor: 0xcf916a,
      soleColor: 0x1a1816,
      bandColor: 0x382a21
    };
  } else if (type === 'boxer') {
    const skin = '#cf916a';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, '#a66b49', '#e0a984', { eyebrowColor: '#2b1e16', mouth: 'grit', stubble: true });
      // White nose bridge tape & crimson headband
      ctx.fillStyle = '#f2ede4';
      ctx.fillRect(56, 62, 16, 6);
      ctx.fillStyle = '#c42828';
      ctx.fillRect(0, 26, 128, 12);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(0, 30, 128, 4);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Crimson satin boxing tank with gold trim stripes
      ctx.fillStyle = '#b82525';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(10, 0, 8, 128);
      ctx.fillRect(110, 0, 8, 128);
      ctx.fillStyle = '#241c1b';
      ctx.fillRect(46, 0, 36, 20);
      ctx.fillStyle = '#8c1919';
      ctx.fillRect(28, 48, 72, 6);
    });
    const waist = makePixelTexture(128, 64, (ctx) => {
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(0, 0, 128, 22);
      ctx.fillStyle = '#22242a';
      ctx.fillRect(0, 22, 128, 42);
      ctx.fillStyle = '#c42828';
      ctx.fillRect(42, 4, 44, 14);
    });
    const shorts = drawJeansTex('#23262e', '#14161a', '#353a45');
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 96);
      drawTattooCluster(ctx, 48, 40, 14, 10, '#2a3338');
    });
    t = {
      head, chest, waist, pelvis: shorts,
      armL: arm, armR: arm, forearmL: arm, forearmR: drawClothWrapTex('#f0ede4', '#c9c2b2', '#ffffff'),
      thighL: shorts, thighR: shorts, shinL: arm, shinR: arm,
      hand: makePixelTexture(64, 64, (ctx) => { ctx.fillStyle = '#c42828'; ctx.fillRect(0, 0, 64, 64); }),
      shoe: drawLeatherBootTex('#f2ede4', '#c9c2b2', '#c42828'),
      skinColor: 0xcf916a,
      soleColor: 0x1a1a1c,
      bandColor: 0xffd166
    };
  } else if (type === 'grappler') {
    const skin = '#b87d56';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, '#8f5d3e', '#cc946e', { eyebrowColor: '#241a14', mouth: 'grit', beard: true });
      // Brow scar
      ctx.fillStyle = '#e8b8a2';
      ctx.fillRect(42, 36, 4, 24);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Bare chest with heavy maroon pit-wrestler harness straps
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#752346';
      ctx.fillRect(16, 0, 22, 128);
      ctx.fillRect(90, 0, 22, 128);
      ctx.fillRect(0, 88, 128, 40);
      ctx.fillStyle = '#f4a261';
      ctx.fillRect(16, 62, 22, 8);
      ctx.fillRect(90, 62, 22, 8);
    });
    const waist = makePixelTexture(128, 64, (ctx) => {
      // Heavy iron weight belt
      ctx.fillStyle = '#2e221b';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#8b949e';
      ctx.fillRect(38, 12, 52, 40);
      ctx.fillStyle = '#f4a261';
      ctx.fillRect(46, 20, 36, 24);
    });
    const tights = drawJeansTex('#5c1f39', '#381222', '#8f2d56');
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 96);
    });
    const forearm = drawClothWrapTex('#3a3e45', '#23262b', '#6d7580', true);
    t = {
      head, chest, waist, pelvis: tights,
      armL: arm, armR: arm, forearmL: forearm, forearmR: forearm,
      thighL: tights, thighR: tights, shinL: drawLeatherBootTex('#2a2420', '#181412', '#f4a261'), shinR: drawLeatherBootTex('#2a2420', '#181412', '#f4a261'),
      hand: makePixelTexture(64, 64, (ctx) => { ctx.fillStyle = '#2a2420'; ctx.fillRect(0, 0, 64, 64); }),
      shoe: drawLeatherBootTex('#241e1a', '#14100e', '#f4a261'),
      skinColor: 0xb87d56,
      soleColor: 0x161414,
      bandColor: 0xf4a261
    };
  } else if (type === 'juggernaut') {
    const head = makePixelTexture(128, 128, (ctx) => {
      // Dark industrial blast mask & orange safety visor
      ctx.fillStyle = '#2f353d';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#f2be22';
      ctx.fillRect(0, 0, 128, 42);
      ctx.fillStyle = '#ff941a';
      ctx.fillRect(18, 46, 92, 26);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(26, 50, 34, 8);
      ctx.fillStyle = '#181a1f';
      ctx.fillRect(36, 86, 56, 22);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Heavy riveted industrial exo-chest armor
      ctx.fillStyle = '#3b424c';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#d98a1c';
      ctx.fillRect(12, 18, 104, 64);
      ctx.fillStyle = '#f2be22';
      ctx.fillRect(12, 92, 104, 18);
      ctx.fillStyle = '#1f2326';
      for (let x = 16; x < 112; x += 22) {
        ctx.fillRect(x, 92, 10, 18);
      }
      ctx.fillStyle = '#8b949e';
      ctx.fillRect(16, 22, 6, 6);
      ctx.fillRect(106, 22, 6, 6);
    });
    const waist = makePixelTexture(128, 64, (ctx) => {
      ctx.fillStyle = '#25292e';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#f2be22';
      ctx.fillRect(0, 20, 128, 22);
    });
    const legs = drawJeansTex('#353c45', '#1f2329', '#525b66');
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#d98a1c';
      ctx.fillRect(0, 0, 96, 54);
      ctx.fillStyle = '#3b424c';
      ctx.fillRect(0, 54, 96, 42);
    });
    t = {
      head, chest, waist, pelvis: legs,
      armL: arm, armR: arm, forearmL: arm, forearmR: arm,
      thighL: legs, thighR: legs, shinL: legs, shinR: legs,
      hand: makePixelTexture(64, 64, (ctx) => { ctx.fillStyle = '#2b3038'; ctx.fillRect(0, 0, 64, 64); }),
      shoe: drawLeatherBootTex('#2a2e33', '#16181a', '#f2be22', '#8b949e'),
      skinColor: 0x3b424c,
      soleColor: 0x16181a,
      bandColor: 0xf2be22
    };
  } else if (type === 'hazmat') {
    const head = makePixelTexture(128, 128, (ctx) => {
      // Yellow-olive biohazard hood + dark gas mask + glowing lime lenses
      ctx.fillStyle = '#99b82c';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#242926';
      ctx.fillRect(16, 42, 96, 62);
      ctx.fillStyle = '#6bff38';
      ctx.fillRect(26, 52, 28, 20);
      ctx.fillRect(74, 52, 28, 20);
      ctx.fillStyle = '#d8ff99';
      ctx.fillRect(30, 55, 10, 6);
      ctx.fillRect(78, 55, 10, 6);
      ctx.fillStyle = '#4c5450';
      ctx.fillRect(48, 82, 32, 16);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#99b82c';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#6c851f';
      ctx.fillRect(0, 0, 16, 128);
      ctx.fillRect(112, 0, 16, 128);
      ctx.fillStyle = '#1f2622';
      ctx.fillRect(34, 24, 60, 14);
      ctx.fillStyle = '#38ff7a';
      ctx.fillRect(48, 56, 32, 32);
      ctx.fillStyle = '#1f2622';
      ctx.fillRect(58, 66, 12, 12);
    });
    const waist = makePixelTexture(128, 64, (ctx) => {
      ctx.fillStyle = '#242926';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#6bff38';
      ctx.fillRect(12, 22, 104, 14);
    });
    const suitLeg = drawJeansTex('#809c24', '#586e18', '#b5d442');
    const suitArm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#99b82c';
      ctx.fillRect(0, 0, 96, 70);
      ctx.fillStyle = '#222624';
      ctx.fillRect(0, 70, 96, 26);
    });
    t = {
      head, chest, waist, pelvis: suitLeg,
      armL: suitArm, armR: suitArm, forearmL: suitArm, forearmR: suitArm,
      thighL: suitLeg, thighR: suitLeg, shinL: suitLeg, shinR: suitLeg,
      hand: makePixelTexture(64, 64, (ctx) => { ctx.fillStyle = '#202622'; ctx.fillRect(0, 0, 64, 64); }),
      shoe: drawLeatherBootTex('#202422', '#101412', '#6bff38'),
      skinColor: 0x99b82c,
      soleColor: 0x101412,
      bandColor: 0x6bff38
    };
  } else if (type === 'lurker') {
    const head = makePixelTexture(128, 128, (ctx) => {
      // Shadowed mossy sewer hood with glowing yellow-green eyes
      ctx.fillStyle = '#1b2b24';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#2f6b57';
      ctx.fillRect(0, 0, 128, 38);
      ctx.fillStyle = '#b8ff38';
      ctx.fillRect(28, 56, 24, 12);
      ctx.fillRect(76, 56, 24, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(36, 58, 8, 6);
      ctx.fillRect(84, 58, 8, 6);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Tattered mossy rag cloak & wrapped leather straps
      ctx.fillStyle = '#2f6b57';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#1f473a';
      ctx.fillRect(0, 62, 128, 66);
      ctx.fillStyle = '#5c4234';
      ctx.fillRect(18, 0, 16, 128);
      ctx.fillRect(94, 0, 16, 128);
      ctx.fillStyle = '#4e7834';
      ctx.fillRect(42, 34, 44, 24);
    });
    const waist = makePixelTexture(128, 64, (ctx) => {
      ctx.fillStyle = '#24362e';
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#5c4234';
      ctx.fillRect(0, 14, 128, 18);
    });
    const ragLegs = drawJeansTex('#263d34', '#162620', '#3d6354', true, '#6d7868');
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#2f6b57';
      ctx.fillRect(0, 0, 96, 56);
      ctx.fillStyle = '#5e6b5c';
      ctx.fillRect(0, 56, 96, 40);
    });
    t = {
      head, chest, waist, pelvis: ragLegs,
      armL: arm, armR: arm, forearmL: arm, forearmR: drawClothWrapTex('#5c4234', '#38261c', '#82614d'),
      thighL: ragLegs, thighR: ragLegs, shinL: ragLegs, shinR: ragLegs,
      hand: makePixelTexture(64, 64, (ctx) => { ctx.fillStyle = '#4c594b'; ctx.fillRect(0, 0, 64, 64); }),
      shoe: drawLeatherBootTex('#2d2822', '#1a1612', '#5c4234'),
      skinColor: 0x5e6b5c,
      soleColor: 0x161412,
      bandColor: 0xb8ff38
    };
  } else if (type === 'spiker') {
    const skin = '#cf9168', skinShade = '#a66b47', skinHi = '#e4aa82';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#3b2416', stubble: false, scar: true });
      // Dark railway canvas cap band
      ctx.fillStyle = '#2c4157';
      ctx.fillRect(0, 0, 128, 42);
      ctx.fillStyle = '#d99b26';
      ctx.fillRect(0, 36, 128, 6);
      // Thick soot-brown worker beard & mustache
      ctx.fillStyle = '#452c1c';
      ctx.fillRect(36, 76, 56, 44);
      ctx.fillStyle = '#2e1d12';
      ctx.fillRect(42, 92, 44, 30);
      ctx.fillStyle = '#5c3d28';
      for (let x = 40; x < 86; x += 5) ctx.fillRect(x, 78, 2, 22);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Cream henley undershirt
      ctx.fillStyle = '#dcd4be';
      ctx.fillRect(0, 0, 128, 128);
      // Red railway neck bandana
      ctx.fillStyle = '#b82e2a';
      ctx.fillRect(36, 0, 56, 22);
      ctx.fillStyle = '#e8c4b8';
      ctx.fillRect(56, 8, 6, 6);
      ctx.fillRect(72, 12, 4, 4);
      // Indigo denim bib overalls & brass rivets
      ctx.fillStyle = '#334d6b';
      ctx.fillRect(28, 30, 72, 98);
      ctx.fillRect(28, 0, 14, 36);
      ctx.fillRect(86, 0, 14, 36);
      ctx.fillStyle = '#22354a';
      ctx.fillRect(44, 52, 40, 28);
      ctx.fillStyle = '#d99b26';
      ctx.fillRect(32, 32, 6, 6);
      ctx.fillRect(90, 32, 6, 6);
      ctx.fillRect(46, 54, 4, 4);
      ctx.fillRect(78, 54, 4, 4);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#334d6b';
      ctx.fillRect(0, 0, 128, 128);
      // Heavy leather spike belt with brass buckle & steel spikes
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(0, 96, 128, 32);
      ctx.fillStyle = '#d99b26';
      ctx.fillRect(50, 98, 28, 24);
      ctx.fillStyle = '#9aa4b0';
      for (let x = 10; x < 118; x += 20) {
        if (x > 42 && x < 82) continue;
        ctx.fillRect(x, 86, 6, 26);
      }
    });
    const denim = drawJeansTex('#334d6b', '#1f3045', '#557396', false, skin);
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#dcd4be';
      ctx.fillRect(0, 0, 96, 70);
      ctx.fillStyle = '#c4baa0';
      ctx.fillRect(0, 62, 96, 34);
    });
    const forearm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, 96, 60);
      ctx.fillStyle = '#6b4728';
      ctx.fillRect(0, 56, 96, 40);
      ctx.fillStyle = '#d99b26';
      for (let x = 12; x < 86; x += 18) ctx.fillRect(x, 68, 6, 6);
    });
    t = {
      head, chest, waist, pelvis: denim,
      armL: arm, armR: arm, forearmL: forearm, forearmR: forearm,
      thighL: denim, thighR: denim, shinL: denim, shinR: denim,
      hand: makePixelTexture(64, 64, (ctx) => { ctx.fillStyle = '#5c3a21'; ctx.fillRect(0, 0, 64, 64); ctx.fillStyle = '#3b2416'; ctx.fillRect(0, 42, 64, 22); }),
      shoe: drawLeatherBootTex('#422a1b', '#26170e', '#d99b26', '#8f96a3'),
      skinColor: 0xcf9168,
      soleColor: 0x1b1412,
      bandColor: 0xc93830
    };
  } else if (type === 'switchman') {
    const skin = '#e0b18f', skinShade = '#ba8562', skinHi = '#f0c7a8';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#1f1c1a', snarl: true, stubble: true });
      // Dark navy railman cap line
      ctx.fillStyle = '#1e2c40';
      ctx.fillRect(0, 0, 128, 40);
      ctx.fillStyle = '#ffbe0b';
      ctx.fillRect(0, 34, 128, 6);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Dark navy rail jacket with amber reflective chevron stripes
      ctx.fillStyle = '#24354c';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#1a2638';
      ctx.fillRect(0, 0, 22, 128);
      ctx.fillRect(106, 0, 22, 128);
      ctx.fillStyle = '#ffbe0b';
      ctx.fillRect(0, 72, 128, 14);
      ctx.fillRect(0, 98, 128, 10);
      ctx.fillStyle = '#ff5c38';
      ctx.fillRect(58, 0, 12, 128);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#24354c';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#ffbe0b';
      ctx.fillRect(0, 20, 128, 12);
      // Flare pouch utility belt
      ctx.fillStyle = '#1b1d20';
      ctx.fillRect(0, 94, 128, 34);
      ctx.fillStyle = '#d93830';
      ctx.fillRect(18, 86, 12, 32);
      ctx.fillRect(36, 86, 12, 32);
      ctx.fillRect(88, 86, 12, 32);
    });
    const pants = drawJeansTex('#232a36', '#161b24', '#3c485c', false, skin);
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#24354c';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#ffbe0b';
      ctx.fillRect(0, 62, 96, 14);
    });
    const forearm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#24354c';
      ctx.fillRect(0, 0, 96, 62);
      ctx.fillStyle = '#1a1c20';
      ctx.fillRect(0, 62, 96, 34);
    });
    t = {
      head, chest, waist, pelvis: pants,
      armL: arm, armR: arm, forearmL: forearm, forearmR: forearm,
      thighL: pants, thighR: pants, shinL: pants, shinR: pants,
      hand: makePixelTexture(64, 64, (ctx) => { ctx.fillStyle = '#202226'; ctx.fillRect(0, 0, 64, 64); ctx.fillStyle = '#ffbe0b'; ctx.fillRect(0, 0, 64, 10); }),
      shoe: drawLeatherBootTex('#22242a', '#14151a', '#ffbe0b'),
      skinColor: 0xe0b18f,
      soleColor: 0x121316,
      bandColor: 0xffbe0b
    };
  } else if (type === 'stoker') {
    const head = makePixelTexture(128, 128, (ctx) => {
      // Soot-darkened hooded boiler worker face
      ctx.fillStyle = '#241e1b';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#3b302a';
      ctx.fillRect(28, 28, 72, 72);
      // Glowing furnace orange eyes behind goggles
      ctx.fillStyle = '#ff6b21';
      ctx.fillRect(36, 54, 20, 12);
      ctx.fillRect(72, 54, 20, 12);
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(42, 56, 8, 6);
      ctx.fillRect(78, 56, 8, 6);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Heavy charcoal leather boiler apron with brass studs & hot ember collar glow
      ctx.fillStyle = '#2e2724';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#ff6b21';
      ctx.fillRect(44, 0, 40, 18);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(52, 4, 24, 8);
      ctx.fillStyle = '#473c36';
      ctx.fillRect(26, 22, 76, 106);
      ctx.fillStyle = '#b58d38';
      for (let y = 30; y < 120; y += 20) {
        ctx.fillRect(30, y, 6, 6);
        ctx.fillRect(92, y, 6, 6);
      }
      ctx.fillStyle = '#ff5a1a';
      ctx.fillRect(56, 54, 16, 18);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#3b322e';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#221c19';
      ctx.fillRect(0, 96, 128, 32);
      ctx.fillStyle = '#b58d38';
      ctx.fillRect(48, 98, 32, 26);
    });
    const pants = drawJeansTex('#2c2826', '#1a1716', '#4a433f', false, '#5e4c42');
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#3b322e';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#b58d38';
      ctx.fillRect(0, 72, 96, 12);
    });
    const forearm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#473428';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#ff6b21';
      ctx.fillRect(0, 48, 96, 8);
    });
    t = {
      head, chest, waist, pelvis: pants,
      armL: arm, armR: arm, forearmL: forearm, forearmR: forearm,
      thighL: pants, thighR: pants, shinL: pants, shinR: pants,
      hand: makePixelTexture(64, 64, (ctx) => { ctx.fillStyle = '#29221e'; ctx.fillRect(0, 0, 64, 64); ctx.fillStyle = '#ff6b21'; ctx.fillRect(10, 10, 44, 8); }),
      shoe: drawLeatherBootTex('#2a2320', '#161210', '#d98a2b', '#75685f'),
      skinColor: 0x4d3c33,
      soleColor: 0x120f0d,
      bandColor: 0xff6b21
    };
  } else if (type === 'conductor') {
    const skin = '#d9a482', skinShade = '#b07b5a', skinHi = '#edc0a2';
    const head = makePixelTexture(128, 128, (ctx) => {
      drawBaseFace(ctx, skin, skinShade, skinHi, { browColor: '#261e1c', snarl: true, scar: false });
      // Stern rail baron mustache & glowing amber monocle lens
      ctx.fillStyle = '#332926';
      ctx.fillRect(42, 76, 44, 10);
      ctx.fillRect(36, 80, 12, 8);
      ctx.fillRect(80, 80, 12, 8);
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(68, 56, 18, 12);
      ctx.fillStyle = '#ff451a';
      ctx.fillRect(71, 58, 12, 8);
      ctx.fillStyle = '#7a1c28';
      ctx.fillRect(0, 0, 128, 36);
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(0, 32, 128, 6);
    });
    const chest = makePixelTexture(128, 128, (ctx) => {
      // Tailored crimson-and-obsidian armored double-breasted conductor greatcoat
      ctx.fillStyle = '#6e1622';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#1b1a1f';
      ctx.fillRect(36, 0, 56, 128);
      // Gold trim & double row of brass buttons
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(34, 0, 4, 128);
      ctx.fillRect(90, 0, 4, 128);
      for (let y = 26; y < 116; y += 22) {
        ctx.fillRect(46, y, 8, 8);
        ctx.fillRect(74, y, 8, 8);
      }
      // Crisp white scarf V-collar
      ctx.fillStyle = '#f2eee4';
      ctx.fillRect(52, 0, 24, 24);
    });
    const waist = makePixelTexture(128, 128, (ctx) => {
      ctx.fillStyle = '#6e1622';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#1b1a1f';
      ctx.fillRect(36, 0, 56, 98);
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(0, 96, 128, 26);
      ctx.fillStyle = '#241a1e';
      ctx.fillRect(52, 100, 24, 18);
    });
    const pants = drawJeansTex('#1c1b20', '#0e0d12', '#34323b', false, skin);
    const arm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#6e1622';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(0, 68, 96, 10);
    });
    const forearm = makePixelTexture(96, 96, (ctx) => {
      ctx.fillStyle = '#6e1622';
      ctx.fillRect(0, 0, 96, 54);
      ctx.fillStyle = '#f4c430';
      ctx.fillRect(0, 52, 96, 10);
      ctx.fillStyle = '#1c1b20';
      ctx.fillRect(0, 62, 96, 34);
    });
    t = {
      head, chest, waist, pelvis: pants,
      armL: arm, armR: arm, forearmL: forearm, forearmR: forearm,
      thighL: pants, thighR: pants, shinL: pants, shinR: pants,
      hand: makePixelTexture(64, 64, (ctx) => { ctx.fillStyle = '#1c1b20'; ctx.fillRect(0, 0, 64, 64); ctx.fillStyle = '#f4c430'; ctx.fillRect(0, 26, 64, 10); }),
      shoe: drawLeatherBootTex('#1b191f', '#0d0c10', '#f4c430', '#f4c430'),
      skinColor: 0xd9a482,
      soleColor: 0x0d0c10,
      bandColor: 0xf4c430
    };
  }

  textureCache.set(type, t);
  return t;
}

export function createEnemyRig(visualType = 'flannel', scale = 1.0) {
  const type = ENEMY_VISUAL_TYPES.includes(visualType) ? visualType : 'flannel';
  const p = PROPORTIONS[type];
  const tex = buildEnemyTextures(type);

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const allMats = [];
  const regMat = (opts) => {
    const m = new THREE.MeshLambertMaterial(opts);
    allMats.push(m);
    return m;
  };

  const headMat = regMat({ map: tex.head });
  const skinMat = regMat({ color: tex.skinColor });
  const chestMat = regMat({ map: tex.chest });
  const waistMat = regMat({ map: tex.waist });
  const pelvisMat = regMat({ map: tex.pelvis });
  const armLMat = regMat({ map: tex.armL });
  const armRMat = regMat({ map: tex.armR });
  const forearmLMat = regMat({ map: tex.forearmL });
  const forearmRMat = regMat({ map: tex.forearmR });
  const thighLMat = regMat({ map: tex.thighL });
  const thighRMat = regMat({ map: tex.thighR });
  const shinLMat = regMat({ map: tex.shinL });
  const shinRMat = regMat({ map: tex.shinR });
  const handMat = regMat({ map: tex.hand });
  const shoeMat = regMat({ map: tex.shoe });
  const soleMat = regMat({ color: tex.soleColor });

  const silverMat = regMat({ color: 0xcfd6e0 });
  const darkMetalMat = regMat({ color: 0x26262d });
  const weaponMeshes = [];

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.64 * Math.max(1, p.chestW * 0.92), 16),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.48 })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;

  // --- HIPS / PELVIS ---
  const hips = new THREE.Group();
  hips.position.y = 0.96;
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(
    createLoftedGeometry([
      { y: -0.14, rx: 0.14 * p.waistW,  rz: 0.115 * p.waistW },
      { y: -0.07, rx: 0.195 * p.waistW, rz: 0.145 * p.waistW },
      { y: 0.01,  rx: 0.215 * p.waistW, rz: 0.158 * p.waistW },
      { y: 0.09,  rx: 0.205 * p.waistW, rz: 0.152 * p.waistW },
      { y: 0.15,  rx: 0.185 * p.waistW, rz: 0.142 * p.waistW }
    ], 16),
    pelvisMat
  );
  pelvisMesh.castShadow = true;
  hips.add(pelvisMesh);

  // --- SPINE (LOWER TORSO) ---
  const spine = new THREE.Group();
  hips.add(spine);

  const lowerTorso = new THREE.Mesh(
    createLoftedGeometry([
      { y: -0.02, rx: 0.192 * p.waistW, rz: 0.148 * p.waistW },
      { y: 0.04,  rx: 0.208 * p.waistW, rz: 0.160 * p.waistW },
      { y: 0.13,  rx: 0.202 * p.waistW, rz: 0.158 * p.waistW },
      { y: 0.24,  rx: 0.220 * p.waistW, rz: 0.168 * p.waistW },
      { y: 0.34,  rx: 0.236 * p.chestW, rz: 0.178 * p.waistW },
      { y: 0.41,  rx: 0.215 * p.chestW, rz: 0.164 * p.waistW }
    ], 16),
    waistMat
  );
  lowerTorso.castShadow = true;
  spine.add(lowerTorso);

  // --- CHEST ---
  const chest = new THREE.Group();
  chest.position.y = 0.34;
  spine.add(chest);

  const upperTorso = new THREE.Mesh(
    createLoftedGeometry([
      { y: -0.08, rx: 0.205 * p.chestW, rz: 0.158 * p.waistW },
      { y: 0.01,  rx: 0.236 * p.chestW, rz: 0.178 * p.waistW },
      { y: 0.12,  rx: 0.268 * p.chestW, rz: 0.192 * p.chestW, oz: 0.012 },
      { y: 0.24,  rx: 0.295 * p.chestW, rz: 0.190 * p.chestW, oz: 0.010 },
      { y: 0.33,  rx: 0.275 * p.chestW, rz: 0.162 * p.chestW, oz: 0.002 },
      { y: 0.39,  rx: 0.195 * p.chestW, rz: 0.135 * p.chestW },
      { y: 0.43,  rx: 0.125 * p.headS,  rz: 0.115 * p.headS }
    ], 18, true, true, (theta, r) => {
      const front = Math.max(0, Math.cos(theta));
      if (r === 2 || r === 3) return { sz: 1 + front * 0.06 };
      return null;
    }),
    chestMat
  );
  upperTorso.castShadow = true;
  chest.add(upperTorso);

  // Muscular neck
  const neck = new THREE.Mesh(
    createLoftedGeometry([
      { y: 0.34, rx: 0.105 * p.chestW * 0.92, rz: 0.102 },
      { y: 0.42, rx: 0.095 * p.chestW * 0.92, rz: 0.095 },
      { y: 0.50, rx: 0.090 * p.headS,         rz: 0.090 }
    ], 12),
    skinMat
  );
  chest.add(neck);

  // --- HEAD ---
  const head = new THREE.Group();
  head.position.y = 0.42;
  chest.add(head);

  const skullMesh = new THREE.Mesh(
    createLoftedGeometry([
      { y: 0.025, rx: 0.065 * p.headS, rz: 0.085 * p.headS, oz: 0.032 },
      { y: 0.075, rx: 0.118 * p.headS, rz: 0.134 * p.headS, oz: 0.026 },
      { y: 0.135, rx: 0.144 * p.headS, rz: 0.154 * p.headS, oz: 0.020 },
      { y: 0.195, rx: 0.156 * p.headS, rz: 0.165 * p.headS, oz: 0.015 },
      { y: 0.255, rx: 0.160 * p.headS, rz: 0.172 * p.headS, oz: 0.012 },
      { y: 0.315, rx: 0.158 * p.headS, rz: 0.170 * p.headS, oz: 0.002 },
      { y: 0.365, rx: 0.142 * p.headS, rz: 0.154 * p.headS, oz: -0.008 },
      { y: 0.405, rx: 0.095 * p.headS, rz: 0.105 * p.headS, oz: -0.010 }
    ], 18),
    headMat
  );
  skullMesh.castShadow = true;
  head.add(skullMesh);

  // Nose & ears
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.065, 0.048), skinMat);
  nose.position.set(0, 0.20, 0.172 * p.headS);
  head.add(nose);

  [-1, 1].forEach((s) => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.072, 0.044), skinMat);
    ear.position.set(s * 0.158 * p.headS, 0.20, -0.006);
    head.add(ear);
  });

  // Animated accessory anchor (bandana tails / mohawk / mullet)
  const bandTail = new THREE.Group();
  bandTail.position.set(0, 0.29, -0.17);
  head.add(bandTail);

  // --- UNIQUE 3D ACCESSORIES PER ENEMY TYPE ---
  if (type === 'biker') {
    // Raised red bandana band around head
    const bandMat = regMat({ color: 0xa81f24 });
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.168 * p.headS, 0.172 * p.headS, 0.095, 16),
      bandMat
    );
    band.position.set(0, 0.31, -0.002);
    head.add(band);

    // Knotted bandana tails trailing behind
    [-1, 1].forEach((s) => {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.26), bandMat);
      tail.position.set(s * 0.035, 0.0, -0.11);
      tail.rotation.y = s * 0.32;
      tail.rotation.x = -0.25;
      bandTail.add(tail);
    });

    // Sculpted bushy 3D brown beard volume
    const beardMat = regMat({ color: 0x4c2c19 });
    const beard = new THREE.Mesh(
      new THREE.BoxGeometry(0.24 * p.headS, 0.15, 0.16 * p.headS),
      beardMat
    );
    beard.position.set(0, 0.085, 0.095 * p.headS);
    head.add(beard);

    // 4 silver metallic spikes on each shoulder of the leather vest
    [-1, 1].forEach((s) => {
      for (let k = 0; k < 4; k++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.095, 6), silverMat);
        spike.position.set(s * (0.21 + k * 0.022) * p.chestW, 0.365 - k * 0.015, -0.07 + k * 0.045);
        spike.rotation.z = -s * (0.35 + k * 0.12);
        chest.add(spike);
      }
    });
  } else if (type === 'punk') {
    // Tall 7-spike fanned Neon Mohawk (magenta root -> lime-green tips!)
    const baseMat = regMat({ color: 0xd6287e });
    const tipMat = regMat({ color: 0x8cff26 });
    const count = 7;
    for (let i = 0; i < count; i++) {
      const frac = i / (count - 1); // 0 front -> 1 back
      const angle = (frac - 0.5) * 1.45;
      const height = 0.28 + Math.sin(frac * Math.PI) * 0.16;
      const g = new THREE.Group();
      g.position.set(0, 0.36, 0.11 - frac * 0.24);
      g.rotation.x = angle;
      const rootCone = new THREE.Mesh(new THREE.ConeGeometry(0.048, height * 0.55, 5), baseMat);
      rootCone.position.y = height * 0.25;
      const tipCone = new THREE.Mesh(new THREE.ConeGeometry(0.036, height * 0.65, 5), tipMat);
      tipCone.position.y = height * 0.65;
      g.add(rootCone, tipCone);
      head.add(g);
    }

    // Studded black choker around neck
    const choker = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.108, 0.045, 14), darkMetalMat);
    choker.position.set(0, 0.43, 0);
    chest.add(choker);
    for (let a = 0; a < 8; a++) {
      const th = (a / 8) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.036, 4), silverMat);
      st.position.set(Math.sin(th) * 0.115, 0.43, Math.cos(th) * 0.115);
      st.rotation.set(Math.cos(th) * Math.PI * 0.5, 0, -Math.sin(th) * Math.PI * 0.5);
      chest.add(st);
    }

    // Shoulder spikes on denim vest
    [-1, 1].forEach((s) => {
      for (let k = 0; k < 4; k++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.09, 6), silverMat);
        spike.position.set(s * (0.21 + k * 0.02) * p.chestW, 0.365 - k * 0.012, -0.07 + k * 0.045);
        spike.rotation.z = -s * (0.4 + k * 0.1);
        chest.add(spike);
      }
    });
  } else if (type === 'hoodie') {
    // Sculpted 3D dark charcoal pullover hood enclosing head sides, top, back
    const hoodMat = regMat({ color: 0x322f2d });
    const hoodShell = new THREE.Mesh(
      createLoftedGeometry([
        { y: 0.03, rx: 0.185, rz: 0.175, oz: -0.035 },
        { y: 0.14, rx: 0.205, rz: 0.205, oz: -0.04 },
        { y: 0.28, rx: 0.205, rz: 0.210, oz: -0.03 },
        { y: 0.39, rx: 0.185, rz: 0.185, oz: -0.02 },
        { y: 0.45, rx: 0.105, rz: 0.120, oz: -0.05 }
      ], 16),
      hoodMat
    );
    hoodShell.castShadow = true;
    head.add(hoodShell);

    // 3D front hoodie drawstrings hanging on chest
    const cordMat = regMat({ color: 0x9c968d });
    [-1, 1].forEach((s) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 6), cordMat);
      cord.position.set(s * 0.06, 0.21, 0.195);
      cord.rotation.z = s * 0.08;
      chest.add(cord);
    });
  } else if (type === 'flannel') {
    // Shaggy dark brown swept-back hair + mullet locks
    const hairMat = regMat({ color: 0x2d1e15 });
    const crown = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.01, rx: 0.168, rz: 0.178, oz: -0.01 },
        { y: 0.04,  rx: 0.172, rz: 0.182, oz: -0.015 },
        { y: 0.09,  rx: 0.142, rz: 0.155, oz: -0.02 }
      ], 14),
      hairMat
    );
    crown.position.set(0, 0.32, 0);
    head.add(crown);

    // Shaggy mullet spikes hanging behind the neck
    for (let i = -2; i <= 2; i++) {
      const lock = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.24, 5), hairMat);
      lock.position.set(i * 0.055, -0.08, -0.02);
      lock.rotation.x = Math.PI - 0.18;
      bandTail.add(lock);
    }
  } else if (type === 'merc') {
    // 3D raised black eyepatch disc & diagonal strap across forehead
    const patchMat = regMat({ color: 0x151518 });
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.04), patchMat);
    patch.position.set(-0.065, 0.225, 0.165);
    head.add(patch);

    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.028, 0.028), patchMat);
    strap.position.set(0, 0.245, 0.158);
    strap.rotation.z = -0.35;
    head.add(strap);

    // 3D raised olive-drab MOLLE front magazine pouches
    const pouchMat = regMat({ color: 0x4b5038 });
    [-0.12, 0, 0.12].forEach((px) => {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.16, 0.055), pouchMat);
      pouch.position.set(px, 0.08, 0.185 * p.waistW);
      spine.add(pouch);
    });
  } else if (type === 'thug') {
    // 3D backward baseball cap (dome + brim pointing -Z behind head)
    const capMat = regMat({ color: 0x201e24 });
    const brimMat = regMat({ color: 0x7c2026 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.168 * p.headS, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.56),
      capMat
    );
    dome.position.set(0, 0.29, -0.004);
    dome.castShadow = true;
    head.add(dome);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.19 * p.headS, 0.03, 0.16), brimMat);
    brim.position.set(0, 0.285, -0.185 * p.headS);
    brim.rotation.x = 0.12;
    head.add(brim);

    // 3D gleaming gold chain draped across upper chest
    const goldMat = regMat({ color: 0xf4c430 });
    const links = 7;
    for (let li = 0; li < links; li++) {
      const u = (li / (links - 1)) - 0.5;
      const lx = u * 0.22 * p.chestW;
      const ly = 0.34 - Math.cos(u * Math.PI) * 0.12;
      const link = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.034, 0.028), goldMat);
      link.position.set(lx, ly, 0.195 * p.chestW);
      chest.add(link);
    }
    const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.024, 8), goldMat);
    medallion.rotation.x = Math.PI / 2;
    medallion.position.set(0, 0.19, 0.2 * p.chestW);
    chest.add(medallion);
  } else if (type === 'loader') {
    // 3D Yellow Industrial Hard Hat (dome + front visor brim + raised center ridge)
    const hatMat = regMat({ color: 0xf2b705 });
    const hatShadeMat = regMat({ color: 0xc99304 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.178 * p.headS, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hatMat
    );
    dome.position.set(0, 0.295, -0.002);
    dome.castShadow = true;
    head.add(dome);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.24 * p.headS, 0.03, 0.18), hatMat);
    brim.position.set(0, 0.29, 0.175 * p.headS);
    brim.rotation.x = -0.08;
    head.add(brim);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, 0.28 * p.headS), hatShadeMat);
    ridge.position.set(0, 0.455, -0.005);
    head.add(ridge);

    // 3D Tool Belt Pouches on sides of waist
    const pouchMat = regMat({ color: 0x4f321c });
    [-1, 1].forEach((s) => {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.17, 0.15), pouchMat);
      pouch.position.set(s * 0.225 * p.waistW, 0.03, 0.04);
      spine.add(pouch);
    });
  } else if (type === 'skater') {
    // 3D neon-cyan wrap-around visor goggles
    const visorMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    allMats.push(visorMat);
    const goggleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32 * p.headS, 0.085, 0.07), darkMetalMat);
    goggleFrame.position.set(0, 0.23, 0.15 * p.headS);
    head.add(goggleFrame);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28 * p.headS, 0.055, 0.035), visorMat);
    visor.position.set(0, 0.23, 0.176 * p.headS);
    head.add(visor);

    // Compact respirator mask with dual filter pods
    const respMat = regMat({ color: 0x22262e });
    const coralMat = regMat({ color: 0xff5c8a });
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.2 * p.headS, 0.11, 0.085), respMat);
    mask.position.set(0, 0.115, 0.15 * p.headS);
    head.add(mask);
    [-1, 1].forEach((s) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.045, 8), coralMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(s * 0.092 * p.headS, 0.11, 0.17 * p.headS);
      head.add(pod);
    });

    // Backward teal cap on head
    const capMat = regMat({ color: 0x1fb6aa });
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.165 * p.headS, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      capMat
    );
    capDome.position.set(0, 0.295, -0.004);
    head.add(capDome);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.18 * p.headS, 0.025, 0.15), coralMat);
    brim.position.set(0, 0.29, -0.18 * p.headS);
    head.add(brim);

    // Spray-paint cans clipped to left hip
    const yellowCanMat = regMat({ color: 0xffe066 });
    const can1 = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.16, 8), yellowCanMat);
    can1.position.set(-0.22 * p.waistW, 0.02, 0.02);
    spine.add(can1);
    const can2 = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.16, 8), coralMat);
    can2.position.set(-0.21 * p.waistW, 0.02, -0.06);
    spine.add(can2);
  } else if (type === 'welder') {
    // 3D sculpted flip-down steel welding helmet with glowing amber visor slit
    const helmMat = regMat({ color: 0x383e47 });
    const amberMat = new THREE.MeshBasicMaterial({ color: 0xffaa22 });
    allMats.push(amberMat);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.35 * p.headS, 0.36 * p.headS, 0.16 * p.headS), helmMat);
    shield.position.set(0, 0.21, 0.115 * p.headS);
    shield.castShadow = true;
    head.add(shield);
    const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.26 * p.headS, 0.06, 0.03), amberMat);
    visorSlit.position.set(0, 0.24, 0.19 * p.headS);
    head.add(visorSlit);
    const topBand = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * p.headS, 0.18 * p.headS, 0.24, 12), helmMat);
    topBand.position.set(0, 0.29, -0.01);
    head.add(topBand);

    // Copper-riveted shoulder pauldron on left shoulder
    const copperMat = regMat({ color: 0xa66335 });
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.19 * p.chestW, 0.14, 0.28), copperMat);
    pauldron.position.set(-0.26 * p.chestW, 0.34, 0);
    pauldron.rotation.z = 0.24;
    chest.add(pauldron);
    [-0.08, 0.08].forEach((oz) => {
      const rv = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.035), silverMat);
      rv.position.set(-0.35 * p.chestW, 0.36, oz);
      chest.add(rv);
    });
  } else if (type === 'spark') {
    // 3D glowing cyan cyber-monocle
    const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
    allMats.push(cyanGlowMat);
    const monocle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.045), cyanGlowMat);
    monocle.position.set(0.068 * p.headS, 0.225, 0.165 * p.headS);
    head.add(monocle);

    // High braided ponytail with magenta hair cuff on animated bandTail
    const hairMat = regMat({ color: 0x201d3b });
    const cuffMat = regMat({ color: 0xff2a85 });
    const hairBand = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 8), cuffMat);
    hairBand.position.set(0, 0.03, -0.02);
    bandTail.add(hairBand);
    const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.022, 0.38, 8), hairMat);
    braid.rotation.x = 0.35;
    braid.position.set(0, -0.14, -0.08);
    bandTail.add(braid);

    // Dual-rod cyan capacitor pack on upper back
    const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.11), darkMetalMat);
    packBody.position.set(0, 0.22, -0.22 * p.chestW);
    chest.add(packBody);
    [-0.08, 0.08].forEach((ox) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 8), cyanGlowMat);
      rod.position.set(ox, 0.26, -0.26 * p.chestW);
      chest.add(rod);
    });
  } else if (type === 'ronin') {
    // Silver-white sculpted topknot hair
    const hairMat = regMat({ color: 0xdce3eb });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.168 * p.headS, 0.17 * p.headS, 0.1, 12), hairMat);
    crown.position.set(0, 0.34, -0.01);
    head.add(crown);
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.14, 0.12), hairMat);
    knot.position.set(0, 0.43, -0.06);
    knot.rotation.x = -0.35;
    head.add(knot);

    // Trailing crimson sash ribbons attached to bandTail
    const crimsonMat = regMat({ color: 0x9e1b2d });
    [-1, 1].forEach((s) => {
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 0.38), crimsonMat);
      ribbon.position.set(s * 0.045, -0.02, -0.15);
      ribbon.rotation.y = s * 0.22;
      ribbon.rotation.x = -0.32;
      bandTail.add(ribbon);
    });

    // Raised 3D ivory/crimson lacquered Oni half-mask
    const ivoryMat = regMat({ color: 0xefe9dc });
    const oniMask = new THREE.Mesh(new THREE.BoxGeometry(0.28 * p.headS, 0.15, 0.08), crimsonMat);
    oniMask.position.set(0, 0.11, 0.155 * p.headS);
    head.add(oniMask);
    [-1, 1].forEach((s) => {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.075, 4), ivoryMat);
      fang.position.set(s * 0.085 * p.headS, 0.12, 0.195 * p.headS);
      fang.rotation.x = -0.25;
      head.add(fang);
    });

    // 3-tiered crimson/gold lacquered shoulder guard (sode) on left shoulder
    const goldMat = regMat({ color: 0xf4c430 });
    for (let tier = 0; tier < 3; tier++) {
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.095, 0.26),
        tier === 1 ? goldMat : crimsonMat
      );
      plate.position.set((-0.31 - tier * 0.02) * p.chestW, 0.34 - tier * 0.085, 0);
      plate.rotation.z = 0.28;
      chest.add(plate);
    }
  } else if (type === 'pyro') {
    // 3D gas-mask respirator snout, filter canister & glowing orange dual goggle lenses
    const orangeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff6b1a });
    allMats.push(orangeGlowMat);
    const brassMat = regMat({ color: 0xb58d38 });
    [-1, 1].forEach((s) => {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.055, 10), orangeGlowMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(s * 0.068 * p.headS, 0.22, 0.155 * p.headS);
      head.add(lens);
    });
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.065, 0.12, 8), darkMetalMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.115, 0.17 * p.headS);
    head.add(snout);
    const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 8), brassMat);
    filter.rotation.x = Math.PI / 2;
    filter.position.set(0.075, 0.09, 0.19 * p.headS);
    head.add(filter);

    // Diagonal chest bandolier holding 3 glowing amber 3D fire flasks
    const flaskMat = regMat({ color: 0xff9f1c });
    [-0.1, 0, 0.1].forEach((o, i) => {
      const flask = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.1, 8), flaskMat);
      const flame = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.036), orangeGlowMat);
      flame.position.y = 0.065;
      flask.add(body, flame);
      flask.position.set(o * 1.1, 0.22 - (i - 1) * 0.095, 0.205 * p.chestW);
      flask.rotation.z = -0.35;
      chest.add(flask);
    });

    // Pressurized mini fuel tank on back
    const tankMat = regMat({ color: 0x9e3a20 });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.38, 10), tankMat);
    tank.position.set(0, 0.19, -0.225 * p.chestW);
    chest.add(tank);
    const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.08, 8), brassMat);
    tankCap.position.set(0, 0.4, -0.225 * p.chestW);
    chest.add(tankCap);
  } else if (type === 'boxer') {
    const bandMat = regMat({ color: 0xc42828 });
    const trimMat = regMat({ color: 0xffd166 });
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.24), trimMat);
    collar.position.set(0, 0.34, -0.02);
    chest.add(collar);
    const headband = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.156, 0.055, 10), bandMat);
    headband.position.y = 0.2;
    head.add(headband);
  } else if (type === 'grappler') {
    const beltMat = regMat({ color: 0x8b949e });
    const goldMat = regMat({ color: 0xf4a261 });
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.06), goldMat);
    buckle.position.set(0, 0.06, 0.15 * p.waistW);
    hips.add(buckle);
    const padL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.2), beltMat);
    padL.position.set(-0.26 * p.chestW, 0.35, 0);
    const padR = padL.clone();
    padR.position.x = 0.26 * p.chestW;
    chest.add(padL, padR);
    const mohawk = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.22), darkMetalMat);
    mohawk.position.set(0, 0.31, -0.01);
    head.add(mohawk);
  } else if (type === 'juggernaut') {
    const helmetMat = regMat({ color: 0xf2be22 });
    const visorMat = regMat({ color: 0xff941a });
    const steelMat = regMat({ color: 0x3b424c });
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), helmetMat);
    helm.position.set(0, 0.16, 0);
    head.add(helm);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.1), visorMat);
    visor.position.set(0, 0.14, 0.125);
    head.add(visor);
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.24), helmetMat);
    pL.position.set(-0.29 * p.chestW, 0.36, 0);
    const pR = pL.clone();
    pR.position.x = 0.29 * p.chestW;
    chest.add(pL, pR);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.16), steelMat);
    pack.position.set(0, 0.2, -0.21 * p.chestW);
    chest.add(pack);
  } else if (type === 'hazmat') {
    const suitMat = regMat({ color: 0x99b82c });
    const oozeGlowMat = new THREE.MeshBasicMaterial({ color: 0x6bff38 });
    allMats.push(oozeGlowMat);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.168, 10, 8), suitMat);
    hood.position.set(0, 0.16, 0);
    head.add(hood);
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.1), darkMetalMat);
    mask.position.set(0, 0.12, 0.12);
    head.add(mask);
    const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.04), oozeGlowMat);
    lensL.position.set(-0.055, 0.14, 0.165);
    const lensR = lensL.clone();
    lensR.position.x = 0.055;
    head.add(lensL, lensR);
    // Backpack pressurized green sludge tank
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.42, 10), oozeGlowMat);
    tank.position.set(0, 0.2, -0.23 * p.chestW);
    chest.add(tank);
    const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.06, 10), darkMetalMat);
    capT.position.set(0, 0.41, -0.23 * p.chestW);
    const capB = capT.clone();
    capB.position.y = -0.01;
    chest.add(capT, capB);
  } else if (type === 'lurker') {
    const hoodMat = regMat({ color: 0x2f6b57 });
    const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xb8ff38 });
    allMats.push(eyeGlowMat);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.28, 7), hoodMat);
    hood.position.set(0, 0.26, -0.04);
    hood.rotation.x = -0.28;
    head.add(hood);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.032, 0.04), eyeGlowMat);
    eyeL.position.set(-0.05, 0.14, 0.145);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.05;
    head.add(eyeL, eyeR);
    const hump = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.18), hoodMat);
    hump.position.set(0, 0.26, -0.18 * p.chestW);
    chest.add(hump);
  } else if (type === 'spiker') {
    const capMat = regMat({ color: 0x2c4157 });
    const brassMat = regMat({ color: 0xd99b26 });
    const lensGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    allMats.push(lensGlowMat);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.168 * p.headS, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat);
    dome.position.set(0, 0.22, 0);
    head.add(dome);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.2 * p.headS, 0.036, 0.14), capMat);
    brim.position.set(0, 0.25, 0.15 * p.headS);
    head.add(brim);
    // Raised brass goggles on forehead
    [-0.062, 0.062].forEach((ox) => {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.046, 8), brassMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(ox, 0.31, 0.14 * p.headS);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.052, 8), lensGlowMat);
      glass.rotation.x = Math.PI / 2;
      glass.position.set(ox, 0.31, 0.142 * p.headS);
      head.add(ring, glass);
    });
    // Diagonal steel rail spikes holstered on back
    for (let si = -1; si <= 1; si++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.32, 0.038), silverMat);
      sp.position.set(si * 0.08, 0.2, -0.22 * p.chestW);
      sp.rotation.z = 0.25;
      chest.add(sp);
    }
  } else if (type === 'switchman') {
    const navyMat = regMat({ color: 0x1e2c40 });
    const brassMat = regMat({ color: 0xffbe0b });
    const flareMat = new THREE.MeshBasicMaterial({ color: 0xff451a });
    allMats.push(flareMat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.168 * p.headS, 0.156 * p.headS, 0.1, 10), navyMat);
    crown.position.set(0, 0.33, 0);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.22 * p.headS, 0.03, 0.15), darkMetalMat);
    brim.position.set(0, 0.29, 0.15 * p.headS);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), brassMat);
    badge.position.set(0, 0.34, 0.162 * p.headS);
    head.add(crown, brim, badge);
    // 3 glowing red signal flare tubes strapped across chest
    [-0.08, 0, 0.08].forEach((ox, i) => {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.22, 6), flareMat);
      tube.position.set(ox * 1.15, 0.22 - (i - 1) * 0.06, 0.21 * p.chestW);
      tube.rotation.z = -0.35;
      chest.add(tube);
    });
  } else if (type === 'stoker') {
    const brassMat = regMat({ color: 0xb58d38 });
    const copperMat = regMat({ color: 0xa65a2e });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff6b21 });
    allMats.push(glowMat);
    // Brass furnace respirator mask & glowing orange eye lenses
    [-0.068, 0.068].forEach((ox) => {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.055, 8), glowMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(ox * p.headS, 0.22, 0.155 * p.headS);
      head.add(lens);
    });
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.13, 8), brassMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.11, 0.175 * p.headS);
    head.add(snout);
    // Twin pressurized copper back boiler tanks
    [-0.1, 0.1].forEach((ox) => {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.44, 10), copperMat);
      tank.position.set(ox, 0.2, -0.24 * p.chestW);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.055, 10), brassMat);
      cap.position.set(ox, 0.42, -0.24 * p.chestW);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 6), glowMat);
      pipe.position.set(ox, 0.49, -0.24 * p.chestW);
      chest.add(tank, cap, pipe);
    });
  } else if (type === 'conductor') {
    const crimsonMat = regMat({ color: 0x7a1c28 });
    const goldMat = regMat({ color: 0xf4c430 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    allMats.push(lampMat);
    // Tall crimson-and-gold peaked conductor hat with glowing headlight emblem
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.168 * p.headS, 0.164 * p.headS, 0.08, 12), darkMetalMat);
    band.position.set(0, 0.29, 0);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.205 * p.headS, 0.17 * p.headS, 0.16, 12), crimsonMat);
    crown.position.set(0, 0.39, -0.01);
    const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.21 * p.headS, 0.206 * p.headS, 0.035, 12), goldMat);
    trim.position.set(0, 0.35, -0.01);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.24 * p.headS, 0.03, 0.16), darkMetalMat);
    brim.position.set(0, 0.27, 0.16 * p.headS);
    const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.05, 8), lampMat);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(0, 0.39, 0.185 * p.headS);
    head.add(band, crown, trim, brim, emblem);
    // Brass shoulder epaulettes & twin angled steam exhaust stacks on back
    [-1, 1].forEach((s) => {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.24), goldMat);
      ep.position.set(s * 0.28 * p.chestW, 0.36, 0);
      ep.rotation.z = -s * 0.18;
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.42, 8), darkMetalMat);
      stack.position.set(s * 0.13, 0.38, -0.25 * p.chestW);
      stack.rotation.z = -s * 0.18;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 8), goldMat);
      rim.position.set(s * 0.168, 0.58, -0.25 * p.chestW);
      rim.rotation.z = -s * 0.18;
      chest.add(ep, stack, rim);
    });
  }

  // --- ARMS ---
  function buildArm(sideSign) {
    const arm = new THREE.Group();
    arm.position.set(sideSign * (0.275 * p.chestW), 0.305, 0);
    chest.add(arm);

    const uMat = sideSign < 0 ? armLMat : armRMat;
    const fMat = sideSign < 0 ? forearmLMat : forearmRMat;

    const upper = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.41, rx: 0.068 * p.armW, rz: 0.068 * p.armW },
        { y: -0.35, rx: 0.092 * p.armW, rz: 0.092 * p.armW },
        { y: -0.24, rx: 0.104 * p.armW, rz: 0.102 * p.armW },
        { y: -0.12, rx: 0.114 * p.armW, rz: 0.110 * p.armW },
        { y: -0.02, rx: 0.120 * p.armW, rz: 0.114 * p.armW },
        { y: 0.055, rx: 0.108 * p.armW, rz: 0.102 * p.armW, ox: -sideSign * 0.015 },
        { y: 0.105, rx: 0.068 * p.armW, rz: 0.066 * p.armW, ox: -sideSign * 0.035 }
      ], 14),
      uMat
    );
    upper.castShadow = true;
    arm.add(upper);

    const forearm = new THREE.Group();
    forearm.position.y = -0.34;
    arm.add(forearm);

    const lower = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.285, rx: 0.070 * p.armW, rz: 0.070 * p.armW },
        { y: -0.240, rx: 0.080 * p.armW, rz: 0.080 * p.armW },
        { y: -0.175, rx: 0.092 * p.armW, rz: 0.092 * p.armW },
        { y: -0.080, rx: 0.098 * p.armW, rz: 0.098 * p.armW },
        { y: 0.015,  rx: 0.094 * p.armW, rz: 0.094 * p.armW },
        { y: 0.075,  rx: 0.072 * p.armW, rz: 0.072 * p.armW }
      ], 14),
      fMat
    );
    lower.castShadow = true;
    forearm.add(lower);

    // 3D spiked wrist bracer for Biker & Punk
    if (type === 'biker' || type === 'punk') {
      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088 * p.armW, 0.082 * p.armW, 0.085, 12),
        darkMetalMat
      );
      cuff.position.y = -0.24;
      forearm.add(cuff);
      for (let a = 0; a < 6; a++) {
        const th = (a / 6) * Math.PI * 2;
        const st = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.042, 4), silverMat);
        st.position.set(Math.sin(th) * 0.095 * p.armW, -0.24, Math.cos(th) * 0.095 * p.armW);
        st.rotation.set(Math.cos(th) * Math.PI * 0.5, 0, -Math.sin(th) * Math.PI * 0.5);
        forearm.add(st);
      }
    }

    const hand = new THREE.Group();
    hand.position.y = -0.34;
    forearm.add(hand);

    const fistBase = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.045, rx: 0.072 * p.armW, rz: 0.082 * p.armW },
        { y: 0.005,  rx: 0.070 * p.armW, rz: 0.080 * p.armW },
        { y: 0.055,  rx: 0.064 * p.armW, rz: 0.068 * p.armW },
        { y: 0.105,  rx: 0.062 * p.armW, rz: 0.062 * p.armW }
      ], 12),
      handMat
    );
    fistBase.castShadow = true;
    hand.add(fistBase);

    // 4 sculpted curled fingers (skin on fingerless gloves / bare fists, else matching wrap)
    const fingerMat = (type === 'biker' || type === 'punk' || type === 'merc') ? skinMat : handMat;
    for (let fi = 0; fi < 4; fi++) {
      const fx = (fi - 1.5) * 0.031 * p.armW;
      const finger = new THREE.Mesh(
        new THREE.BoxGeometry(0.028 * p.armW, 0.076 * p.armW, 0.095 * p.armW),
        fingerMat
      );
      finger.position.set(fx, -0.058 * p.armW, 0.022 * p.armW);
      finger.castShadow = true;
      hand.add(finger);
    }

    const thumb = new THREE.Mesh(
      new THREE.BoxGeometry(0.052 * p.armW, 0.064 * p.armW, 0.072 * p.armW),
      fingerMat
    );
    thumb.position.set(-sideSign * 0.056 * p.armW, -0.048 * p.armW, 0.052 * p.armW);
    hand.add(thumb);

    return { arm, forearm, hand };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // --- BESPOKE SCULPTED 3D HELD WEAPONS & SHIELDS ---
  if (type === 'skater') {
    // Graffiti Aluminum Baseball Bat (right hand)
    const bat = new THREE.Group();
    const gripMat = regMat({ color: 0x1a1c22 });
    const alloyMat = regMat({ color: 0xd0dae6 });
    const coralMat = regMat({ color: 0xff5c8a });
    const yellowMat = regMat({ color: 0xffe066 });

    const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 8), gripMat);
    pommel.rotation.x = Math.PI / 2;
    pommel.position.z = -0.1;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.3, 8), gripMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.z = 0.06;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.026, 0.62, 10), alloyMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.5;
    barrel.castShadow = true;
    const stripe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.045, 0.1, 10), coralMat);
    stripe1.rotation.x = Math.PI / 2;
    stripe1.position.z = 0.64;
    const stripe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.07, 10), yellowMat);
    stripe2.rotation.x = Math.PI / 2;
    stripe2.position.z = 0.45;
    const tipStud = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.04), darkMetalMat);
    tipStud.position.z = 0.81;
    bat.add(pommel, handle, barrel, stripe1, stripe2, tipStud);
    bat.position.set(0, -0.02, 0.02);
    rightArm.hand.add(bat);
    weaponMeshes.push(bat);
  } else if (type === 'welder') {
    // Heavy Forged Pipe Wrench (right hand)
    const wrench = new THREE.Group();
    const wrenchRed = regMat({ color: 0xb32e22 });
    const steelMat = regMat({ color: 0x7b8594 });
    const brassMat = regMat({ color: 0xd4a441 });

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.062, 0.72), wrenchRed);
    shaft.position.z = 0.28;
    shaft.castShadow = true;
    const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.14, 0.18), steelMat);
    headBox.position.set(0, 0.02, 0.68);
    const jawTop = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.055, 0.16), steelMat);
    jawTop.position.set(0, 0.11, 0.71);
    const jawBot = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.048, 0.13), steelMat);
    jawBot.position.set(0, -0.06, 0.72);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.085, 8), brassMat);
    nut.rotation.z = Math.PI / 2;
    nut.position.set(0, 0.02, 0.57);
    wrench.add(shaft, headBox, jawTop, jawBot, nut);
    wrench.position.set(0, -0.02, 0.02);
    rightArm.hand.add(wrench);
    weaponMeshes.push(wrench);

    // Riveted Harbor Hatch Shield (left forearm)
    const shieldGrp = new THREE.Group();
    const plateMat = regMat({ color: 0x383e48 });
    const hazardMat = regMat({ color: 0xf2b705 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.78, 0.065), plateMat);
    plate.castShadow = true;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.082), darkMetalMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.8, 0.082), darkMetalMat);
    const hazardTop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.078), hazardMat);
    hazardTop.position.y = 0.28;
    const hazardBot = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.078), hazardMat);
    hazardBot.position.y = -0.28;
    shieldGrp.add(plate, crossH, crossV, hazardTop, hazardBot);
    [[-0.22, 0.34], [0.22, 0.34], [-0.22, 0], [0.22, 0], [-0.22, -0.34], [0.22, -0.34]].forEach(([rx, ry]) => {
      const rv = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.092), silverMat);
      rv.position.set(rx, ry, 0);
      shieldGrp.add(rv);
    });
    shieldGrp.position.set(-0.14, -0.14, 0.14);
    shieldGrp.rotation.y = -0.2;
    leftArm.forearm.add(shieldGrp);
    weaponMeshes.push(shieldGrp);
  } else if (type === 'spark') {
    // Twin Arc-Stun Batons (long right, compact left)
    const cyanTipMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
    allMats.push(cyanTipMat);
    const coilMat = regMat({ color: 0xc97b38 });

    const buildBaton = (shaftLen) => {
      const b = new THREE.Group();
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.2, 8), darkMetalMat);
      grip.rotation.x = Math.PI / 2;
      grip.position.z = 0.02;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, shaftLen, 8), silverMat);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.z = 0.12 + shaftLen * 0.5;
      shaft.castShadow = true;
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.1, 8), coilMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.z = 0.22;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.14), cyanTipMat);
      tip.position.z = 0.14 + shaftLen;
      b.add(grip, shaft, coil, tip);
      b.position.set(0, -0.02, 0.02);
      return b;
    };

    const batonR = buildBaton(0.56);
    const batonL = buildBaton(0.36);
    rightArm.hand.add(batonR);
    leftArm.hand.add(batonL);
    weaponMeshes.push(batonR, batonL);
  } else if (type === 'ronin') {
    // Crimson Street Katana (right hand)
    const katana = new THREE.Group();
    const hiltMat = regMat({ color: 0x8e1828 });
    const goldMat = regMat({ color: 0xf4c430 });
    const bladeMat = regMat({ color: 0xe6edf5 });

    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.044, 0.3), hiltMat);
    hilt.position.z = -0.02;
    const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.026, 8), goldMat);
    tsuba.rotation.x = Math.PI / 2;
    tsuba.position.z = 0.14;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.056, 1.08), bladeMat);
    blade.position.z = 0.69;
    blade.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 4), bladeMat);
    tip.rotation.x = Math.PI / 2;
    tip.scale.set(0.45, 1, 1);
    tip.position.z = 1.28;
    katana.add(hilt, tsuba, blade, tip);
    katana.position.set(0, -0.02, 0.02);
    rightArm.hand.add(katana);
    weaponMeshes.push(katana);
  } else if (type === 'pyro') {
    // Forged Foundry Crowbar (right hand)
    const crowbar = new THREE.Group();
    const ironRed = regMat({ color: 0xb33820 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6), ironRed);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.28;
    shaft.castShadow = true;
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.12, 0.08), silverMat);
    hook.position.set(0, 0.05, 0.65);
    hook.rotation.x = 0.55;
    const claw = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.036, 0.09), silverMat);
    claw.position.set(0, -0.015, -0.09);
    crowbar.add(shaft, hook, claw);
    crowbar.position.set(0, -0.02, 0.02);
    rightArm.hand.add(crowbar);
    weaponMeshes.push(crowbar);
  } else if (type === 'boxer') {
    // Oversized sculpted red & gold 3D Boxing Gloves (both hands)
    const gloveMat = regMat({ color: 0xd92e2e });
    const cuffMat = regMat({ color: 0xffd166 });
    const makeGlove = () => {
      const g = new THREE.Group();
      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), gloveMat);
      fist.scale.set(0.95, 0.9, 1.15);
      fist.position.set(0, -0.02, 0.05);
      fist.castShadow = true;
      const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 6), gloveMat);
      thumb.position.set(0.08, -0.02, 0.02);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.1, 8), cuffMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, -0.01, -0.06);
      g.add(fist, thumb, cuff);
      return g;
    };
    const gloveR = makeGlove();
    const gloveL = makeGlove();
    gloveL.scale.x = -1;
    rightArm.hand.add(gloveR);
    leftArm.hand.add(gloveL);
    weaponMeshes.push(gloveR, gloveL);
  } else if (type === 'grappler') {
    // Heavy linked 3D Iron Chain Wrap & Fist Lock (right forearm/hand)
    const chain = new THREE.Group();
    const linkMat = regMat({ color: 0x8b949e });
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 6, 10), linkMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, -0.08 + i * 0.065, 0);
      chain.add(ring);
    }
    const hang = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.24, 0.065), darkMetalMat);
    hang.position.set(0.05, -0.18, 0.12);
    chain.add(hang);
    rightArm.hand.add(chain);
    weaponMeshes.push(chain);
  } else if (type === 'juggernaut') {
    // Massive 3D Steel I-Beam / Pneumatic Maul (right hand)
    const maul = new THREE.Group();
    const steelMat = regMat({ color: 0x5c6470 });
    const warnMat = regMat({ color: 0xf2be22 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 8), darkMetalMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.36;
    shaft.castShadow = true;
    const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.42), steelMat);
    headBlock.position.z = 0.84;
    headBlock.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.44), warnMat);
    band.position.z = 0.84;
    maul.add(shaft, headBlock, band);
    maul.position.set(0, -0.02, 0.02);
    rightArm.hand.add(maul);
    weaponMeshes.push(maul);
  } else if (type === 'hazmat') {
    // Pressurized 3D Sludge Nozzle Sprayer (right hand)
    const sprayer = new THREE.Group();
    const oozeMat = new THREE.MeshBasicMaterial({ color: 0x6bff38 });
    allMats.push(oozeMat);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.72, 8), darkMetalMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.z = 0.28;
    tube.castShadow = true;
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.22, 8), oozeMat);
    canister.position.set(0, 0.09, 0.34);
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.14, 8), silverMat);
    nozzle.rotation.x = -Math.PI / 2;
    nozzle.position.z = 0.68;
    sprayer.add(tube, canister, nozzle);
    sprayer.position.set(0, -0.02, 0.02);
    rightArm.hand.add(sprayer);
    weaponMeshes.push(sprayer);
  } else if (type === 'lurker') {
    // Twin jagged 3D Rusted Rebar Pipe Claws (both hands)
    const rustMat = regMat({ color: 0x6e4738 });
    const makeClaw = () => {
      const c = new THREE.Group();
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.12), darkMetalMat);
      c.add(cuff);
      [-0.045, 0, 0.045].forEach((ox, idx) => {
        const len = idx === 1 ? 0.56 : 0.44;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.032, len), rustMat);
        blade.position.set(ox, 0.01, len * 0.5 + 0.04);
        blade.castShadow = true;
        c.add(blade);
      });
      c.position.set(0, -0.02, 0.02);
      return c;
    };
    const clawR = makeClaw();
    const clawL = makeClaw();
    rightArm.hand.add(clawR);
    leftArm.hand.add(clawL);
    weaponMeshes.push(clawR, clawL);
  } else if (type === 'spiker') {
    // Long-handled 3D Railroad Sledgehammer (right hand)
    const sledge = new THREE.Group();
    const ashMat = regMat({ color: 0xa37846 });
    const ironMat = regMat({ color: 0x3b424c });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 1.02, 8), ashMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.42;
    shaft.castShadow = true;
    const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.42), ironMat);
    headBlock.position.z = 0.9;
    headBlock.castShadow = true;
    const capF = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.06), silverMat);
    capF.position.z = 1.1;
    const capB = capF.clone();
    capB.position.z = 0.7;
    sledge.add(shaft, headBlock, capF, capB);
    sledge.position.set(0, -0.02, 0.02);
    rightArm.hand.add(sledge);
    weaponMeshes.push(sledge);
  } else if (type === 'switchman') {
    // Glowing 3D Brass Signal Lantern (right hand) + Switch Flare Stick (left hand)
    const brassMat = regMat({ color: 0xd9a82b });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b });
    const flareMat = new THREE.MeshBasicMaterial({ color: 0xff451a });
    allMats.push(coreMat, flareMat);

    const lantern = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 8), brassMat);
    base.position.set(0, -0.1, 0.24);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 8), coreMat);
    core.position.set(0, 0.02, 0.24);
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.1, 8), brassMat);
    top.position.set(0, 0.15, 0.24);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 6), darkMetalMat);
    chain.rotation.x = Math.PI / 2;
    chain.position.set(0, 0.02, 0.12);
    lantern.add(base, core, top, chain);
    rightArm.hand.add(lantern);
    weaponMeshes.push(lantern);

    const flareStick = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.44, 6), darkMetalMat);
    rod.rotation.x = Math.PI / 2;
    rod.position.z = 0.2;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.12), flareMat);
    tip.position.z = 0.42;
    flareStick.add(rod, tip);
    leftArm.hand.add(flareStick);
    weaponMeshes.push(flareStick);
  } else if (type === 'stoker') {
    // Pressurized 3D Steam-Piston Lance / Coal Shovel-Pike (right hand)
    const lance = new THREE.Group();
    const brassMat = regMat({ color: 0xb58d38 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff6b21 });
    allMats.push(glowMat);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.05, 8), darkMetalMat);
    pole.rotation.x = Math.PI / 2;
    pole.position.z = 0.42;
    pole.castShadow = true;
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 8), brassMat);
    valve.rotation.x = Math.PI / 2;
    valve.position.z = 0.62;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.34), silverMat);
    blade.position.z = 0.96;
    blade.castShadow = true;
    const tipGlow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.1), glowMat);
    tipGlow.position.z = 1.1;
    lance.add(pole, valve, blade, tipGlow);
    lance.position.set(0, -0.02, 0.02);
    rightArm.hand.add(lance);
    weaponMeshes.push(lance);
  } else if (type === 'conductor') {
    // Massive 3D Steam-Piston Rail Scepter / Brass Bell-Maul (right hand)
    const scepter = new THREE.Group();
    const goldMat = regMat({ color: 0xf4c430 });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b });
    allMats.push(coreMat);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.24, 8), darkMetalMat);
    staff.rotation.x = Math.PI / 2;
    staff.position.z = 0.48;
    staff.castShadow = true;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.09), goldMat);
    guard.position.z = 0.88;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), coreMat);
    core.position.z = 1.02;
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.28, 10), goldMat);
    bell.rotation.x = Math.PI / 2;
    bell.position.z = 1.14;
    bell.castShadow = true;
    scepter.add(staff, guard, core, bell);
    scepter.position.set(0, -0.02, 0.02);
    rightArm.hand.add(scepter);
    weaponMeshes.push(scepter);
  }

  // --- LEGS ---
  function buildLeg(sideSign) {
    const thigh = new THREE.Group();
    thigh.position.set(sideSign * (0.135 * p.waistW), -0.02, 0);
    hips.add(thigh);

    const tMat = sideSign < 0 ? thighLMat : thighRMat;
    const sMat = sideSign < 0 ? shinLMat : shinRMat;

    const upper = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.51, rx: 0.076 * p.legW, rz: 0.080 * p.legW },
        { y: -0.44, rx: 0.102 * p.legW, rz: 0.106 * p.legW },
        { y: -0.30, rx: 0.118 * p.legW, rz: 0.124 * p.legW },
        { y: -0.14, rx: 0.130 * p.legW, rz: 0.138 * p.legW },
        { y: -0.01, rx: 0.134 * p.legW, rz: 0.140 * p.legW },
        { y: 0.085, rx: 0.114 * p.legW, rz: 0.118 * p.legW, ox: -sideSign * 0.015 },
        { y: 0.135, rx: 0.076 * p.legW, rz: 0.078 * p.legW, ox: -sideSign * 0.030 }
      ], 14),
      tMat
    );
    upper.castShadow = true;
    thigh.add(upper);

    const shin = new THREE.Group();
    shin.position.y = -0.44;
    thigh.add(shin);

    const lower = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.435, rx: 0.084 * p.legW, rz: 0.090 * p.legW },
        { y: -0.395, rx: 0.104 * p.legW, rz: 0.110 * p.legW },
        { y: -0.335, rx: 0.094 * p.legW, rz: 0.100 * p.legW },
        { y: -0.200, rx: 0.108 * p.legW, rz: 0.116 * p.legW, oz: -0.008 },
        { y: -0.060, rx: 0.104 * p.legW, rz: 0.108 * p.legW },
        { y: 0.020,  rx: 0.102 * p.legW, rz: 0.106 * p.legW },
        { y: 0.085,  rx: 0.078 * p.legW, rz: 0.082 * p.legW }
      ], 14),
      sMat
    );
    lower.castShadow = true;
    shin.add(lower);

    // 3D tactical knee pads on Hoodie & Merc
    if (type === 'hoodie' || type === 'merc') {
      const padMat = regMat({ color: type === 'merc' ? 0x3b3f2b : 0x3e4044 });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.145 * p.legW, 0.135, 0.065), padMat);
      pad.position.set(0, -0.02, 0.115 * p.legW);
      shin.add(pad);
    }

    const foot = new THREE.Group();
    foot.position.set(0, -0.46, 0.05);
    shin.add(foot);

    const shoeUpper = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.022, rx: 0.095 * p.legW, rz: 0.178 * p.legW, oz: 0.022 },
        { y: 0.015,  rx: 0.092 * p.legW, rz: 0.172 * p.legW, oz: 0.018 },
        { y: 0.052,  rx: 0.086 * p.legW, rz: 0.154 * p.legW, oz: 0.008 },
        { y: 0.092,  rx: 0.080 * p.legW, rz: 0.118 * p.legW, oz: -0.018 },
        { y: 0.125,  rx: 0.076 * p.legW, rz: 0.092 * p.legW, oz: -0.032 }
      ], 14),
      shoeMat
    );
    shoeUpper.castShadow = true;
    foot.add(shoeUpper);

    const sole = new THREE.Mesh(
      createLoftedGeometry([
        { y: -0.048, rx: 0.098 * p.legW, rz: 0.184 * p.legW, oz: 0.022 },
        { y: -0.020, rx: 0.099 * p.legW, rz: 0.186 * p.legW, oz: 0.022 }
      ], 14),
      soleMat
    );
    foot.add(sole);

    return { thigh, shin, foot };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    root,
    shadowDisc,
    bodyMat: chestMat,
    weaponMeshes,
    weaponType: ENEMY_WEAPON_TYPES[type] || null,
    setFlash(mode) {
      for (let i = 0; i < allMats.length; i++) {
        const m = allMats[i];
        if (!m.emissive) continue;
        if (mode === 'hit') m.emissive.setHex(0xffffff);
        else if (mode === 'invuln') m.emissive.setHex(0x0088aa);
        else if (mode === 'guardbreak') m.emissive.setHex(0xff5500);
        else if (mode === 'charge') m.emissive.setHex(0x00d5ff);
        else if (mode === 'chargeMax') m.emissive.setHex(0xff2a85);
        else if (mode === 'secondwind') m.emissive.setHex(0xffcc22);
        else if (mode === 'counter') m.emissive.setHex(0xffd166);
        else if (mode === 'armor') m.emissive.setHex(0xff6a1a);
        else if (mode === 'throw') m.emissive.setHex(0xff4411);
        else if (mode === 'rage') m.emissive.setHex(0xcc1a2a);
        else if (mode === 'poison') m.emissive.setHex(0x44cc22);
        else if (mode === 'overheat') m.emissive.setHex(0xff5a1a);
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
