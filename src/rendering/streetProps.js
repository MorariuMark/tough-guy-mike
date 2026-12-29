// =========================================================================
// Shared 3D Street Props & Telegraph Indicators (Headless-Node Compatible)
// Vehicles, Dumpsters, Falling Flower Pots/Trash, Shadow & Lane Warnings
// =========================================================================
import * as THREE from 'three';

export const VEHICLE_DIMS = {
  sedan: { halfW: 1.72, halfD: 0.69, height: 1.35 },
  taxi:  { halfW: 1.72, halfD: 0.69, height: 1.35 },
  hatch: { halfW: 1.54, halfD: 0.69, height: 1.35 },
  van:   { halfW: 2.1,  halfD: 0.75, height: 1.8 }
};

export const DUMPSTER_DIMS = { halfW: 0.96, halfD: 0.62, height: 1.12 };

export const FALLING_PROP_SPECS = {
  flower_pot: {
    radius: 0.68,
    debrisColors: [0xb85a3a, 0xd47452, 0x4a3525, 0x4ca64c, 0xff4d6d]
  },
  trash_bag: {
    radius: 0.68,
    debrisColors: [0x28302c, 0x424c46, 0xebe8dc, 0x9aa4ad]
  },
  trash_crate: {
    radius: 0.68,
    debrisColors: [0xb58d5c, 0x8f6b40, 0x3b8a5a, 0xedeae1]
  },
  cargo_crate: {
    radius: 0.72,
    debrisColors: [0xb88d5a, 0x8f693e, 0x545a60, 0xd9a82b]
  },
  oil_drum: {
    radius: 0.72,
    debrisColors: [0xb8352e, 0x2c5985, 0xf2be22, 0x363b42]
  },
  sludge_drum: {
    radius: 0.72,
    debrisColors: [0x4c6e34, 0x7aff38, 0x3b4046, 0xd4a428]
  },
  concrete_chunk: {
    radius: 0.72,
    debrisColors: [0x6d7570, 0x4f5952, 0x3d5c3b, 0x8a918c]
  },
  pipe_valve: {
    radius: 0.7,
    debrisColors: [0x6e4738, 0x4d5459, 0xc93830, 0x8a9299]
  },
  coal_boulder: {
    radius: 0.72,
    debrisColors: [0x2a2d32, 0x4a4d52, 0x6c6860, 0xff6b21]
  },
  rail_tie: {
    radius: 0.74,
    debrisColors: [0x5c422c, 0x3b2a1c, 0x8a9299, 0x2a2622]
  },
  signal_lamp: {
    radius: 0.68,
    debrisColors: [0xd9a82b, 0xffbe0b, 0x363b42, 0xff5c38]
  }
};

export function createStreetPropFactory(theme = null) {
  const materialCache = new Map();
  function getLambertMat(hex) {
    const key = `${hex}`;
    let m = materialCache.get(key);
    if (!m) {
      m = new THREE.MeshLambertMaterial({ color: hex });
      materialCache.set(key, m);
    }
    return m;
  }

  const box1 = new THREE.BoxGeometry(1, 1, 1);
  const cyl1 = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const sphere1 = new THREE.SphereGeometry(0.5, 9, 7);
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12);
  wheelGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.205, 8);
  rimGeo.rotateX(Math.PI / 2);
  const archGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.22, 10, 1, false, 0, Math.PI);
  archGeo.rotateX(Math.PI / 2);

  const tireMat = new THREE.MeshLambertMaterial({ color: 0x202327 });
  const rimMat = new THREE.MeshLambertMaterial({ color: 0xcbd0d6 });
  const bumperMat = new THREE.MeshLambertMaterial({ color: 0x363b42 });
  const grilleMat = new THREE.MeshLambertMaterial({ color: 0x2a2e33 });
  const plateMat = new THREE.MeshLambertMaterial({ color: 0xf0e9d2 });
  const carGlassMat = new THREE.MeshLambertMaterial({ color: 0x4c687f });
  const ironMat = new THREE.MeshLambertMaterial({ color: 0x26292e });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff5d1 });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xd93838 });
  const hazardYellowMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });

  const defaultPalette = theme?.carPalette || [0xdcc991, 0xa9b3bd, 0xf2c14e, 0x547aa5, 0xb84a45, 0xebeef0];

  function addScaledBox(parent, w, h, d, mat, x, y, z, cast = false, receive = false) {
    const m = new THREE.Mesh(box1, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    if (cast) m.castShadow = true;
    if (receive) m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // -----------------------------------------------------------------------
  // Sculpted Vehicles (sedan, hatch, taxi, van) matching stage.js style
  // -----------------------------------------------------------------------
  function createVehicle(kind = 'sedan', colorHex = null, dir = 1) {
    const resolvedKind = VEHICLE_DIMS[kind] ? kind : 'sedan';
    const dims = VEHICLE_DIMS[resolvedKind];
    const resolvedColor = colorHex ?? defaultPalette[0];
    const car = new THREE.Group();
    const wheels = [];
    const bodyMat = getLambertMat(resolvedColor);

    const addWheel = (wx, wz) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.28, wz);
      wg.add(new THREE.Mesh(wheelGeo, tireMat));
      wg.add(new THREE.Mesh(rimGeo, rimMat));
      car.add(wg);
      wheels.push(wg);
    };

    if (resolvedKind === 'van') {
      addScaledBox(car, 3.65, 1.44, 1.5, bodyMat, -0.35, 1.08, 0, true, true);
      addScaledBox(car, 3.7, 0.12, 1.54, bumperMat, -0.35, 1.82, 0);
      addScaledBox(car, 1.18, 0.88, 1.44, bodyMat, 1.8, 0.74, 0, true, true);
      addScaledBox(car, 0.88, 0.56, 1.38, bodyMat, 1.56, 1.32, 0, true);
      addScaledBox(car, 0.08, 0.44, 1.24, carGlassMat, 2.02, 1.28, 0);
      addScaledBox(car, 0.68, 0.42, 0.06, carGlassMat, 1.62, 1.28, 0.7);
      addScaledBox(car, 0.68, 0.42, 0.06, carGlassMat, 1.62, 1.28, -0.7);
      addScaledBox(car, 0.1, 0.18, 0.14, bumperMat, 1.92, 1.14, 0.78);
      addScaledBox(car, 0.1, 0.18, 0.14, bumperMat, 1.92, 1.14, -0.78);
      addScaledBox(car, 0.18, 0.18, 1.54, bumperMat, 2.41, 0.4, 0);
      addScaledBox(car, 0.18, 0.18, 1.54, bumperMat, -2.2, 0.4, 0);
      addScaledBox(car, 0.06, 0.24, 0.68, grilleMat, 2.39, 0.64, 0);
      addScaledBox(car, 0.05, 0.12, 0.3, plateMat, 2.49, 0.4, 0);
      addScaledBox(car, 0.06, 0.18, 0.28, headlightMat, 2.39, 0.66, 0.48);
      addScaledBox(car, 0.06, 0.18, 0.28, headlightMat, 2.39, 0.66, -0.48);
      addScaledBox(car, 0.06, 0.24, 0.24, taillightMat, -2.18, 0.72, 0.54);
      addScaledBox(car, 0.06, 0.24, 0.24, taillightMat, -2.18, 0.72, -0.54);
      addScaledBox(car, 3.45, 0.16, 0.03, getLambertMat(0x3a6a99), -0.35, 0.84, 0.76);
      addScaledBox(car, 3.45, 0.16, 0.03, getLambertMat(0x3a6a99), -0.35, 0.84, -0.76);

      addWheel(-1.35, 0.73); addWheel(-1.35, -0.73);
      addWheel(1.48, 0.73);  addWheel(1.48, -0.73);
    } else {
      const isTaxi = resolvedKind === 'taxi';
      const isHatch = resolvedKind === 'hatch';
      const len = isHatch ? 3.05 : 3.48;
      const cabLen = isHatch ? 1.88 : 1.62;
      const cabOff = isHatch ? -0.22 : -0.1;
      const paint = isTaxi ? getLambertMat(0xf4c430) : bodyMat;

      addScaledBox(car, len, 0.54, 1.4, paint, 0, 0.56, 0, true, true);
      addScaledBox(car, len - 0.16, 0.12, 1.36, paint, 0, 0.86, 0);
      addScaledBox(car, cabLen, 0.5, 1.24, paint, cabOff, 1.08, 0, true, true);
      addScaledBox(car, cabLen - 0.06, 0.08, 1.18, paint, cabOff, 1.35, 0);
      addScaledBox(car, cabLen - 0.22, 0.34, 0.04, carGlassMat, cabOff, 1.08, 0.63);
      addScaledBox(car, cabLen - 0.22, 0.34, 0.04, carGlassMat, cabOff, 1.08, -0.63);
      const wsF = addScaledBox(car, 0.04, 0.38, 1.1, carGlassMat, cabOff + cabLen / 2 + 0.04, 1.07, 0);
      wsF.rotation.z = -0.34;
      const wsB = addScaledBox(car, 0.04, 0.36, 1.1, carGlassMat, cabOff - cabLen / 2 - 0.04, 1.07, 0);
      wsB.rotation.z = 0.28;
      addScaledBox(car, 0.12, 0.12, 0.14, paint, cabOff + 0.56, 0.92, 0.72);
      addScaledBox(car, 0.12, 0.12, 0.14, paint, cabOff + 0.56, 0.92, -0.72);
      addScaledBox(car, 0.14, 0.16, 1.44, bumperMat, len / 2 + 0.03, 0.38, 0);
      addScaledBox(car, 0.14, 0.16, 1.44, bumperMat, -len / 2 - 0.03, 0.38, 0);
      addScaledBox(car, 0.05, 0.18, 0.56, grilleMat, len / 2 + 0.01, 0.58, 0);
      addScaledBox(car, 0.05, 0.11, 0.28, plateMat, len / 2 + 0.09, 0.39, 0);
      addScaledBox(car, 0.05, 0.11, 0.28, plateMat, -len / 2 - 0.09, 0.39, 0);
      addScaledBox(car, 0.05, 0.14, 0.26, headlightMat, len / 2 + 0.01, 0.6, 0.45);
      addScaledBox(car, 0.05, 0.14, 0.26, headlightMat, len / 2 + 0.01, 0.6, -0.45);
      addScaledBox(car, 0.05, 0.14, 0.28, taillightMat, -len / 2 - 0.01, 0.62, 0.44);
      addScaledBox(car, 0.05, 0.14, 0.28, taillightMat, -len / 2 - 0.01, 0.62, -0.44);

      if (isTaxi) {
        addScaledBox(car, 0.42, 0.16, 0.22, headlightMat, cabOff, 1.46, 0);
        addScaledBox(car, len - 0.12, 0.08, 0.03, ironMat, 0, 0.64, 0.71);
        addScaledBox(car, len - 0.12, 0.08, 0.03, ironMat, 0, 0.64, -0.71);
      }

      const wx = len * 0.31;
      [[-wx, 0.66], [-wx, -0.66], [wx, 0.66], [wx, -0.66]].forEach(([px, pz]) => {
        const arch = new THREE.Mesh(archGeo, bumperMat);
        arch.position.set(px, 0.3, pz);
        car.add(arch);
        addWheel(px, pz);
      });
    }

    car.rotation.y = dir === 1 ? 0 : Math.PI;
    return {
      group: car,
      wheels,
      halfW: dims.halfW,
      halfD: dims.halfD,
      height: dims.height
    };
  }

  // -----------------------------------------------------------------------
  // Detailed Street Dumpster Obstacle
  // -----------------------------------------------------------------------
  function createDumpster(variant = 0) {
    const g = new THREE.Group();
    const isBlue = variant % 2 === 1;
    const bodyMat = getLambertMat(isBlue ? 0x324b66 : 0x2e5942);
    const ribMat = getLambertMat(isBlue ? 0x263b52 : 0x224432);
    const lidMat = getLambertMat(0x23272c);
    const bagMat = getLambertMat(0x1f2421);
    const bagMat2 = getLambertMat(0x3a423e);

    // Main steel tub (1.92w x 0.96h x 1.24d resting on caster wheels)
    addScaledBox(g, 1.88, 0.88, 1.18, bodyMat, 0, 0.56, 0, true, true);
    // Top rim lip
    addScaledBox(g, 1.94, 0.09, 1.24, ribMat, 0, 1.0, 0, true);
    // Side reinforcement ribs
    [-0.58, 0, 0.58].forEach((rx) => {
      addScaledBox(g, 0.09, 0.78, 0.06, ribMat, rx, 0.56, 0.6);
      addScaledBox(g, 0.09, 0.78, 0.06, ribMat, rx, 0.56, -0.6);
    });
    // Yellow hazard corner stripes for clear street readability
    [-0.86, 0.86].forEach((sx) => {
      addScaledBox(g, 0.14, 0.24, 0.04, hazardYellowMat, sx, 0.36, 0.6);
      addScaledBox(g, 0.14, 0.24, 0.04, hazardYellowMat, sx, 0.36, -0.6);
    });
    // Forklift side lift pockets
    [-0.96, 0.96].forEach((px) => {
      addScaledBox(g, 0.08, 0.18, 0.42, ironMat, px, 0.68, 0);
    });
    // Caster wheels
    [[-0.74, 0.44], [0.74, 0.44], [-0.74, -0.44], [0.74, -0.44]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(cyl1, tireMat);
      w.rotation.x = Math.PI / 2;
      w.scale.set(0.18, 0.1, 0.18);
      w.position.set(wx, 0.09, wz);
      g.add(w);
    });
    // Dual angled lids (one slightly propped open by bulging trash bags)
    const lidL = addScaledBox(g, 0.9, 0.08, 1.22, lidMat, -0.47, 1.07, 0, true);
    lidL.rotation.z = 0.06;
    const lidR = addScaledBox(g, 0.9, 0.08, 1.22, lidMat, 0.46, 1.15, 0, true);
    lidR.rotation.z = -0.22;

    // Bulging trash bags peeking out under the ajar right lid
    const b1 = new THREE.Mesh(sphere1, bagMat);
    b1.scale.set(0.46, 0.36, 0.44);
    b1.position.set(0.44, 1.05, 0.18);
    g.add(b1);
    const b2 = new THREE.Mesh(sphere1, bagMat2);
    b2.scale.set(0.38, 0.3, 0.36);
    b2.position.set(0.24, 1.04, -0.18);
    g.add(b2);

    return {
      group: g,
      halfW: DUMPSTER_DIMS.halfW,
      halfD: DUMPSTER_DIMS.halfD,
      height: DUMPSTER_DIMS.height
    };
  }

  // -----------------------------------------------------------------------
  // Falling Street Props (flower_pot, trash_bag, trash_crate)
  // -----------------------------------------------------------------------
  function createFallingProp(kind = 'flower_pot') {
    const spec = FALLING_PROP_SPECS[kind] || FALLING_PROP_SPECS.flower_pot;
    const g = new THREE.Group();

    if (kind === 'flower_pot') {
      const terraMat = getLambertMat(0xb85a3a);
      const rimMatPot = getLambertMat(0xcf6a46);
      const soilMat = getLambertMat(0x4a3525);
      const stemMat = getLambertMat(0x3f8a3f);
      const bloomColors = [0xff4d6d, 0xffd166, 0xff70a6];

      const potGeo = new THREE.CylinderGeometry(0.34, 0.23, 0.48, 8);
      const pot = new THREE.Mesh(potGeo, terraMat);
      pot.position.y = 0.24;
      pot.castShadow = true;
      g.add(pot);

      const lip = new THREE.Mesh(cyl1, rimMatPot);
      lip.scale.set(0.76, 0.1, 0.76);
      lip.position.y = 0.48;
      lip.castShadow = true;
      g.add(lip);

      const soil = new THREE.Mesh(cyl1, soilMat);
      soil.scale.set(0.64, 0.06, 0.64);
      soil.position.y = 0.5;
      g.add(soil);

      const bushCoords = [
        [0, 0.68, 0, 0.34],
        [-0.18, 0.62, 0.12, 0.24],
        [0.19, 0.63, -0.1, 0.24],
        [0.06, 0.64, 0.18, 0.22]
      ];
      bushCoords.forEach(([bx, by, bz, sc], idx) => {
        const leaf = new THREE.Mesh(sphere1, stemMat);
        leaf.scale.setScalar(sc * 1.15);
        leaf.position.set(bx, by, bz);
        g.add(leaf);
        const flower = new THREE.Mesh(box1, getLambertMat(bloomColors[idx % bloomColors.length]));
        flower.scale.set(0.14, 0.12, 0.14);
        flower.position.set(bx * 1.1, by + 0.17, bz * 1.1);
        g.add(flower);
      });
    } else if (kind === 'trash_bag') {
      const bagMat = getLambertMat(0x28302c);
      const bagLightMat = getLambertMat(0x3a453f);
      const body = new THREE.Mesh(sphere1, bagMat);
      body.scale.set(0.74, 0.68, 0.7);
      body.position.y = 0.34;
      body.castShadow = true;
      g.add(body);

      const bulge = new THREE.Mesh(sphere1, bagLightMat);
      bulge.scale.set(0.46, 0.4, 0.42);
      bulge.position.set(0.2, 0.24, 0.14);
      g.add(bulge);

      const neck = new THREE.Mesh(cyl1, bagMat);
      neck.scale.set(0.2, 0.14, 0.2);
      neck.position.y = 0.68;
      g.add(neck);

      const knotL = addScaledBox(g, 0.18, 0.12, 0.14, bagLightMat, -0.1, 0.78, 0);
      knotL.rotation.z = 0.45;
      const knotR = addScaledBox(g, 0.18, 0.12, 0.14, bagLightMat, 0.1, 0.78, 0);
      knotR.rotation.z = -0.45;
    } else if (kind === 'cargo_crate') {
      const woodMat = getLambertMat(0xb88d5a);
      const braceMat = getLambertMat(0x8f693e);
      const bracketMat = getLambertMat(0x3b4046);
      addScaledBox(g, 0.74, 0.68, 0.74, woodMat, 0, 0.34, 0, true);
      // Horizontal frame slats & diagonal brace
      addScaledBox(g, 0.78, 0.08, 0.78, braceMat, 0, 0.06, 0);
      addScaledBox(g, 0.78, 0.08, 0.78, braceMat, 0, 0.62, 0);
      const diagF = addScaledBox(g, 0.8, 0.08, 0.04, braceMat, 0, 0.34, 0.38);
      diagF.rotation.z = 0.72;
      const diagB = addScaledBox(g, 0.8, 0.08, 0.04, braceMat, 0, 0.34, -0.38);
      diagB.rotation.z = -0.72;
      // Corner steel brackets
      [[-0.36, 0.36], [0.36, 0.36], [-0.36, -0.36], [0.36, -0.36]].forEach(([bx, bz]) => {
        addScaledBox(g, 0.08, 0.7, 0.08, bracketMat, bx, 0.34, bz);
      });
    } else if (kind === 'oil_drum') {
      const drumMat = getLambertMat(0xb8352e);
      const bandMat = getLambertMat(0xf0eee8);
      const ribMat = getLambertMat(0x363b42);
      const body = new THREE.Mesh(cyl1, drumMat);
      body.scale.set(0.62, 0.84, 0.62);
      body.position.y = 0.42;
      body.castShadow = true;
      g.add(body);
      // White center safety band
      const band = new THREE.Mesh(cyl1, bandMat);
      band.scale.set(0.635, 0.16, 0.635);
      band.position.y = 0.42;
      g.add(band);
      // Reinforcement steel ribs
      [0.06, 0.28, 0.56, 0.78].forEach((ry) => {
        const rib = new THREE.Mesh(cyl1, ribMat);
        rib.scale.set(0.65, 0.04, 0.65);
        rib.position.y = ry;
        g.add(rib);
      });
      // Yellow caution diamond on front
      const diamond = addScaledBox(g, 0.14, 0.14, 0.04, hazardYellowMat, 0, 0.42, 0.32);
      diamond.rotation.z = Math.PI / 4;
    } else if (kind === 'sludge_drum') {
      const drumMat = getLambertMat(0x4c6e34);
      const ribMat = getLambertMat(0x363b42);
      const oozeMat = new THREE.MeshBasicMaterial({ color: 0x7aff38 });
      const body = new THREE.Mesh(cyl1, drumMat);
      body.scale.set(0.62, 0.84, 0.62);
      body.position.y = 0.42;
      body.castShadow = true;
      g.add(body);
      [0.08, 0.32, 0.56, 0.8].forEach((ry) => {
        const rib = new THREE.Mesh(cyl1, ribMat);
        rib.scale.set(0.65, 0.04, 0.65);
        rib.position.y = ry;
        g.add(rib);
      });
      const stripe = new THREE.Mesh(cyl1, hazardYellowMat);
      stripe.scale.set(0.635, 0.12, 0.635);
      stripe.position.y = 0.44;
      g.add(stripe);
      const oozeTop = new THREE.Mesh(cyl1, oozeMat);
      oozeTop.scale.set(0.54, 0.06, 0.54);
      oozeTop.position.y = 0.85;
      g.add(oozeTop);
    } else if (kind === 'concrete_chunk') {
      const stoneMat = getLambertMat(0x6d7570);
      const mossMat = getLambertMat(0x3d5c3b);
      const rebarMat = getLambertMat(0x5a4033);
      addScaledBox(g, 0.66, 0.52, 0.62, stoneMat, 0, 0.32, 0, true);
      const sub1 = addScaledBox(g, 0.42, 0.34, 0.44, stoneMat, 0.22, 0.52, 0.12, true);
      sub1.rotation.set(0.2, 0.35, -0.22);
      const moss = addScaledBox(g, 0.52, 0.14, 0.48, mossMat, -0.08, 0.58, -0.06);
      moss.rotation.z = 0.12;
      const rod1 = addScaledBox(g, 0.04, 0.55, 0.04, rebarMat, -0.28, 0.56, 0.22);
      rod1.rotation.z = 0.48;
      const rod2 = addScaledBox(g, 0.04, 0.48, 0.04, rebarMat, 0.34, 0.42, -0.22);
      rod2.rotation.z = -0.52;
    } else if (kind === 'pipe_valve') {
      const pipeMat = getLambertMat(0x6e4738);
      const flangeMat = getLambertMat(0x4d5459);
      const valveRedMat = getLambertMat(0xc93830);
      const pipe = new THREE.Mesh(cyl1, pipeMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.scale.set(0.32, 0.92, 0.32);
      pipe.position.y = 0.34;
      pipe.castShadow = true;
      g.add(pipe);
      [-0.4, 0.4].forEach((fx) => {
        const fl = new THREE.Mesh(cyl1, flangeMat);
        fl.rotation.z = Math.PI / 2;
        fl.scale.set(0.46, 0.08, 0.46);
        fl.position.set(fx, 0.34, 0);
        g.add(fl);
      });
      const stem = new THREE.Mesh(cyl1, flangeMat);
      stem.scale.set(0.08, 0.32, 0.08);
      stem.position.set(0, 0.56, 0);
      g.add(stem);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.036, 6, 12), valveRedMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(0, 0.72, 0);
      g.add(wheel);
    } else if (kind === 'coal_boulder') {
      const coalMat = getLambertMat(0x2a2d32);
      const slateMat = getLambertMat(0x52555a);
      const shardMat = getLambertMat(0x3a3d42);
      addScaledBox(g, 0.68, 0.54, 0.64, coalMat, 0, 0.3, 0, true);
      const s1 = addScaledBox(g, 0.44, 0.38, 0.46, slateMat, 0.22, 0.5, 0.12, true);
      s1.rotation.set(0.24, 0.4, -0.25);
      const s2 = addScaledBox(g, 0.36, 0.32, 0.38, shardMat, -0.22, 0.46, -0.1, true);
      s2.rotation.set(-0.2, 0.3, 0.28);
    } else if (kind === 'rail_tie') {
      const timberMat = getLambertMat(0x523925);
      const plateMat = getLambertMat(0x4a5058);
      addScaledBox(g, 1.15, 0.24, 0.32, timberMat, 0, 0.18, 0, true);
      addScaledBox(g, 1.12, 0.22, 0.28, timberMat, 0, 0.4, 0.08, true);
      [-0.36, 0.36].forEach((px) => {
        addScaledBox(g, 0.16, 0.06, 0.36, plateMat, px, 0.32, 0);
        addScaledBox(g, 0.04, 0.12, 0.04, plateMat, px - 0.04, 0.36, 0.12);
      });
    } else if (kind === 'signal_lamp') {
      const brassMat = getLambertMat(0xd9a82b);
      const cageMat = getLambertMat(0x282c32);
      const glassMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b });
      const base = new THREE.Mesh(cyl1, brassMat);
      base.scale.set(0.42, 0.12, 0.42);
      base.position.y = 0.08;
      const core = new THREE.Mesh(cyl1, glassMat);
      core.scale.set(0.32, 0.42, 0.32);
      core.position.y = 0.34;
      const cap = new THREE.Mesh(cyl1, cageMat);
      cap.scale.set(0.48, 0.14, 0.48);
      cap.position.y = 0.58;
      g.add(base, core, cap);
      [-0.18, 0.18].forEach((ox) => {
        addScaledBox(g, 0.04, 0.52, 0.04, cageMat, ox, 0.34, 0.16);
        addScaledBox(g, 0.04, 0.52, 0.04, cageMat, ox, 0.34, -0.16);
      });
    } else {
      // trash_crate
      const crateMat = getLambertMat(0xb58d5c);
      const tapeMat = getLambertMat(0xd9c29c);
      const bottleMat = getLambertMat(0x3b8a5a);
      const paperMat = getLambertMat(0xedeae1);

      addScaledBox(g, 0.68, 0.56, 0.62, crateMat, 0, 0.28, 0, true);
      addScaledBox(g, 0.7, 0.06, 0.14, tapeMat, 0, 0.57, 0);
      addScaledBox(g, 0.14, 0.58, 0.64, tapeMat, 0, 0.28, 0);
      const bottle = new THREE.Mesh(cyl1, bottleMat);
      bottle.scale.set(0.11, 0.34, 0.11);
      bottle.position.set(-0.18, 0.68, 0.12);
      bottle.rotation.z = 0.32;
      g.add(bottle);
      const paper = new THREE.Mesh(cyl1, paperMat);
      paper.scale.set(0.12, 0.38, 0.12);
      paper.position.set(0.16, 0.64, -0.08);
      paper.rotation.z = -0.45;
      g.add(paper);
    }

    return {
      group: g,
      radius: spec.radius,
      debrisColors: spec.debrisColors
    };
  }

  // -----------------------------------------------------------------------
  // Falling Ground Shadow & Pulsing Danger Ring Indicator
  // -----------------------------------------------------------------------
  function createGroundShadowMarker(radius = 0.68) {
    const group = new THREE.Group();
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x050608,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff3b30,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });

    const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(radius, 18), shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.022;
    group.add(shadowDisc);

    const dangerRing = new THREE.Mesh(
      new THREE.RingGeometry(Math.max(0.12, radius - 0.1), radius + 0.06, 20),
      ringMat
    );
    dangerRing.rotation.x = -Math.PI / 2;
    dangerRing.position.y = 0.028;
    group.add(dangerRing);

    return { group, shadowDisc, dangerRing, shadowMat, ringMat };
  }

  // -----------------------------------------------------------------------
  // Speeding Car Lane Warning Strip + Directional Chevrons
  // -----------------------------------------------------------------------
  function createCarLaneWarning(laneDepth = 1.48) {
    const group = new THREE.Group();
    const stripMat = new THREE.MeshBasicMaterial({
      color: 0xff2a2a,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const edgeMat = new THREE.MeshBasicMaterial({
      color: 0xffbe0b,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const arrowMat = new THREE.MeshBasicMaterial({
      color: 0xffbe0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3
    });

    const strip = new THREE.Mesh(new THREE.PlaneGeometry(26, laneDepth), stripMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.y = 0.024;
    group.add(strip);

    [-laneDepth / 2, laneDepth / 2].forEach((ez) => {
      const rail = new THREE.Mesh(new THREE.PlaneGeometry(26, 0.09), edgeMat);
      rail.rotation.x = -Math.PI / 2;
      rail.position.set(0, 0.026, ez);
      group.add(rail);
    });

    const arrowGroup = new THREE.Group();
    arrowGroup.position.y = 0.032;
    const chevOffsets = [-1.4, 0, 1.4];
    for (let i = 0; i < chevOffsets.length; i++) {
      const cg = new THREE.Group();
      cg.position.x = chevOffsets[i];
      const topBar = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.16), arrowMat);
      topBar.rotation.x = -Math.PI / 2;
      topBar.rotation.z = -0.68;
      topBar.position.set(0, 0, -0.22);
      const botBar = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.16), arrowMat);
      botBar.rotation.x = -Math.PI / 2;
      botBar.rotation.z = 0.68;
      botBar.position.set(0, 0, 0.22);
      cg.add(topBar, botBar);
      arrowGroup.add(cg);
    }
    group.add(arrowGroup);

    function setDirection(dir) {
      const d = dir === -1 ? -1 : 1;
      arrowGroup.scale.x = d;
      arrowGroup.position.x = -d * 7.4;
    }
    setDirection(1);

    return { group, stripMat, edgeMat, arrowMat, arrowGroup, setDirection };
  }

  // -----------------------------------------------------------------------
  // Sculpted 3D Counterbalance Forklift (Warehouse Vehicles & Obstacles)
  // -----------------------------------------------------------------------
  function createForklift(colorHex = 0xe8a820, dir = 1) {
    const g = new THREE.Group();
    const wheels = [];
    const bodyMat = getLambertMat(colorHex);
    const darkMat = getLambertMat(0x282c32);
    const steelMat = getLambertMat(0x6c737b);
    const crateWoodMat = getLambertMat(0xb88d5a);
    const palletWoodMat = getLambertMat(0x8f693e);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b });

    const addWheel = (wx, wz, sc = 1.0) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.28 * sc, wz);
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.scale.setScalar(sc);
      wg.add(w);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.scale.setScalar(sc);
      wg.add(r);
      g.add(wg);
      wheels.push(wg);
    };

    // Heavy lower chassis & counterweight rear (-X)
    addScaledBox(g, 1.85, 0.48, 1.18, bodyMat, -0.32, 0.46, 0, true, true);
    addScaledBox(g, 0.72, 0.68, 1.22, darkMat, -1.05, 0.64, 0, true);
    addScaledBox(g, 0.14, 0.22, 1.24, hazardYellowMat, -1.42, 0.36, 0);

    // Driver seat & steering column
    addScaledBox(g, 0.42, 0.14, 0.46, ironMat, -0.38, 0.78, 0);
    addScaledBox(g, 0.12, 0.48, 0.44, ironMat, -0.56, 1.0, 0);
    addScaledBox(g, 0.08, 0.46, 0.08, darkMat, 0.18, 0.92, 0);

    // 4 overhead roll-cage pillars + roof canopy + flashing amber beacon
    [[-0.86, 0.52], [-0.86, -0.52], [0.28, 0.52], [0.28, -0.52]].forEach(([px, pz]) => {
      addScaledBox(g, 0.07, 0.96, 0.07, ironMat, px, 1.14, pz, true);
    });
    addScaledBox(g, 1.24, 0.08, 1.14, darkMat, -0.29, 1.62, 0, true);
    const beacon = new THREE.Mesh(cyl1, beaconMat);
    beacon.scale.set(0.18, 0.18, 0.18);
    beacon.position.set(-0.62, 1.75, 0);
    g.add(beacon);

    // Dual vertical black mast rails (+X front)
    addScaledBox(g, 0.12, 1.85, 0.12, darkMat, 0.64, 1.02, 0.34, true);
    addScaledBox(g, 0.12, 1.85, 0.12, darkMat, 0.64, 1.02, -0.34, true);
    addScaledBox(g, 0.1, 0.12, 0.8, steelMat, 0.64, 1.86, 0);
    addScaledBox(g, 0.1, 0.24, 0.92, ironMat, 0.72, 0.42, 0);

    // Dual steel forks carrying a wooden pallet & cargo crate
    addScaledBox(g, 0.92, 0.05, 0.14, steelMat, 1.12, 0.22, 0.26);
    addScaledBox(g, 0.92, 0.05, 0.14, steelMat, 1.12, 0.22, -0.26);
    addScaledBox(g, 0.76, 0.08, 0.82, palletWoodMat, 1.12, 0.29, 0, true);
    addScaledBox(g, 0.64, 0.56, 0.66, crateWoodMat, 1.12, 0.61, 0, true);
    addScaledBox(g, 0.68, 0.06, 0.7, palletWoodMat, 1.12, 0.89, 0);

    // Rear/front rubber wheels
    addWheel(-0.98, 0.62, 0.88);
    addWheel(-0.98, -0.62, 0.88);
    addWheel(0.32, 0.62, 1.05);
    addWheel(0.32, -0.62, 1.05);

    g.rotation.y = dir === 1 ? 0 : Math.PI;
    return {
      group: g,
      wheels,
      halfW: VEHICLE_DIMS.hatch.halfW,
      halfD: VEHICLE_DIMS.hatch.halfD,
      height: 1.65
    };
  }

  // -----------------------------------------------------------------------
  // Static Warehouse Cargo Pallet Stack Obstacle (matches DUMPSTER_DIMS)
  // -----------------------------------------------------------------------
  function createCargoStack(variant = 0) {
    const g = new THREE.Group();
    const palletMat = getLambertMat(0x8f693e);
    const crateMat = getLambertMat(0xb88d5a);
    const crateDarkMat = getLambertMat(0x9e7545);
    const drumCol = variant % 3 === 0 ? 0xb8352e : (variant % 3 === 1 ? 0x2c5985 : 0xd9a82b);
    const drumMat = getLambertMat(drumCol);
    const bandMat = getLambertMat(0xedeae1);

    // Heavy wooden pallet base (1.92 x 1.24)
    addScaledBox(g, 1.9, 0.1, 1.2, palletMat, 0, 0.05, 0, true, true);
    // Hazard corner markings
    [-0.86, 0.86].forEach((sx) => {
      addScaledBox(g, 0.16, 0.1, 1.22, hazardYellowMat, sx, 0.05, 0);
    });

    // Left large reinforced cargo crate
    addScaledBox(g, 0.96, 0.9, 0.96, crateMat, -0.38, 0.55, 0, true, true);
    addScaledBox(g, 1.0, 0.08, 1.0, crateDarkMat, -0.38, 0.98, 0);
    addScaledBox(g, 1.0, 0.08, 1.0, crateDarkMat, -0.38, 0.14, 0);
    const dF = addScaledBox(g, 1.0, 0.08, 0.04, crateDarkMat, -0.38, 0.55, 0.49);
    dF.rotation.z = 0.72;
    const dB = addScaledBox(g, 1.0, 0.08, 0.04, crateDarkMat, -0.38, 0.55, -0.49);
    dB.rotation.z = -0.72;

    // Right pair of ribbed 55-gallon oil drums
    [-0.28, 0.28].forEach((dz) => {
      const drum = new THREE.Mesh(cyl1, drumMat);
      drum.scale.set(0.54, 0.88, 0.54);
      drum.position.set(0.52, 0.54, dz);
      drum.castShadow = true;
      g.add(drum);
      const band = new THREE.Mesh(cyl1, bandMat);
      band.scale.set(0.555, 0.14, 0.555);
      band.position.set(0.52, 0.54, dz);
      g.add(band);
      [0.2, 0.86].forEach((ry) => {
        const rib = new THREE.Mesh(cyl1, ironMat);
        rib.scale.set(0.57, 0.04, 0.57);
        rib.position.set(0.52, ry, dz);
        g.add(rib);
      });
    });

    return {
      group: g,
      halfW: DUMPSTER_DIMS.halfW,
      halfD: DUMPSTER_DIMS.halfD,
      height: 1.18
    };
  }

  // -----------------------------------------------------------------------
  // Motorized Subterranean Sewer Maintenance Cart (Sewer Vehicles & Hazards)
  // -----------------------------------------------------------------------
  function createSewerCart(colorHex = 0x5c7a62, dir = 1) {
    const g = new THREE.Group();
    const wheels = [];
    const bodyMat = getLambertMat(colorHex);
    const rustMat = getLambertMat(0x5c4234);
    const darkMat = getLambertMat(0x232926);
    const tankMat = getLambertMat(0x3f6b35);
    const oozeGlowMat = new THREE.MeshBasicMaterial({ color: 0x7aff38 });
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0x9bff42 });

    const addWheel = (wx, wz, sc = 1.0) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.28 * sc, wz);
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.scale.setScalar(sc);
      wg.add(w);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.scale.setScalar(sc);
      wg.add(r);
      g.add(wg);
      wheels.push(wg);
    };

    // Heavy iron chassis & yellow/black bumper bars
    addScaledBox(g, 2.7, 0.36, 1.24, rustMat, 0, 0.44, 0, true, true);
    addScaledBox(g, 0.16, 0.24, 1.32, hazardYellowMat, 1.38, 0.4, 0);
    addScaledBox(g, 0.16, 0.24, 1.32, hazardYellowMat, -1.38, 0.4, 0);

    // Front operator cab shield & caged warm headlight
    addScaledBox(g, 0.66, 0.68, 1.16, bodyMat, 0.88, 0.88, 0, true);
    addScaledBox(g, 0.1, 0.22, 0.44, headlightMat, 1.24, 0.92, 0);
    addScaledBox(g, 0.38, 0.14, 0.42, darkMat, 0.48, 0.72, 0);
    addScaledBox(g, 0.1, 0.42, 0.42, darkMat, 0.34, 0.94, 0);

    // Pressurized horizontal rear sludge tank + glowing sight strip
    const tank = new THREE.Mesh(cyl1, tankMat);
    tank.rotation.z = Math.PI / 2;
    tank.scale.set(0.92, 1.38, 0.92);
    tank.position.set(-0.56, 1.02, 0);
    tank.castShadow = true;
    g.add(tank);
    addScaledBox(g, 0.96, 0.12, 0.96, oozeGlowMat, -0.56, 1.02, 0);

    // Overhead frame & flashing lime-amber beacon
    addScaledBox(g, 0.08, 0.74, 0.08, darkMat, 0.94, 1.16, 0.52);
    addScaledBox(g, 0.08, 0.74, 0.08, darkMat, 0.94, 1.16, -0.52);
    addScaledBox(g, 0.76, 0.08, 1.14, darkMat, 0.72, 1.5, 0);
    const beacon = new THREE.Mesh(cyl1, beaconMat);
    beacon.scale.set(0.2, 0.18, 0.2);
    beacon.position.set(0.72, 1.62, 0);
    g.add(beacon);

    addWheel(-0.9, 0.64, 0.95);
    addWheel(-0.9, -0.64, 0.95);
    addWheel(0.86, 0.64, 0.95);
    addWheel(0.86, -0.64, 0.95);

    g.rotation.y = dir === 1 ? 0 : Math.PI;
    return {
      group: g,
      wheels,
      halfW: VEHICLE_DIMS.hatch.halfW,
      halfD: VEHICLE_DIMS.hatch.halfD,
      height: 1.55
    };
  }

  // -----------------------------------------------------------------------
  // Static Sewer Biohazard Barrel & Pump Stack Obstacle (matches DUMPSTER_DIMS)
  // -----------------------------------------------------------------------
  function createSludgeBarrelStack(variant = 0) {
    const g = new THREE.Group();
    const palletMat = getLambertMat(0x6e5940);
    const drumCol = variant % 2 === 0 ? 0x4c6e34 : 0x5d782d;
    const drumMat = getLambertMat(drumCol);
    const oozeMat = new THREE.MeshBasicMaterial({ color: 0x7aff38 });
    const pumpMat = getLambertMat(0x4a5452);
    const bagMat = getLambertMat(0x8a7d62);

    // Wet utility pallet base
    addScaledBox(g, 1.9, 0.1, 1.2, palletMat, 0, 0.05, 0, true, true);
    [-0.86, 0.86].forEach((sx) => {
      addScaledBox(g, 0.14, 0.1, 1.22, hazardYellowMat, sx, 0.05, 0);
    });

    // Two ribbed biohazard sludge drums leaking glowing ooze on top
    [-0.28, 0.28].forEach((dz) => {
      const drum = new THREE.Mesh(cyl1, drumMat);
      drum.scale.set(0.54, 0.88, 0.54);
      drum.position.set(-0.46, 0.54, dz);
      drum.castShadow = true;
      g.add(drum);
      const stripe = new THREE.Mesh(cyl1, hazardYellowMat);
      stripe.scale.set(0.555, 0.13, 0.555);
      stripe.position.set(-0.46, 0.54, dz);
      g.add(stripe);
      const ooze = new THREE.Mesh(cyl1, oozeMat);
      ooze.scale.set(0.46, 0.05, 0.46);
      ooze.position.set(-0.46, 0.99, dz);
      g.add(ooze);
      [0.2, 0.86].forEach((ry) => {
        const rib = new THREE.Mesh(cyl1, ironMat);
        rib.scale.set(0.57, 0.04, 0.57);
        rib.position.set(-0.46, ry, dz);
        g.add(rib);
      });
    });

    // Rusted pump generator box + gauge + sandbags
    addScaledBox(g, 0.78, 0.72, 0.82, pumpMat, 0.42, 0.46, 0, true);
    addScaledBox(g, 0.24, 0.22, 0.06, headlightMat, 0.42, 0.62, 0.43);
    addScaledBox(g, 0.58, 0.18, 0.34, bagMat, 0.42, 0.91, 0);

    return {
      group: g,
      halfW: DUMPSTER_DIMS.halfW,
      halfD: DUMPSTER_DIMS.halfD,
      height: 1.12
    };
  }

  // -----------------------------------------------------------------------
  // Armored Rail Speeder / Draisine Locomotive (Rail Vehicles & Hazards)
  // -----------------------------------------------------------------------
  function createRailLocomotive(colorHex = 0x9e302b, dir = 1) {
    const g = new THREE.Group();
    const wheels = [];
    const bodyMat = getLambertMat(colorHex);
    const steelMat = getLambertMat(0x363b42);
    const brassMat = getLambertMat(0xd9a82b);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b });

    const addWheel = (wx, wz) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.28, wz);
      const w = new THREE.Mesh(wheelGeo, steelMat);
      w.scale.setScalar(1.02);
      wg.add(w);
      const fl = new THREE.Mesh(rimGeo, rimMat);
      fl.scale.set(1.22, 0.4, 1.22);
      wg.add(fl);
      g.add(wg);
      wheels.push(wg);
    };

    // Heavy iron chassis & yellow/black hazard trim
    addScaledBox(g, 3.05, 0.4, 1.34, steelMat, 0, 0.46, 0, true, true);
    addScaledBox(g, 3.1, 0.14, 1.38, hazardYellowMat, 0, 0.36, 0);

    // Front angled iron cowcatcher plow (+X)
    const plow = addScaledBox(g, 0.42, 0.36, 1.32, ironMat, 1.66, 0.32, 0, true);
    plow.rotation.z = 0.58;

    // Armored nose engine hood & bright headlight + twin red marker lamps
    addScaledBox(g, 1.48, 0.72, 1.14, bodyMat, 0.64, 0.94, 0, true);
    addScaledBox(g, 0.08, 0.26, 0.42, brassMat, 1.4, 1.0, 0);
    addScaledBox(g, 0.08, 0.2, 0.26, headlightMat, 1.42, 1.0, 0);
    addScaledBox(g, 0.06, 0.14, 0.14, taillightMat, 1.4, 0.74, 0.42);
    addScaledBox(g, 0.06, 0.14, 0.14, taillightMat, 1.4, 0.74, -0.42);

    // Brass smokestack
    const stack = new THREE.Mesh(cyl1, ironMat);
    stack.scale.set(0.24, 0.42, 0.24);
    stack.position.set(1.05, 1.46, 0);
    g.add(stack);
    const rim = new THREE.Mesh(cyl1, brassMat);
    rim.scale.set(0.32, 0.08, 0.32);
    rim.position.set(1.05, 1.68, 0);
    g.add(rim);

    // Rear operator cab with glass & flashing amber beacon
    addScaledBox(g, 1.24, 0.96, 1.28, bodyMat, -0.78, 1.14, 0, true);
    addScaledBox(g, 1.34, 0.1, 1.36, steelMat, -0.78, 1.64, 0, true);
    addScaledBox(g, 0.08, 0.38, 1.08, carGlassMat, -0.15, 1.34, 0);
    addScaledBox(g, 0.66, 0.36, 0.06, carGlassMat, -0.78, 1.34, 0.65);
    addScaledBox(g, 0.66, 0.36, 0.06, carGlassMat, -0.78, 1.34, -0.65);
    const beacon = new THREE.Mesh(cyl1, beaconMat);
    beacon.scale.set(0.2, 0.16, 0.2);
    beacon.position.set(-0.78, 1.76, 0);
    g.add(beacon);

    addWheel(-1.02, 0.68); addWheel(-1.02, -0.68);
    addWheel(0.98, 0.68);  addWheel(0.98, -0.68);

    g.rotation.y = dir === 1 ? 0 : Math.PI;
    return {
      group: g,
      wheels,
      halfW: VEHICLE_DIMS.hatch.halfW,
      halfD: VEHICLE_DIMS.hatch.halfD,
      height: 1.7
    };
  }

  // -----------------------------------------------------------------------
  // Static Railway Tie & Signal Junction Box Obstacle (matches DUMPSTER_DIMS)
  // -----------------------------------------------------------------------
  function createRailCrateStack(variant = 0) {
    const g = new THREE.Group();
    const tieMat = getLambertMat(0x543b26);
    const coalMat = getLambertMat(0x2a2d32);
    const boxMat = getLambertMat(variant % 2 === 0 ? 0x5c646c : 0x4b555c);
    const steelMat = getLambertMat(0x7c848c);

    // Banded timber railroad ties base
    [-0.36, 0.0, 0.36].forEach((tz) => {
      addScaledBox(g, 1.9, 0.2, 0.28, tieMat, 0, 0.1, tz, true, true);
    });
    addScaledBox(g, 1.88, 0.2, 0.9, tieMat, 0, 0.3, -0.1, true);
    // Steel rail axle resting across ties
    const axle = new THREE.Mesh(cyl1, steelMat);
    axle.rotation.z = Math.PI / 2;
    axle.scale.set(0.16, 1.5, 0.16);
    axle.position.set(-0.1, 0.48, 0.34);
    g.add(axle);

    // Coal hopper crate (left) & signal junction box (right)
    addScaledBox(g, 0.86, 0.68, 0.88, coalMat, -0.45, 0.72, -0.06, true);
    addScaledBox(g, 0.92, 0.08, 0.94, hazardYellowMat, -0.45, 1.04, -0.06);
    addScaledBox(g, 0.66, 0.74, 0.68, boxMat, 0.48, 0.76, -0.04, true);
    addScaledBox(g, 0.22, 0.16, 0.06, headlightMat, 0.48, 0.9, 0.31);
    addScaledBox(g, 0.16, 0.14, 0.06, taillightMat, 0.48, 0.68, 0.31);

    return {
      group: g,
      halfW: DUMPSTER_DIMS.halfW,
      halfD: DUMPSTER_DIMS.halfD,
      height: 1.14
    };
  }

  return {
    createVehicle,
    createDumpster,
    createForklift,
    createCargoStack,
    createSewerCart,
    createSludgeBarrelStack,
    createRailLocomotive,
    createRailCrateStack,
    createFallingProp,
    createGroundShadowMarker,
    createCarLaneWarning
  };
}
