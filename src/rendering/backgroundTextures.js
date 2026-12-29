// =========================================================================
// Crisp Retro Pixel-Art Environment Texture Generator
// Matches sculpted character art style (NearestFilter, SRGBColorSpace)
// Safe null fallbacks when executed in headless Node.js
// =========================================================================
import * as THREE from 'three';

function hash2(x, y, seed = 1) {
  let n = Math.imul(x + seed * 37, 374761393) + Math.imul(y + seed * 17, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  return (Math.imul(n, 1274126177) >>> 0) / 4294967295;
}

function hexToCss(hex) {
  return `#${new THREE.Color(hex).getHexString()}`;
}

function buildCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1, useMipmap = false) {
  if (typeof document === 'undefined') return null;
  const cvs = document.createElement('canvas');
  cvs.width = w;
  cvs.height = h;
  const ctx = cvs.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = useMipmap ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter;
  tex.generateMipmaps = useMipmap;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createAsphaltTexture(repeatX = 4, repeatY = 2) {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#c8ccd1';
    ctx.fillRect(0, 0, w, h);

    // Subtle aggregate grain (kept gentle to prevent moire shimmer)
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = hash2(x, y, 11);
        if (r > 0.72) {
          ctx.fillStyle = '#d7dbe0';
          ctx.fillRect(x, y, 2, 2);
        } else if (r < 0.28) {
          ctx.fillStyle = '#b4b9bf';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Subtle longitudinal tire wear bands baked directly into texture (zero z-fighting!)
    ctx.fillStyle = 'rgba(72, 78, 86, 0.16)';
    ctx.fillRect(0, 22, w, 16);
    ctx.fillRect(0, 86, w, 16);

    // Subtle curb gutter darkening
    ctx.fillStyle = 'rgba(54, 58, 64, 0.22)';
    ctx.fillRect(0, 0, w, 10);

    // Faint tarred crack
    ctx.fillStyle = 'rgba(60, 64, 70, 0.34)';
    let cx = 24;
    for (let cy = 36; cy < 76; cy += 4) {
      ctx.fillRect(cx, cy, 2, 4);
      cx += hash2(cx, cy, 5) > 0.5 ? 2 : -1;
    }

    // Occasional rectangular patch baked flush
    ctx.fillStyle = 'rgba(84, 90, 98, 0.26)';
    ctx.fillRect(72, 48, 28, 18);
    ctx.fillStyle = 'rgba(60, 64, 70, 0.3)';
    ctx.fillRect(72, 48, 28, 1);
    ctx.fillRect(72, 65, 28, 1);
  }, repeatX, repeatY, true);
}

export function createSidewalkTexture(repeatX = 6, repeatY = 1) {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e0dad0';
    ctx.fillRect(0, 0, w, h);

    // Fine concrete speckle
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = hash2(x, y, 23);
        if (r > 0.78) {
          ctx.fillStyle = '#ebe6dd';
          ctx.fillRect(x, y, 2, 2);
        } else if (r < 0.2) {
          ctx.fillStyle = '#cec7bb';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Subtle tile shade variation
    ctx.fillStyle = 'rgba(130, 122, 110, 0.08)';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillRect(64, 64, 64, 64);

    // Crisp expansion joints (baked in — zero z-fighting!)
    ctx.fillStyle = '#9e978c';
    ctx.fillRect(0, 63, w, 2);
    ctx.fillRect(63, 0, 2, h);
    ctx.fillRect(0, 126, w, 2);
    ctx.fillRect(126, 0, 2, h);

    // Highlight bevel along joint edges
    ctx.fillStyle = '#f2ede5';
    ctx.fillRect(0, 65, w, 1);
    ctx.fillRect(65, 0, 1, h);

    // Curb edge grime near street
    ctx.fillStyle = 'rgba(110, 102, 92, 0.24)';
    ctx.fillRect(0, h - 10, w, 10);
  }, repeatX, repeatY, true);
}

export function createBrickFacadeTexture(variant = 0) {
  return buildCanvasTex(64, 64, (ctx, w, h) => {
    if (variant === 1) {
      // Weathered brownstone blocks
      ctx.fillStyle = '#c8bfb5';
      ctx.fillRect(0, 0, w, h);
      const bh = 16;
      const bw = 32;
      for (let row = 0; row < 4; row++) {
        const off = (row % 2) * 16;
        for (let col = -1; col < 3; col++) {
          const s = 205 + Math.floor(hash2(col, row, 41) * 35);
          ctx.fillStyle = `rgb(${s + 4},${s - 2},${s - 8})`;
          ctx.fillRect(col * bw + off + 1, row * bh + 1, bw - 2, bh - 2);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(col * bw + off + 1, row * bh + 1, bw - 2, 2);
          ctx.fillStyle = 'rgba(0,0,0,0.08)';
          ctx.fillRect(col * bw + off + 1, row * bh + bh - 3, bw - 2, 2);
        }
      }
    } else if (variant === 2) {
      // Warm sandstone ashlar
      ctx.fillStyle = '#dcd4c8';
      ctx.fillRect(0, 0, w, h);
      const bh = 16;
      for (let row = 0; row < 4; row++) {
        const bw = row % 2 === 0 ? 32 : 21;
        for (let x = -16; x < w + 24; x += bw) {
          const s = 215 + Math.floor(hash2(x, row, 57) * 28);
          ctx.fillStyle = `rgb(${s + 6},${s + 1},${s - 8})`;
          ctx.fillRect(x + 1, row * bh + 1, bw - 2, bh - 2);
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.fillRect(x + 1, row * bh + 1, bw - 2, 1);
        }
      }
    } else {
      // Classic running-bond brick
      ctx.fillStyle = '#dfd8ce';
      ctx.fillRect(0, 0, w, h);
      const bh = 8;
      const bw = 16;
      for (let row = 0; row < 8; row++) {
        const off = (row % 2) * 8;
        for (let col = -1; col < 5; col++) {
          const r = hash2(col, row, 31);
          const s = 198 + Math.floor(r * 44);
          ctx.fillStyle = `rgb(${Math.min(255, s + 12)},${s - 4},${s - 10})`;
          ctx.fillRect(col * bw + off + 1, row * bh + 1, bw - 2, bh - 2);
          if (r > 0.72) {
            ctx.fillStyle = 'rgba(60, 38, 28, 0.14)';
            ctx.fillRect(col * bw + off + 1, row * bh + 4, bw - 2, 3);
          }
        }
      }
    }
    // Subtle vertical weathering tint
    ctx.fillStyle = 'rgba(40, 30, 24, 0.06)';
    ctx.fillRect(0, 0, w, 4);
  }, 2, 3, true);
}

export function createWindowTexture(variant = 0) {
  return buildCanvasTex(48, 64, (ctx, w, h) => {
    // Outer dark recessed cavity
    ctx.fillStyle = '#25323d';
    ctx.fillRect(0, 0, w, h);

    // Sky reflection gradient on upper & lower glass
    const skyColors = ['#6b9ec2', '#7fb0d1', '#5a8ab0', '#8bb6d4'];
    const baseSky = skyColors[variant % skyColors.length];
    ctx.fillStyle = baseSky;
    ctx.fillRect(4, 4, w - 8, h - 8);

    // Lower darker interior shadow
    ctx.fillStyle = '#334859';
    ctx.fillRect(4, 34, w - 8, 26);

    // Diagonal sunlit window reflection streaks
    ctx.fillStyle = 'rgba(232, 245, 255, 0.55)';
    for (let i = 0; i < 20; i++) {
      ctx.fillRect(6 + i, 26 - i, 4, 2);
      ctx.fillRect(18 + i, 56 - i, 3, 2);
    }

    // Optional blinds or curtains
    if (variant % 3 === 0) {
      // Venetian blinds on top half
      ctx.fillStyle = '#e6e0d2';
      for (let by = 6; by < 26; by += 4) {
        ctx.fillRect(5, by, w - 10, 2);
      }
    } else if (variant % 3 === 1) {
      // Side curtains
      const curtainCol = variant % 2 === 0 ? '#d9c5b2' : '#c9b3a3';
      ctx.fillStyle = curtainCol;
      ctx.fillRect(4, 4, 8, h - 8);
      ctx.fillRect(w - 12, 4, 8, h - 8);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(10, 4, 2, h - 8);
      ctx.fillRect(w - 12, 4, 2, h - 8);
    } else {
      // Warm interior glow hint at bottom
      ctx.fillStyle = 'rgba(255, 224, 155, 0.25)';
      ctx.fillRect(10, 38, 28, 18);
    }

    // Crisp sash frame & mullions
    ctx.fillStyle = '#ede8df';
    ctx.fillRect(0, 0, w, 4);
    ctx.fillRect(0, h - 4, w, 4);
    ctx.fillRect(0, 0, 4, h);
    ctx.fillRect(w - 4, 0, 4, h);
    ctx.fillRect(0, 30, w, 4);
    ctx.fillRect(22, 4, 3, 26);
    ctx.fillRect(22, 34, 3, 26);

    ctx.fillStyle = '#a8a298';
    ctx.fillRect(4, 34, w - 8, 1);
  });
}

export function createStorefrontTexture(variant = 0) {
  return buildCanvasTex(128, 64, (ctx, w, h) => {
    if (variant === 3) {
      // Corrugated metal roll-up shutter
      ctx.fillStyle = '#9aa3ac';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 4) {
        ctx.fillStyle = '#737c85';
        ctx.fillRect(0, y, w, 1);
        ctx.fillStyle = '#bdc5cd';
        ctx.fillRect(0, y + 1, w, 1);
      }
      // Side guide rails
      ctx.fillStyle = '#474f57';
      ctx.fillRect(0, 0, 6, h);
      ctx.fillRect(w - 6, 0, 6, h);
      ctx.fillRect(0, h - 6, w, 6);
      // Lock latch
      ctx.fillStyle = '#31363b';
      ctx.fillRect(58, h - 14, 12, 8);
      ctx.fillStyle = '#d4b44a';
      ctx.fillRect(62, h - 11, 4, 4);
      return;
    }

    // Exterior dark wood/metal storefront frame
    const frameCols = ['#36474f', '#4e3529', '#2f4538'];
    const trimCol = frameCols[variant % frameCols.length];
    ctx.fillStyle = trimCol;
    ctx.fillRect(0, 0, w, h);

    // Kickplate panel along bottom
    ctx.fillStyle = '#273036';
    ctx.fillRect(4, h - 14, w - 8, 12);

    // Glass display windows (left & center-right) + glass shop door
    const drawGlassBay = (x, y, bw, bh, accent) => {
      ctx.fillStyle = '#2a3c4a';
      ctx.fillRect(x, y, bw, bh);
      // Interior shelves & warm lamp light
      ctx.fillStyle = 'rgba(255, 224, 160, 0.25)';
      ctx.fillRect(x + 2, y + 2, bw - 4, 10);
      ctx.fillStyle = accent;
      for (let sy = y + 16; sy < y + bh - 4; sy += 10) {
        ctx.fillRect(x + 4, sy, bw - 8, 3);
        ctx.fillStyle = '#e8dfd1';
        for (let ix = x + 6; ix < x + bw - 8; ix += 7) {
          ctx.fillRect(ix, sy - 4, 4, 4);
        }
        ctx.fillStyle = accent;
      }
      // Diagonal daylight glass shine
      ctx.fillStyle = 'rgba(220, 240, 255, 0.34)';
      for (let d = 0; d < 24; d++) {
        ctx.fillRect(x + 4 + d, y + 28 - d, 4, 2);
      }
    };

    const accents = ['#c96f4a', '#5b8a6b', '#d1a345'];
    const acc = accents[variant % accents.length];
    drawGlassBay(6, 6, 46, 42, acc);
    drawGlassBay(80, 6, 42, 42, acc);

    // Shop door
    ctx.fillStyle = '#2c3d4a';
    ctx.fillRect(56, 6, 20, h - 8);
    ctx.fillStyle = '#5c7e99';
    ctx.fillRect(59, 10, 14, 28);
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(62, 18, 8, 5); // OPEN placard
    ctx.fillStyle = '#d4d8dc';
    ctx.fillRect(72, 34, 2, 8); // Door handle
  });
}

export function createAwningTexture() {
  return buildCanvasTex(64, 32, (ctx, w, h) => {
    ctx.fillStyle = '#f7f5f0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#cfd4d9';
    for (let x = 0; x < w; x += 16) {
      ctx.fillRect(x, 0, 8, h);
    }
    // Bottom trim shadow band
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, h - 5, w, 5);
    ctx.fillStyle = '#ffffff';
    for (let x = 0; x < w; x += 8) {
      ctx.fillRect(x + 2, h - 3, 4, 2);
    }
  }, 2, 1);
}

export function createSignTexture(label, bgHex, fgHex = 0xfff8e6, borderHex = 0xe8dcc8) {
  return buildCanvasTex(128, 32, (ctx, w, h) => {
    ctx.fillStyle = hexToCss(bgHex);
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = hexToCss(borderHex);
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(6, 22, w - 12, 4);
    ctx.fillStyle = hexToCss(fgHex);
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 1);
  });
}

export function createBarkTexture() {
  return buildCanvasTex(32, 64, (ctx, w, h) => {
    ctx.fillStyle = '#735339';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) {
      ctx.fillStyle = hash2(x, 0, 91) > 0.45 ? '#5c402a' : '#856244';
      ctx.fillRect(x, 0, 2, h);
    }
    for (let y = 0; y < h; y += 8) {
      ctx.fillStyle = 'rgba(42, 28, 18, 0.35)';
      ctx.fillRect(Math.floor(hash2(y, 1, 92) * 24), y, 6, 2);
    }
  });
}

export function createFoliageTexture() {
  return buildCanvasTex(48, 48, (ctx, w, h) => {
    ctx.fillStyle = '#539449';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      for (let x = 0; x < w; x += 4) {
        const r = hash2(x, y, 73);
        if (r > 0.65) {
          ctx.fillStyle = '#72b85f';
          ctx.fillRect(x, y, 4, 4);
        } else if (r < 0.28) {
          ctx.fillStyle = '#3d7337';
          ctx.fillRect(x, y, 4, 4);
        }
      }
    }
  });
}

export function createSkylineTexture() {
  return buildCanvasTex(64, 128, (ctx, w, h) => {
    ctx.fillStyle = '#99aec4';
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical mullion bands
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, 0, 2, h);
    }

    // Daylight reflective window grid
    for (let y = 6; y < h - 6; y += 10) {
      for (let x = 6; x < w - 6; x += 10) {
        const r = hash2(x, y, 111);
        ctx.fillStyle = r > 0.65 ? '#c7dced' : (r > 0.25 ? '#7591ab' : '#637e96');
        ctx.fillRect(x, y, 6, 6);
      }
    }
  }, 1, 2, true);
}

// =========================================================================
// Ghetto / Rust Row Pixel-Art Textures (Level 6 — South Side Badlands)
// =========================================================================

export function createGhettoAsphaltTexture(repeatX = 4, repeatY = 2) {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#8b9094';
    ctx.fillRect(0, 0, w, h);

    // Coarse gritty aggregate
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = hash2(x, y, 211);
        if (r > 0.72) {
          ctx.fillStyle = '#9ea2a6';
          ctx.fillRect(x, y, 2, 2);
        } else if (r < 0.34) {
          ctx.fillStyle = '#6c7075';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Dark oil slick patches & tire wear tracks
    ctx.fillStyle = 'rgba(34, 36, 38, 0.3)';
    ctx.fillRect(0, 18, w, 18);
    ctx.fillRect(0, 88, w, 18);
    ctx.fillStyle = 'rgba(22, 24, 28, 0.42)';
    ctx.fillRect(36, 46, 26, 16);
    ctx.fillRect(88, 70, 22, 12);

    // Heavy curb gutter grime
    ctx.fillStyle = 'rgba(28, 28, 26, 0.44)';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 12, w, 12);

    // Patched pothole square
    ctx.fillStyle = 'rgba(54, 56, 60, 0.55)';
    ctx.fillRect(14, 62, 24, 20);
    ctx.fillStyle = 'rgba(20, 22, 24, 0.65)';
    ctx.fillRect(14, 62, 24, 2);
    ctx.fillRect(14, 80, 24, 2);
    ctx.fillRect(14, 62, 2, 20);
    ctx.fillRect(36, 62, 2, 20);

    // Webbed tar cracks
    ctx.fillStyle = 'rgba(22, 24, 26, 0.72)';
    let cx = 68;
    for (let cy = 10; cy < 118; cy += 4) {
      ctx.fillRect(cx, cy, 2, 4);
      if (cy % 16 === 0) ctx.fillRect(cx - 8, cy + 2, 10, 2);
      if (cy % 24 === 0) ctx.fillRect(cx + 2, cy - 2, 12, 2);
      cx += hash2(cx, cy, 219) > 0.48 ? 2 : -2;
    }

    // Tiny crushed litter flecks baked flush (zero z-fighting)
    const litterCols = ['#d9d2c0', '#b8b09a', '#8c4b3a', '#4f6e52'];
    for (let i = 0; i < 24; i++) {
      const lx = Math.floor(hash2(i, 3, 223) * (w - 4));
      const ly = Math.floor(hash2(i, 9, 227) * (h - 4));
      ctx.fillStyle = litterCols[i % litterCols.length];
      ctx.fillRect(lx, ly, 2, 2);
    }
  }, repeatX, repeatY, true);
}

export function createGhettoSidewalkTexture(repeatX = 6, repeatY = 1) {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#c4bdb0';
    ctx.fillRect(0, 0, w, h);

    // Stained speckled concrete
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = hash2(x, y, 241);
        if (r > 0.76) {
          ctx.fillStyle = '#d1cabd';
          ctx.fillRect(x, y, 2, 2);
        } else if (r < 0.28) {
          ctx.fillStyle = '#a69e90';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Dark grime/spill stains
    ctx.fillStyle = 'rgba(56, 48, 38, 0.24)';
    ctx.fillRect(14, 18, 28, 22);
    ctx.fillRect(82, 74, 24, 30);

    // Expansion joints with tiny green weed tufts
    ctx.fillStyle = '#6c665c';
    ctx.fillRect(0, 62, w, 3);
    ctx.fillRect(62, 0, 3, h);
    ctx.fillRect(0, 125, w, 3);
    ctx.fillRect(125, 0, 3, h);

    ctx.fillStyle = '#4e6e3e';
    for (let wx = 6; wx < w; wx += 22) {
      ctx.fillRect(wx, 61, 4, 4);
      ctx.fillRect(wx + 2, 59, 2, 3);
    }

    // Diagonal slab fractures
    ctx.fillStyle = 'rgba(48, 44, 38, 0.6)';
    for (let d = 0; d < 28; d += 2) {
      ctx.fillRect(18 + d, 72 + Math.floor(d * 0.7), 2, 2);
      ctx.fillRect(96 - d, 10 + Math.floor(d * 0.85), 2, 2);
    }

    // Heavy curb grime along bottom
    ctx.fillStyle = 'rgba(46, 42, 36, 0.42)';
    ctx.fillRect(0, h - 14, w, 14);
  }, repeatX, repeatY, true);
}

export function createGhettoBrickTexture(variant = 0) {
  return buildCanvasTex(64, 64, (ctx, w, h) => {
    if (variant === 1) {
      // Weathered housing-project concrete blocks with dark runoff streaks
      ctx.fillStyle = '#999289';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 4; row++) {
        const off = (row % 2) * 16;
        for (let col = -1; col < 3; col++) {
          const s = 152 + Math.floor(hash2(col, row, 257) * 34);
          ctx.fillStyle = `rgb(${s + 4},${s},${s - 6})`;
          ctx.fillRect(col * 32 + off + 1, row * 16 + 1, 30, 14);
        }
      }
      // Vertical dark water-runoff streaks
      for (let sx = 6; sx < w; sx += 14) {
        ctx.fillStyle = 'rgba(34, 30, 26, 0.28)';
        ctx.fillRect(sx, 0, 3, 28 + Math.floor(hash2(sx, 2, 263) * 28));
      }
      // Stenciled street tag
      ctx.fillStyle = '#d9483b';
      ctx.fillRect(10, 44, 18, 6);
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(14, 42, 10, 4);
      ctx.fillRect(36, 46, 16, 5);
    } else if (variant === 2) {
      // Patched cinderblock & peeling plaster with street graffiti splashes
      ctx.fillStyle = '#a89f92';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 8) {
        const off = ((y / 8) % 2) * 8;
        for (let x = -8; x < w + 8; x += 16) {
          const s = 160 + Math.floor(hash2(x, y, 269) * 32);
          ctx.fillStyle = `rgb(${s},${s - 4},${s - 10})`;
          ctx.fillRect(x + off + 1, y + 1, 14, 6);
        }
      }
      // Peeling plaster patch
      ctx.fillStyle = '#75665a';
      ctx.fillRect(8, 12, 18, 16);
      ctx.fillStyle = '#5e5046';
      ctx.fillRect(10, 14, 14, 10);
      // Vibrant spray-paint mural splash across bottom half
      ctx.fillStyle = '#2d8c78';
      ctx.fillRect(6, 36, 22, 16);
      ctx.fillStyle = '#e06c2e';
      ctx.fillRect(20, 38, 28, 14);
      ctx.fillStyle = '#f2d649';
      ctx.fillRect(12, 40, 30, 8);
      ctx.fillStyle = '#1b181a';
      ctx.fillRect(10, 40, 2, 12);
      ctx.fillRect(46, 38, 2, 14);
    } else {
      // Soot-stained crumbling brick with colorful spray-paint tag
      ctx.fillStyle = '#b5a89a';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 8; row++) {
        const off = (row % 2) * 8;
        for (let col = -1; col < 5; col++) {
          const r = hash2(col, row, 277);
          const s = 148 + Math.floor(r * 42);
          ctx.fillStyle = `rgb(${Math.min(255, s + 16)},${s - 10},${s - 18})`;
          ctx.fillRect(col * 16 + off + 1, row * 8 + 1, 14, 6);
          if (r > 0.78) {
            ctx.fillStyle = 'rgba(28, 20, 18, 0.35)';
            ctx.fillRect(col * 16 + off + 1, row * 8 + 1, 14, 6);
          }
        }
      }
      // Soot gradient along bottom & top
      ctx.fillStyle = 'rgba(24, 20, 18, 0.25)';
      ctx.fillRect(0, 0, w, 10);
      ctx.fillRect(0, h - 14, w, 14);
      // Bold spray tag across lower bricks
      ctx.fillStyle = '#d93d6e';
      ctx.fillRect(10, 42, 34, 10);
      ctx.fillStyle = '#38d4b5';
      ctx.fillRect(14, 44, 12, 8);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(30, 44, 12, 6);
      ctx.fillStyle = '#181418';
      ctx.fillRect(16, 52, 2, 6);
      ctx.fillRect(34, 52, 2, 7);
    }
  }, 2, 3, true);
}

export function createGhettoWindowTexture(variant = 0) {
  return buildCanvasTex(48, 64, (ctx, w, h) => {
    // Dark grime-stained recessed window frame
    ctx.fillStyle = '#1b1d20';
    ctx.fillRect(0, 0, w, h);

    const mode = variant % 4;
    if (mode === 0) {
      // Boarded-up window with nailed diagonal wooden planks
      ctx.fillStyle = '#141518';
      ctx.fillRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#8c6b48';
      ctx.fillRect(2, 10, w - 4, 10);
      ctx.fillRect(2, 32, w - 4, 10);
      ctx.fillStyle = '#a37f56';
      for (let i = 0; i < 36; i++) {
        ctx.fillRect(4 + i, 50 - i, 7, 6);
      }
      ctx.fillStyle = '#5c432b';
      ctx.fillRect(4, 14, w - 8, 2);
      ctx.fillRect(4, 36, w - 8, 2);
      ctx.fillStyle = '#292929';
      ctx.fillRect(6, 12, 2, 2);
      ctx.fillRect(w - 8, 12, 2, 2);
      ctx.fillRect(6, 34, 2, 2);
      ctx.fillRect(w - 8, 34, 2, 2);
    } else if (mode === 1) {
      // Broken cracked glass panes
      ctx.fillStyle = '#4e6373';
      ctx.fillRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#121316';
      ctx.fillRect(8, 10, 14, 16);
      ctx.fillRect(24, 36, 16, 18);
      ctx.fillStyle = '#232830';
      ctx.fillRect(14, 6, 8, 6);
      ctx.fillRect(20, 32, 10, 8);
      // Cracks
      ctx.fillStyle = '#cad8e3';
      for (let i = 0; i < 12; i++) {
        ctx.fillRect(22 + i, 18 + Math.floor(i * 0.6), 2, 1);
      }
    } else if (mode === 2) {
      // Tenement window with rusted iron security bars & dingy curtains
      ctx.fillStyle = '#3b4954';
      ctx.fillRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#a89a84';
      ctx.fillRect(4, 4, 9, h - 8);
      ctx.fillRect(w - 13, 4, 9, h - 8);
      ctx.fillStyle = '#3d2822';
      for (let bx = 10; bx < w - 8; bx += 7) {
        ctx.fillRect(bx, 2, 2, h - 4);
      }
      ctx.fillRect(2, 18, w - 4, 2);
      ctx.fillRect(2, 46, w - 4, 2);
    } else {
      // Dim amber-lit window with crooked blinds
      ctx.fillStyle = '#2b2f33';
      ctx.fillRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = 'rgba(224, 174, 88, 0.45)';
      ctx.fillRect(6, 28, w - 12, 28);
      ctx.fillStyle = '#b0a58e';
      for (let by = 6; by < 28; by += 5) {
        ctx.fillRect(5, by + (by % 2), w - 10, 2);
      }
    }

    // Weathered outer sash frame
    ctx.fillStyle = '#736d64';
    ctx.fillRect(0, 0, w, 4);
    ctx.fillRect(0, h - 4, w, 4);
    ctx.fillRect(0, 0, 4, h);
    ctx.fillRect(w - 4, 0, 4, h);
    ctx.fillRect(0, 30, w, 3);
    ctx.fillRect(23, 4, 2, 56);
  });
}

export function createGhettoStorefrontTexture(variant = 0) {
  return buildCanvasTex(128, 64, (ctx, w, h) => {
    const mode = variant % 4;
    if (mode === 0) {
      // Graffiti-covered rolled-down corrugated shutter
      ctx.fillStyle = '#6c7378';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 4) {
        ctx.fillStyle = '#484d52';
        ctx.fillRect(0, y, w, 1);
        ctx.fillStyle = '#848b91';
        ctx.fillRect(0, y + 1, w, 1);
      }
      // Bubble-letter street graffiti & paint drips
      ctx.fillStyle = '#d93d54';
      ctx.fillRect(14, 16, 40, 28);
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(20, 20, 28, 20);
      ctx.fillStyle = '#2d9e89';
      ctx.fillRect(56, 18, 48, 26);
      ctx.fillStyle = '#e8e4da';
      ctx.fillRect(62, 24, 34, 14);
      ctx.fillStyle = '#1d1a1f';
      ctx.fillRect(26, 44, 2, 12);
      ctx.fillRect(74, 44, 2, 14);
      ctx.fillRect(92, 44, 2, 10);
      ctx.fillStyle = '#31363b';
      ctx.fillRect(0, 0, 6, h);
      ctx.fillRect(w - 6, 0, 6, h);
    } else if (mode === 1) {
      // Boarded-up condemned storefront with plywood sheets & red stripe
      ctx.fillStyle = '#2b2420';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#997750';
      ctx.fillRect(6, 6, 56, 54);
      ctx.fillRect(66, 6, 56, 54);
      ctx.fillStyle = '#826340';
      ctx.fillRect(10, 12, 48, 4);
      ctx.fillRect(70, 22, 48, 4);
      ctx.fillRect(6, 44, 116, 12);
      // Red condemned warning stripe
      ctx.fillStyle = '#a82a2a';
      for (let sx = 8; sx < 118; sx += 16) {
        ctx.fillRect(sx, 28, 8, 8);
      }
      ctx.fillStyle = '#1c1816';
      ctx.fillRect(12, 10, 3, 3);
      ctx.fillRect(54, 10, 3, 3);
      ctx.fillRect(72, 10, 3, 3);
      ctx.fillRect(114, 10, 3, 3);
    } else if (mode === 2) {
      // Grimy pawn shop / liquor store with iron cage bars & neon sign
      ctx.fillStyle = '#302b28';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#262e33';
      ctx.fillRect(8, 8, 46, 40);
      ctx.fillRect(78, 8, 42, 40);
      ctx.fillStyle = 'rgba(235, 184, 86, 0.32)';
      ctx.fillRect(10, 10, 42, 34);
      // Glowing neon OPEN / LOANS placards
      ctx.fillStyle = '#d93838';
      ctx.fillRect(14, 16, 28, 12);
      ctx.fillStyle = '#ffe082';
      ctx.fillRect(18, 20, 20, 4);
      ctx.fillStyle = '#38c7a3';
      ctx.fillRect(84, 18, 28, 10);
      // Iron security cage bars
      ctx.fillStyle = '#1b1d20';
      for (let bx = 8; bx < 56; bx += 7) ctx.fillRect(bx, 6, 2, 44);
      for (let bx = 78; bx < 122; bx += 7) ctx.fillRect(bx, 6, 2, 44);
      // Metal door
      ctx.fillStyle = '#3b3733';
      ctx.fillRect(57, 6, 18, h - 8);
      ctx.fillStyle = '#6c7378';
      ctx.fillRect(60, 12, 12, 22);
    } else {
      // Rusted shutter covered in peeling flyers & padlock
      ctx.fillStyle = '#6e5c52';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 4) {
        ctx.fillStyle = '#4f4038';
        ctx.fillRect(0, y, w, 1);
      }
      // Rust blooms
      ctx.fillStyle = 'rgba(138, 62, 30, 0.55)';
      ctx.fillRect(10, 30, 32, 28);
      ctx.fillRect(82, 12, 28, 26);
      // Peeling flyers & posters
      const flyerCols = ['#e6dec8', '#d9a441', '#c75b4c', '#8db0bf'];
      for (let fi = 0; fi < 5; fi++) {
        ctx.fillStyle = flyerCols[fi % flyerCols.length];
        ctx.fillRect(14 + fi * 20, 14 + (fi % 2) * 14, 14, 18);
      }
      ctx.fillStyle = '#292c30';
      ctx.fillRect(58, h - 14, 12, 8);
      ctx.fillStyle = '#c4a441';
      ctx.fillRect(62, h - 11, 4, 5);
    }
  });
}

export function createGhettoSignTexture(label, bgHex, fgHex = 0xf2e4c4, borderHex = 0x5c4a3d) {
  return buildCanvasTex(128, 32, (ctx, w, h) => {
    ctx.fillStyle = hexToCss(bgHex);
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = hexToCss(borderHex);
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    // Grime & rust streaks
    ctx.fillStyle = 'rgba(28, 20, 16, 0.35)';
    ctx.fillRect(10, 0, 6, 14);
    ctx.fillRect(86, 18, 12, 14);
    ctx.fillRect(0, 22, w, 10);
    ctx.fillStyle = 'rgba(128, 56, 28, 0.35)';
    ctx.fillRect(0, 0, 14, 8);
    ctx.fillRect(w - 18, h - 8, 18, 8);
    ctx.fillStyle = hexToCss(fgHex);
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 1);
  });
}

export function createChainLinkTexture() {
  return buildCanvasTex(64, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#9aa2ab';
    ctx.lineWidth = 2;
    const step = 16;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + h, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
    }
    // Top & bottom horizontal rails
    ctx.fillStyle = '#6c737b';
    ctx.fillRect(0, 0, w, 4);
    ctx.fillRect(0, h - 4, w, 4);
  }, 4, 2);
}

export function createTarpTexture(baseHex = 0x3b5f82) {
  return buildCanvasTex(64, 64, (ctx, w, h) => {
    ctx.fillStyle = hexToCss(baseHex);
    ctx.fillRect(0, 0, w, h);
    // Creases & folds
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 14, w, 3);
    ctx.fillRect(0, 42, w, 3);
    ctx.fillRect(22, 0, 3, h);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, 17, w, 2);
    ctx.fillRect(0, 45, w, 2);
    // Silver duct-tape patches
    ctx.fillStyle = '#aeb4ba';
    ctx.fillRect(10, 22, 12, 6);
    ctx.fillRect(42, 46, 14, 5);
  });
}

export function createGhettoSkylineTexture() {
  return buildCanvasTex(64, 128, (ctx, w, h) => {
    ctx.fillStyle = '#6c7278';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, 0, 2, h);
    }
    for (let y = 6; y < h - 6; y += 10) {
      for (let x = 6; x < w - 6; x += 10) {
        const r = hash2(x, y, 313);
        ctx.fillStyle = r > 0.85 ? '#c4b183' : (r > 0.35 ? '#485057' : '#32373d');
        ctx.fillRect(x, y, 6, 6);
      }
    }
  }, 1, 2, true);
}

// =========================================================================
// Warehouse / Iron Depot Pixel-Art Textures (Level 7 — Cargo Warehouse)
// =========================================================================

export function createWarehouseFloorTexture(repeatX = 4, repeatY = 2) {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#b6bcc2';
    ctx.fillRect(0, 0, w, h);

    // Subtle poured-concrete aggregate speckle
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = hash2(x, y, 401);
        if (r > 0.78) {
          ctx.fillStyle = '#c5cbd1';
          ctx.fillRect(x, y, 2, 2);
        } else if (r < 0.22) {
          ctx.fillStyle = '#9fa6ad';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Concrete slab expansion joints
    ctx.fillStyle = '#737980';
    ctx.fillRect(0, 63, w, 2);
    ctx.fillRect(63, 0, 2, h);
    ctx.fillRect(0, 126, w, 2);
    ctx.fillRect(126, 0, 2, h);

    // Dark forklift tire skid bands baked flush
    ctx.fillStyle = 'rgba(42, 46, 52, 0.22)';
    ctx.fillRect(0, 20, w, 12);
    ctx.fillRect(0, 92, w, 12);

    // Subtle oil drips near center slab
    ctx.fillStyle = 'rgba(30, 34, 38, 0.28)';
    ctx.fillRect(42, 46, 14, 10);
    ctx.fillRect(92, 74, 10, 8);

    // Faded safety-yellow lane border stripes baked along edges
    ctx.fillStyle = 'rgba(235, 184, 34, 0.62)';
    ctx.fillRect(0, 4, w, 4);
    ctx.fillRect(0, h - 8, w, 4);
  }, repeatX, repeatY, true);
}

export function createWarehouseWalkwayTexture(repeatX = 6, repeatY = 1) {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#a8aeb5';
    ctx.fillRect(0, 0, w, h);

    // Industrial platform tile speckle
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = hash2(x, y, 421);
        if (r > 0.78) {
          ctx.fillStyle = '#b9bfc7';
          ctx.fillRect(x, y, 2, 2);
        } else if (r < 0.22) {
          ctx.fillStyle = '#9298a0';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Platform slab joints
    ctx.fillStyle = '#676d75';
    ctx.fillRect(0, 62, w, 2);
    ctx.fillRect(62, 0, 2, h);

    // Crisp yellow/black diagonal hazard curb border along bottom
    ctx.fillStyle = '#f2be22';
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = '#1f2326';
    for (let x = -16; x < w + 16; x += 20) {
      for (let y = 0; y < 14; y++) {
        ctx.fillRect(x + y, h - 14 + y, 8, 1);
      }
    }
  }, repeatX, repeatY, true);
}

export function createCorrugatedSteelTexture(variant = 0) {
  return buildCanvasTex(64, 64, (ctx, w, h) => {
    const mode = variant % 3;
    if (mode === 1) {
      // Ribbed shipping container siding with cargo stencil marks
      ctx.fillStyle = '#c4cbd1';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 8) {
        ctx.fillStyle = '#dde2e6';
        ctx.fillRect(x, 0, 3, h);
        ctx.fillStyle = '#98a0a8';
        ctx.fillRect(x + 4, 0, 3, h);
      }
      ctx.fillStyle = 'rgba(20, 24, 28, 0.24)';
      ctx.fillRect(0, 0, w, 6);
      ctx.fillRect(0, h - 6, w, 6);
      // Warning band & cargo stencil
      ctx.fillStyle = '#e8b622';
      ctx.fillRect(6, 28, 52, 6);
      ctx.fillStyle = '#1f2326';
      ctx.fillRect(10, 14, 18, 4);
      ctx.fillRect(10, 20, 12, 3);
    } else if (mode === 2) {
      // Riveted concrete-and-steel industrial wall with hazard bumper stripe
      ctx.fillStyle = '#adb3b8';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        ctx.fillStyle = '#7c8287';
        ctx.fillRect(0, y, w, 2);
      }
      ctx.fillStyle = '#5c6268';
      for (let y = 6; y < h - 14; y += 16) {
        for (let x = 6; x < w; x += 16) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
      // Lower yellow/black hazard bumper stripe
      ctx.fillStyle = '#f2be22';
      ctx.fillRect(0, h - 12, w, 12);
      ctx.fillStyle = '#202326';
      for (let x = -12; x < w + 12; x += 16) {
        for (let y = 0; y < 12; y++) {
          ctx.fillRect(x + y, h - 12 + y, 6, 1);
        }
      }
    } else {
      // Galvanized vertical-ribbed corrugated steel warehouse wall
      ctx.fillStyle = '#bcc3c9';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 6) {
        ctx.fillStyle = '#d3d8de';
        ctx.fillRect(x, 0, 2, h);
        ctx.fillStyle = '#9aa1a8';
        ctx.fillRect(x + 3, 0, 2, h);
      }
      // Horizontal structural seam & bay stripe
      ctx.fillStyle = '#545a60';
      ctx.fillRect(0, 30, w, 4);
      ctx.fillStyle = '#c95f24';
      ctx.fillRect(0, 44, w, 6);
    }
  }, 2, 2, true);
}

export function createCrateTexture() {
  return buildCanvasTex(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#b88d5a';
    ctx.fillRect(0, 0, w, h);
    // Horizontal wooden slats
    for (let y = 0; y < h; y += 10) {
      ctx.fillStyle = '#8f693e';
      ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = '#cc9f68';
      ctx.fillRect(0, y + 2, w, 2);
    }
    // Outer frame planks
    ctx.fillStyle = '#9e7545';
    ctx.fillRect(0, 0, w, 8);
    ctx.fillRect(0, h - 8, w, 8);
    ctx.fillRect(0, 0, 8, h);
    ctx.fillRect(w - 8, 0, 8, h);
    // Diagonal cross-brace
    ctx.fillStyle = '#9e7545';
    for (let i = 0; i < 48; i++) {
      ctx.fillRect(8 + i, 8 + i, 7, 7);
    }
    // Corner nails & dark stencil stripe
    ctx.fillStyle = '#2d261e';
    ctx.fillRect(3, 3, 2, 2);
    ctx.fillRect(w - 5, 3, 2, 2);
    ctx.fillRect(3, h - 5, 2, 2);
    ctx.fillRect(w - 5, h - 5, 2, 2);
    ctx.fillStyle = '#2b241c';
    ctx.fillRect(38, 14, 14, 4);
    ctx.fillRect(42, 20, 10, 3);
  });
}

export function createWarehouseSignTexture(label, bgHex, fgHex = 0x181a1c, borderHex = 0x26292e) {
  return buildCanvasTex(128, 32, (ctx, w, h) => {
    ctx.fillStyle = hexToCss(bgHex);
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = hexToCss(borderHex);
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    // Corner steel bolts
    ctx.fillStyle = '#8b949e';
    ctx.fillRect(6, 6, 3, 3);
    ctx.fillRect(w - 9, 6, 3, 3);
    ctx.fillRect(6, h - 9, 3, 3);
    ctx.fillRect(w - 9, h - 9, 3, 3);
    ctx.fillStyle = hexToCss(fgHex);
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 1);
  });
}

export function createHazardStripeTexture() {
  return buildCanvasTex(64, 32, (ctx, w, h) => {
    ctx.fillStyle = '#f2be22';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f2326';
    for (let x = -32; x < w + 32; x += 24) {
      for (let y = 0; y < h; y++) {
        ctx.fillRect(x + y, y, 10, 1);
      }
    }
  }, 6, 1);
}

export function createClerestoryWallTexture() {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    // Lower dark corrugated steel bay wall
    ctx.fillStyle = '#5c6670';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = '#4e5760';
      ctx.fillRect(x, 0, 2, h);
    }

    // Tall sunlit frosted factory clerestory skylight window band
    ctx.fillStyle = '#2d3338';
    ctx.fillRect(6, 14, w - 12, 46);
    for (let wx = 10; wx < w - 14; wx += 22) {
      ctx.fillStyle = '#dcebf5';
      ctx.fillRect(wx, 18, 18, 18);
      ctx.fillStyle = '#f7e9cb';
      ctx.fillRect(wx, 38, 18, 18);
      // Soft diagonal daylight highlight
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(wx + 2, 20, 6, 14);
    }

    // Horizontal steel beams & lower roll-up door outlines
    ctx.fillStyle = '#3b4248';
    ctx.fillRect(0, 62, w, 6);
    ctx.fillStyle = '#454e56';
    ctx.fillRect(14, 78, 38, 48);
    ctx.fillRect(74, 78, 38, 48);
    for (let y = 82; y < 124; y += 6) {
      ctx.fillStyle = '#32383e';
      ctx.fillRect(16, y, 34, 2);
      ctx.fillRect(76, y, 34, 2);
    }
  }, 2, 1, true);
}

// =========================================================================
// Sewer / Undercity Pixel-Art Textures (Level 8 — The Sewer)
// =========================================================================

export function createSewerFloorTexture(repeatX = 4, repeatY = 2) {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#6c7570';
    ctx.fillRect(0, 0, w, h);

    // Damp stone-slab aggregate speckle & wet sheen streaks
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = hash2(x, y, 501);
        if (r > 0.8) {
          ctx.fillStyle = '#828f88';
          ctx.fillRect(x, y, 2, 2);
        } else if (r < 0.22) {
          ctx.fillStyle = '#535c56';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Moss-lined stone slab joints
    ctx.fillStyle = '#364238';
    ctx.fillRect(0, 62, w, 4);
    ctx.fillRect(62, 0, 4, h);
    ctx.fillStyle = '#48663a';
    ctx.fillRect(10, 62, 28, 3);
    ctx.fillRect(76, 62, 22, 3);
    ctx.fillRect(62, 18, 3, 24);

    // Wet specular puddles & green runoff staining
    ctx.fillStyle = 'rgba(72, 138, 92, 0.28)';
    ctx.fillRect(18, 22, 26, 12);
    ctx.fillRect(82, 82, 28, 14);
    ctx.fillStyle = 'rgba(175, 220, 200, 0.2)';
    ctx.fillRect(22, 24, 14, 4);

    // Recessed steel drainage grate strips baked along lane edges
    ctx.fillStyle = '#2d3330';
    ctx.fillRect(0, 2, w, 8);
    ctx.fillRect(0, h - 10, w, 8);
    ctx.fillStyle = '#56605c';
    for (let x = 0; x < w; x += 8) {
      ctx.fillRect(x, 2, 3, 8);
      ctx.fillRect(x, h - 10, 3, 8);
    }
  }, repeatX, repeatY, true);
}

export function createSewerWalkwayTexture(repeatX = 6, repeatY = 1) {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#737a72';
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = hash2(x, y, 521);
        if (r > 0.78) {
          ctx.fillStyle = '#858d84';
          ctx.fillRect(x, y, 2, 2);
        } else if (r < 0.24) {
          ctx.fillStyle = '#585f56';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Mossy grout lines
    ctx.fillStyle = '#384237';
    ctx.fillRect(0, 62, w, 3);
    ctx.fillRect(62, 0, 3, h);
    ctx.fillStyle = '#4c703b';
    ctx.fillRect(8, 60, 24, 4);

    // Rusted iron edge coping & faded yellow/black drainage stripe
    ctx.fillStyle = '#5e4234';
    ctx.fillRect(0, h - 18, w, 6);
    ctx.fillStyle = '#c4a635';
    ctx.fillRect(0, h - 12, w, 12);
    ctx.fillStyle = '#242925';
    for (let x = -16; x < w + 16; x += 22) {
      for (let y = 0; y < 12; y++) {
        ctx.fillRect(x + y, h - 12 + y, 7, 1);
      }
    }
  }, repeatX, repeatY, true);
}

export function createSewerBrickTexture(variant = 0) {
  return buildCanvasTex(64, 64, (ctx, w, h) => {
    const mode = variant % 3;
    if (mode === 1) {
      // Mossy grey cistern masonry blocks with dark mortar
      ctx.fillStyle = '#5f6862';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 4; row++) {
        const y = row * 16;
        const off = (row % 2) * 16;
        ctx.fillStyle = '#363d38';
        ctx.fillRect(0, y, w, 2);
        for (let col = -1; col < 3; col++) {
          const x = col * 32 + off;
          ctx.fillStyle = '#6c766f';
          ctx.fillRect(x + 2, y + 2, 28, 12);
          ctx.fillStyle = '#363d38';
          ctx.fillRect(x, y, 2, 16);
        }
      }
      ctx.fillStyle = 'rgba(66, 118, 52, 0.45)';
      ctx.fillRect(4, 28, 18, 36);
      ctx.fillRect(40, 44, 16, 20);
    } else if (mode === 2) {
      // Riveted concrete bulkhead with rusted pipe flanges and green slime waterline
      ctx.fillStyle = '#6e7670';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        ctx.fillStyle = '#404742';
        ctx.fillRect(0, y, w, 2);
      }
      ctx.fillStyle = '#5e3d2d';
      ctx.fillRect(0, 26, w, 6);
      ctx.fillRect(28, 0, 6, h);
      // Slime waterline band at bottom
      ctx.fillStyle = '#3e6e2e';
      ctx.fillRect(0, h - 14, w, 14);
      ctx.fillStyle = '#5aa83a';
      ctx.fillRect(0, h - 14, w, 4);
    } else {
      // Damp red-brown tunnel brick with vertical moss & water seepage streaks
      ctx.fillStyle = '#6b473a';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 8; row++) {
        const y = row * 8;
        const off = (row % 2) * 8;
        ctx.fillStyle = '#3a2b25';
        ctx.fillRect(0, y, w, 1);
        for (let col = -1; col < 5; col++) {
          const x = col * 16 + off;
          const r = hash2(col + 3, row, 555);
          ctx.fillStyle = r > 0.65 ? '#7a5244' : r < 0.25 ? '#57392e' : '#6b473a';
          ctx.fillRect(x + 1, y + 1, 14, 6);
        }
      }
      // Vertical seepage & moss
      ctx.fillStyle = 'rgba(54, 98, 48, 0.42)';
      ctx.fillRect(10, 12, 8, 52);
      ctx.fillRect(42, 0, 10, 46);
    }
  }, 2, 2, true);
}

export function createSewerWaterTexture(repeatX = 6, repeatY = 1) {
  return buildCanvasTex(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#1f6b56';
    ctx.fillRect(0, 0, w, h);

    // Swirling current bands
    ctx.fillStyle = '#298a63';
    ctx.fillRect(0, 8, w, 12);
    ctx.fillRect(0, 36, w, 14);
    ctx.fillStyle = '#3ea659';
    ctx.fillRect(10, 14, 38, 6);
    ctx.fillRect(72, 40, 44, 6);

    // Bright lime scum streaks & bubbles
    for (let i = 0; i < 18; i++) {
      const bx = Math.floor(hash2(i, 1, 581) * w);
      const by = Math.floor(hash2(i, 2, 581) * h);
      const bw = 6 + Math.floor(hash2(i, 3, 581) * 14);
      ctx.fillStyle = i % 3 === 0 ? '#89ff4a' : '#52d95c';
      ctx.fillRect(bx, by, bw, 3);
    }
    ctx.fillStyle = '#c8ff8c';
    ctx.fillRect(24, 24, 4, 4);
    ctx.fillRect(88, 16, 4, 4);
    ctx.fillRect(54, 48, 3, 3);
  }, repeatX, repeatY, true);
}

export function createSewerGrateTexture() {
  return buildCanvasTex(64, 64, (ctx, w, h) => {
    // Dark recessed sluice void
    ctx.fillStyle = '#0e1714';
    ctx.fillRect(0, 0, w, h);
    // Faint teal mist deep inside
    ctx.fillStyle = '#1f3b32';
    ctx.fillRect(8, 10, w - 16, 36);
    // Heavy rusted iron bars
    for (let x = 6; x < w; x += 12) {
      ctx.fillStyle = '#4f3a2e';
      ctx.fillRect(x, 0, 5, h);
      ctx.fillStyle = '#6e5242';
      ctx.fillRect(x, 0, 2, h);
    }
    // Cross tie bars
    ctx.fillStyle = '#3d2e26';
    ctx.fillRect(0, 20, w, 5);
    ctx.fillRect(0, 44, w, 5);
    // Dripping green slime along bottom
    ctx.fillStyle = '#52e038';
    ctx.fillRect(0, h - 6, w, 6);
    ctx.fillRect(10, h - 14, 4, 10);
    ctx.fillRect(34, h - 18, 5, 14);
    ctx.fillRect(50, h - 12, 4, 8);
  });
}

export function createSewerSignTexture(label, bgHex, fgHex = 0xeff7d4, borderHex = 0x263029) {
  return buildCanvasTex(128, 32, (ctx, w, h) => {
    ctx.fillStyle = hexToCss(bgHex);
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = hexToCss(borderHex);
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    // Grime & rusted corners
    ctx.fillStyle = 'rgba(72, 48, 28, 0.45)';
    ctx.fillRect(4, 20, 24, 8);
    ctx.fillRect(w - 28, 4, 24, 8);
    ctx.fillStyle = '#829182';
    ctx.fillRect(6, 6, 3, 3);
    ctx.fillRect(w - 9, 6, 3, 3);
    ctx.fillRect(6, h - 9, 3, 3);
    ctx.fillRect(w - 9, h - 9, 3, 3);
    ctx.fillStyle = hexToCss(fgHex);
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 1);
  });
}

export function createSewerBackWallTexture() {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    // Deep vaulted cistern stone wall
    ctx.fillStyle = '#384a45';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = '#273632';
      ctx.fillRect(0, y, w, 2);
    }

    // Upper storm-grate ventilation shafts letting misty daylight-teal light through
    for (let wx = 12; wx < w - 12; wx += 40) {
      ctx.fillStyle = '#1b2623';
      ctx.fillRect(wx, 12, 26, 34);
      ctx.fillStyle = '#8fc4ba';
      ctx.fillRect(wx + 3, 15, 20, 28);
      ctx.fillStyle = '#2f3d38';
      for (let bx = wx + 5; bx < wx + 22; bx += 6) {
        ctx.fillRect(bx, 15, 2, 28);
      }
    }

    // Recessed dark storm arches below
    [16, 72].forEach((ax) => {
      ctx.fillStyle = '#1b2622';
      ctx.fillRect(ax, 66, 38, 60);
      ctx.fillStyle = '#2b473e';
      ctx.fillRect(ax + 4, 70, 30, 52);
    });

    // Horizontal iron conduit & bottom waterline
    ctx.fillStyle = '#4f3a2e';
    ctx.fillRect(0, 56, w, 6);
    ctx.fillStyle = '#33754d';
    ctx.fillRect(0, h - 12, w, 12);
  }, 2, 1, true);
}

// =========================================================================
// Railway & Mountain Tunnel Pixel-Art Textures (Level 9 — Ironline Tunnel)
// =========================================================================

export function createRailBallastTexture(repeatX = 4, repeatY = 2) {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#6c6860';
    ctx.fillRect(0, 0, w, h);

    // Crushed granite ballast gravel
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = hash2(x, y, 601);
        if (r > 0.78) {
          ctx.fillStyle = '#8b8579';
          ctx.fillRect(x, y, 2, 2);
        } else if (r < 0.25) {
          ctx.fillStyle = '#524e47';
          ctx.fillRect(x, y, 2, 2);
        } else if (r > 0.56) {
          ctx.fillStyle = '#756d61';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Dark grease / oil-stained trackbed bands
    ctx.fillStyle = 'rgba(34, 30, 26, 0.28)';
    ctx.fillRect(0, 20, w, 24);
    ctx.fillRect(0, 84, w, 24);

    // Subtle baked timber crosstie shadows
    ctx.fillStyle = 'rgba(54, 42, 30, 0.22)';
    for (let x = 0; x < w; x += 16) {
      ctx.fillRect(x, 0, 5, h);
    }
  }, repeatX, repeatY, true);
}

export function createRailPlatformTexture(repeatX = 6, repeatY = 1) {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#7d7870';
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = hash2(x, y, 619);
        if (r > 0.78) {
          ctx.fillStyle = '#918b81';
          ctx.fillRect(x, y, 2, 2);
        } else if (r < 0.22) {
          ctx.fillStyle = '#635f58';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Expansion joints
    ctx.fillStyle = '#47433e';
    ctx.fillRect(0, 62, w, 3);
    ctx.fillRect(62, 0, 3, h);

    // Yellow/black safety warning edge along trackside
    ctx.fillStyle = '#e6b822';
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = '#222428';
    for (let x = -16; x < w + 16; x += 22) {
      for (let y = 0; y < 14; y++) {
        ctx.fillRect(x + y, h - 14 + y, 8, 1);
      }
    }
  }, repeatX, repeatY, true);
}

export function createTunnelWallTexture(variant = 0) {
  return buildCanvasTex(64, 64, (ctx, w, h) => {
    const mode = variant % 3;
    if (mode === 1) {
      // Ribbed concrete tunnel lining with bolts & cable conduits
      ctx.fillStyle = '#4d5259';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        ctx.fillStyle = '#363a40';
        ctx.fillRect(0, y, w, 2);
        ctx.fillStyle = '#5c626b';
        ctx.fillRect(0, y + 2, w, 2);
      }
      ctx.fillStyle = '#2d3136';
      ctx.fillRect(0, 28, w, 4);
      ctx.fillRect(0, 38, w, 3);
      ctx.fillStyle = '#8b9299';
      for (let x = 8; x < w; x += 16) {
        ctx.fillRect(x, 6, 3, 3);
        ctx.fillRect(x, 20, 3, 3);
        ctx.fillRect(x, 50, 3, 3);
      }
    } else if (mode === 2) {
      // Dark railway vault brick with whitewashed clearance stripes
      ctx.fillStyle = '#4f433d';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 8; row++) {
        const y = row * 8;
        const off = (row % 2) * 8;
        ctx.fillStyle = '#2b2420';
        ctx.fillRect(0, y, w, 1);
        for (let col = -1; col < 5; col++) {
          const x = col * 16 + off;
          const r = hash2(col + 5, row, 641);
          ctx.fillStyle = r > 0.65 ? '#5e4f47' : r < 0.25 ? '#3d332e' : '#4f433d';
          ctx.fillRect(x + 1, y + 1, 14, 6);
        }
      }
      // Whitewashed safety stripe near base
      ctx.fillStyle = '#d4d0c4';
      ctx.fillRect(0, h - 18, w, 5);
      ctx.fillStyle = '#c49824';
      ctx.fillRect(0, h - 13, w, 4);
    } else {
      // Cut-stone soot-streaked masonry
      ctx.fillStyle = '#5c5a55';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 4; row++) {
        const y = row * 16;
        const off = (row % 2) * 16;
        ctx.fillStyle = '#31302d';
        ctx.fillRect(0, y, w, 2);
        for (let col = -1; col < 3; col++) {
          const x = col * 32 + off;
          const s = 82 + Math.floor(hash2(col + 2, row, 631) * 26);
          ctx.fillStyle = `rgb(${s + 4},${s + 2},${s - 2})`;
          ctx.fillRect(x + 2, y + 2, 28, 12);
          ctx.fillStyle = '#31302d';
          ctx.fillRect(x, y, 2, 16);
        }
      }
      // Soot drips from ceiling
      ctx.fillStyle = 'rgba(20, 18, 16, 0.36)';
      ctx.fillRect(8, 0, 10, 32);
      ctx.fillRect(42, 0, 8, 42);
    }
  }, 2, 2, true);
}

export function createCliffRockTexture() {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#625e57';
    ctx.fillRect(0, 0, w, h);
    // Layered craggy mountain granite & slate strata
    for (let y = 0; y < h; y += 8) {
      const shade = 78 + Math.floor(hash2(y, 1, 661) * 34);
      ctx.fillStyle = `rgb(${shade + 6},${shade + 2},${shade - 6})`;
      ctx.fillRect(0, y, w, 8);
      ctx.fillStyle = 'rgba(30, 28, 25, 0.32)';
      ctx.fillRect(0, y + 7, w, 1);
    }
    // Diagonal rock facets & fractures
    for (let i = 0; i < 18; i++) {
      const rx = Math.floor(hash2(i, 2, 665) * w);
      const ry = Math.floor(hash2(i, 3, 665) * h);
      const rw = 14 + Math.floor(hash2(i, 4, 665) * 26);
      const rh = 10 + Math.floor(hash2(i, 5, 665) * 20);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 126, 116, 0.35)' : 'rgba(38, 36, 33, 0.36)';
      ctx.fillRect(rx, ry, rw, rh);
    }
    // Mossy fissures along upper ledges
    ctx.fillStyle = '#4a6b3b';
    ctx.fillRect(0, 0, w, 6);
    ctx.fillRect(14, 18, 24, 5);
    ctx.fillRect(72, 46, 30, 5);
    ctx.fillRect(36, 86, 22, 4);
  }, 2, 2, true);
}

export function createBoxcarSteelTexture(variant = 0) {
  return buildCanvasTex(64, 64, (ctx, w, h) => {
    const basePalette = ['#8f302b', '#2b5575', '#5a6258'];
    const base = basePalette[variant % basePalette.length];
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // Corrugated vertical steel ribs
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 2, 0, 2, h);
    }

    // Stencil markings & grime band
    ctx.fillStyle = 'rgba(20, 18, 16, 0.25)';
    ctx.fillRect(0, h - 12, w, 12);
    ctx.fillStyle = '#ece6d4';
    ctx.fillRect(10, 16, 18, 4);
    ctx.fillRect(10, 24, 12, 3);
    ctx.fillStyle = '#f2be22';
    ctx.fillRect(0, h - 14, w, 3);
  }, 2, 1, true);
}

export function createRailSignTexture(label, bgHex, fgHex = 0xfff3d1, borderHex = 0x26292e) {
  return buildCanvasTex(128, 32, (ctx, w, h) => {
    ctx.fillStyle = hexToCss(bgHex);
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = hexToCss(borderHex);
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#9aa2aa';
    ctx.fillRect(6, 6, 3, 3);
    ctx.fillRect(w - 9, 6, 3, 3);
    ctx.fillRect(6, h - 9, 3, 3);
    ctx.fillRect(w - 9, h - 9, 3, 3);
    ctx.fillStyle = hexToCss(fgHex);
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 1);
  });
}

export function createMountainBackdropTexture() {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#6c8aa3';
    ctx.fillRect(0, 0, w, h);
    // Distant alpine ridge
    ctx.fillStyle = '#536f85';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, 56);
    ctx.lineTo(28, 22);
    ctx.lineTo(58, 52);
    ctx.lineTo(94, 14);
    ctx.lineTo(w, 48);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    // Snow caps
    ctx.fillStyle = '#e8f1f7';
    ctx.fillRect(22, 22, 12, 8);
    ctx.fillRect(88, 14, 14, 10);
    // Lower conifer forest silhouette
    ctx.fillStyle = '#36543d';
    ctx.fillRect(0, 82, w, h - 82);
    for (let x = 0; x < w; x += 10) {
      const th = 10 + Math.floor(hash2(x, 7, 681) * 14);
      ctx.fillRect(x, 82 - th, 6, th);
    }
  }, 2, 1, true);
}

export function createTunnelBackWallTexture() {
  return buildCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#262b33';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = '#1b1f26';
      ctx.fillRect(0, y, w, 2);
    }
    // Recessed inspection arches & steel ventilation grilles
    [16, 72].forEach((ax) => {
      ctx.fillStyle = '#15191f';
      ctx.fillRect(ax, 58, 40, 68);
      ctx.fillStyle = '#313740';
      ctx.fillRect(ax + 4, 62, 32, 60);
      ctx.fillStyle = '#1f2329';
      for (let ly = 18; ly < 42; ly += 6) {
        ctx.fillRect(ax + 4, ly, 32, 3);
      }
    });
    // Horizontal cable tray & amber marker line
    ctx.fillStyle = '#474d56';
    ctx.fillRect(0, 50, w, 6);
    ctx.fillStyle = '#d99b26';
    ctx.fillRect(0, h - 18, w, 4);
  }, 2, 1, true);
}
