// =========================================================================
// Broad-Daylight Multi-Layer Procedural City Street Stage
// 5 Grounded Depth Layers | Sculpted Pixel-Art Civilians | Full Back Street
// Interval-Based Non-Overlapping Placement | Zero-Flicker Polygon Offsets
// =========================================================================
import * as THREE from 'three';
import { CHUNK_WIDTH, LANE_MAX_Z, LANE_MIN_Z } from '../config/constants.js';
import {
  createAsphaltTexture,
  createAwningTexture,
  createBarkTexture,
  createBoxcarSteelTexture,
  createBrickFacadeTexture,
  createChainLinkTexture,
  createClerestoryWallTexture,
  createCliffRockTexture,
  createCorrugatedSteelTexture,
  createCrateTexture,
  createFoliageTexture,
  createGhettoAsphaltTexture,
  createGhettoBrickTexture,
  createGhettoSidewalkTexture,
  createGhettoSignTexture,
  createGhettoSkylineTexture,
  createGhettoStorefrontTexture,
  createGhettoWindowTexture,
  createHazardStripeTexture,
  createMountainBackdropTexture,
  createRailBallastTexture,
  createRailPlatformTexture,
  createRailSignTexture,
  createSewerBackWallTexture,
  createSewerBrickTexture,
  createSewerFloorTexture,
  createSewerGrateTexture,
  createSewerSignTexture,
  createSewerWalkwayTexture,
  createSewerWaterTexture,
  createSidewalkTexture,
  createSignTexture,
  createSkylineTexture,
  createStorefrontTexture,
  createTarpTexture,
  createTunnelBackWallTexture,
  createTunnelWallTexture,
  createWarehouseFloorTexture,
  createWarehouseSignTexture,
  createWarehouseWalkwayTexture,
  createWindowTexture
} from './backgroundTextures.js';
import {
  CIVILIAN_STYLES,
  HOMELESS_STYLES,
  RAIL_CREW_STYLES,
  SEWER_CREW_STYLES,
  STREET_THUG_STYLES,
  WAREHOUSE_WORKER_STYLES,
  createCargoHandTruck,
  createCivilianRig,
  createRailToolCart,
  createSewerUtilityCart,
  createShoppingCart
} from './civilianRigs.js';

function seededRand(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Simple 1D interval reservation to guarantee zero overlapping street props
function createLaneReservoir() {
  const intervals = [];
  return {
    canFit(centerX, halfW, pad = 0.25) {
      const a = centerX - halfW - pad;
      const b = centerX + halfW + pad;
      for (let i = 0; i < intervals.length; i++) {
        const iv = intervals[i];
        if (a < iv[1] && b > iv[0]) return false;
      }
      return true;
    },
    reserve(centerX, halfW, pad = 0.25) {
      intervals.push([centerX - halfW - pad, centerX + halfW + pad]);
    },
    tryReserve(centerX, halfW, pad = 0.25) {
      if (!this.canFit(centerX, halfW, pad)) return false;
      this.reserve(centerX, halfW, pad);
      return true;
    }
  };
}

const SHOP_SIGNS = [
  { label: 'DELI',     bg: 0x2b7a78, fg: 0xfff8e6 },
  { label: 'PIZZA',    bg: 0xb23a3a, fg: 0xffe8a3 },
  { label: 'BARBER',   bg: 0x355c7d, fg: 0xffffff },
  { label: 'GYM',      bg: 0x2f3b4c, fg: 0xffd166 },
  { label: 'BOOKS',    bg: 0x5c4b3c, fg: 0xf7efe1 },
  { label: 'COFFEE',   bg: 0x4e3529, fg: 0xf2e4cc },
  { label: 'MARKET',   bg: 0x3f7848, fg: 0xfff8e6 },
  { label: 'BAKERY',   bg: 0xc97b3a, fg: 0xfff8e6 },
  { label: 'RECORDS',  bg: 0x2a2f3a, fg: 0x9bd7ff },
  { label: 'CLEANERS', bg: 0x3d6b8e, fg: 0xffffff }
];

const GHETTO_SIGNS = [
  { label: 'PAWN SHOP',  bg: 0x5e2a28, fg: 0xf5d678 },
  { label: 'LIQUOR',     bg: 0x2a3b4c, fg: 0xff7b66 },
  { label: 'BAIL BONDS', bg: 0x3d382c, fg: 0xf2c14e },
  { label: 'CHECK CASH', bg: 0x2a4a38, fg: 0xd9f09e },
  { label: 'BODEGA',     bg: 0x6e3a2b, fg: 0xf5e9cc },
  { label: 'LAUNDROMAT', bg: 0x2d4859, fg: 0xb8e0f5 },
  { label: 'AUTO SCRAP', bg: 0x47413d, fg: 0xe69f55 },
  { label: '24H MOTEL',  bg: 0x592d44, fg: 0xffb3c6 },
  { label: 'TATTOO',     bg: 0x242228, fg: 0xd9483b },
  { label: 'POOL HALL',  bg: 0x2a473a, fg: 0xf2e4c4 }
];

const WAREHOUSE_SIGNS = [
  { label: 'BAY 01',   bg: 0xf2be22, fg: 0x181a1c },
  { label: 'LOADING',  bg: 0xd95f24, fg: 0xffffff },
  { label: 'FREIGHT',  bg: 0x2b5575, fg: 0xf2e8cf },
  { label: 'HAZMAT',   bg: 0xb8352e, fg: 0xffe875 },
  { label: 'STORAGE',  bg: 0x48525c, fg: 0xf2be22 },
  { label: 'DOCK A',   bg: 0x2d6e52, fg: 0xffffff },
  { label: 'CUSTOMS',  bg: 0xd99b26, fg: 0x181a1c },
  { label: 'DISPATCH', bg: 0x3a4859, fg: 0xd8ebfa },
  { label: 'CARGO',    bg: 0x8f3a2e, fg: 0xf5e9cc },
  { label: 'BAY 07',   bg: 0xf2be22, fg: 0x181a1c }
];

const SEWER_SIGNS = [
  { label: 'SECTOR 08',   bg: 0x354d3e, fg: 0xd9f5a8 },
  { label: 'STORM MAIN',  bg: 0x2d4a54, fg: 0xbef2e6 },
  { label: 'BIOHAZARD',   bg: 0x8c7820, fg: 0x181e1a },
  { label: 'PUMP BAY 4',  bg: 0x424a45, fg: 0xe6f2d8 },
  { label: 'OVERFLOW',    bg: 0x6e3a28, fg: 0xffd18c },
  { label: 'SLUDGE LINE', bg: 0x3f5e2c, fg: 0xc2ff66 },
  { label: 'DANGER GAS',  bg: 0x7a2f28, fg: 0xfff0a3 },
  { label: 'SUB-LEVEL 3', bg: 0x323b38, fg: 0xbde0d4 }
];

const RAIL_SIGNS = [
  { label: 'IRONLINE 09',   bg: 0x7a1c28, fg: 0xfff3d1 },
  { label: 'TUNNEL AHEAD',  bg: 0xd99b26, fg: 0x181a1c },
  { label: 'HIGH VOLTAGE',  bg: 0xc93830, fg: 0xfff3a3 },
  { label: 'STOP · TRAINS', bg: 0x9e2a24, fg: 0xffffff },
  { label: 'SIGNAL BOX 4',  bg: 0x2b4a66, fg: 0xe6f2ff },
  { label: 'CLEARANCE 14F', bg: 0x3d434a, fg: 0xf2be22 },
  { label: 'FREIGHT ONLY',  bg: 0x2f4f3c, fg: 0xf2e8cf },
  { label: 'MILEPOST 09',   bg: 0x454a50, fg: 0xfff3d1 }
];

export function createStageManager(scene, initialTheme) {
  const stageChunks = new Map();
  let currentTheme = initialTheme;
  let currentDistrict = initialTheme?.district || 'city';
  let stageVisible = true;
  let themeSeedOffset = 0;
  let sessionSalt = Math.floor(Math.random() * 100000);
  let lastTimeSec = 0;

  // Shared pixel-art textures (all return null safely in headless Node.js)
  const asphaltTex = createAsphaltTexture(4, 2);
  const backRoadTex = createAsphaltTexture(4, 2);
  const sidewalkTex = createSidewalkTexture(6, 1);
  const fgSidewalkTex = createSidewalkTexture(6, 1);
  const brickTex0 = createBrickFacadeTexture(0);
  const brickTex1 = createBrickFacadeTexture(1);
  const brickTex2 = createBrickFacadeTexture(2);
  const brickTexList = [brickTex0, brickTex1, brickTex2];
  const windowMats = [0, 1, 2, 3].map((v) => {
    const tex = createWindowTexture(v);
    return tex
      ? new THREE.MeshLambertMaterial({ map: tex })
      : new THREE.MeshLambertMaterial({ color: initialTheme.windowCool });
  });
  const storefrontMats = [0, 1, 2, 3].map((v) => {
    const tex = createStorefrontTexture(v);
    return tex
      ? new THREE.MeshLambertMaterial({ map: tex })
      : new THREE.MeshLambertMaterial({ color: v === 3 ? 0x8d959e : 0x4f708a });
  });
  const awningTex = createAwningTexture();
  const barkTex = createBarkTexture();
  const foliageTex = createFoliageTexture();
  const skylineTex = createSkylineTexture();

  const signMats = SHOP_SIGNS.map((s) => {
    const tex = createSignTexture(s.label, s.bg, s.fg);
    return tex
      ? new THREE.MeshLambertMaterial({ map: tex })
      : new THREE.MeshLambertMaterial({ color: s.bg });
  });

  // Shared core materials with anti-flicker polygonOffset on flush decals
  const asphaltMat = new THREE.MeshLambertMaterial({
    color: asphaltTex ? 0x9ea3aa : initialTheme.asphalt,
    map: asphaltTex || null
  });
  const backAsphaltMat = new THREE.MeshLambertMaterial({
    color: backRoadTex ? 0x969ca4 : initialTheme.asphalt,
    map: backRoadTex || null
  });
  const alleyFloorMat = new THREE.MeshLambertMaterial({ color: 0x676b72 });
  const horizonGroundMat = new THREE.MeshLambertMaterial({ color: 0x8c97a3 });
  const curbMat = new THREE.MeshLambertMaterial({ color: initialTheme.curb });
  const sidewalkMat = new THREE.MeshLambertMaterial({
    color: sidewalkTex ? 0xebe6de : initialTheme.sidewalk,
    map: sidewalkTex || null
  });
  const fgSidewalkMat = new THREE.MeshLambertMaterial({
    color: fgSidewalkTex ? 0xe5dfd6 : initialTheme.sidewalk,
    map: fgSidewalkTex || null
  });
  const roadLineMat = new THREE.MeshBasicMaterial({
    color: initialTheme.roadLine,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const manholeMat = new THREE.MeshLambertMaterial({
    color: 0x3b3f45,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });

  const lampPoleMat = new THREE.MeshLambertMaterial({ color: 0x434850 });
  const lampHeadMat = new THREE.MeshLambertMaterial({ color: 0xdfe6ec });
  const woodPoleMat = new THREE.MeshLambertMaterial({ color: 0x7a593d });
  const ironMat = new THREE.MeshLambertMaterial({ color: 0x26292e });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x2f3338 });
  const acBodyMat = new THREE.MeshLambertMaterial({ color: 0xd9dce0 });
  const acVentMat = new THREE.MeshLambertMaterial({ color: 0x444950 });
  const trunkMat = new THREE.MeshLambertMaterial({
    color: barkTex ? 0xffffff : 0x6b4b32,
    map: barkTex || null
  });
  const grateMat = new THREE.MeshLambertMaterial({ color: 0x3b3f45 });
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x202327 });
  const rimMat = new THREE.MeshLambertMaterial({ color: 0xcbd0d6 });
  const bumperMat = new THREE.MeshLambertMaterial({ color: 0x363b42 });
  const grilleMat = new THREE.MeshLambertMaterial({ color: 0x2a2e33 });
  const plateMat = new THREE.MeshLambertMaterial({ color: 0xf0e9d2 });
  const carGlassMat = new THREE.MeshLambertMaterial({ color: 0x4c687f });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff5d1 });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xd93838 });
  const hydrantMat = new THREE.MeshLambertMaterial({ color: 0xc93535 });
  const hydrantCapMat = new THREE.MeshLambertMaterial({ color: 0xe6e6e6 });
  const mailboxMat = new THREE.MeshLambertMaterial({ color: 0x2c5c8f });
  const trashMat = new THREE.MeshLambertMaterial({ color: 0x3a5943 });
  const dumpsterMat = new THREE.MeshLambertMaterial({ color: 0x365242 });
  const benchWoodMat = new THREE.MeshLambertMaterial({ color: 0x996d44 });
  const coneMat = new THREE.MeshLambertMaterial({ color: 0xee6c26 });
  const coneStripeMat = new THREE.MeshBasicMaterial({ color: 0xf5f5f5 });
  const crateMat = new THREE.MeshLambertMaterial({ color: 0x9f7a52 });
  const cardboardMat = new THREE.MeshLambertMaterial({ color: 0xc29e70 });
  const paperLitterMat = new THREE.MeshLambertMaterial({ color: 0xedeae1 });
  const rooftopBoxMat = new THREE.MeshLambertMaterial({ color: 0x8e9296 });
  const chimneyMat = new THREE.MeshLambertMaterial({ color: 0x8a5143 });
  const waterTowerMat = new THREE.MeshLambertMaterial({ color: 0x8a6444 });
  const foliagePalette = [0x6da65f, 0x7cb868, 0x5c9452, 0x85bf6e];
  const foliageMats = foliagePalette.map((c) => new THREE.MeshLambertMaterial({
    color: foliageTex ? c : c - 0x181c18,
    map: foliageTex || null
  }));
  const skylineNearMat = new THREE.MeshLambertMaterial({
    color: skylineTex ? 0xb4c7d9 : 0x92a8bf,
    map: skylineTex || null
  });
  const skylineFarMat = new THREE.MeshLambertMaterial({
    color: skylineTex ? 0xcad9e6 : 0xaabed1,
    map: skylineTex || null
  });
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.94 });
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x3a4048, side: THREE.DoubleSide });
  const steamBaseMat = new THREE.MeshBasicMaterial({ color: 0xf4f8fc, transparent: true, opacity: 0.5 });
  const signPostMat = new THREE.MeshLambertMaterial({ color: 0x596068 });
  const signGreenMat = new THREE.MeshLambertMaterial({ color: 0x2c7852 });
  const signRedMat = new THREE.MeshLambertMaterial({ color: 0xc23838 });

  // Ghetto district textures & shared materials (null-safe in headless Node)
  const ghettoAsphaltTex = createGhettoAsphaltTexture(4, 2);
  const ghettoBackRoadTex = createGhettoAsphaltTexture(4, 2);
  const ghettoSidewalkTex = createGhettoSidewalkTexture(6, 1);
  const ghettoFgSidewalkTex = createGhettoSidewalkTexture(6, 1);
  const ghettoBrickTexList = [
    createGhettoBrickTexture(0),
    createGhettoBrickTexture(1),
    createGhettoBrickTexture(2)
  ];
  const ghettoWindowMats = [0, 1, 2, 3].map((v) => {
    const tex = createGhettoWindowTexture(v);
    return tex
      ? new THREE.MeshLambertMaterial({ map: tex })
      : new THREE.MeshLambertMaterial({ color: 0x3b4954 });
  });
  const ghettoStorefrontMats = [0, 1, 2, 3].map((v) => {
    const tex = createGhettoStorefrontTexture(v);
    return tex
      ? new THREE.MeshLambertMaterial({ map: tex })
      : new THREE.MeshLambertMaterial({ color: 0x5c534c });
  });
  const ghettoSignMats = GHETTO_SIGNS.map((s) => {
    const tex = createGhettoSignTexture(s.label, s.bg, s.fg);
    return tex
      ? new THREE.MeshLambertMaterial({ map: tex })
      : new THREE.MeshLambertMaterial({ color: s.bg });
  });
  const chainLinkTex = createChainLinkTexture();
  const chainLinkMat = chainLinkTex
    ? new THREE.MeshLambertMaterial({ map: chainLinkTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })
    : new THREE.MeshLambertMaterial({ color: 0x808890, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const tarpBlueTex = createTarpTexture(0x3b5f82);
  const tarpOliveTex = createTarpTexture(0x4f5e42);
  const tarpBlueMat = new THREE.MeshLambertMaterial({
    color: tarpBlueTex ? 0xffffff : 0x3b5f82,
    map: tarpBlueTex || null,
    side: THREE.DoubleSide
  });
  const tarpOliveMat = new THREE.MeshLambertMaterial({
    color: tarpOliveTex ? 0xffffff : 0x4f5e42,
    map: tarpOliveTex || null,
    side: THREE.DoubleSide
  });
  const ghettoSkylineTex = createGhettoSkylineTexture();
  const ghettoAsphaltMat = new THREE.MeshLambertMaterial({
    color: ghettoAsphaltTex ? 0x808489 : 0x52565a,
    map: ghettoAsphaltTex || null
  });
  const ghettoBackAsphaltMat = new THREE.MeshLambertMaterial({
    color: ghettoBackRoadTex ? 0x767a80 : 0x4c5054,
    map: ghettoBackRoadTex || null
  });
  const ghettoSidewalkMat = new THREE.MeshLambertMaterial({
    color: ghettoSidewalkTex ? 0xc2bcb2 : 0x9c968b,
    map: ghettoSidewalkTex || null
  });
  const ghettoFgSidewalkMat = new THREE.MeshLambertMaterial({
    color: ghettoFgSidewalkTex ? 0xb8b2a8 : 0x928c82,
    map: ghettoFgSidewalkTex || null
  });
  const ghettoHorizonMat = new THREE.MeshLambertMaterial({ color: 0x61635f });
  const ghettoSkylineNearMat = new THREE.MeshLambertMaterial({
    color: ghettoSkylineTex ? 0x85898c : 0x6b7075,
    map: ghettoSkylineTex || null
  });
  const ghettoSkylineFarMat = new THREE.MeshLambertMaterial({
    color: ghettoSkylineTex ? 0x9ba0a3 : 0x7f848a,
    map: ghettoSkylineTex || null
  });
  const rustMat = new THREE.MeshLambertMaterial({ color: 0x6e3e2a });
  const cinderBlockMat = new THREE.MeshLambertMaterial({ color: 0x73767a });
  const trashBagDarkMat = new THREE.MeshLambertMaterial({ color: 0x202422 });
  const trashBagGreenMat = new THREE.MeshLambertMaterial({ color: 0x2f4234 });
  const bottleGreenMat = new THREE.MeshLambertMaterial({ color: 0x3b7844 });
  const bottleBrownMat = new THREE.MeshLambertMaterial({ color: 0x6e4726 });
  const mattressMat = new THREE.MeshLambertMaterial({ color: 0xb5aa94 });
  const palletMat = new THREE.MeshLambertMaterial({ color: 0x785c3e });
  const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0xff6b21 });
  const flameInnerMat = new THREE.MeshBasicMaterial({ color: 0xffd15c });
  const smokePuffBaseMat = new THREE.MeshBasicMaterial({ color: 0x7d7f82, transparent: true, opacity: 0.48 });
  const graffitiRedMat = new THREE.MeshLambertMaterial({ color: 0xc93b42 });
  const graffitiGoldMat = new THREE.MeshLambertMaterial({ color: 0xd9a838 });
  const graffitiTealMat = new THREE.MeshLambertMaterial({ color: 0x2d8a78 });

  // Warehouse district textures & shared materials (null-safe in headless Node)
  const whFloorTex = createWarehouseFloorTexture(4, 2);
  const whBackFloorTex = createWarehouseFloorTexture(4, 2);
  const whWalkwayTex = createWarehouseWalkwayTexture(6, 1);
  const whFgWalkwayTex = createWarehouseWalkwayTexture(6, 1);
  const hazardTex = createHazardStripeTexture();
  const corrugatedTexList = [
    createCorrugatedSteelTexture(0),
    createCorrugatedSteelTexture(1),
    createCorrugatedSteelTexture(2)
  ];
  const crateTex = createCrateTexture();
  const clerestoryTex = createClerestoryWallTexture();
  const whSignMats = WAREHOUSE_SIGNS.map((s) => {
    const tex = createWarehouseSignTexture(s.label, s.bg, s.fg);
    return tex
      ? new THREE.MeshLambertMaterial({ map: tex })
      : new THREE.MeshLambertMaterial({ color: s.bg });
  });
  const whFloorMat = new THREE.MeshLambertMaterial({
    color: whFloorTex ? 0xa3a9b0 : 0x676d73,
    map: whFloorTex || null
  });
  const whBackFloorMat = new THREE.MeshLambertMaterial({
    color: whBackFloorTex ? 0x949ba3 : 0x5a6066,
    map: whBackFloorTex || null
  });
  const whWalkwayMat = new THREE.MeshLambertMaterial({
    color: whWalkwayTex ? 0xc2c8ce : 0x7c8287,
    map: whWalkwayTex || null
  });
  const whFgWalkwayMat = new THREE.MeshLambertMaterial({
    color: whFgWalkwayTex ? 0xb4bac2 : 0x737980,
    map: whFgWalkwayTex || null
  });
  const hazardStripeMat = new THREE.MeshLambertMaterial({
    color: hazardTex ? 0xffffff : 0xd9a82b,
    map: hazardTex || null
  });
  const crateBoxMat = new THREE.MeshLambertMaterial({
    color: crateTex ? 0xffffff : 0xb88d5a,
    map: crateTex || null
  });
  const clerestoryMat = new THREE.MeshLambertMaterial({
    color: clerestoryTex ? 0xffffff : 0x7c8894,
    map: clerestoryTex || null
  });
  const steelBeamMat = new THREE.MeshLambertMaterial({ color: 0x3b4856 });
  const rackBlueMat = new THREE.MeshLambertMaterial({ color: 0x264b73 });
  const safetyOrangeMat = new THREE.MeshLambertMaterial({ color: 0xd95f1e });
  const safetyYellowMat = new THREE.MeshLambertMaterial({ color: 0xf2be22 });
  const drumBlueMat = new THREE.MeshLambertMaterial({ color: 0x2c5985 });
  const drumRedMat = new THREE.MeshLambertMaterial({ color: 0xb8352e });

  // Sewer district textures & shared materials (null-safe in headless Node)
  const sewerFloorTex = createSewerFloorTexture(4, 2);
  const sewerWalkwayTex = createSewerWalkwayTexture(6, 1);
  const sewerWaterTex = createSewerWaterTexture(6, 1);
  const sewerBackWaterTex = createSewerWaterTexture(8, 1);
  const sewerBrickTexList = [
    createSewerBrickTexture(0),
    createSewerBrickTexture(1),
    createSewerBrickTexture(2)
  ];
  const sewerGrateTex = createSewerGrateTexture();
  const sewerBackWallTex = createSewerBackWallTexture();
  const sewerSignMats = SEWER_SIGNS.map((s) => {
    const tex = createSewerSignTexture(s.label, s.bg, s.fg);
    return tex
      ? new THREE.MeshLambertMaterial({ map: tex })
      : new THREE.MeshLambertMaterial({ color: s.bg });
  });
  const sewerFloorMat = new THREE.MeshLambertMaterial({
    color: sewerFloorTex ? 0xc2ccc5 : 0x5c6862,
    map: sewerFloorTex || null
  });
  const sewerWalkwayMat = new THREE.MeshLambertMaterial({
    color: sewerWalkwayTex ? 0xc7cfc8 : 0x6c756d,
    map: sewerWalkwayTex || null
  });
  const sewerWaterMat = new THREE.MeshLambertMaterial({
    color: sewerWaterTex ? 0xb5ffd4 : 0x2b855d,
    emissive: 0x113a24,
    map: sewerWaterTex || null
  });
  const sewerBackWaterMat = new THREE.MeshLambertMaterial({
    color: sewerBackWaterTex ? 0xb5ffd4 : 0x257854,
    emissive: 0x113a24,
    map: sewerBackWaterTex || null
  });
  const sewerGrateMat = new THREE.MeshLambertMaterial({
    color: sewerGrateTex ? 0xffffff : 0x2c3632,
    map: sewerGrateTex || null
  });
  const sewerBackWallMat = new THREE.MeshLambertMaterial({
    color: sewerBackWallTex ? 0xffffff : 0x3b4d47,
    map: sewerBackWallTex || null
  });
  const sewerSludgeMat = new THREE.MeshBasicMaterial({ color: 0x52e038, transparent: true, opacity: 0.88 });
  const sewerOozeMat = new THREE.MeshBasicMaterial({ color: 0x7aff38 });
  const sewerRustMat = new THREE.MeshLambertMaterial({ color: 0x5e4132 });
  const sewerBrassMat = new THREE.MeshLambertMaterial({ color: 0xb5913d });
  const sewerValveRedMat = new THREE.MeshLambertMaterial({ color: 0xc23830 });
  const sewerLampGlowMat = new THREE.MeshBasicMaterial({ color: 0xdfffa3 });
  const sewerMistMoteMat = new THREE.MeshBasicMaterial({ color: 0x9bff75, transparent: true, opacity: 0.45 });
  const sewerDrumMat = new THREE.MeshLambertMaterial({ color: 0x4c6e34 });
  const sewerSandbagMat = new THREE.MeshLambertMaterial({ color: 0x8a7d62 });
  const drumYellowMat = new THREE.MeshLambertMaterial({ color: 0xd9a82b });
  const drumBandMat = new THREE.MeshLambertMaterial({ color: 0xedeae1 });
  const highBayLampMat = new THREE.MeshBasicMaterial({ color: 0xfff3d1 });
  const whHorizonMat = new THREE.MeshLambertMaterial({ color: 0x4c5257 });
  const dustMoteMat = new THREE.MeshBasicMaterial({ color: 0xfff2cf, transparent: true, opacity: 0.55 });
  const containerColors = [0x8f3a2e, 0x2b6285, 0xc99624, 0x3b6e52, 0x536270];

  // Railway & Mountain Tunnel textures & shared materials (null-safe in headless Node)
  const railBallastTex = createRailBallastTexture(4, 2);
  const railPlatformTex = createRailPlatformTexture(6, 1);
  const tunnelWallTexList = [
    createTunnelWallTexture(0),
    createTunnelWallTexture(1),
    createTunnelWallTexture(2)
  ];
  const cliffRockTex = createCliffRockTexture();
  const boxcarTexList = [
    createBoxcarSteelTexture(0),
    createBoxcarSteelTexture(1),
    createBoxcarSteelTexture(2)
  ];
  const mountainBackdropTex = createMountainBackdropTexture();
  const tunnelBackWallTex = createTunnelBackWallTexture();
  const railSignMats = RAIL_SIGNS.map((s) => {
    const tex = createRailSignTexture(s.label, s.bg, s.fg);
    return tex
      ? new THREE.MeshLambertMaterial({ map: tex })
      : new THREE.MeshLambertMaterial({ color: s.bg });
  });
  const railBallastMat = new THREE.MeshLambertMaterial({
    color: railBallastTex ? 0xd4cfc7 : 0x67645e,
    map: railBallastTex || null
  });
  const railPlatformMat = new THREE.MeshLambertMaterial({
    color: railPlatformTex ? 0xd6d1c9 : 0x7c786e,
    map: railPlatformTex || null
  });
  const cliffRockMat = new THREE.MeshLambertMaterial({
    color: cliffRockTex ? 0xffffff : 0x5f5a52,
    map: cliffRockTex || null
  });
  const steelRailMat = new THREE.MeshLambertMaterial({ color: 0x9aa4b0 });
  const woodSleeperMat = new THREE.MeshLambertMaterial({ color: 0x523925 });
  const signalCabinMat = new THREE.MeshLambertMaterial({ color: 0x6e4f3a });
  const signalRoofMat = new THREE.MeshLambertMaterial({ color: 0x2f353c });
  const railAmberLampMat = new THREE.MeshBasicMaterial({ color: 0xffc663 });
  const railRedGlowMat = new THREE.MeshBasicMaterial({ color: 0xff3b2a });
  const railGreenGlowMat = new THREE.MeshBasicMaterial({ color: 0x38ff7a });
  const pineFoliageMat = new THREE.MeshLambertMaterial({ color: 0x2f5939 });
  const pineFoliageDarkMat = new THREE.MeshLambertMaterial({ color: 0x23452c });
  const mountainBackdropMat = new THREE.MeshLambertMaterial({
    color: mountainBackdropTex ? 0xdde8f2 : 0x6c8aa3,
    map: mountainBackdropTex || null
  });
  const tunnelBackWallMat = new THREE.MeshLambertMaterial({
    color: tunnelBackWallTex ? 0xffffff : 0x262b33,
    map: tunnelBackWallTex || null
  });
  const railPortalStoneMat = new THREE.MeshLambertMaterial({ color: 0x736f67 });
  const railSparkMoteMat = new THREE.MeshBasicMaterial({ color: 0xffaa44, transparent: true, opacity: 0.55 });
  const railCrossWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf2efe9 });

  // Cached color materials
  const materialCache = new Map();
  function getLambertMat(hex, opts = null) {
    const key = opts ? `${hex}_${opts.key}` : `${hex}`;
    let m = materialCache.get(key);
    if (!m) {
      const cfg = { color: hex };
      if (opts?.map) cfg.map = opts.map;
      m = new THREE.MeshLambertMaterial(cfg);
      materialCache.set(key, m);
    }
    return m;
  }

  // Shared micro-geometries
  const box1 = new THREE.BoxGeometry(1, 1, 1);
  const cyl1 = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const sphere1 = new THREE.SphereGeometry(0.5, 9, 7);
  const cone1 = new THREE.ConeGeometry(0.5, 1, 8);
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12);
  wheelGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.205, 8);
  rimGeo.rotateX(Math.PI / 2);
  const archGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.22, 10, 1, false, 0, Math.PI);
  archGeo.rotateX(Math.PI / 2);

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
  // Detailed Sculpted Vehicles (sedan, hatchback, yellow taxi, box van)
  // Returns { group, wheels } so traffic cars can spin wheels smoothly
  // -----------------------------------------------------------------------
  function createVehicle(kind, colorHex, dir) {
    const car = new THREE.Group();
    const wheels = [];
    const bodyMat = getLambertMat(colorHex);

    const addWheel = (wx, wz) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.28, wz);
      const w = new THREE.Mesh(wheelGeo, tireMat);
      wg.add(w);
      const r = new THREE.Mesh(rimGeo, rimMat);
      wg.add(r);
      car.add(wg);
      wheels.push(wg);
    };

    if (kind === 'van') {
      // Delivery box van with recessed cab glass, grille, mirrors & side stripe
      addScaledBox(car, 3.65, 1.44, 1.5, bodyMat, -0.35, 1.08, 0, true, true);
      addScaledBox(car, 3.7, 0.12, 1.54, bumperMat, -0.35, 1.82, 0);
      addScaledBox(car, 1.18, 0.88, 1.44, bodyMat, 1.8, 0.74, 0, true, true);
      // Angled cab roof & windshield (offset cleanly outside body)
      addScaledBox(car, 0.88, 0.56, 1.38, bodyMat, 1.56, 1.32, 0, true);
      addScaledBox(car, 0.08, 0.44, 1.24, carGlassMat, 2.02, 1.28, 0);
      addScaledBox(car, 0.68, 0.42, 0.06, carGlassMat, 1.62, 1.28, 0.7);
      addScaledBox(car, 0.68, 0.42, 0.06, carGlassMat, 1.62, 1.28, -0.7);
      // Side mirrors
      addScaledBox(car, 0.1, 0.18, 0.14, bumperMat, 1.92, 1.14, 0.78);
      addScaledBox(car, 0.1, 0.18, 0.14, bumperMat, 1.92, 1.14, -0.78);
      // Bumpers, grille, license plate, lights
      addScaledBox(car, 0.18, 0.18, 1.54, bumperMat, 2.41, 0.4, 0);
      addScaledBox(car, 0.18, 0.18, 1.54, bumperMat, -2.2, 0.4, 0);
      addScaledBox(car, 0.06, 0.24, 0.68, grilleMat, 2.39, 0.64, 0);
      addScaledBox(car, 0.05, 0.12, 0.3, plateMat, 2.49, 0.4, 0);
      addScaledBox(car, 0.06, 0.18, 0.28, headlightMat, 2.39, 0.66, 0.48);
      addScaledBox(car, 0.06, 0.18, 0.28, headlightMat, 2.39, 0.66, -0.48);
      addScaledBox(car, 0.06, 0.24, 0.24, taillightMat, -2.18, 0.72, 0.54);
      addScaledBox(car, 0.06, 0.24, 0.24, taillightMat, -2.18, 0.72, -0.54);
      // Side decal stripe
      addScaledBox(car, 3.45, 0.16, 0.03, getLambertMat(0x3a6a99), -0.35, 0.84, 0.76);
      addScaledBox(car, 3.45, 0.16, 0.03, getLambertMat(0x3a6a99), -0.35, 0.84, -0.76);

      addWheel(-1.35, 0.73); addWheel(-1.35, -0.73);
      addWheel(1.48, 0.73);  addWheel(1.48, -0.73);
    } else {
      const isTaxi = kind === 'taxi';
      const isHatch = kind === 'hatch';
      const len = isHatch ? 3.05 : 3.48;
      const cabLen = isHatch ? 1.88 : 1.62;
      const cabOff = isHatch ? -0.22 : -0.1;
      const paint = isTaxi ? getLambertMat(0xf4c430) : bodyMat;

      // Sculpted lower body + subtle tapered hood/trunk feel
      addScaledBox(car, len, 0.54, 1.4, paint, 0, 0.56, 0, true, true);
      addScaledBox(car, len - 0.16, 0.12, 1.36, paint, 0, 0.86, 0);
      // Cabin roof & pillars
      addScaledBox(car, cabLen, 0.5, 1.24, paint, cabOff, 1.08, 0, true, true);
      addScaledBox(car, cabLen - 0.06, 0.08, 1.18, paint, cabOff, 1.35, 0);
      // Non-overlapping window panels (each offset cleanly on its own face!)
      addScaledBox(car, cabLen - 0.22, 0.34, 0.04, carGlassMat, cabOff, 1.08, 0.63);
      addScaledBox(car, cabLen - 0.22, 0.34, 0.04, carGlassMat, cabOff, 1.08, -0.63);
      // Front & rear windshields angled slightly
      const wsF = addScaledBox(car, 0.04, 0.38, 1.1, carGlassMat, cabOff + cabLen / 2 + 0.04, 1.07, 0);
      wsF.rotation.z = -0.34;
      const wsB = addScaledBox(car, 0.04, 0.36, 1.1, carGlassMat, cabOff - cabLen / 2 - 0.04, 1.07, 0);
      wsB.rotation.z = 0.28;
      // Side mirrors
      addScaledBox(car, 0.12, 0.12, 0.14, paint, cabOff + 0.56, 0.92, 0.72);
      addScaledBox(car, 0.12, 0.12, 0.14, paint, cabOff + 0.56, 0.92, -0.72);
      // Bumpers, grille, license plates & lights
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
    return { group: car, wheels };
  }

  // -----------------------------------------------------------------------
  // Detailed Wrought-Iron Fire Escape
  // -----------------------------------------------------------------------
  function addFireEscape(parent, x, zFront, floors, startY, floorH) {
    const fe = new THREE.Group();
    const w = 1.95;
    const d = 0.74;

    for (let f = 0; f < floors; f++) {
      const py = startY + f * floorH;
      addScaledBox(fe, w, 0.07, d, ironMat, 0, py, d / 2);
      addScaledBox(fe, w, 0.05, 0.05, ironMat, 0, py + 0.62, d - 0.04);
      addScaledBox(fe, 0.05, 0.64, d, ironMat, -w / 2 + 0.03, py + 0.32, d / 2);
      addScaledBox(fe, 0.05, 0.64, d, ironMat, w / 2 - 0.03, py + 0.32, d / 2);
      for (let b = -3; b <= 3; b++) {
        addScaledBox(fe, 0.032, 0.62, 0.032, ironMat, b * 0.28, py + 0.31, d - 0.04);
      }
      if (f < floors - 1) {
        const stairLen = Math.hypot(w * 0.74, floorH);
        const stair = new THREE.Mesh(box1, ironMat);
        stair.scale.set(stairLen, 0.06, 0.3);
        stair.position.set(0, py + floorH * 0.5, d * 0.5);
        stair.rotation.z = (f % 2 === 0 ? 1 : -1) * Math.atan2(floorH, w * 0.74);
        fe.add(stair);
      }
    }

    // Bottom drop ladder
    addScaledBox(fe, 0.04, 1.35, 0.04, ironMat, -0.25, startY - 0.55, d - 0.06);
    addScaledBox(fe, 0.04, 1.35, 0.04, ironMat, 0.25, startY - 0.55, d - 0.06);
    for (let ry = 0; ry < 4; ry++) {
      addScaledBox(fe, 0.52, 0.03, 0.04, ironMat, 0, startY - 0.15 - ry * 0.3, d - 0.06);
    }

    fe.position.set(x, 0, zFront);
    parent.add(fe);
  }

  // -----------------------------------------------------------------------
  // Detailed Sidewalk Tree (Bark + Textured Foliage Cluster Canopy)
  // -----------------------------------------------------------------------
  function createTree(seed, x, z, animatedRefs, scale = 1.0) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);

    // Sidewalk tree grate
    addScaledBox(tree, 1.28, 0.04, 1.28, grateMat, 0, 0.24, 0);

    const h = 2.6 + seededRand(seed + 1) * 0.85;
    const trunk = new THREE.Mesh(cyl1, trunkMat);
    trunk.scale.set(0.28, h, 0.28);
    trunk.position.set(0, h / 2 + 0.18, 0);
    trunk.castShadow = true;
    tree.add(trunk);

    // Subtle upper branches
    const b1 = addScaledBox(tree, 0.12, 0.85, 0.12, trunkMat, -0.24, h - 0.1, 0.06);
    b1.rotation.z = 0.55;
    const b2 = addScaledBox(tree, 0.12, 0.8, 0.12, trunkMat, 0.22, h - 0.15, -0.08);
    b2.rotation.z = -0.5;

    const canopy = new THREE.Group();
    canopy.position.set(0, h + 0.22, 0);
    const baseCol = Math.floor(seededRand(seed + 2) * foliageMats.length);
    const puffs = [
      [0, 0.48, 0, 1.5, 1.2, 1.4, 0],
      [-0.62, 0.2, 0.2, 1.05, 0.88, 0.98, 1],
      [0.64, 0.24, -0.15, 1.08, 0.9, 1.0, 2],
      [0.05, 0.88, -0.12, 1.0, 0.8, 0.92, 1],
      [-0.22, 0.16, -0.46, 0.94, 0.74, 0.88, 3],
      [0.24, 0.12, 0.45, 0.86, 0.68, 0.82, 0]
    ];
    puffs.forEach(([px, py, pz, sx, sy, sz, idx]) => {
      const m = new THREE.Mesh(sphere1, foliageMats[(baseCol + idx) % foliageMats.length]);
      m.scale.set(sx, sy, sz);
      m.position.set(px, py, pz);
      m.castShadow = true;
      canopy.add(m);
    });
    tree.add(canopy);

    animatedRefs.swayers.push({
      obj: canopy,
      baseRotZ: 0,
      amp: 0.036 + seededRand(seed + 3) * 0.022,
      speed: 1.35 + seededRand(seed + 4) * 0.7,
      phase: seededRand(seed + 5) * Math.PI * 2
    });

    return tree;
  }

  // -----------------------------------------------------------------------
  // Detailed Park/Sidewalk Bench
  // -----------------------------------------------------------------------
  function createBench(x, z) {
    const bench = new THREE.Group();
    bench.position.set(x, 0.23, z);
    // Cast-iron legs
    [-0.68, 0.68].forEach((lx) => {
      addScaledBox(bench, 0.08, 0.42, 0.46, ironMat, lx, 0.21, 0, true);
      addScaledBox(bench, 0.08, 0.46, 0.08, ironMat, lx, 0.56, -0.2);
    });
    // Wood seat & backrest slats
    [0.14, 0, -0.14].forEach((sz) => {
      addScaledBox(bench, 1.56, 0.06, 0.11, benchWoodMat, 0, 0.44, sz, true);
    });
    [0.64, 0.78].forEach((by) => {
      addScaledBox(bench, 1.56, 0.1, 0.05, benchWoodMat, 0, by, -0.21, true);
    });
    return bench;
  }

  // -----------------------------------------------------------------------
  // Steam / Smoke Emitter (rooftop vents, street manholes, burn barrels, stacks)
  // -----------------------------------------------------------------------
  function addSteamEmitter(parent, x, y, z, scaleBase, animatedRefs, isDarkSmoke = false) {
    const emitter = new THREE.Group();
    emitter.position.set(x, y, z);
    parent.add(emitter);

    const baseMat = isDarkSmoke ? smokePuffBaseMat : steamBaseMat;
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(sphere1, baseMat.clone());
      emitter.add(m);
      animatedRefs.steamPuffs.push({
        mesh: m,
        mat: m.material,
        progress: i / 3,
        speed: (isDarkSmoke ? 0.24 : 0.32) + Math.random() * 0.12,
        driftX: (Math.random() - 0.5) * (isDarkSmoke ? 0.55 : 0.35),
        maxH: (isDarkSmoke ? 2.2 : 1.55) * scaleBase,
        scaleBase
      });
    }
  }

  // -----------------------------------------------------------------------
  // Ghetto Prop Builders (Burn Barrel, Shelter, Trash Pile, Bare Tree,
  //                       Chain-Link Fence, Beater Car, Hanging Sneakers)
  // -----------------------------------------------------------------------
  function createBurnBarrel(x, z, animatedRefs) {
    const g = new THREE.Group();
    g.position.set(x, 0.23, z);

    const drum = new THREE.Mesh(cyl1, rustMat);
    drum.scale.set(0.62, 0.92, 0.62);
    drum.position.y = 0.46;
    drum.castShadow = true;
    g.add(drum);

    // Drum reinforcement ribs
    [0.2, 0.48, 0.78].forEach((ry) => {
      const rib = new THREE.Mesh(cyl1, ironMat);
      rib.scale.set(0.65, 0.045, 0.65);
      rib.position.y = ry;
      g.add(rib);
    });

    // Glowing ember core
    const embers = new THREE.Mesh(cyl1, flameOuterMat);
    embers.scale.set(0.54, 0.06, 0.54);
    embers.position.y = 0.92;
    g.add(embers);

    // 3 flickering flame cones
    const flameSpecs = [
      { ox: 0,     oz: 0,     sx: 0.36, sy: 0.52, mat: flameOuterMat, phase: 0.0 },
      { ox: -0.09, oz: 0.05,  sx: 0.24, sy: 0.4,  mat: flameInnerMat, phase: 1.7 },
      { ox: 0.08,  oz: -0.05, sx: 0.22, sy: 0.36, mat: flameInnerMat, phase: 3.1 }
    ];
    flameSpecs.forEach((fs) => {
      const f = new THREE.Mesh(cone1, fs.mat);
      f.scale.set(fs.sx, fs.sy, fs.sx);
      f.position.set(fs.ox, 0.92 + fs.sy * 0.45, fs.oz);
      g.add(f);
      animatedRefs.flames.push({
        mesh: f,
        baseY: 0.92,
        baseSy: fs.sy,
        baseSx: fs.sx,
        speed: 7.5 + fs.phase * 1.1,
        phase: fs.phase
      });
    });

    addSteamEmitter(g, 0, 1.35, 0, 0.9, animatedRefs, true);
    return g;
  }

  function createHomelessShelter(seed, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.23, z);

    // Flattened cardboard floor mat
    addScaledBox(g, 1.95, 0.04, 1.15, cardboardMat, 0, 0.02, 0.05, false, true);

    // Side crate & vertical wooden support poles
    addScaledBox(g, 0.55, 0.48, 0.48, crateMat, -0.78, 0.24, -0.24, true);
    addScaledBox(g, 0.06, 1.32, 0.06, woodPoleMat, -0.92, 0.66, -0.45);
    addScaledBox(g, 0.06, 1.32, 0.06, woodPoleMat, 0.92, 0.66, -0.45);
    addScaledBox(g, 0.06, 0.92, 0.06, woodPoleMat, -0.92, 0.46, 0.45);
    addScaledBox(g, 0.06, 0.92, 0.06, woodPoleMat, 0.92, 0.46, 0.45);

    // Sloped weathered tarp canopy
    const tarpMat = seededRand(seed + 1) > 0.45 ? tarpBlueMat : tarpOliveMat;
    const roof = addScaledBox(g, 2.08, 0.06, 1.24, tarpMat, 0, 1.14, 0.0, true);
    roof.rotation.x = 0.36;
    // Back tarp wall
    addScaledBox(g, 1.98, 1.24, 0.05, tarpMat, 0, 0.62, -0.48, true);

    // Rolled blanket & stacked taped cardboard boxes
    const roll = new THREE.Mesh(cyl1, getLambertMat(0x7a403a));
    roll.rotation.z = Math.PI / 2;
    roll.scale.set(0.24, 0.72, 0.24);
    roll.position.set(0.22, 0.14, -0.2);
    g.add(roll);
    addScaledBox(g, 0.46, 0.38, 0.42, cardboardMat, 0.72, 0.21, -0.1, true);
    addScaledBox(g, 0.36, 0.3, 0.34, cardboardMat, 0.7, 0.55, -0.12, true);

    // Stray glass bottle
    const bottle = new THREE.Mesh(cyl1, seededRand(seed + 2) > 0.5 ? bottleGreenMat : bottleBrownMat);
    bottle.scale.set(0.08, 0.24, 0.08);
    bottle.position.set(-0.48, 0.14, 0.36);
    g.add(bottle);

    return g;
  }

  function createTrashPile(seed, x, y, z, compact = false) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const bagCount = compact ? 2 : (3 + Math.floor(seededRand(seed + 1) * 3));
    for (let i = 0; i < bagCount; i++) {
      const mat = (i + Math.floor(seed)) % 2 === 0 ? trashBagDarkMat : trashBagGreenMat;
      const bag = new THREE.Mesh(sphere1, mat);
      const sx = 0.36 + seededRand(seed + i * 7 + 2) * 0.2;
      const sy = 0.28 + seededRand(seed + i * 7 + 3) * 0.16;
      const sz = 0.34 + seededRand(seed + i * 7 + 4) * 0.18;
      bag.scale.set(sx, sy, sz);
      const ox = (seededRand(seed + i * 7 + 5) - 0.5) * (compact ? 0.5 : 0.95);
      const oz = (seededRand(seed + i * 7 + 6) - 0.5) * (compact ? 0.28 : 0.48);
      bag.position.set(ox, sy * 0.46, oz);
      bag.castShadow = !compact;
      g.add(bag);
    }

    // Scattered cardboard / crumpled paper sheets
    addScaledBox(g, 0.42, 0.04, 0.32, cardboardMat, -0.22, 0.02, 0.18);
    addScaledBox(g, 0.2, 0.02, 0.16, paperLitterMat, 0.3, 0.015, 0.2);

    // Glass bottles
    const b1 = new THREE.Mesh(cyl1, bottleGreenMat);
    b1.scale.set(0.065, 0.2, 0.065);
    b1.position.set(0.18, 0.04, 0.22);
    b1.rotation.z = Math.PI / 2 - 0.2;
    g.add(b1);

    if (!compact) {
      // Optional tipped/dented metal trash can, tire or pallet
      const extraRoll = seededRand(seed + 19);
      if (extraRoll > 0.62) {
        const can = new THREE.Mesh(cyl1, trashMat);
        can.scale.set(0.42, 0.66, 0.42);
        can.position.set(-0.46, 0.21, -0.05);
        can.rotation.z = Math.PI / 2 - 0.08;
        can.rotation.y = 0.3;
        can.castShadow = true;
        g.add(can);
      } else if (extraRoll > 0.32) {
        const tire = new THREE.Mesh(wheelGeo, tireMat);
        tire.rotation.x = Math.PI / 2;
        tire.scale.set(1.15, 1.0, 1.15);
        tire.position.set(0.42, 0.1, -0.08);
        g.add(tire);
      } else {
        addScaledBox(g, 0.72, 0.09, 0.56, palletMat, -0.32, 0.05, -0.1, true);
      }
    }

    return g;
  }

  function createBareTree(seed, x, z, scale = 1.0) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);

    addScaledBox(tree, 1.24, 0.04, 1.24, grateMat, 0, 0.24, 0);

    const h = 2.6 + seededRand(seed + 1) * 0.75;
    const trunk = new THREE.Mesh(cyl1, trunkMat);
    trunk.scale.set(0.24, h, 0.24);
    trunk.position.set(0, h / 2 + 0.18, 0);
    trunk.rotation.z = (seededRand(seed + 2) - 0.5) * 0.12;
    trunk.castShadow = true;
    tree.add(trunk);

    const branchDefs = [
      { y: h * 0.72, rz: 0.62,  rx: 0.15,  len: 1.4, ox: -0.42, oz: 0.08 },
      { y: h * 0.78, rz: -0.58, rx: -0.18, len: 1.35, ox: 0.4,  oz: -0.1 },
      { y: h * 0.92, rz: 0.35,  rx: -0.45, len: 1.1, ox: -0.18, oz: -0.28 },
      { y: h * 0.96, rz: -0.28, rx: 0.42,  len: 1.0, ox: 0.16,  oz: 0.22 },
      { y: h * 0.88, rz: 0.9,   rx: 0.05,  len: 0.85, ox: -0.78, oz: 0.05 }
    ];
    branchDefs.forEach((bd) => {
      const br = addScaledBox(tree, 0.09, bd.len, 0.09, trunkMat, bd.ox, bd.y + 0.35, bd.oz, true);
      br.rotation.set(bd.rx, 0, bd.rz);
    });

    return tree;
  }

  function createChainLinkFence(w, h, x, z) {
    const fg = new THREE.Group();
    fg.position.set(x, 0, z);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), chainLinkMat);
    panel.position.set(0, h / 2, 0);
    fg.add(panel);

    const postCount = Math.max(2, Math.round(w / 1.8) + 1);
    for (let i = 0; i < postCount; i++) {
      const px = -w / 2 + (i / (postCount - 1)) * w;
      const post = new THREE.Mesh(cyl1, signPostMat);
      post.scale.set(0.08, h + 0.28, 0.08);
      post.position.set(px, (h + 0.28) / 2, 0);
      fg.add(post);
    }
    // Top rail & angled barbed-wire rail
    addScaledBox(fg, w, 0.06, 0.06, signPostMat, 0, h, 0);
    const barb = addScaledBox(fg, w, 0.04, 0.04, ironMat, 0, h + 0.24, 0.12);
    barb.rotation.x = 0.3;
    return fg;
  }

  function createBeaterVehicle(kind, colorHex, dir, onBlocks = false) {
    const built = createVehicle(kind, colorHex, dir);
    const car = built.group;

    // Mismatched rust/primer hood or roof patch
    addScaledBox(car, 0.92, 0.06, 1.18, rustMat, 0.95, 0.87, 0);
    addScaledBox(car, 0.72, 0.05, 0.92, cinderBlockMat, -0.35, 1.38, 0.05);

    if (onBlocks) {
      built.wheels.forEach((wg) => { wg.visible = false; });
      const blockX = kind === 'van' ? 1.38 : 1.02;
      [[-blockX, 0.64], [-blockX, -0.64], [blockX, 0.64], [blockX, -0.64]].forEach(([bx, bz]) => {
        addScaledBox(car, 0.32, 0.3, 0.22, cinderBlockMat, bx, 0.15, bz, true);
      });
    }
    return built;
  }

  function addHangingSneakers(parent, x, y, z) {
    const hg = new THREE.Group();
    hg.position.set(x, y, z);
    const laceMat = getLambertMat(0xd9d6ce);
    const shoeMat = getLambertMat(0xc93b3b);
    const soleMat = getLambertMat(0xe8e5dc);
    [-0.1, 0.1].forEach((ox, idx) => {
      const len = 0.38 + idx * 0.08;
      addScaledBox(hg, 0.02, len, 0.02, laceMat, ox * 0.5, -len / 2, 0);
      addScaledBox(hg, 0.12, 0.1, 0.22, shoeMat, ox, -len - 0.04, 0.02);
      addScaledBox(hg, 0.13, 0.03, 0.24, soleMat, ox, -len - 0.1, 0.02);
    });
    parent.add(hg);
  }

  // -----------------------------------------------------------------------
  // Warehouse Prop & Architecture Builders (Forklift, Drums, Crates,
  //                       Tool Chest, Bollard, Pallet Racks & Containers)
  // -----------------------------------------------------------------------
  function createWarehouseForklift(colorHex = 0xe8a820, dir = 1) {
    const g = new THREE.Group();
    const wheels = [];
    const bodyMat = getLambertMat(colorHex);
    const darkMat = getLambertMat(0x282c32);
    const steelMat = getLambertMat(0x6c737b);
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

    addScaledBox(g, 1.85, 0.48, 1.18, bodyMat, -0.32, 0.46, 0, true, true);
    addScaledBox(g, 0.72, 0.68, 1.22, darkMat, -1.05, 0.64, 0, true);
    addScaledBox(g, 0.14, 0.22, 1.24, safetyYellowMat, -1.42, 0.36, 0);
    addScaledBox(g, 0.42, 0.14, 0.46, ironMat, -0.38, 0.78, 0);
    addScaledBox(g, 0.12, 0.48, 0.44, ironMat, -0.56, 1.0, 0);
    addScaledBox(g, 0.08, 0.46, 0.08, darkMat, 0.18, 0.92, 0);
    [[-0.86, 0.52], [-0.86, -0.52], [0.28, 0.52], [0.28, -0.52]].forEach(([px, pz]) => {
      addScaledBox(g, 0.07, 0.96, 0.07, ironMat, px, 1.14, pz, true);
    });
    addScaledBox(g, 1.24, 0.08, 1.14, darkMat, -0.29, 1.62, 0, true);
    const beacon = new THREE.Mesh(cyl1, beaconMat);
    beacon.scale.set(0.18, 0.18, 0.18);
    beacon.position.set(-0.62, 1.75, 0);
    g.add(beacon);

    addScaledBox(g, 0.12, 1.85, 0.12, darkMat, 0.64, 1.02, 0.34, true);
    addScaledBox(g, 0.12, 1.85, 0.12, darkMat, 0.64, 1.02, -0.34, true);
    addScaledBox(g, 0.1, 0.12, 0.8, steelMat, 0.64, 1.86, 0);
    addScaledBox(g, 0.1, 0.24, 0.92, ironMat, 0.72, 0.42, 0);
    addScaledBox(g, 0.92, 0.05, 0.14, steelMat, 1.12, 0.22, 0.26);
    addScaledBox(g, 0.92, 0.05, 0.14, steelMat, 1.12, 0.22, -0.26);
    addScaledBox(g, 0.76, 0.08, 0.82, palletMat, 1.12, 0.29, 0, true);
    addScaledBox(g, 0.64, 0.56, 0.66, crateBoxMat, 1.12, 0.61, 0, true);

    addWheel(-0.98, 0.62, 0.88);
    addWheel(-0.98, -0.62, 0.88);
    addWheel(0.32, 0.62, 1.05);
    addWheel(0.32, -0.62, 1.05);

    g.rotation.y = dir === 1 ? 0 : Math.PI;
    return { group: g, wheels };
  }

  function createOilDrumCluster(seed, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const drumMats = [drumRedMat, drumBlueMat, drumYellowMat];
    addScaledBox(g, 1.38, 0.08, 0.92, palletMat, 0, 0.04, 0, true, true);
    const count = seededRand(seed + 1) > 0.35 ? 3 : 2;
    const offsets = [[-0.36, -0.14], [0.32, -0.1], [-0.04, 0.18]];
    for (let i = 0; i < count; i++) {
      const [ox, oz] = offsets[i];
      const dMat = drumMats[(Math.floor(seed) + i) % drumMats.length];
      const drum = new THREE.Mesh(cyl1, dMat);
      drum.scale.set(0.54, 0.88, 0.54);
      drum.position.set(ox, 0.52, oz);
      drum.castShadow = true;
      g.add(drum);
      const band = new THREE.Mesh(cyl1, drumBandMat);
      band.scale.set(0.555, 0.14, 0.555);
      band.position.set(ox, 0.52, oz);
      g.add(band);
      [0.18, 0.84].forEach((ry) => {
        const rib = new THREE.Mesh(cyl1, ironMat);
        rib.scale.set(0.57, 0.04, 0.57);
        rib.position.set(ox, ry, oz);
        g.add(rib);
      });
    }
    return g;
  }

  function createPalletCrateStack(seed, x, y, z, compact = false) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    addScaledBox(g, compact ? 1.1 : 1.5, 0.09, compact ? 0.72 : 0.96, palletMat, 0, 0.045, 0, false, true);
    addScaledBox(g, 0.62, 0.58, 0.62, crateBoxMat, compact ? -0.18 : -0.34, 0.38, 0, !compact);
    addScaledBox(g, 0.48, 0.44, 0.48, cardboardMat, compact ? 0.28 : 0.36, 0.31, 0.04, !compact);
    if (!compact) {
      addScaledBox(g, 0.52, 0.48, 0.52, crateBoxMat, -0.22, 0.91, -0.02, true);
      if (seededRand(seed + 5) > 0.4) {
        const cone = new THREE.Mesh(cone1, coneMat);
        cone.scale.set(0.28, 0.48, 0.28);
        cone.position.set(0.62, 0.33, 0.22);
        g.add(cone);
        const stripe = new THREE.Mesh(cone1, coneStripeMat);
        stripe.scale.set(0.18, 0.13, 0.18);
        stripe.position.set(0.62, 0.4, 0.22);
        g.add(stripe);
      }
    }
    return g;
  }

  function createRollingToolChest(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.23, z);
    addScaledBox(g, 1.05, 0.88, 0.52, drumRedMat, 0, 0.54, 0, true);
    addScaledBox(g, 1.08, 0.06, 0.56, ironMat, 0, 0.99, 0);
    for (let dy = 0.24; dy <= 0.84; dy += 0.15) {
      addScaledBox(g, 0.82, 0.035, 0.04, rimMat, 0, dy, 0.27);
    }
    [[-0.42, 0.18], [0.42, 0.18], [-0.42, -0.18], [0.42, -0.18]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(cyl1, tireMat);
      w.rotation.x = Math.PI / 2;
      w.scale.set(0.14, 0.08, 0.14);
      w.position.set(wx, 0.07, wz);
      g.add(w);
    });
    return g;
  }

  function createSafetyBollard(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0.23, z);
    const post = new THREE.Mesh(cyl1, safetyYellowMat);
    post.scale.set(0.18, 0.92, 0.18);
    post.position.y = 0.46;
    post.castShadow = true;
    g.add(post);
    const ring = new THREE.Mesh(cyl1, ironMat);
    ring.scale.set(0.195, 0.16, 0.195);
    ring.position.y = 0.72;
    g.add(ring);
    const cap = new THREE.Mesh(sphere1, safetyYellowMat);
    cap.scale.set(0.18, 0.12, 0.18);
    cap.position.y = 0.92;
    g.add(cap);
    return g;
  }

  function buildWarehouseBay(parent, cfg, seed, animatedRefs) {
    const {
      x: bCenterX,
      width: bw,
      depth: bd,
      frontZ,
      tiers,
      tierH,
      signIdx,
      isContainer = false,
      isMidground = false
    } = cfg;
    const bCenterZ = frontZ - bd / 2;
    const totalH = tiers * tierH + 0.6;
    const r1 = seededRand(seed + 1);
    const r2 = seededRand(seed + 2);

    if (isContainer) {
      for (let tIdx = 0; tIdx < tiers; tIdx++) {
        const cy = tIdx * tierH + tierH * 0.5;
        const cHex = containerColors[(Math.floor(seed) + tIdx * 2) % containerColors.length];
        const cTex = corrugatedTexList[(tIdx + 1) % corrugatedTexList.length];
        const cMat = cTex
          ? getLambertMat(cHex, { key: `whc_${cHex}_${tIdx % 2}`, map: cTex })
          : getLambertMat(cHex);
        addScaledBox(parent, bw, tierH - 0.08, bd, cMat, bCenterX, cy, bCenterZ, !isMidground, true);
        [-bw / 2 + 0.12, bw / 2 - 0.12].forEach((cx) => {
          addScaledBox(parent, 0.22, tierH - 0.06, 0.14, ironMat, bCenterX + cx, cy, frontZ + 0.04);
        });
        addScaledBox(parent, bw + 0.08, 0.14, bd + 0.08, ironMat, bCenterX, (tIdx + 1) * tierH - 0.04, bCenterZ);
      }
    } else {
      const postXs = [-bw / 2 + 0.16, 0, bw / 2 - 0.16];
      const postZs = [frontZ - 0.14, frontZ - bd + 0.14];
      postXs.forEach((px) => {
        postZs.forEach((pz) => {
          addScaledBox(parent, 0.2, totalH, 0.2, rackBlueMat, bCenterX + px, totalH / 2, pz, !isMidground);
        });
      });

      for (let tIdx = 0; tIdx < tiers; tIdx++) {
        const shelfY = tIdx * tierH + 0.18;
        addScaledBox(parent, bw, 0.16, 0.18, safetyOrangeMat, bCenterX, shelfY, frontZ - 0.14);
        addScaledBox(parent, bw, 0.16, 0.18, safetyOrangeMat, bCenterX, shelfY, frontZ - bd + 0.14);
        addScaledBox(parent, bw - 0.12, 0.08, bd - 0.2, steelBeamMat, bCenterX, shelfY - 0.04, bCenterZ);

        const cols = Math.max(2, Math.floor((bw - 0.6) / 1.45));
        for (let c = 0; c < cols; c++) {
          const itemX = bCenterX - ((cols - 1) * 1.42) / 2 + c * 1.42;
          const roll = seededRand(seed * 7 + tIdx * 13 + c * 5);
          if (roll > 0.72) {
            const dMat = (tIdx + c) % 2 === 0 ? drumBlueMat : drumRedMat;
            [-0.28, 0.28].forEach((ox) => {
              const drum = new THREE.Mesh(cyl1, dMat);
              drum.scale.set(0.5, 0.92, 0.5);
              drum.position.set(itemX + ox, shelfY + 0.54, bCenterZ + 0.35);
              parent.add(drum);
              const band = new THREE.Mesh(cyl1, drumBandMat);
              band.scale.set(0.52, 0.14, 0.52);
              band.position.set(itemX + ox, shelfY + 0.54, bCenterZ + 0.35);
              parent.add(band);
            });
          } else {
            const boxW = 0.92 + roll * 0.32;
            const boxH = 0.84 + seededRand(seed + c * 11 + tIdx) * 0.42;
            const useCard = roll < 0.32;
            addScaledBox(parent, boxW, 0.08, 1.15, palletMat, itemX, shelfY + 0.12, bCenterZ + 0.32);
            addScaledBox(
              parent,
              boxW - 0.06,
              boxH,
              1.05,
              useCard ? cardboardMat : crateBoxMat,
              itemX,
              shelfY + 0.16 + boxH / 2,
              bCenterZ + 0.32,
              !isMidground
            );
          }
        }
      }

      if (!isMidground && tiers >= 3) {
        const catY = tierH * 2 + 0.24;
        addScaledBox(parent, bw + 0.1, 0.1, 0.72, steelBeamMat, bCenterX, catY, frontZ + 0.34);
        addScaledBox(parent, bw + 0.1, 0.06, 0.06, safetyYellowMat, bCenterX, catY + 0.72, frontZ + 0.68);
        for (let rx = -bw / 2 + 0.3; rx <= bw / 2 - 0.2; rx += 1.05) {
          addScaledBox(parent, 0.05, 0.72, 0.05, safetyYellowMat, bCenterX + rx, catY + 0.36, frontZ + 0.68);
        }
        if (r2 > 0.4) {
          const lx = bCenterX + bw / 2 - 0.42;
          addScaledBox(parent, 0.05, catY, 0.05, safetyYellowMat, lx - 0.22, catY / 2, frontZ + 0.66);
          addScaledBox(parent, 0.05, catY, 0.05, safetyYellowMat, lx + 0.22, catY / 2, frontZ + 0.66);
          for (let ry = 0.45; ry < catY; ry += 0.42) {
            addScaledBox(parent, 0.44, 0.04, 0.04, safetyYellowMat, lx, ry, frontZ + 0.66);
          }
        }
      }
    }

    if (!isMidground) {
      const sMat = whSignMats[Math.abs(signIdx) % whSignMats.length];
      addScaledBox(parent, Math.min(bw - 1.0, 2.8), 0.62, 0.12, ironMat, bCenterX, tierH + 0.5, frontZ + 0.16);
      addScaledBox(parent, Math.min(bw - 1.1, 2.66), 0.52, 0.06, sMat, bCenterX, tierH + 0.5, frontZ + 0.24);

      if (r1 > 0.55) {
        const hoistPivot = new THREE.Group();
        hoistPivot.position.set(bCenterX, totalH + 1.4, frontZ + 0.55);
        addScaledBox(hoistPivot, 0.06, 2.1, 0.06, ironMat, 0, -1.05, 0);
        addScaledBox(hoistPivot, 0.26, 0.26, 0.16, safetyYellowMat, 0, -2.1, 0);
        addScaledBox(hoistPivot, 0.12, 0.18, 0.08, ironMat, 0, -2.3, 0);
        parent.add(hoistPivot);
        animatedRefs.swayers.push({
          obj: hoistPivot,
          baseRotZ: 0,
          amp: 0.05,
          speed: 1.4 + r2 * 0.5,
          phase: r1 * Math.PI * 2
        });
      }
    }
  }

  // -----------------------------------------------------------------------
  // Detailed Multi-Story Building Builder (front row & mid-ground row)
  // -----------------------------------------------------------------------
  function buildDetailedBuilding(parent, cfg, seed, animatedRefs) {
    const {
      x: bCenterX,
      width: bw,
      depth: bd,
      frontZ,
      floors,
      groundH,
      floorH,
      brickHex,
      brickVariant,
      trimHex,
      awningHex,
      signIdx,
      isMidground = false,
      isGhetto = false
    } = cfg;

    const bh = groundH + (floors - 1) * floorH + 0.75;
    const bCenterZ = frontZ - bd / 2;
    const r1 = seededRand(seed + 1);
    const r2 = seededRand(seed + 2);
    const r3 = seededRand(seed + 3);
    const r4 = seededRand(seed + 4);
    const r5 = seededRand(seed + 5);

    const bList = isGhetto ? ghettoBrickTexList : brickTexList;
    const bTex = bList[Math.abs(brickVariant) % bList.length];
    const brickMat = bTex
      ? getLambertMat(brickHex, { key: `${isGhetto ? 'gbrick' : 'brick'}_${brickVariant}`, map: bTex })
      : getLambertMat(brickHex);
    const trimMat = getLambertMat(trimHex);

    // Main building mass
    addScaledBox(parent, bw, bh, bd, brickMat, bCenterX, bh / 2, bCenterZ, !isMidground, true);

    // Corner stone pilasters (cleanly offset +0.06 in front of facade)
    addScaledBox(parent, 0.28, bh - 0.1, 0.14, isGhetto ? cinderBlockMat : trimMat, bCenterX - bw / 2 + 0.12, bh / 2, frontZ + 0.05);
    addScaledBox(parent, 0.28, bh - 0.1, 0.14, isGhetto ? cinderBlockMat : trimMat, bCenterX + bw / 2 - 0.12, bh / 2, frontZ + 0.05);

    // Ground-floor stone cornice & storefront base
    addScaledBox(parent, bw + 0.18, 0.26, 0.36, trimMat, bCenterX, groundH + 0.14, frontZ + 0.12);

    if (!isMidground) {
      // Recessed storefront bay (explicitly separated planes: bay at +0.05, frame at +0.11)
      let storeMat;
      if (isGhetto) {
        storeMat = ghettoStorefrontMats[Math.floor(r2 * ghettoStorefrontMats.length) % ghettoStorefrontMats.length];
      } else {
        const useShutter = r5 > 0.72;
        storeMat = useShutter
          ? storefrontMats[3]
          : storefrontMats[Math.floor(r2 * 3) % 3];
      }
      addScaledBox(parent, bw - 0.62, groundH - 0.32, 0.1, storeMat, bCenterX, (groundH - 0.1) / 2 + 0.15, frontZ + 0.05);

      // Sloped striped fabric awning (slightly crooked/torn in ghetto district)
      if (r4 > (isGhetto ? 0.28 : 0.16)) {
        const awningMat = awningTex && !isGhetto
          ? getLambertMat(awningHex, { key: 'awning', map: awningTex })
          : getLambertMat(awningHex);
        const awW = bw - (isGhetto ? 0.78 : 0.52);
        const aw = addScaledBox(parent, awW, 0.14, 1.05, awningMat, bCenterX, groundH - 0.18, frontZ + 0.58, true);
        aw.rotation.x = isGhetto ? 0.42 : 0.32;
        if (isGhetto) aw.rotation.z = (r1 - 0.5) * 0.14;
        addScaledBox(parent, awW, 0.22, 0.06, isGhetto ? rustMat : awningMat, bCenterX, groundH - 0.38, frontZ + 1.06);
        [-awW / 2 + 0.15, awW / 2 - 0.15].forEach((rx) => {
          const rod = addScaledBox(parent, 0.04, 0.04, 0.92, ironMat, bCenterX + rx, groundH - 0.38, frontZ + 0.52);
          rod.rotation.x = 0.18;
        });
      }

      // Ground-level graffiti patch accents on ghetto facades
      if (isGhetto) {
        const grafMats = [graffitiRedMat, graffitiGoldMat, graffitiTealMat];
        const gMat = grafMats[Math.floor(r3 * grafMats.length) % grafMats.length];
        addScaledBox(parent, 0.95, 0.48, 0.04, gMat, bCenterX - bw * 0.28, 1.05, frontZ + 0.13);
        if (r5 > 0.45) {
          addScaledBox(parent, 0.72, 0.36, 0.04, grafMats[(Math.floor(r3 * 3) + 1) % 3], bCenterX + bw * 0.3, 0.88, frontZ + 0.13);
        }
      }

      // Readable pixel-art storefront sign
      const sMats = isGhetto ? ghettoSignMats : signMats;
      const signMat = sMats[Math.abs(signIdx) % sMats.length];
      addScaledBox(parent, Math.min(bw - 0.85, 3.35), 0.64, 0.14, isGhetto ? rustMat : ironMat, bCenterX, groundH + 0.64, frontZ + 0.12);
      addScaledBox(parent, Math.min(bw - 0.95, 3.22), 0.56, 0.06, signMat, bCenterX, groundH + 0.64, frontZ + 0.2);

      // Occasional swaying hanging blade sign
      if (r1 > 0.52) {
        const bladePivot = new THREE.Group();
        bladePivot.position.set(bCenterX + bw / 2 - 0.24, groundH + 1.15, frontZ + 0.45);
        addScaledBox(bladePivot, 0.06, 0.06, 0.68, ironMat, 0, 0, 0.18);
        addScaledBox(bladePivot, 0.09, 0.82, 0.56, getLambertMat(awningHex), 0, -0.44, 0.26);
        parent.add(bladePivot);
        animatedRefs.swayers.push({
          obj: bladePivot,
          baseRotZ: 0,
          amp: 0.055,
          speed: 1.85 + r3 * 0.65,
          phase: r4 * Math.PI * 2
        });
      }
    } else {
      // Mid-ground simplified shop base
      addScaledBox(parent, bw - 0.5, groundH - 0.2, 0.12, isGhetto ? ghettoStorefrontMats[0] : storefrontMats[0], bCenterX, groundH / 2, frontZ + 0.06);
    }

    // Upper-floor apartment windows (strictly layered offsets -> zero z-fighting!)
    const wList = isGhetto ? ghettoWindowMats : windowMats;
    const colSpacing = isMidground ? 1.55 : 1.32;
    const cols = Math.max(2, Math.floor((bw - 1.0) / colSpacing));
    for (let f = 1; f < floors; f++) {
      const wy = groundH + 0.92 + (f - 1) * floorH + 0.42;
      for (let c = 0; c < cols; c++) {
        const wx = bCenterX - ((cols - 1) * colSpacing) / 2 + c * colSpacing;
        const wr = seededRand(seed * 3 + f * 17 + c * 7);
        const wMat = wList[Math.floor(wr * wList.length) % wList.length];

        // Glass window panel at frontZ + 0.04
        addScaledBox(parent, 0.68, 1.02, 0.08, wMat, wx, wy, frontZ + 0.04);
        // Stone lintel & sill cleanly protruding past glass
        addScaledBox(parent, 0.88, 0.15, 0.18, trimMat, wx, wy + 0.57, frontZ + 0.1);
        addScaledBox(parent, 0.86, 0.11, 0.22, trimMat, wx, wy - 0.56, frontZ + 0.12);

        // Detailed window AC unit on front-row buildings (~30% of windows)
        if (!isMidground && wr > 0.7) {
          addScaledBox(parent, 0.5, 0.34, 0.32, isGhetto ? rustMat : acBodyMat, wx, wy - 0.34, frontZ + 0.24, true);
          addScaledBox(parent, 0.42, 0.24, 0.05, acVentMat, wx, wy - 0.34, frontZ + 0.41);
          addScaledBox(parent, 0.05, 0.14, 0.26, ironMat, wx - 0.18, wy - 0.52, frontZ + 0.18);
          addScaledBox(parent, 0.05, 0.14, 0.26, ironMat, wx + 0.18, wy - 0.52, frontZ + 0.18);
        }
      }
    }

    // Wrought-iron fire escape on front-row 3+ story buildings
    if (!isMidground && r2 > (isGhetto ? 0.2 : 0.36) && floors >= 3) {
      const feX = bCenterX + (r3 > 0.5 ? -0.32 : 0.32) * (bw * 0.28);
      addFireEscape(parent, feX, frontZ + 0.08, floors - 1, groundH + 0.45, floorH);
    }

    // Rooftop cornice parapet
    addScaledBox(parent, bw + 0.3, 0.34, bd + 0.28, isGhetto ? cinderBlockMat : trimMat, bCenterX, bh + 0.05, bCenterZ);
    addScaledBox(parent, bw + 0.38, 0.14, bd + 0.36, isGhetto ? rustMat : ironMat, bCenterX, bh + 0.28, bCenterZ);

    // Rooftop HVAC, brick chimney, water tower & antenna
    if (r5 > 0.35) {
      const hvacX = bCenterX + (r1 - 0.5) * (bw * 0.42);
      addScaledBox(parent, 1.35, 0.85, 1.1, isGhetto ? rustMat : rooftopBoxMat, hvacX, bh + 0.65, bCenterZ + 0.3, !isMidground);
      if (!isMidground) {
        addSteamEmitter(parent, hvacX, bh + 1.16, bCenterZ + 0.3, 1.1, animatedRefs, isGhetto);
      }
    }
    if (!isMidground && r3 > 0.5) {
      addScaledBox(parent, 0.72, 1.4, 0.72, chimneyMat, bCenterX - bw * 0.28, bh + 0.85, bCenterZ - 0.8, true);
      addScaledBox(parent, 0.84, 0.14, 0.84, trimMat, bCenterX - bw * 0.28, bh + 1.58, bCenterZ - 0.8);
    }
    if (r4 > (isGhetto ? 0.58 : 0.72) && bw > 4.6) {
      const wtX = bCenterX - (r2 - 0.5) * 1.2;
      const wtZ = bCenterZ - 0.4;
      [-0.45, 0.45].forEach((lx) => {
        [-0.45, 0.45].forEach((lz) => {
          addScaledBox(parent, 0.12, 1.3, 0.12, isGhetto ? rustMat : ironMat, wtX + lx, bh + 0.78, wtZ + lz);
        });
      });
      const tank = new THREE.Mesh(cyl1, isGhetto ? rustMat : waterTowerMat);
      tank.scale.set(1.48, 1.65, 1.48);
      tank.position.set(wtX, bh + 2.08, wtZ);
      parent.add(tank);
      const roof = new THREE.Mesh(cone1, ironMat);
      roof.scale.set(1.72, 0.72, 1.72);
      roof.position.set(wtX, bh + 3.24, wtZ);
      parent.add(roof);
    }
    if (r1 > 0.62) {
      const ant = addScaledBox(parent, 0.05, 2.2, 0.05, ironMat, bCenterX + bw * 0.25, bh + 1.25, bCenterZ);
      if (isGhetto) ant.rotation.z = 0.14;
      addScaledBox(parent, 0.75, 0.04, 0.04, ironMat, bCenterX + bw * 0.25, bh + 1.85, bCenterZ);
    }
  }

  // -----------------------------------------------------------------------
  // Stage Chunk Builder (All 5 Grounded Layers + Non-Overlapping Props)
  // -----------------------------------------------------------------------
  function createStageChunk(chunkIdx) {
    const group = new THREE.Group();
    group.position.x = chunkIdx * CHUNK_WIDTH;
    const t = currentTheme;

    const brickPalette = t.brickPalette || [0xb4624c, 0xc97b58, 0xa14e3d, 0xc2926e];
    const trimPalette = t.trimPalette || [0xe6ddd0, 0xd4cab8, 0xc8bfb0];
    const awningPalette = t.awningPalette || [0x2b7a78, 0xb23a3a, 0xd49a3a, 0x355c7d];
    const carPalette = t.carPalette || [0xdcc991, 0xa9b3bd, 0xf2c14e, 0x547aa5, 0xb84a45, 0xebeef0];

    const animatedRefs = {
      swayers: [],
      spectators: [],
      homeless: [],
      flames: [],
      walkers: [],
      steamPuffs: [],
      wires: [],
      waterfalls: [],
      fans: [],
      blinkers: []
    };

    const seedBase = (chunkIdx * 97 + themeSeedOffset * 31 + sessionSalt) % 999991;
    const isGhetto = currentDistrict === 'ghetto';
    const isWarehouse = currentDistrict === 'warehouse';
    const isSewer = currentDistrict === 'sewer';
    const isRail = currentDistrict === 'rail';

    // Interval reservoirs for zero-overlap prop placement
    const curbCars = createLaneReservoir();
    const sidewalkEdge = createLaneReservoir();
    const sidewalkSpec = createLaneReservoir();
    const storefrontEdge = createLaneReservoir();

    function createSewerRailSkiff(colorHex = 0x587562, dir = 1) {
      const sk = new THREE.Group();
      const wheels = [];
      const hullMat = getLambertMat(colorHex);
      addScaledBox(sk, 2.6, 0.34, 1.2, sewerRustMat, 0, 0.42, 0, true, true);
      addScaledBox(sk, 0.62, 0.62, 1.12, hullMat, 0.85, 0.82, 0, true);
      addScaledBox(sk, 0.1, 0.2, 0.4, sewerLampGlowMat, 1.2, 0.88, 0);
      const tank = new THREE.Mesh(cyl1, sewerDrumMat);
      tank.rotation.z = Math.PI / 2;
      tank.scale.set(0.84, 1.32, 0.84);
      tank.position.set(-0.54, 0.96, 0);
      sk.add(tank);
      addScaledBox(sk, 0.92, 0.1, 0.88, sewerOozeMat, -0.54, 0.96, 0);
      addScaledBox(sk, 0.14, 0.2, 1.26, safetyYellowMat, 1.34, 0.38, 0);
      addScaledBox(sk, 0.14, 0.2, 1.26, safetyYellowMat, -1.34, 0.38, 0);
      [[-0.86, 0.62], [-0.86, -0.62], [0.84, 0.62], [0.84, -0.62]].forEach(([wx, wz]) => {
        const wg = new THREE.Group();
        wg.position.set(wx, 0.26, wz);
        const w = new THREE.Mesh(cyl1, ironMat);
        w.rotation.x = Math.PI / 2;
        w.scale.set(0.52, 0.16, 0.52);
        wg.add(w);
        sk.add(wg);
        wheels.push(wg);
      });
      sk.rotation.y = dir === 1 ? 0 : Math.PI;
      return { group: sk, wheels };
    }

    function createSludgeBarrelProp(seed, x, y, z) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const count = 1 + (Math.floor(seededRand(seed) * 2));
      for (let i = 0; i < count; i++) {
        const ox = i === 0 ? 0 : 0.62;
        const oz = i === 0 ? 0 : (seededRand(seed + 4) - 0.5) * 0.25;
        const drum = new THREE.Mesh(cyl1, sewerDrumMat);
        drum.scale.set(0.56, 0.92, 0.56);
        drum.position.set(ox, 0.46, oz);
        drum.castShadow = true;
        g.add(drum);
        const band = new THREE.Mesh(cyl1, safetyYellowMat);
        band.scale.set(0.58, 0.12, 0.58);
        band.position.set(ox, 0.46, oz);
        g.add(band);
        const ooze = new THREE.Mesh(cyl1, sewerOozeMat);
        ooze.scale.set(0.48, 0.05, 0.48);
        ooze.position.set(ox, 0.93, oz);
        g.add(ooze);
      }
      addScaledBox(g, 0.72, 0.22, 0.42, sewerSandbagMat, -0.58, 0.11, 0.12, true);
      return g;
    }

    function createPipeManifold(x, y, z) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const vert = new THREE.Mesh(cyl1, sewerRustMat);
      vert.scale.set(0.32, 3.6, 0.32);
      vert.position.y = 1.8;
      vert.castShadow = true;
      g.add(vert);
      const horiz = new THREE.Mesh(cyl1, sewerRustMat);
      horiz.rotation.z = Math.PI / 2;
      horiz.scale.set(0.28, 1.8, 0.28);
      horiz.position.set(0.7, 1.25, 0);
      g.add(horiz);
      const fl = new THREE.Mesh(cyl1, sewerBrassMat);
      fl.scale.set(0.46, 0.1, 0.46);
      fl.position.y = 1.25;
      g.add(fl);
      const wheel = new THREE.Mesh(cyl1, sewerValveRedMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.scale.set(0.42, 0.06, 0.42);
      wheel.position.set(0.55, 1.25, 0.22);
      g.add(wheel);
      return g;
    }

    function buildSewerBay(parent, cfg, seed, refs) {
      const {
        x: bCenterX,
        width: bw,
        depth: bd,
        frontZ,
        tiers,
        tierH,
        signIdx,
        isMidground = false
      } = cfg;
      const bCenterZ = frontZ - bd / 2;
      const totalH = tiers * tierH + 1.0;
      const r1 = seededRand(seed + 1);
      const r2 = seededRand(seed + 2);
      const brickTex = sewerBrickTexList[Math.abs(Math.floor(seed)) % sewerBrickTexList.length];
      const wallHex = (Math.floor(seed) % 2 === 0) ? 0x7b6a5d : 0x627067;
      const wallMat = brickTex
        ? getLambertMat(0xc4cfc6, { key: `swb_${Math.abs(Math.floor(seed)) % 3}`, map: brickTex })
        : getLambertMat(wallHex);

      // Massive vaulted stone/brick tunnel block + protruding arch piers
      addScaledBox(parent, bw, totalH, bd, wallMat, bCenterX, totalH / 2, bCenterZ, !isMidground, true);
      [-bw / 2 + 0.28, bw / 2 - 0.28].forEach((px) => {
        addScaledBox(parent, 0.56, totalH + 0.3, 0.48, sewerRustMat, bCenterX + px, totalH / 2, frontZ + 0.16, !isMidground);
      });
      // Top cornice cap
      addScaledBox(parent, bw + 0.24, 0.36, bd + 0.24, ironMat, bCenterX, totalH + 0.18, bCenterZ);

      // Recessed barred sluice grate arch
      const grateW = Math.min(bw - 1.4, 3.0);
      const grateH = Math.min(totalH - 1.6, 2.8);
      addScaledBox(parent, grateW + 0.28, grateH + 0.28, 0.18, ironMat, bCenterX, grateH / 2 + 0.45, frontZ + 0.08);
      addScaledBox(parent, grateW, grateH, 0.12, sewerGrateMat, bCenterX, grateH / 2 + 0.45, frontZ + 0.16);

      // Huge horizontal drain pipe + animated glowing sludge waterfall
      if (r1 > 0.32) {
        const pipeY = grateH + 1.05;
        const pipe = new THREE.Mesh(cyl1, sewerRustMat);
        pipe.rotation.x = Math.PI / 2;
        pipe.scale.set(0.9, 0.85, 0.9);
        pipe.position.set(bCenterX, pipeY, frontZ + 0.35);
        parent.add(pipe);
        const fallH = pipeY;
        const fall = addScaledBox(parent, 0.58, fallH, 0.16, sewerSludgeMat, bCenterX, fallH / 2, frontZ + 0.62);
        const splash = new THREE.Mesh(cyl1, sewerOozeMat);
        splash.scale.set(1.15, 0.08, 0.72);
        splash.position.set(bCenterX, 0.08, frontZ + 0.65);
        parent.add(splash);
        refs.waterfalls.push({
          mesh: fall,
          splash,
          baseSx: 0.58,
          phase: seededRand(seed + 11) * Math.PI * 2,
          speed: 4.5 + r2 * 3.0
        });
      }

      // Overhead horizontal steel sewer conduits spanning bay
      addScaledBox(parent, bw + 0.3, 0.24, 0.24, sewerRustMat, bCenterX, totalH - 0.85, frontZ + 0.38);
      addScaledBox(parent, bw + 0.3, 0.18, 0.18, sewerBrassMat, bCenterX, totalH - 1.35, frontZ + 0.34);

      if (!isMidground) {
        // Weathered industrial sewer plaque sign
        const sMat = sewerSignMats[Math.abs(signIdx) % sewerSignMats.length];
        addScaledBox(parent, Math.min(bw - 1.0, 2.7), 0.58, 0.12, ironMat, bCenterX, tierH + 1.75, frontZ + 0.18);
        addScaledBox(parent, Math.min(bw - 1.12, 2.56), 0.48, 0.06, sMat, bCenterX, tierH + 1.75, frontZ + 0.26);

        // Iron maintenance ladder along right pier
        if (r2 > 0.38) {
          const lx = bCenterX + bw / 2 - 0.62;
          addScaledBox(parent, 0.05, totalH - 0.6, 0.05, ironMat, lx - 0.2, (totalH - 0.6) / 2, frontZ + 0.48);
          addScaledBox(parent, 0.05, totalH - 0.6, 0.05, ironMat, lx + 0.2, (totalH - 0.6) / 2, frontZ + 0.48);
          for (let ry = 0.45; ry < totalH - 0.8; ry += 0.44) {
            addScaledBox(parent, 0.4, 0.04, 0.04, sewerRustMat, lx, ry, frontZ + 0.48);
          }
        }

        // Swaying caged green-tinted tunnel lamp
        const lampPivot = new THREE.Group();
        lampPivot.position.set(bCenterX - 0.9, totalH - 1.4, frontZ + 0.68);
        addScaledBox(lampPivot, 0.04, 0.9, 0.04, ironMat, 0, -0.45, 0);
        addScaledBox(lampPivot, 0.34, 0.14, 0.34, ironMat, 0, -0.92, 0);
        addScaledBox(lampPivot, 0.26, 0.22, 0.26, sewerLampGlowMat, 0, -1.08, 0);
        parent.add(lampPivot);
        refs.swayers.push({
          obj: lampPivot,
          baseRotZ: 0,
          amp: 0.07 + r1 * 0.05,
          speed: 1.4 + r2 * 0.9,
          phase: seededRand(seed + 19) * Math.PI * 2
        });
      }
    }

    if (isRail) {
      const addRailTrackBed = (centerZ, spanW = CHUNK_WIDTH, yBase = 0.0) => {
        const railPairs = [centerZ - 0.55, centerZ + 0.55];
        for (let tx = -spanW / 2 + 0.6; tx < spanW / 2; tx += 1.2) {
          addScaledBox(group, 0.24, 0.032, 1.56, woodSleeperMat, tx, yBase + 0.012, centerZ, false, true);
        }
        railPairs.forEach((rz) => {
          addScaledBox(group, spanW + 0.04, 0.042, 0.085, steelRailMat, 0, yBase + 0.032, rz);
        });
      };

      const createPineTree = (px, pz, scale = 1.0) => {
        const tree = new THREE.Group();
        tree.position.set(px, 0, pz);
        tree.scale.setScalar(scale);
        const trunk = new THREE.Mesh(cyl1, trunkMat);
        trunk.scale.set(0.32, 1.9, 0.32);
        trunk.position.y = 0.95;
        trunk.castShadow = true;
        tree.add(trunk);
        [
          { y: 2.1, r: 1.5, h: 2.0, mat: pineFoliageDarkMat },
          { y: 3.15, r: 1.18, h: 1.85, mat: pineFoliageMat },
          { y: 4.15, r: 0.85, h: 1.65, mat: pineFoliageDarkMat }
        ].forEach((tier) => {
          const c = new THREE.Mesh(cone1, tier.mat);
          c.scale.set(tier.r, tier.h, tier.r);
          c.position.y = tier.y;
          c.castShadow = true;
          tree.add(c);
        });
        return tree;
      };

      const createCrossingGate = (gx, gz, refs) => {
        const g = new THREE.Group();
        g.position.set(gx, 0.22, gz);
        addScaledBox(g, 0.16, 4.2, 0.16, steelBeamMat, 0, 2.1, 0, true);
        // X-crossbuck boards
        const b1 = addScaledBox(g, 1.15, 0.18, 0.06, railCrossWhiteMat, 0, 3.65, 0.12);
        b1.rotation.z = 0.62;
        const b2 = addScaledBox(g, 1.15, 0.18, 0.06, railCrossWhiteMat, 0, 3.65, 0.14);
        b2.rotation.z = -0.62;
        // Twin alternating blinking red warning lights
        [-0.36, 0.36].forEach((lx, li) => {
          addScaledBox(g, 0.32, 0.32, 0.14, ironMat, lx, 2.85, 0.12);
          const lampMat = railRedGlowMat.clone();
          const bulb = addScaledBox(g, 0.22, 0.22, 0.06, lampMat, lx, 2.85, 0.2);
          refs.blinkers.push({ mat: lampMat, phase: li * Math.PI, speed: 6.2, mesh: bulb });
        });
        // Striped horizontal gate arm
        addScaledBox(g, 2.6, 0.12, 0.08, railRedGlowMat, 1.35, 1.45, 0.08);
        addScaledBox(g, 0.55, 0.13, 0.09, railCrossWhiteMat, 0.7, 1.45, 0.08);
        addScaledBox(g, 0.55, 0.13, 0.09, railCrossWhiteMat, 1.7, 1.45, 0.08);
        return g;
      };

      const createParkedBoxcar = (bx, bz, variant = 0) => {
        const g = new THREE.Group();
        g.position.set(bx, 0, bz);
        const tex = boxcarTexList[Math.abs(variant) % boxcarTexList.length];
        const carMat = tex
          ? getLambertMat(0xffffff, { key: `rbox_${Math.abs(variant) % 3}`, map: tex })
          : getLambertMat(variant % 2 === 0 ? 0x8f302b : 0x2b5575);
        addScaledBox(g, 5.2, 0.24, 1.52, ironMat, 0, 0.52, 0, true);
        addScaledBox(g, 5.05, 1.98, 1.46, carMat, 0, 1.62, 0, true, true);
        addScaledBox(g, 5.16, 0.14, 1.56, signalRoofMat, 0, 2.66, 0);
        [-1.8, 1.8].forEach((wx) => {
          [-0.68, 0.68].forEach((wz) => {
            const w = new THREE.Mesh(cyl1, ironMat);
            w.rotation.x = Math.PI / 2;
            w.scale.set(0.52, 0.14, 0.52);
            w.position.set(wx, 0.26, wz);
            g.add(w);
          });
        });
        return g;
      };

      const createExhaustFan = (fx, fy, fz, refs) => {
        const housing = new THREE.Group();
        housing.position.set(fx, fy, fz);
        addScaledBox(housing, 2.35, 2.35, 0.28, ironMat, 0, 0, 0);
        addScaledBox(housing, 1.95, 1.95, 0.18, getLambertMat(0x14181e), 0, 0, 0.08);
        const rotor = new THREE.Group();
        rotor.position.z = 0.2;
        for (let b = 0; b < 4; b++) {
          const blade = addScaledBox(rotor, 0.34, 1.72, 0.05, steelRailMat, 0, 0, 0);
          blade.rotation.z = (b * Math.PI) / 4;
        }
        const hub = new THREE.Mesh(cyl1, safetyYellowMat);
        hub.rotation.x = Math.PI / 2;
        hub.scale.set(0.42, 0.14, 0.42);
        rotor.add(hub);
        housing.add(rotor);
        refs.fans.push({ rotor, speed: 3.4 + seededRand(seedBase + fx) * 1.4 });
        return housing;
      };

      const buildTunnelBay = (parent, cfg, seed, refs) => {
        const { x: bCenterX, width: bw, depth: bd, frontZ, signIdx, isMidground = false } = cfg;
        const totalH = 9.4;
        const bCenterZ = frontZ - bd / 2;
        const tex = tunnelWallTexList[Math.abs(Math.floor(seed)) % tunnelWallTexList.length];
        const wallMat = tex
          ? getLambertMat(0xd4d0c8, { key: `tw_${Math.abs(Math.floor(seed)) % 3}`, map: tex })
          : getLambertMat(0x4f5259);

        addScaledBox(parent, bw, totalH, bd, wallMat, bCenterX, totalH / 2, bCenterZ, !isMidground, true);
        [-bw / 2 + 0.28, bw / 2 - 0.28].forEach((px) => {
          addScaledBox(parent, 0.56, totalH + 0.2, 0.5, ironMat, bCenterX + px, totalH / 2, frontZ + 0.18, !isMidground);
        });
        // Overhead cable conduit runs
        addScaledBox(parent, bw + 0.24, 0.24, 0.22, sewerRustMat, bCenterX, 5.2, frontZ + 0.32);
        addScaledBox(parent, bw + 0.24, 0.18, 0.18, steelRailMat, bCenterX, 4.75, frontZ + 0.28);

        if (!isMidground) {
          const sMat = railSignMats[Math.abs(signIdx) % railSignMats.length];
          addScaledBox(parent, Math.min(bw - 1.0, 2.75), 0.58, 0.12, ironMat, bCenterX, 3.35, frontZ + 0.18);
          addScaledBox(parent, Math.min(bw - 1.12, 2.62), 0.48, 0.06, sMat, bCenterX, 3.35, frontZ + 0.26);

          // Swaying caged warm amber sodium tunnel lamp
          const lampPivot = new THREE.Group();
          lampPivot.position.set(bCenterX - 0.85, 6.2, frontZ + 0.72);
          addScaledBox(lampPivot, 0.05, 0.82, 0.05, ironMat, 0, -0.41, 0);
          addScaledBox(lampPivot, 0.38, 0.14, 0.38, ironMat, 0, -0.84, 0);
          addScaledBox(lampPivot, 0.28, 0.24, 0.28, railAmberLampMat, 0, -1.0, 0);
          parent.add(lampPivot);
          refs.swayers.push({
            obj: lampPivot,
            baseRotZ: 0,
            amp: 0.055,
            speed: 1.5 + seededRand(seed + 5) * 0.7,
            phase: seededRand(seed + 9) * Math.PI * 2
          });

          // Exhaust fan on alternating deep tunnel bays
          if (Math.abs(Math.floor(seed)) % 2 === 0) {
            parent.add(createExhaustFan(bCenterX + 0.9, 6.55, frontZ + 0.24, refs));
          }
        }
      };

      const addTunnelArchRib = (xPos) => {
        // Vertical back pier + curved overhead steel arch beam (strictly high y >= 6.0 so camera is unobstructed)
        addScaledBox(group, 0.42, 8.8, 0.42, ironMat, xPos, 4.4, -4.7, true);
        addScaledBox(group, 0.48, 0.92, 0.48, safetyYellowMat, xPos, 0.7, -4.7);
        const topBeam = addScaledBox(group, 0.42, 0.44, 7.6, ironMat, xPos, 8.65, -0.65);
        topBeam.castShadow = false;
        const haunchB = addScaledBox(group, 0.38, 0.4, 2.2, ironMat, xPos, 7.75, -3.55);
        haunchB.rotation.x = 0.65;
        const haunchF = addScaledBox(group, 0.38, 0.4, 1.9, ironMat, xPos, 7.85, 2.35);
        haunchF.rotation.x = -0.6;
        // Glowing amber sodium overhead lamp mounted beneath the arch rib
        addScaledBox(group, 0.54, 0.16, 0.44, ironMat, xPos, 8.32, -1.65);
        addScaledBox(group, 0.42, 0.12, 0.34, railAmberLampMat, xPos, 8.18, -1.65);
      };

      // ===================================================================
      // RAIL LAYER 1 (ALL CHUNKS): Crushed Ballast & Twin Combat Rail Tracks
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.24, 9.4, railBallastMat, 0, -0.12, 0.15, false, true);
      addRailTrackBed(-1.2, CHUNK_WIDTH, 0.0);
      addRailTrackBed(1.2, CHUNK_WIDTH, 0.0);
      // Trackside inspection grates & rising steam mist
      const rGrateX = -CHUNK_WIDTH / 2 + 4.5 + seededRand(seedBase + 40) * (CHUNK_WIDTH - 9);
      addScaledBox(group, 1.2, 0.02, 0.62, manholeMat, rGrateX, 0.01, -2.55);
      addSteamEmitter(group, rGrateX, 0.05, -2.55, 0.85, animatedRefs, false);

      // Foreground low trackside props strictly outside LANE_MAX_Z (+3.55)
      [-8.4, 0.8, 8.2].forEach((gx, gi) => {
        if (seededRand(seedBase + 70 + gi * 7) > 0.35) {
          addScaledBox(group, 1.15, 0.22, 0.55, woodSleeperMat, gx, 0.11, 4.18, true);
          addScaledBox(group, 0.42, 0.36, 0.38, steelBeamMat, gx + 0.8, 0.18, 4.16, true);
        }
      });

      if (chunkIdx <= 0) {
        // =================================================================
        // OUTDOOR RAIL APPROACH (chunkIdx <= 0)
        // =================================================================
        // Layer 0: low foreground gravel shoulder
        addScaledBox(group, CHUNK_WIDTH, 0.16, 0.4, curbMat, 0, 0.06, 4.65, false, true);
        addScaledBox(group, CHUNK_WIDTH, 0.12, 1.5, railBallastMat, 0, 0.02, 5.55, false, true);
        addScaledBox(group, 0.28, 1.05, 0.2, railCrossWhiteMat, -5.5, 0.52, 5.05);
        addScaledBox(group, 0.3, 0.24, 0.22, safetyYellowMat, -5.5, 0.92, 5.05);

        // Layer 2: concrete railman walkway
        addScaledBox(group, CHUNK_WIDTH, 0.34, 2.9, railPlatformMat, 0, 0.06, -5.8, false, true);
        addScaledBox(group, CHUNK_WIDTH, 0.36, 0.34, hazardStripeMat, 0, 0.09, -4.35, true, true);

        // 2-Story Timber/Brick Signal Cabin Switch Tower
        const cabinX = -3.8;
        addScaledBox(group, 4.8, 3.0, 4.0, signalCabinMat, cabinX, 1.5, -9.2, true, true);
        addScaledBox(group, 5.05, 2.4, 4.2, getLambertMat(0x8c7054), cabinX, 4.2, -9.2, true);
        addScaledBox(group, 5.6, 0.6, 4.7, signalRoofMat, cabinX, 5.65, -9.2, true);
        addScaledBox(group, 4.2, 0.95, 0.08, windowMats[0], cabinX, 4.25, -7.08);
        addScaledBox(group, 0.72, 1.35, 0.72, chimneyMat, cabinX + 1.8, 6.2, -9.0);
        addSteamEmitter(group, cabinX + 1.8, 7.05, -9.0, 1.05, animatedRefs, false);
        addScaledBox(group, 2.6, 0.52, 0.1, railSignMats[4 % railSignMats.length], cabinX, 2.65, -7.15);

        // Overhead steel catenary gantries & sagging power wires
        const gAnchors = [];
        [-8.2, 0.0, 8.2].forEach((px) => {
          addScaledBox(group, 0.28, 7.6, 0.28, steelBeamMat, px, 3.8, -4.7, true);
          addScaledBox(group, 0.2, 0.22, 3.8, steelBeamMat, px, 7.3, -2.9);
          gAnchors.push(new THREE.Vector3(px, 7.15, -3.0));
        });
        for (let wi = 0; wi < gAnchors.length - 1; wi++) {
          const a = gAnchors[wi];
          const b = gAnchors[wi + 1];
          const pts = [];
          for (let step = 0; step <= 8; step++) {
            const u = step / 8;
            pts.push(new THREE.Vector3(a.x + (b.x - a.x) * u, a.y - Math.sin(u * Math.PI) * 0.45, a.z));
          }
          const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat);
          group.add(wire);
          animatedRefs.wires.push({ line: wire, baseY: 0, amp: 0.03, speed: 1.6, phase: wi * 1.1 });
        }

        // Railroad crossing gates with blinking red lights
        group.add(createCrossingGate(-7.2, -4.75, animatedRefs));
        group.add(createCrossingGate(6.2, -4.75, animatedRefs));

        // Alpine pine trees flanking yard
        [-9.6, 2.6, 9.6].forEach((px, pi) => {
          group.add(createPineTree(px, -7.8 - (pi % 2) * 1.4, 1.05 + (pi % 2) * 0.15));
        });

        // Parked weathered freight boxcar off the combat lane
        group.add(createParkedBoxcar(4.2, -10.8, chunkIdx + 1));

        // Rail crew spectators
        [-5.2, 2.0, 7.8].forEach((sx, si) => {
          const style = RAIL_CREW_STYLES[(si + Math.abs(chunkIdx)) % RAIL_CREW_STYLES.length];
          const rig = createCivilianRig(style, si + 1, 0.95);
          rig.root.position.set(sx, 0.23, -5.28);
          group.add(rig.root);
          animatedRefs.spectators.push({
            rig, excited: true, isThug: si === 2,
            speed: 2.1 + si * 0.4, phase: si * 1.7
          });
        });

        // Walking railman pushing 3D rail tool cart along z = -5.85
        {
          const rig = createCivilianRig(RAIL_CREW_STYLES[0], Math.abs(chunkIdx) + 2, 0.94);
          rig.root.position.set(0, 0.23, -5.85);
          rig.root.rotation.y = Math.PI / 2;
          const tCart = createRailToolCart();
          tCart.rotation.y = -Math.PI / 2;
          tCart.position.set(0, 0, 0.58);
          rig.root.add(tCart);
          group.add(rig.root);
          animatedRefs.walkers.push({
            rig, dir: 1, pushingCart: true, speed: 0.95,
            minX: -CHUNK_WIDTH / 2 + 1.4, maxX: CHUNK_WIDTH / 2 - 1.4, phase: 0.5
          });
        }

        // Layer 3: parallel outdoor back freight track
        addScaledBox(group, CHUNK_WIDTH, 0.34, 2.2, railPlatformMat, 0, 0.05, -14.4, false, true);
        addScaledBox(group, CHUNK_WIDTH, 0.24, 7.4, railBallastMat, 0, -0.12, -19.0, false, true);
        addRailTrackBed(-17.3, CHUNK_WIDTH, 0.0);
        addRailTrackBed(-20.6, CHUNK_WIDTH, 0.0);
        addScaledBox(group, CHUNK_WIDTH, 0.34, 2.8, railPlatformMat, 0, 0.05, -23.85, false, true);
        [-8.0, 0.5, 8.5].forEach((px, pi) => group.add(createPineTree(px, -23.8, 1.1 + (pi % 2) * 0.2)));
        group.add(createParkedBoxcar(-4.0, -26.8, 0));

        // Layer 4: distant mountain ridges under daylight sky
        addScaledBox(group, CHUNK_WIDTH + 0.2, 0.3, 28.0, getLambertMat(0x5a6856), 0, -0.15, -45.0);
        addScaledBox(group, CHUNK_WIDTH + 0.2, 18.0, 3.0, mountainBackdropMat, 0, 8.5, -39.0);
      } else if (chunkIdx === 1) {
        // =================================================================
        // THE TUNNEL ENTRANCE PORTAL (chunkIdx === 1, world X +12..+36)
        // Left half (-12..-2): outdoor rail approach
        // Portal at localX = -2.0 (world X = 22.0)
        // Right half (-2..+12): vaulted tunnel interior
        // =================================================================
        addScaledBox(group, CHUNK_WIDTH, 0.16, 0.4, curbMat, 0, 0.06, 4.65, false, true);
        addScaledBox(group, CHUNK_WIDTH, 0.12, 1.5, railBallastMat, 0, 0.02, 5.55, false, true);
        addScaledBox(group, CHUNK_WIDTH, 0.34, 2.9, railPlatformMat, 0, 0.06, -5.8, false, true);
        addScaledBox(group, CHUNK_WIDTH, 0.36, 0.34, hazardStripeMat, 0, 0.09, -4.35, true, true);

        // Outdoor approach left of portal (localX -12..-2)
        addScaledBox(group, 0.28, 7.6, 0.28, steelBeamMat, -8.2, 3.8, -4.7, true);
        addScaledBox(group, 0.2, 0.22, 3.8, steelBeamMat, -8.2, 7.3, -2.9);
        addScaledBox(group, 2.8, 0.62, 0.14, railSignMats[1], -8.2, 6.2, -4.5);
        group.add(createCrossingGate(-6.0, -4.75, animatedRefs));
        group.add(createPineTree(-9.8, -7.8, 1.15));
        group.add(createPineTree(-4.8, -11.4, 1.25));

        // Monumental Sculpted Mountain Cliff Face & Arched Tunnel Portal (localX = -2.0)
        addScaledBox(group, 15.0, 22.0, 12.0, cliffRockMat, 5.2, 10.6, -13.2, false, true);
        addScaledBox(group, 15.5, 19.0, 18.0, cliffRockMat, 5.4, 9.4, -27.5, false, true);
        // Jagged cliff crest rocks & silhouetted pine trees atop mountain
        [-1.0, 3.2, 7.6].forEach((tx, ti) => {
          addScaledBox(group, 4.4, 3.8 + ti * 1.1, 5.2, cliffRockMat, tx, 21.0 + ti * 0.4, -12.6);
          const crestTree = createPineTree(tx, -10.8, 1.35);
          crestTree.position.y = 21.2;
          group.add(crestTree);
        });

        // Heavy cut-stone granite back portal pier (z = -4.2) & wing-wall
        addScaledBox(group, 2.4, 13.0, 4.6, railPortalStoneMat, -2.0, 6.5, -6.2, true, true);
        const wingWall = addScaledBox(group, 2.8, 6.0, 1.2, railPortalStoneMat, -4.4, 2.8, -6.8, true);
        wingWall.rotation.y = 0.42;

        // Low foreground rocky abutment (strictly y <= 1.35 so camera sightline is NEVER occluded!)
        addScaledBox(group, 2.8, 1.25, 2.2, cliffRockMat, -2.0, 0.62, 5.15, true);
        addScaledBox(group, 12.0, 1.15, 2.0, railPortalStoneMat, 5.5, 0.56, 5.15, true);

        // Dramatic Arched Stone Portal Header & Keystone Crown (y = 5.6..13.8, above camera-to-fighter ray!)
        addScaledBox(group, 2.5, 8.2, 10.6, railPortalStoneMat, -2.0, 9.7, -1.9, true);
        addScaledBox(group, 2.7, 0.85, 11.0, ironMat, -2.0, 13.6, -1.9);
        addScaledBox(group, 0.42, 1.45, 4.2, railPortalStoneMat, -3.28, 6.6, -1.8);
        // Iron-framed "IRONLINE 09" portal plaque & glowing twin entry signal lights
        addScaledBox(group, 0.22, 1.15, 3.6, ironMat, -3.45, 7.6, -1.8);
        addScaledBox(group, 0.1, 0.92, 3.3, railSignMats[0], -3.55, 7.6, -1.8);
        addScaledBox(group, 0.24, 0.42, 0.42, railGreenGlowMat, -3.38, 5.4, -3.6);
        addScaledBox(group, 0.24, 0.42, 0.42, railRedGlowMat, -3.38, 5.4, 2.2);

        // Tunnel interior right half (localX -2..+12)
        buildTunnelBay(group, {
          x: 5.5, width: 13.0, depth: 4.8, frontZ: -7.25, signIdx: 5, isMidground: false
        }, seedBase + 101, animatedRefs);
        addTunnelArchRib(2.2);
        addTunnelArchRib(8.8);

        // Layer 3 back track leading into cliff tunnel mouth
        addScaledBox(group, CHUNK_WIDTH, 0.24, 7.4, railBallastMat, 0, -0.12, -19.0, false, true);
        addRailTrackBed(-17.3, CHUNK_WIDTH, 0.0);
        addRailTrackBed(-20.6, CHUNK_WIDTH, 0.0);

        // Layer 4 blended cliff/mountain wall
        addScaledBox(group, 14.0, 18.0, 3.0, mountainBackdropMat, -6.5, 8.5, -39.0);
        addScaledBox(group, 14.0, 22.0, 2.2, tunnelBackWallMat, 6.0, 10.8, -38.0);

        // Rail crew spectators near tunnel entrance
        [-7.6, -4.4, 5.2].forEach((sx, si) => {
          const rig = createCivilianRig(RAIL_CREW_STYLES[si % RAIL_CREW_STYLES.length], si, 0.95);
          rig.root.position.set(sx, 0.23, -5.28);
          group.add(rig.root);
          animatedRefs.spectators.push({
            rig, excited: true, isThug: si === 2,
            speed: 2.2 + si * 0.35, phase: si * 1.4
          });
        });
      } else {
        // =================================================================
        // DEEP INSIDE THE IRONLINE TRAIN TUNNEL (chunkIdx >= 2, Boss Arena)
        // =================================================================
        // Layer 0: low foreground concrete tunnel curb & amber reflectors (y <= 1.2)
        addScaledBox(group, CHUNK_WIDTH, 0.16, 0.4, hazardStripeMat, 0, 0.06, 4.65, false, true);
        addScaledBox(group, CHUNK_WIDTH, 0.22, 1.5, railPlatformMat, 0, 0.08, 5.55, false, true);
        [-8.0, 0.0, 8.0].forEach((rx) => {
          addScaledBox(group, 0.36, 0.2, 0.12, railAmberLampMat, rx, 0.22, 4.76);
        });

        // Layer 2: raised concrete maintenance catwalk & vaulted tunnel bays
        addScaledBox(group, CHUNK_WIDTH, 0.34, 2.9, railPlatformMat, 0, 0.06, -5.8, false, true);
        addScaledBox(group, CHUNK_WIDTH, 0.36, 0.34, hazardStripeMat, 0, 0.09, -4.35, true, true);

        let tbx = -CHUNK_WIDTH / 2 + 0.3;
        let tbIdx = 0;
        while (tbx < CHUNK_WIDTH / 2 - 2.6) {
          const bw = Math.min((CHUNK_WIDTH / 2 - 0.3) - tbx, 6.0 + seededRand(seedBase + tbIdx * 13) * 1.8);
          if (bw < 3.6) break;
          buildTunnelBay(group, {
            x: tbx + bw / 2, width: bw, depth: 4.6, frontZ: -7.25,
            signIdx: Math.abs(chunkIdx * 3 + tbIdx), isMidground: false
          }, seedBase + tbIdx * 29, animatedRefs);
          tbx += bw + 1.4;
          tbIdx++;
        }

        // Riveted steel arch ribs curving overhead across tunnel chunk
        [-8.2, 0.0, 8.2].forEach((px) => addTunnelArchRib(px));

        // Rail crew spectators & walking tunnel technician pushing rail tool cart
        [-5.2, 4.8].forEach((sx, si) => {
          const rig = createCivilianRig(RAIL_CREW_STYLES[(si + 1) % RAIL_CREW_STYLES.length], si + 2, 0.95);
          rig.root.position.set(sx, 0.23, -5.25);
          group.add(rig.root);
          animatedRefs.spectators.push({
            rig, excited: true, isThug: si === 1,
            speed: 2.0 + si * 0.4, phase: si * 1.8
          });
        });
        {
          const rig = createCivilianRig(RAIL_CREW_STYLES[1], Math.abs(chunkIdx) + 1, 0.94);
          rig.root.position.set(0, 0.23, -5.85);
          rig.root.rotation.y = Math.PI / 2;
          const tCart = createRailToolCart();
          tCart.rotation.y = -Math.PI / 2;
          tCart.position.set(0, 0, 0.58);
          rig.root.add(tCart);
          group.add(rig.root);
          animatedRefs.walkers.push({
            rig, dir: 1, pushingCart: true, speed: 0.9,
            minX: -CHUNK_WIDTH / 2 + 1.4, maxX: CHUNK_WIDTH / 2 - 1.4, phase: 0.9
          });
        }

        // Layer 3: parallel deep tunnel freight track framed by concrete arch piers
        addScaledBox(group, CHUNK_WIDTH, 0.34, 2.2, railPlatformMat, 0, 0.05, -14.4, false, true);
        addScaledBox(group, CHUNK_WIDTH, 0.24, 7.4, railBallastMat, 0, -0.12, -19.0, false, true);
        addRailTrackBed(-17.3, CHUNK_WIDTH, 0.0);
        addRailTrackBed(-20.6, CHUNK_WIDTH, 0.0);
        addScaledBox(group, CHUNK_WIDTH, 0.34, 2.8, railPlatformMat, 0, 0.05, -23.85, false, true);

        // Layer 4: deep vaulted stone bulkhead wall with ventilation ducts
        addScaledBox(group, CHUNK_WIDTH + 0.2, 0.3, 28.0, getLambertMat(0x21252c), 0, -0.15, -45.0);
        addScaledBox(group, CHUNK_WIDTH + 0.2, 24.0, 2.0, tunnelBackWallMat, 0, 11.8, -38.0);
        [-8.0, 0.0, 8.0].forEach((cx) => {
          addScaledBox(group, 1.1, 24.0, 2.6, ironMat, cx, 12.0, -37.2);
        });
        addSteamEmitter(group, 0.0, 16.0, -36.0, 1.6, animatedRefs, false);
      }

      group.userData.animatedRefs = animatedRefs;
      return group;
    }

    if (isSewer) {
      // ===================================================================
      // SEWER LAYER 0: Wet Curb, Glowing Foreground Gutter & Drainage Ledge
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.18, 0.4, sewerRustMat, 0, 0.06, 4.65, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.08, 0.65, sewerWaterMat, 0, 0.01, 5.12, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.16, 1.1, sewerWalkwayMat, 0, 0.05, 5.85, false, true);
      [-7.4, 1.6, 8.8].forEach((fx, fi) => {
        if (seededRand(seedBase + 14 + fi * 9) > 0.28) {
          group.add(createSludgeBarrelProp(seedBase + 19 + fi * 13, fx, 0.1, 5.75));
        }
      });

      // ===================================================================
      // SEWER LAYER 1: Damp Stone-Slab Tunnel Causeway & Steam Grates
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.24, 9.4, sewerFloorMat, 0, -0.12, 0.15, false, true);
      for (let lx = -CHUNK_WIDTH / 2 + 2.0; lx < CHUNK_WIDTH / 2; lx += 4.8) {
        addScaledBox(group, 2.2, 0.016, 0.18, roadLineMat, lx, 0.008, 0);
      }

      const swGrateX = -CHUNK_WIDTH / 2 + 4.0 + seededRand(seedBase + 40) * (CHUNK_WIDTH - 8);
      addScaledBox(group, 1.3, 0.02, 0.72, manholeMat, swGrateX, 0.01, -2.05);
      addSteamEmitter(group, swGrateX, 0.06, -2.05, 0.85, animatedRefs, false);

      // Foreground sludge drums strictly outside LANE_MAX_Z (+3.55)
      [-8.6, 0.2, 7.8].forEach((gx, gi) => {
        if (seededRand(seedBase + 70 + gi * 7) > 0.38) {
          group.add(createSludgeBarrelProp(seedBase + 77 + gi * 11, gx, 0.0, 4.18));
        }
      });

      // ===================================================================
      // SEWER LAYER 2: Raised Catwalk, Vaulted Arch Bays, Waterfalls,
      //                Rail Carts, Pipe Manifolds & Sewer Crew NPCs
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.34, 2.9, sewerWalkwayMat, 0, 0.06, -5.8, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.36, 0.34, sewerRustMat, 0, 0.09, -4.35, true, true);

      let sbx = -CHUNK_WIDTH / 2 + 0.3;
      let sbIdx = 0;
      while (sbx < CHUNK_WIDTH / 2 - 2.6) {
        const r1 = seededRand(seedBase + sbIdx * 17 + 1);
        const r2 = seededRand(seedBase + sbIdx * 17 + 2);
        const r4 = seededRand(seedBase + sbIdx * 17 + 4);
        const remaining = (CHUNK_WIDTH / 2 - 0.3) - sbx;
        const bw = Math.min(remaining, 4.9 + r1 * 2.4);
        if (bw < 3.4) break;
        const bCenterX = sbx + bw / 2;

        buildSewerBay(group, {
          x: bCenterX,
          width: bw,
          depth: 4.5,
          frontZ: -7.25,
          tiers: 3 + Math.floor(r2 * 2),
          tierH: 1.9,
          signIdx: Math.abs(chunkIdx * 3 + sbIdx + themeSeedOffset),
          isMidground: false
        }, seedBase + sbIdx * 37, animatedRefs);

        const gapW = sbIdx % 2 === 0 ? (2.2 + r4 * 1.0) : (1.1 + r1 * 0.6);
        sbx += bw + gapW;
        sbIdx++;
      }

      // Riveted Steel Tunnel Arch Ribs & Overhead Caged Lamps
      [-8.2, 0.0, 8.2].forEach((px) => {
        sidewalkEdge.reserve(px, 0.45, 0.35);
        addScaledBox(group, 0.38, 8.8, 0.38, sewerRustMat, px, 4.4, -4.7, true);
        addScaledBox(group, 0.44, 0.95, 0.44, safetyYellowMat, px, 0.72, -4.7);
        addScaledBox(group, 0.28, 0.34, 4.2, ironMat, px, 8.5, -2.6);
        addScaledBox(group, 0.56, 0.16, 0.46, ironMat, px, 8.18, -2.3);
        addScaledBox(group, 0.42, 0.12, 0.34, sewerLampGlowMat, px, 8.05, -2.3);
      });
      addScaledBox(group, CHUNK_WIDTH, 0.42, 0.4, sewerRustMat, 0, 8.5, -4.7);

      // Parked Sewer Rail Carts along curb (z = -3.38)
      [-7.6, 4.2, 9.8].forEach((slotX, ci) => {
        if (seededRand(seedBase + 300 + ci * 13) > 0.6) return;
        const cx = slotX + (seededRand(seedBase + 304 + ci * 13) - 0.5) * 0.8;
        if (!curbCars.tryReserve(cx, 1.9, 0.55)) return;
        const color = carPalette[Math.floor(seededRand(seedBase + 302 + ci * 13) * carPalette.length)];
        const dir = seededRand(seedBase + 303 + ci * 13) > 0.45 ? 1 : -1;
        const { group: sk } = createSewerRailSkiff(color, dir);
        sk.position.set(cx, 0, -3.95);
        group.add(sk);
      });

      // Pipe Manifolds & Leaking Biohazard Barrels along catwalk wall
      [-8.4, 1.0, 8.4].forEach((txBase, ti) => {
        const tx = txBase + (seededRand(seedBase + 505 + ti * 7) - 0.5) * 1.1;
        if (!storefrontEdge.tryReserve(tx, 0.95, 0.3)) return;
        if (ti % 2 === 0) {
          group.add(createPipeManifold(tx, 0.22, -6.68));
        } else {
          group.add(createSludgeBarrelProp(seedBase + 512 + ti * 11, tx, 0.22, -6.52));
        }
      });

      // Sewer Crew & Street Lookout Spectators along catwalk
      const specCount = 2 + Math.floor(seededRand(seedBase + 550) * 2);
      for (let sp = 0; sp < specCount; sp++) {
        const spx = -CHUNK_WIDTH / 2 + 2.4 + seededRand(seedBase + 551 + sp * 7) * (CHUNK_WIDTH - 4.8);
        if (!sidewalkSpec.tryReserve(spx, 0.65, 0.35)) continue;
        const spz = -5.18 - seededRand(seedBase + 552 + sp * 7) * 0.38;
        const isThug = sp % 3 === 2;
        const pool = isThug ? STREET_THUG_STYLES : SEWER_CREW_STYLES;
        const style = pool[Math.floor(seededRand(seedBase + 560 + sp * 11) * pool.length)];
        const skinIdx = Math.floor(seededRand(seedBase + 561 + sp * 11) * 5);
        const rig = createCivilianRig(style, skinIdx, 0.95 + seededRand(seedBase + 562 + sp * 11) * 0.08);
        rig.root.position.set(spx, 0.23, spz);
        group.add(rig.root);
        animatedRefs.spectators.push({
          rig,
          excited: true,
          isThug,
          speed: 2.0 + seededRand(seedBase + 564 + sp * 11) * 1.3,
          phase: seededRand(seedBase + 565 + sp * 11) * Math.PI * 2
        });
      }

      // Walking Sewer Technician pushing a glowing Biohazard Utility Cart along z = -5.85
      {
        const style = SEWER_CREW_STYLES[Math.abs(chunkIdx) % SEWER_CREW_STYLES.length];
        const dir = seededRand(seedBase + 581) > 0.5 ? 1 : -1;
        const rig = createCivilianRig(style, Math.abs(chunkIdx) + 1, 0.94);
        rig.root.position.set(0, 0.23, -5.85);
        rig.root.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        const utilCart = createSewerUtilityCart();
        utilCart.rotation.y = -Math.PI / 2;
        utilCart.position.set(0, 0, 0.58);
        rig.root.add(utilCart);
        group.add(rig.root);
        animatedRefs.walkers.push({
          rig,
          dir,
          pushingCart: true,
          speed: 0.85 + seededRand(seedBase + 582) * 0.3,
          minX: -CHUNK_WIDTH / 2 + 1.4,
          maxX: CHUNK_WIDTH / 2 - 1.4,
          phase: seededRand(seedBase + 583) * Math.PI * 2
        });
      }

      // ===================================================================
      // SEWER LAYER 3: Flowing Toxic Sewage Canal & Far Cistern Piers
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.34, 2.2, sewerWalkwayMat, 0, 0.05, -14.4, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.36, 0.32, sewerRustMat, 0, 0.08, -15.45, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.24, 7.2, sewerBackWaterMat, 0, -0.12, -19.0, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.36, 0.32, sewerRustMat, 0, 0.08, -22.55, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.34, 2.8, sewerWalkwayMat, 0, 0.05, -23.85, false, true);

      // Floating toxic drums bobbing gently along the sewage canal
      [-6.5, 5.2].forEach((bx, bi) => {
        const flDrum = new THREE.Mesh(cyl1, sewerDrumMat);
        flDrum.rotation.z = Math.PI / 2;
        flDrum.scale.set(0.56, 0.9, 0.56);
        flDrum.position.set(bx, 0.14, -17.4 - bi * 3.1);
        group.add(flDrum);
      });

      // Walking sewer crew member along far canal walkway (z = -14.6)
      {
        const style = SEWER_CREW_STYLES[(Math.abs(chunkIdx) + 1) % SEWER_CREW_STYLES.length];
        const dir = seededRand(seedBase + 641) > 0.5 ? 1 : -1;
        const rig = createCivilianRig(style, Math.abs(chunkIdx) + 3, 0.92);
        rig.root.position.set(-4.0, 0.22, -14.6);
        rig.root.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        group.add(rig.root);
        animatedRefs.walkers.push({
          rig,
          dir,
          speed: 1.0 + seededRand(seedBase + 642) * 0.35,
          minX: -CHUNK_WIDTH / 2 + 1.0,
          maxX: CHUNK_WIDTH / 2 - 1.0,
          phase: seededRand(seedBase + 643) * Math.PI * 2
        });
      }

      let smbx = -CHUNK_WIDTH / 2 + 0.2;
      let smbIdx = 0;
      while (smbx < CHUNK_WIDTH / 2 - 3.0) {
        const mr1 = seededRand(seedBase + 700 + smbIdx * 11);
        const mr2 = seededRand(seedBase + 701 + smbIdx * 11);
        const mw = Math.min((CHUNK_WIDTH / 2) - smbx, 5.6 + mr1 * 3.0);
        if (mw < 3.6) break;
        buildSewerBay(group, {
          x: smbx + mw / 2,
          width: mw,
          depth: 5.2,
          frontZ: -25.0,
          tiers: 4 + Math.floor(mr2 * 2),
          tierH: 2.0,
          signIdx: smbIdx,
          isMidground: true
        }, seedBase + 720 + smbIdx * 19, animatedRefs);
        smbx += mw + 1.6 + mr1 * 1.4;
        smbIdx++;
      }

      // ===================================================================
      // SEWER LAYER 4: Far Vaulted Cistern Wall & Upper Vent Grates
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH + 0.2, 0.3, 28.0, sewerBackWaterMat, 0, -0.15, -45.0);
      addScaledBox(group, CHUNK_WIDTH + 0.2, 24.0, 2.0, sewerBackWallMat, 0, 11.8, -38.0);
      [-8.0, 0.0, 8.0].forEach((cx) => {
        addScaledBox(group, 1.0, 24.0, 2.5, sewerRustMat, cx, 12.0, -37.2);
      });
      addScaledBox(group, CHUNK_WIDTH + 0.2, 1.6, 2.4, ironMat, 0, 22.8, -36.8);
      addSteamEmitter(group, 4.0, 18.2, -36.2, 1.6, animatedRefs, false);

      group.userData.animatedRefs = animatedRefs;
      return group;
    }

    if (isWarehouse) {
      // ===================================================================
      // WAREHOUSE LAYER 0: Hazard-Striped Curb & Foreground Concrete Apron
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.18, 0.4, hazardStripeMat, 0, 0.06, 4.65, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.14, 1.5, whFgWalkwayMat, 0, 0.04, 5.55, false, true);
      [-7.6, 1.4, 8.8].forEach((fx, fi) => {
        if (seededRand(seedBase + 12 + fi * 9) > 0.25) {
          group.add(createPalletCrateStack(seedBase + 15 + fi * 13, fx + (seededRand(seedBase + fi) - 0.5) * 1.4, 0.11, 5.45, true));
        }
      });

      // ===================================================================
      // WAREHOUSE LAYER 1: Poured Concrete Floor, Safety Lines & Floor Drains
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.24, 9.4, whFloorMat, 0, -0.12, 0.15, false, true);
      for (let lx = -CHUNK_WIDTH / 2 + 2.0; lx < CHUNK_WIDTH / 2; lx += 4.8) {
        addScaledBox(group, 2.35, 0.016, 0.2, roadLineMat, lx, 0.008, 0);
      }

      // Recessed floor drain + subtle rising steam mist
      const whDrainX = -CHUNK_WIDTH / 2 + 4.0 + seededRand(seedBase + 40) * (CHUNK_WIDTH - 8);
      addScaledBox(group, 1.1, 0.02, 0.65, manholeMat, whDrainX, 0.01, -2.05);
      if (seededRand(seedBase + 42) > 0.4) {
        addSteamEmitter(group, whDrainX, 0.06, -2.05, 0.72, animatedRefs, false);
      }

      // Foreground crate stacks strictly outside LANE_MAX_Z (+3.55)
      [-8.5, 0.5, 7.6].forEach((gx, gi) => {
        if (seededRand(seedBase + 70 + gi * 7) > 0.35) {
          group.add(createPalletCrateStack(seedBase + 75 + gi * 11, gx + (seededRand(seedBase + 72 + gi) - 0.5) * 1.8, 0.0, 4.18, true));
        }
      });

      // ===================================================================
      // WAREHOUSE LAYER 2: Hazard Walkway, Heavy Pallet Racks & Containers,
      //                    Overhead Trusses, Forklifts & Dock Workers
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.34, 2.9, whWalkwayMat, 0, 0.06, -5.8, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.36, 0.34, hazardStripeMat, 0, 0.09, -4.35, true, true);

      // Front row towering pallet racks & stacked shipping containers with wide freight aisles
      let wbx = -CHUNK_WIDTH / 2 + 0.3;
      let wbIdx = 0;
      while (wbx < CHUNK_WIDTH / 2 - 2.6) {
        const r1 = seededRand(seedBase + wbIdx * 17 + 1);
        const r2 = seededRand(seedBase + wbIdx * 17 + 2);
        const r4 = seededRand(seedBase + wbIdx * 17 + 4);
        const remaining = (CHUNK_WIDTH / 2 - 0.3) - wbx;
        const bw = Math.min(remaining, 4.8 + r1 * 2.4);
        if (bw < 3.4) break;
        const isContainer = (wbIdx + Math.abs(chunkIdx)) % 2 === 1;
        const bCenterX = wbx + bw / 2;

        buildWarehouseBay(group, {
          x: bCenterX,
          width: bw,
          depth: 4.4,
          frontZ: -7.25,
          tiers: isContainer ? (2 + Math.floor(r2 * 2)) : (3 + Math.floor(r2 * 2)),
          tierH: isContainer ? 2.1 : 1.95,
          signIdx: Math.abs(chunkIdx * 3 + wbIdx + themeSeedOffset),
          isContainer,
          isMidground: false
        }, seedBase + wbIdx * 37, animatedRefs);

        const aisleW = wbIdx % 2 === 0 ? (2.4 + r4 * 1.1) : (1.2 + r1 * 0.6);
        const aisleCenterX = wbx + bw + aisleW / 2;
        if (aisleCenterX + aisleW / 2 < CHUNK_WIDTH / 2 + 0.2) {
          addScaledBox(group, aisleW + 0.3, 0.24, 6.8, whBackFloorMat, aisleCenterX, -0.1, -10.5, false, true);
          if (aisleW > 2.0) {
            group.add(createOilDrumCluster(seedBase + 180 + wbIdx * 13, aisleCenterX - 0.45, 0.0, -9.8));
          }
        }
        wbx += bw + aisleW;
        wbIdx++;
      }

      // Vertical Steel Support I-Beams, Overhead Gantry & Hanging High-Bay Lamps
      const whPoleXs = [-8.2, 0.0, 8.2];
      whPoleXs.forEach((px) => {
        sidewalkEdge.reserve(px, 0.45, 0.35);
        addScaledBox(group, 0.34, 8.6, 0.34, steelBeamMat, px, 4.3, -4.7, true);
        addScaledBox(group, 0.4, 1.1, 0.4, safetyYellowMat, px, 0.72, -4.7);
        // Overhead horizontal steel roof truss arm extending over freight lane
        addScaledBox(group, 0.24, 0.32, 3.8, steelBeamMat, px, 8.4, -2.9);
        addScaledBox(group, 0.65, 0.16, 0.55, ironMat, px, 8.05, -2.4);
        addScaledBox(group, 0.56, 0.1, 0.46, highBayLampMat, px, 7.93, -2.4);
      });
      // Continuous overhead gantry header beam spanning chunk
      addScaledBox(group, CHUNK_WIDTH, 0.38, 0.36, steelBeamMat, 0, 8.4, -4.7);

      // Parked forklifts along main loading zone curb (z = -3.38)
      const fkCandidates = [-7.8, 3.8, 9.6];
      fkCandidates.forEach((slotX, ci) => {
        if (seededRand(seedBase + 300 + ci * 13) > 0.62) return;
        const cx = slotX + (seededRand(seedBase + 304 + ci * 13) - 0.5) * 0.8;
        if (!curbCars.tryReserve(cx, 1.9, 0.55)) return;
        const color = carPalette[Math.floor(seededRand(seedBase + 302 + ci * 13) * carPalette.length)];
        const dir = seededRand(seedBase + 303 + ci * 13) > 0.45 ? 1 : -1;
        const { group: fk } = createWarehouseForklift(color, dir);
        fk.position.set(cx, 0, -3.95);
        group.add(fk);
      });

      // Yellow safety bollards along loading edge
      [-4.6, 4.6, 10.6].forEach((bx, bi) => {
        const px = bx + (seededRand(seedBase + 401 + bi * 5) - 0.5) * 0.8;
        if (sidewalkEdge.tryReserve(px, 0.35, 0.3)) {
          group.add(createSafetyBollard(px, -4.58));
        }
      });

      // Storefront-edge warehouse props: oil drums, rolling tool chest, crate stacks
      const chestX = -5.6 + seededRand(seedBase + 520) * 11.2;
      if (storefrontEdge.tryReserve(chestX, 0.78, 0.35)) {
        group.add(createRollingToolChest(chestX, -6.58));
      }
      [-8.8, 0.8, 8.6].forEach((txBase, ti) => {
        const tx = txBase + (seededRand(seedBase + 505 + ti * 7) - 0.5) * 1.2;
        if (!storefrontEdge.tryReserve(tx, 0.95, 0.3)) return;
        if (ti % 2 === 0) {
          group.add(createPalletCrateStack(seedBase + 510 + ti * 13, tx, 0.23, -6.52, false));
        } else {
          group.add(createOilDrumCluster(seedBase + 512 + ti * 11, tx, 0.23, -6.52));
        }
      });

      // Sculpted Warehouse Dock Workers & Syndicate Lookouts along walkway
      const specCount = 2 + Math.floor(seededRand(seedBase + 550) * 2);
      for (let sp = 0; sp < specCount; sp++) {
        const spx = -CHUNK_WIDTH / 2 + 2.4 + seededRand(seedBase + 551 + sp * 7) * (CHUNK_WIDTH - 4.8);
        if (!sidewalkSpec.tryReserve(spx, 0.65, 0.35)) continue;
        const spz = -5.18 - seededRand(seedBase + 552 + sp * 7) * 0.38;
        const isThug = sp % 3 === 2;
        const pool = isThug ? STREET_THUG_STYLES : WAREHOUSE_WORKER_STYLES;
        const style = pool[Math.floor(seededRand(seedBase + 560 + sp * 11) * pool.length)];
        const skinIdx = Math.floor(seededRand(seedBase + 561 + sp * 11) * 5);
        const rig = createCivilianRig(style, skinIdx, 0.95 + seededRand(seedBase + 562 + sp * 11) * 0.08);
        rig.root.position.set(spx, 0.23, spz);
        group.add(rig.root);
        animatedRefs.spectators.push({
          rig,
          excited: true,
          isThug,
          speed: 2.2 + seededRand(seedBase + 564 + sp * 11) * 1.4,
          phase: seededRand(seedBase + 565 + sp * 11) * Math.PI * 2
        });
      }

      // Walking Dock Worker pushing a loaded 3D Red Steel Hand-Truck along z = -5.85
      {
        const style = WAREHOUSE_WORKER_STYLES[Math.abs(chunkIdx) % WAREHOUSE_WORKER_STYLES.length];
        const dir = seededRand(seedBase + 581) > 0.5 ? 1 : -1;
        const rig = createCivilianRig(style, Math.abs(chunkIdx) + 2, 0.94);
        rig.root.position.set(0, 0.23, -5.85);
        rig.root.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        const handTruck = createCargoHandTruck();
        handTruck.rotation.y = -Math.PI / 2;
        handTruck.position.set(0, 0, 0.56);
        rig.root.add(handTruck);
        group.add(rig.root);
        animatedRefs.walkers.push({
          rig,
          dir,
          pushingCart: true,
          speed: 0.9 + seededRand(seedBase + 582) * 0.35,
          minX: -CHUNK_WIDTH / 2 + 1.4,
          maxX: CHUNK_WIDTH / 2 - 1.4,
          phase: seededRand(seedBase + 583) * Math.PI * 2
        });
      }

      // ===================================================================
      // WAREHOUSE LAYER 3: Second Parallel Freight Aisle & Towering Mega-Racks
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.34, 2.2, whWalkwayMat, 0, 0.05, -14.4, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.36, 0.32, hazardStripeMat, 0, 0.08, -15.45, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.24, 7.2, whBackFloorMat, 0, -0.12, -19.0, false, true);
      for (let lx = -CHUNK_WIDTH / 2 + 2.0; lx < CHUNK_WIDTH / 2; lx += 4.8) {
        addScaledBox(group, 2.35, 0.016, 0.2, roadLineMat, lx, 0.008, -19.0);
      }
      addScaledBox(group, CHUNK_WIDTH, 0.36, 0.32, hazardStripeMat, 0, 0.08, -22.55, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.34, 2.8, whWalkwayMat, 0, 0.05, -23.85, false, true);

      [-7.5, 1.5, 9.0].forEach((ftx) => {
        group.add(createSafetyBollard(ftx, -23.2));
      });

      // Walking warehouse worker along the second freight aisle walkway (z = -14.6)
      {
        const style = WAREHOUSE_WORKER_STYLES[(Math.abs(chunkIdx) + 1) % WAREHOUSE_WORKER_STYLES.length];
        const dir = seededRand(seedBase + 641) > 0.5 ? 1 : -1;
        const rig = createCivilianRig(style, Math.abs(chunkIdx) + 3, 0.92);
        rig.root.position.set(-4.0, 0.22, -14.6);
        rig.root.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        group.add(rig.root);
        animatedRefs.walkers.push({
          rig,
          dir,
          speed: 1.05 + seededRand(seedBase + 642) * 0.4,
          minX: -CHUNK_WIDTH / 2 + 1.0,
          maxX: CHUNK_WIDTH / 2 - 1.0,
          phase: seededRand(seedBase + 643) * Math.PI * 2
        });
      }

      let wmbx = -CHUNK_WIDTH / 2 + 0.2;
      let wmbIdx = 0;
      while (wmbx < CHUNK_WIDTH / 2 - 3.0) {
        const mr1 = seededRand(seedBase + 700 + wmbIdx * 11);
        const mr2 = seededRand(seedBase + 701 + wmbIdx * 11);
        const mr4 = seededRand(seedBase + 703 + wmbIdx * 11);
        const mw = Math.min((CHUNK_WIDTH / 2) - wmbx, 5.4 + mr1 * 3.0);
        if (mw < 3.6) break;
        const isContainer = wmbIdx % 2 === 0;
        buildWarehouseBay(group, {
          x: wmbx + mw / 2,
          width: mw,
          depth: 5.2,
          frontZ: -25.0,
          tiers: isContainer ? (3 + Math.floor(mr2 * 2)) : (5 + Math.floor(mr2 * 2)),
          tierH: isContainer ? 2.15 : 2.05,
          signIdx: wmbIdx,
          isContainer,
          isMidground: true
        }, seedBase + 720 + wmbIdx * 19, animatedRefs);
        wmbx += mw + 1.4 + mr4 * 1.4;
        wmbIdx++;
      }

      // ===================================================================
      // WAREHOUSE LAYER 4: Far Hall Floor, Sunlit Clerestory Skylight Wall
      //                    & Ventilation Steam Ducts
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH + 0.2, 0.3, 28.0, whHorizonMat, 0, -0.15, -45.0);
      addScaledBox(group, CHUNK_WIDTH + 0.2, 24.0, 2.0, clerestoryMat, 0, 11.8, -38.0);
      // Giant vertical steel roof columns & overhead horizontal truss beam
      [-8.0, 0.0, 8.0].forEach((cx) => {
        addScaledBox(group, 0.9, 24.0, 2.4, steelBeamMat, cx, 12.0, -37.2);
      });
      addScaledBox(group, CHUNK_WIDTH + 0.2, 1.4, 2.2, steelBeamMat, 0, 22.8, -36.8);
      // Industrial roof vent duct emitting gentle steam mist
      addScaledBox(group, 2.2, 1.6, 1.8, ironMat, -4.0, 18.6, -36.2);
      addSteamEmitter(group, -4.0, 19.6, -36.2, 1.5, animatedRefs, false);

      group.userData.animatedRefs = animatedRefs;
      return group;
    }

    if (isGhetto) {
      // ===================================================================
      // GHETTO LAYER 0: Chipped Foreground Curb & Sidewalk + Trash Clusters
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.18, 0.4, curbMat, 0, 0.06, 4.65, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.14, 1.5, ghettoFgSidewalkMat, 0, 0.04, 5.55, false, true);
      [-7.4, 1.2, 8.6].forEach((fx, fi) => {
        if (seededRand(seedBase + 12 + fi * 9) > 0.25) {
          group.add(createTrashPile(seedBase + 15 + fi * 13, fx + (seededRand(seedBase + fi) - 0.5) * 1.6, 0.11, 5.35 + (fi % 2) * 0.18, true));
        }
      });

      // ===================================================================
      // GHETTO LAYER 1: Cracked Oil-Stained Street & Gutter Trash (Outside Lane!)
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.24, 9.4, ghettoAsphaltMat, 0, -0.12, 0.15, false, true);

      // Faded peeling yellowed dashed centerline (skip occasional worn dash)
      let dashIdx = 0;
      for (let lx = -CHUNK_WIDTH / 2 + 2.0; lx < CHUNK_WIDTH / 2; lx += 4.8) {
        if (seededRand(seedBase + 33 + dashIdx * 5) > 0.22) {
          addScaledBox(group, 2.1, 0.016, 0.18, roadLineMat, lx, 0.008, 0);
        }
        dashIdx++;
      }

      // Manhole cover + rising street steam/smoke
      const gManholeX = -CHUNK_WIDTH / 2 + 4.0 + seededRand(seedBase + 40) * (CHUNK_WIDTH - 8);
      const gManholeZ = -2.1 + seededRand(seedBase + 41) * 0.45;
      const gManhole = new THREE.Mesh(cyl1, manholeMat);
      gManhole.scale.set(0.88, 0.018, 0.88);
      gManhole.position.set(gManholeX, 0.009, gManholeZ);
      group.add(gManhole);
      if (seededRand(seedBase + 42) > 0.35) {
        addSteamEmitter(group, gManholeX, 0.06, gManholeZ, 0.88, animatedRefs, false);
      }

      // Foreground gutter trash piles strictly outside LANE_MAX_Z (+3.55)
      [-8.8, -1.2, 6.8].forEach((gx, gi) => {
        if (seededRand(seedBase + 70 + gi * 7) > 0.28) {
          group.add(createTrashPile(seedBase + 75 + gi * 11, gx + (seededRand(seedBase + 72 + gi) - 0.5) * 2.0, 0.0, 4.18, true));
        }
      });

      // ===================================================================
      // GHETTO LAYER 2: Cracked Sidewalk, Tenements, Vacant Lots,
      //                 Burn Barrels, Shelters, Homeless NPCs & Thugs
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.34, 2.9, ghettoSidewalkMat, 0, 0.06, -5.8, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.36, 0.34, curbMat, 0, 0.09, -4.35, true, true);

      for (let gx = -8; gx <= 8; gx += 16) {
        addScaledBox(group, 1.0, 0.02, 0.36, manholeMat, gx + seededRand(seedBase + 50 + gx) * 1.4, 0.01, -4.12);
      }

      // Front row weathered tenements with wide chain-link fenced vacant lots
      let gbx = -CHUNK_WIDTH / 2 + 0.3;
      let gbIdx = 0;
      while (gbx < CHUNK_WIDTH / 2 - 2.6) {
        const r1 = seededRand(seedBase + gbIdx * 17 + 1);
        const r2 = seededRand(seedBase + gbIdx * 17 + 2);
        const r3 = seededRand(seedBase + gbIdx * 17 + 3);
        const r4 = seededRand(seedBase + gbIdx * 17 + 4);
        const remaining = (CHUNK_WIDTH / 2 - 0.3) - gbx;
        const bw = Math.min(remaining, 4.4 + r1 * 2.5);
        if (bw < 3.2) break;

        const floors = 3 + Math.floor(r2 * 2);
        const bd = 4.5 + r3 * 1.0;
        const bCenterX = gbx + bw / 2;

        buildDetailedBuilding(group, {
          x: bCenterX,
          width: bw,
          depth: bd,
          frontZ: -7.25,
          floors,
          groundH: 2.65,
          floorH: 1.95,
          brickHex: brickPalette[Math.floor(r3 * brickPalette.length) % brickPalette.length],
          brickVariant: gbIdx + Math.abs(chunkIdx),
          trimHex: trimPalette[Math.floor(r4 * trimPalette.length) % trimPalette.length],
          awningHex: awningPalette[Math.floor(r2 * awningPalette.length + gbIdx) % awningPalette.length],
          signIdx: Math.abs(chunkIdx * 3 + gbIdx + themeSeedOffset),
          isMidground: false,
          isGhetto: true
        }, seedBase + gbIdx * 37, animatedRefs);

        // Wide alleyways / chain-link fenced vacant lots showing Layer 3 behind
        const alleyW = gbIdx % 2 === 1 ? (2.8 + r4 * 1.4) : (1.1 + r1 * 0.7);
        const alleyCenterX = gbx + bw + alleyW / 2;
        if (alleyCenterX + alleyW / 2 < CHUNK_WIDTH / 2 + 0.2) {
          addScaledBox(group, alleyW + 0.3, 0.24, 6.8, alleyFloorMat, alleyCenterX, -0.1, -10.5, false, true);
          if (alleyW > 2.2) {
            // Chain-link fence enclosing vacant lot / trash yard
            group.add(createChainLinkFence(alleyW, 2.25, alleyCenterX, -7.45));
            // Overflowing dumpster + stacked tires + leaned mattress + wooden pallet inside lot
            addScaledBox(group, 1.0, 0.94, 1.38, dumpsterMat, alleyCenterX - 0.55, 0.47, -10.6, true);
            addScaledBox(group, 1.06, 0.08, 1.44, rustMat, alleyCenterX - 0.55, 0.96, -10.6);
            group.add(createTrashPile(seedBase + 180 + gbIdx * 13, alleyCenterX + 0.55, 0.0, -9.8, false));
            const mattr = addScaledBox(group, 0.95, 1.25, 0.16, mattressMat, alleyCenterX + 0.72, 0.62, -11.4);
            mattr.rotation.x = -0.22;
            mattr.rotation.z = 0.08;
            addScaledBox(group, 0.85, 0.1, 0.65, palletMat, alleyCenterX - 0.35, 0.05, -8.9);
          } else {
            group.add(createTrashPile(seedBase + 190 + gbIdx * 9, alleyCenterX, 0.0, -9.2, true));
          }
        }

        gbx += bw + alleyW;
        gbIdx++;
      }

      // Utility poles & grimy streetlamps with sagging wires + hanging sneakers
      const gPoleXs = [-8.2, 0.0, 8.2];
      const gWireAnchors = [];
      gPoleXs.forEach((px, idx) => {
        sidewalkEdge.reserve(px, 0.4, 0.35);
        const isWood = (chunkIdx + idx) % 2 === 1;
        if (isWood) {
          const pole = new THREE.Mesh(cyl1, woodPoleMat);
          pole.scale.set(0.24, 7.6, 0.24);
          pole.position.set(px, 3.8, -4.72);
          pole.rotation.z = (idx - 1) * 0.03;
          pole.castShadow = true;
          group.add(pole);
          addScaledBox(group, 0.14, 0.16, 1.85, woodPoleMat, px, 7.15, -4.72);
          gWireAnchors.push(new THREE.Vector3(px, 7.05, -4.95));
        } else {
          const base = new THREE.Mesh(cyl1, rustMat);
          base.scale.set(0.32, 0.65, 0.32);
          base.position.set(px, 0.35, -4.62);
          group.add(base);
          const pole = new THREE.Mesh(cyl1, lampPoleMat);
          pole.scale.set(0.16, 5.7, 0.16);
          pole.position.set(px, 3.05, -4.62);
          pole.castShadow = true;
          group.add(pole);
          addScaledBox(group, 0.12, 0.1, 1.45, lampPoleMat, px, 5.85, -3.95);
          addScaledBox(group, 0.42, 0.14, 0.48, lampHeadMat, px, 5.8, -2.92);
          gWireAnchors.push(new THREE.Vector3(px, 5.75, -4.62));
        }
      });

      for (let wi = 0; wi < gWireAnchors.length - 1; wi++) {
        const a = gWireAnchors[wi];
        const b = gWireAnchors[wi + 1];
        const pts = [];
        for (let step = 0; step <= 8; step++) {
          const u = step / 8;
          const sag = Math.sin(u * Math.PI) * 0.72;
          pts.push(new THREE.Vector3(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - sag, a.z + (b.z - a.z) * u));
        }
        const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat);
        group.add(wire);
        animatedRefs.wires.push({ line: wire, baseY: 0, amp: 0.045, speed: 1.8, phase: wi * 1.4 + chunkIdx });

        // Hanging sneakers dangling by laces from power line
        if ((Math.abs(chunkIdx) + wi) % 2 === 0) {
          const mid = pts[4];
          addHangingSneakers(group, mid.x, mid.y, mid.z);
        }
      }

      // Parked beater cars (with occasional car propped on cinder blocks!)
      const gCarCandidates = [-8.6, -2.2, 4.4, 9.2];
      gCarCandidates.forEach((slotX, ci) => {
        if (seededRand(seedBase + 300 + ci * 13) > 0.56) return;
        const kindRoll = seededRand(seedBase + 301 + ci * 13);
        const kind = kindRoll > 0.8 ? 'van' : (kindRoll > 0.35 ? 'sedan' : 'hatch');
        const halfW = kind === 'van' ? 2.4 : 1.9;
        const cx = slotX + (seededRand(seedBase + 304 + ci * 13) - 0.5) * 0.9;
        if (!curbCars.tryReserve(cx, halfW, 0.55)) return;
        const carColor = carPalette[Math.floor(seededRand(seedBase + 302 + ci * 13) * carPalette.length)];
        const carDir = seededRand(seedBase + 303 + ci * 13) > 0.45 ? 1 : -1;
        const onBlocks = ci === 1 || seededRand(seedBase + 308 + ci * 13) > 0.65;
        const { group: car } = createBeaterVehicle(kind, carColor, carDir, onBlocks);
        car.position.set(cx, 0, -3.95);
        group.add(car);
      });

      // Upper gutter trash piles tucked strictly outside cars & LANE_MIN_Z (-3.25)
      [-6.0, 1.2, 7.6].forEach((gx, gi) => {
        const tx = gx + (seededRand(seedBase + 340 + gi * 7) - 0.5) * 1.2;
        if (curbCars.tryReserve(tx, 0.65, 0.15)) {
          group.add(createTrashPile(seedBase + 350 + gi * 11, tx, 0.0, -3.98, true));
        }
      });

      // Bare gnarled trees (no lush green foliage)
      [-5.2, 4.2, 10.4].forEach((txBase, ti) => {
        const tx = txBase + (seededRand(seedBase + 401 + ti * 5) - 0.5) * 1.2;
        if (!sidewalkEdge.tryReserve(tx, 0.85, 0.35)) return;
        group.add(createBareTree(seedBase + 410 + ti * 13, tx, -4.82, 1.0));
      });

      // Rusted fire hydrant & dented/tipped trash can
      const gHydX = -CHUNK_WIDTH / 2 + 2.6 + seededRand(seedBase + 451) * (CHUNK_WIDTH - 5.2);
      if (sidewalkEdge.tryReserve(gHydX, 0.32, 0.35)) {
        const hyd = new THREE.Mesh(cyl1, rustMat);
        hyd.scale.set(0.28, 0.72, 0.28);
        hyd.position.set(gHydX, 0.58, -4.62);
        hyd.castShadow = true;
        group.add(hyd);
        const cap = new THREE.Mesh(sphere1, hydrantMat);
        cap.scale.set(0.32, 0.2, 0.32);
        cap.position.set(gHydX, 0.96, -4.62);
        group.add(cap);
      }

      // 1-2 Flaming Burn Barrels with Homeless NPCs warming their hands
      const barrelSlots = [-3.4, 5.4];
      const barrelCount = seededRand(seedBase + 525) > 0.3 ? 2 : 1;
      for (let bi = 0; bi < barrelCount; bi++) {
        const bpx = barrelSlots[bi] + (seededRand(seedBase + 526 + bi * 11) - 0.5) * 2.2;
        if (!sidewalkSpec.tryReserve(bpx, 1.05, 0.35)) continue;
        group.add(createBurnBarrel(bpx, -5.22, animatedRefs));

        const hStyle = HOMELESS_STYLES[(bi + Math.abs(chunkIdx)) % HOMELESS_STYLES.length];
        const hSkin = Math.floor(seededRand(seedBase + 530 + bi * 13) * 5);
        const hRig = createCivilianRig(hStyle, hSkin, 0.94);
        const hSide = bi % 2 === 0 ? -0.78 : 0.78;
        hRig.root.position.set(bpx + hSide, 0.23, -5.22);
        hRig.root.rotation.y = hSide < 0 ? Math.PI / 2 - 0.3 : -Math.PI / 2 + 0.3;
        group.add(hRig.root);
        animatedRefs.homeless.push({
          rig: hRig,
          mode: 'warming',
          speed: 2.0 + seededRand(seedBase + 533 + bi) * 0.8,
          phase: seededRand(seedBase + 534 + bi) * Math.PI * 2
        });
      }

      // Makeshift Tarp & Cardboard Homeless Shelter + Seated Homeless NPC
      const shelterX = -6.8 + seededRand(seedBase + 540) * 13.6;
      if (storefrontEdge.tryReserve(shelterX, 1.25, 0.45)) {
        group.add(createHomelessShelter(seedBase + 541, shelterX, -6.58));
        const sStyle = HOMELESS_STYLES[(Math.abs(chunkIdx) + 1) % HOMELESS_STYLES.length];
        const sRig = createCivilianRig(sStyle, (Math.abs(chunkIdx) + 3) % 5, 0.92);
        sRig.root.position.set(shelterX - 0.22, 0.23, -6.32);
        sRig.hips.position.y = 0.42;
        sRig.legL.rotation.x = -1.35;
        sRig.legR.rotation.x = -1.25;
        sRig.armL.rotation.x = -0.35;
        sRig.armR.rotation.x = -0.3;
        group.add(sRig.root);
        animatedRefs.homeless.push({
          rig: sRig,
          mode: 'seated',
          speed: 1.5,
          phase: seededRand(seedBase + 544) * Math.PI * 2
        });
      }

      // 2-3 Overflowing Sidewalk Trash Piles along storefront edge
      [-9.2, 0.4, 8.6].forEach((txBase, ti) => {
        const tx = txBase + (seededRand(seedBase + 505 + ti * 7) - 0.5) * 1.4;
        if (!storefrontEdge.tryReserve(tx, 0.95, 0.3)) return;
        group.add(createTrashPile(seedBase + 510 + ti * 13, tx, 0.23, -6.56, false));
      });

      // 2-3 Loitering Street Thugs swaggering & taunting toward the fight
      const thugCount = 2 + Math.floor(seededRand(seedBase + 550) * 2);
      for (let sp = 0; sp < thugCount; sp++) {
        const spx = -CHUNK_WIDTH / 2 + 2.4 + seededRand(seedBase + 551 + sp * 7) * (CHUNK_WIDTH - 4.8);
        if (!sidewalkSpec.tryReserve(spx, 0.65, 0.35)) continue;
        const spz = -5.18 - seededRand(seedBase + 552 + sp * 7) * 0.38;
        const style = STREET_THUG_STYLES[Math.floor(seededRand(seedBase + 560 + sp * 11) * STREET_THUG_STYLES.length)];
        const skinIdx = Math.floor(seededRand(seedBase + 561 + sp * 11) * 5);
        const rig = createCivilianRig(style, skinIdx, 0.96 + seededRand(seedBase + 562 + sp * 11) * 0.1);
        rig.root.position.set(spx, 0.23, spz);
        group.add(rig.root);
        animatedRefs.spectators.push({
          rig,
          excited: true,
          isThug: true,
          speed: 2.3 + seededRand(seedBase + 564 + sp * 11) * 1.6,
          phase: seededRand(seedBase + 565 + sp * 11) * Math.PI * 2
        });
      }

      // Walking Homeless NPC pushing a loaded 3D Wire Shopping Cart along z = -5.85
      {
        const hStyle = HOMELESS_STYLES[Math.floor(seededRand(seedBase + 580) * HOMELESS_STYLES.length)];
        const dir = seededRand(seedBase + 581) > 0.5 ? 1 : -1;
        const rig = createCivilianRig(hStyle, Math.abs(chunkIdx) + 1, 0.93);
        rig.root.position.set(0, 0.23, -5.85);
        rig.root.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        const cart = createShoppingCart();
        // Attach cart directly in front of the rig (+Z in rig's local space)
        cart.rotation.y = -Math.PI / 2;
        cart.position.set(0, 0, 0.62);
        rig.root.add(cart);
        group.add(rig.root);
        animatedRefs.walkers.push({
          rig,
          dir,
          pushingCart: true,
          speed: 0.72 + seededRand(seedBase + 582) * 0.28,
          minX: -CHUNK_WIDTH / 2 + 1.4,
          maxX: CHUNK_WIDTH / 2 - 1.4,
          phase: seededRand(seedBase + 583) * Math.PI * 2
        });
      }

      // ===================================================================
      // GHETTO LAYER 3: Full Second Street & Mid-Ground Projects
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH, 0.34, 2.2, ghettoSidewalkMat, 0, 0.05, -14.4, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.36, 0.32, curbMat, 0, 0.08, -15.45, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.24, 7.2, ghettoBackAsphaltMat, 0, -0.12, -19.0, false, true);
      for (let lx = -CHUNK_WIDTH / 2 + 2.0; lx < CHUNK_WIDTH / 2; lx += 4.8) {
        addScaledBox(group, 2.1, 0.016, 0.18, roadLineMat, lx, 0.008, -19.0);
      }
      addScaledBox(group, CHUNK_WIDTH, 0.36, 0.32, curbMat, 0, 0.08, -22.55, false, true);
      addScaledBox(group, CHUNK_WIDTH, 0.34, 2.8, ghettoSidewalkMat, 0, 0.05, -23.85, false, true);

      [-7.5, 1.5, 9.0].forEach((ftx, fi) => {
        group.add(createBareTree(seedBase + 620 + fi * 13, ftx, -23.5, 0.92));
      });

      // Walking thug/homeless NPC along the second street near sidewalk (z = -14.6)
      {
        const bgPool = [...STREET_THUG_STYLES, ...HOMELESS_STYLES];
        const style = bgPool[Math.floor(seededRand(seedBase + 640) * bgPool.length)];
        const dir = seededRand(seedBase + 641) > 0.5 ? 1 : -1;
        const rig = createCivilianRig(style, Math.abs(chunkIdx) + 4, 0.9);
        rig.root.position.set(-4.0, 0.22, -14.6);
        rig.root.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        group.add(rig.root);
        animatedRefs.walkers.push({
          rig,
          dir,
          speed: 1.0 + seededRand(seedBase + 642) * 0.45,
          minX: -CHUNK_WIDTH / 2 + 1.0,
          maxX: CHUNK_WIDTH / 2 - 1.0,
          phase: seededRand(seedBase + 643) * Math.PI * 2
        });
      }

      let gmbx = -CHUNK_WIDTH / 2 + 0.2;
      let gmbIdx = 0;
      while (gmbx < CHUNK_WIDTH / 2 - 3.0) {
        const mr1 = seededRand(seedBase + 700 + gmbIdx * 11);
        const mr2 = seededRand(seedBase + 701 + gmbIdx * 11);
        const mr3 = seededRand(seedBase + 702 + gmbIdx * 11);
        const mr4 = seededRand(seedBase + 703 + gmbIdx * 11);
        const mw = Math.min((CHUNK_WIDTH / 2) - gmbx, 5.4 + mr1 * 3.2);
        if (mw < 3.6) break;

        buildDetailedBuilding(group, {
          x: gmbx + mw / 2,
          width: mw,
          depth: 5.5,
          frontZ: -25.0,
          floors: 5 + Math.floor(mr2 * 4),
          groundH: 2.8,
          floorH: 2.1,
          brickHex: brickPalette[Math.floor(mr3 * brickPalette.length) % brickPalette.length],
          brickVariant: gmbIdx + 1,
          trimHex: trimPalette[Math.floor(mr4 * trimPalette.length) % trimPalette.length],
          awningHex: awningPalette[Math.floor(mr2 * awningPalette.length) % awningPalette.length],
          signIdx: gmbIdx,
          isMidground: true,
          isGhetto: true
        }, seedBase + 720 + gmbIdx * 19, animatedRefs);

        gmbx += mw + 1.2 + mr4 * 1.4;
        gmbIdx++;
      }

      // ===================================================================
      // GHETTO LAYER 4: Overcast Industrial Skyline & Smokestacks
      // ===================================================================
      addScaledBox(group, CHUNK_WIDTH + 0.2, 0.3, 28.0, ghettoHorizonMat, 0, -0.15, -45.0);

      for (let s = 0; s < 5; s++) {
        const sr1 = seededRand(seedBase + 800 + s * 11);
        const sr2 = seededRand(seedBase + 801 + s * 11);
        const sr3 = seededRand(seedBase + 802 + s * 11);
        const sw = 4.6 + sr1 * 4.0;
        const sh = 16 + sr2 * 20;
        const sx = -CHUNK_WIDTH / 2 + 2.2 + s * 4.9 + (sr3 - 0.5) * 1.2;
        const sz = -37 - sr3 * 12;
        const mat = sr2 > 0.45 ? ghettoSkylineNearMat : ghettoSkylineFarMat;
        addScaledBox(group, sw, sh, 4.8, mat, sx, sh / 2 - 0.2, sz);
        if (s === 1 || s === 3) {
          // Industrial factory smokestack with slow-rising gray smoke
          const stH = sh + 9.0 + sr1 * 4.0;
          const stack = new THREE.Mesh(cyl1, cinderBlockMat);
          stack.scale.set(1.3, stH, 1.3);
          stack.position.set(sx, stH / 2, sz + 1.2);
          group.add(stack);
          addScaledBox(group, 1.5, 0.4, 1.5, rustMat, sx, stH, sz + 1.2);
          addSteamEmitter(group, sx, stH + 0.4, sz + 1.2, 2.2, animatedRefs, true);
        }
      }

      group.userData.animatedRefs = animatedRefs;
      return group;
    }

    // =====================================================================
    // LAYER 0: Foreground Curb & Sidewalk Strip (z = +4.25..+6.0)
    // =====================================================================
    addScaledBox(group, CHUNK_WIDTH, 0.18, 0.4, curbMat, 0, 0.06, 4.65, false, true);
    addScaledBox(group, CHUNK_WIDTH, 0.14, 1.5, fgSidewalkMat, 0, 0.04, 5.55, false, true);

    // =====================================================================
    // LAYER 1: Main Gameplay Street (z = -3.95..+4.2, exact y = 0 surface)
    // =====================================================================
    addScaledBox(group, CHUNK_WIDTH, 0.24, 9.4, asphaltMat, 0, -0.12, 0.15, false, true);

    // Crisp white dashed centerline (polygonOffset eliminates z-fighting)
    for (let lx = -CHUNK_WIDTH / 2 + 2.0; lx < CHUNK_WIDTH / 2; lx += 4.8) {
      addScaledBox(group, 2.35, 0.016, 0.2, roadLineMat, lx, 0.008, 0);
    }

    // Manhole cover + occasional rising street steam
    const manholeX = -CHUNK_WIDTH / 2 + 4.0 + seededRand(seedBase + 40) * (CHUNK_WIDTH - 8);
    const manholeZ = -2.1 + seededRand(seedBase + 41) * 0.5;
    const manhole = new THREE.Mesh(cyl1, manholeMat);
    manhole.scale.set(0.88, 0.018, 0.88);
    manhole.position.set(manholeX, 0.009, manholeZ);
    group.add(manhole);
    if (seededRand(seedBase + 42) > 0.55) {
      addSteamEmitter(group, manholeX, 0.06, manholeZ, 0.82, animatedRefs);
    }

    // =====================================================================
    // LAYER 2: Main Sidewalk, Streetscape & Front Row Buildings
    // =====================================================================
    addScaledBox(group, CHUNK_WIDTH, 0.34, 2.9, sidewalkMat, 0, 0.06, -5.8, false, true);
    addScaledBox(group, CHUNK_WIDTH, 0.36, 0.34, curbMat, 0, 0.09, -4.35, true, true);

    // Storm drain grates cleanly placed along curb gutter
    for (let gx = -8; gx <= 8; gx += 16) {
      addScaledBox(group, 1.0, 0.02, 0.36, manholeMat, gx + seededRand(seedBase + 50 + gx) * 1.4, 0.01, -4.12);
    }

    // Front row of detailed buildings WITH paved alleyways showing Layer 3 behind
    let bx = -CHUNK_WIDTH / 2 + 0.3;
    let bIdx = 0;
    while (bx < CHUNK_WIDTH / 2 - 2.6) {
      const r1 = seededRand(seedBase + bIdx * 17 + 1);
      const r2 = seededRand(seedBase + bIdx * 17 + 2);
      const r3 = seededRand(seedBase + bIdx * 17 + 3);
      const r4 = seededRand(seedBase + bIdx * 17 + 4);
      const remaining = (CHUNK_WIDTH / 2 - 0.3) - bx;
      const bw = Math.min(remaining, 4.4 + r1 * 2.8);
      if (bw < 3.2) break;

      const floors = 3 + Math.floor(r2 * 2); // 3-4 stories so sky & mid-ground peek through nicely
      const bd = 4.6 + r3 * 1.1;
      const bCenterX = bx + bw / 2;

      buildDetailedBuilding(group, {
        x: bCenterX,
        width: bw,
        depth: bd,
        frontZ: -7.25,
        floors,
        groundH: 2.65,
        floorH: 1.95,
        brickHex: brickPalette[Math.floor(r3 * brickPalette.length) % brickPalette.length],
        brickVariant: bIdx + Math.abs(chunkIdx),
        trimHex: trimPalette[Math.floor(r4 * trimPalette.length) % trimPalette.length],
        awningHex: awningPalette[Math.floor(r2 * awningPalette.length + bIdx) % awningPalette.length],
        signIdx: Math.abs(chunkIdx * 3 + bIdx + themeSeedOffset),
        isMidground: false
      }, seedBase + bIdx * 37, animatedRefs);

      // Paved alleyway opening to the second street behind!
      const alleyW = bIdx % 2 === 1 ? (2.0 + r4 * 1.1) : (0.9 + r1 * 0.6);
      const alleyCenterX = bx + bw + alleyW / 2;
      if (alleyCenterX + alleyW / 2 < CHUNK_WIDTH / 2 + 0.2) {
        addScaledBox(group, alleyW + 0.3, 0.24, 6.8, alleyFloorMat, alleyCenterX, -0.1, -10.5, false, true);
        if (alleyW > 1.8) {
          // Alley dumpster tucked to one side so sightline stays open!
          addScaledBox(group, 0.95, 0.92, 1.35, dumpsterMat, bx + bw + 0.55, 0.46, -10.8, true);
          addScaledBox(group, 1.0, 0.08, 1.4, ironMat, bx + bw + 0.55, 0.94, -10.8);
        }
      }

      bx += bw + alleyW;
      bIdx++;
    }

    // Reserve streetlamp & wooden utility pole positions first (high priority!)
    const poleXs = [-8.2, 0.0, 8.2];
    const wireAnchors = [];
    poleXs.forEach((px, idx) => {
      sidewalkEdge.reserve(px, 0.4, 0.35);
      const isWood = (chunkIdx + idx) % 2 === 1;
      if (isWood) {
        const pole = new THREE.Mesh(cyl1, woodPoleMat);
        pole.scale.set(0.24, 7.6, 0.24);
        pole.position.set(px, 3.8, -4.72);
        pole.castShadow = true;
        group.add(pole);
        addScaledBox(group, 0.14, 0.16, 1.85, woodPoleMat, px, 7.15, -4.72);
        wireAnchors.push(new THREE.Vector3(px, 7.1, -4.95));
      } else {
        const base = new THREE.Mesh(cyl1, lampPoleMat);
        base.scale.set(0.32, 0.65, 0.32);
        base.position.set(px, 0.35, -4.62);
        group.add(base);
        const pole = new THREE.Mesh(cyl1, lampPoleMat);
        pole.scale.set(0.16, 5.7, 0.16);
        pole.position.set(px, 3.05, -4.62);
        pole.castShadow = true;
        group.add(pole);
        addScaledBox(group, 0.12, 0.1, 1.45, lampPoleMat, px, 5.85, -3.95);
        addScaledBox(group, 0.42, 0.14, 0.48, lampHeadMat, px, 5.8, -2.92);
        wireAnchors.push(new THREE.Vector3(px, 5.8, -4.62));
      }
    });

    // Overhead catenary power lines spanning poles
    for (let wi = 0; wi < wireAnchors.length - 1; wi++) {
      const a = wireAnchors[wi];
      const b = wireAnchors[wi + 1];
      const pts = [];
      for (let step = 0; step <= 8; step++) {
        const u = step / 8;
        const sag = Math.sin(u * Math.PI) * 0.56;
        pts.push(new THREE.Vector3(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - sag, a.z + (b.z - a.z) * u));
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const wire = new THREE.Line(lineGeo, wireMat);
      group.add(wire);
      animatedRefs.wires.push({ line: wire, baseY: 0, amp: 0.04, speed: 1.7, phase: wi * 1.4 + chunkIdx });
    }

    // Parked detailed vehicles along main curb (strictly z = -3.38, zero overlaps!)
    const carCandidates = [-8.6, -2.2, 4.4, 9.2];
    carCandidates.forEach((slotX, ci) => {
      if (seededRand(seedBase + 300 + ci * 13) > 0.56) return;
      const kindRoll = seededRand(seedBase + 301 + ci * 13);
      const kind = kindRoll > 0.78 ? 'van' : (kindRoll > 0.52 ? 'taxi' : (kindRoll > 0.25 ? 'hatch' : 'sedan'));
      const halfW = kind === 'van' ? 2.4 : 1.9;
      const cx = slotX + (seededRand(seedBase + 304 + ci * 13) - 0.5) * 0.9;
      if (!curbCars.tryReserve(cx, halfW, 0.55)) return;

      const carColor = carPalette[Math.floor(seededRand(seedBase + 302 + ci * 13) * carPalette.length)];
      const carDir = seededRand(seedBase + 303 + ci * 13) > 0.42 ? 1 : -1;
      const { group: car } = createVehicle(kind, carColor, carDir);
      car.position.set(cx, 0, -3.95);
      group.add(car);
    });

    // Sidewalk trees (non-overlapping with poles)
    [-5.0, 3.6, 10.6].forEach((txBase, ti) => {
      const tx = txBase + (seededRand(seedBase + 401 + ti * 5) - 0.5) * 1.4;
      if (!sidewalkEdge.tryReserve(tx, 0.85, 0.4)) return;
      group.add(createTree(seedBase + 410 + ti * 13, tx, -4.82, animatedRefs, 1.0));
    });

    // Fire hydrant (non-overlapping)
    const hydX = -CHUNK_WIDTH / 2 + 2.5 + seededRand(seedBase + 451) * (CHUNK_WIDTH - 5);
    if (sidewalkEdge.tryReserve(hydX, 0.3, 0.35)) {
      const hyd = new THREE.Mesh(cyl1, hydrantMat);
      hyd.scale.set(0.28, 0.72, 0.28);
      hyd.position.set(hydX, 0.58, -4.62);
      hyd.castShadow = true;
      group.add(hyd);
      const cap = new THREE.Mesh(sphere1, hydrantCapMat);
      cap.scale.set(0.32, 0.2, 0.32);
      cap.position.set(hydX, 0.96, -4.62);
      group.add(cap);
    }

    // Trash can
    const canX = -CHUNK_WIDTH / 2 + 3.0 + seededRand(seedBase + 460) * (CHUNK_WIDTH - 6);
    if (sidewalkEdge.tryReserve(canX, 0.32, 0.3)) {
      const can = new THREE.Mesh(cyl1, trashMat);
      can.scale.set(0.46, 0.78, 0.46);
      can.position.set(canX, 0.62, -4.78);
      can.castShadow = true;
      group.add(can);
    }

    // Blue mailbox
    const mailX = -CHUNK_WIDTH / 2 + 2.5 + seededRand(seedBase + 471) * (CHUNK_WIDTH - 5);
    if (seededRand(seedBase + 470) > 0.35 && sidewalkEdge.tryReserve(mailX, 0.36, 0.35)) {
      addScaledBox(group, 0.52, 0.96, 0.48, mailboxMat, mailX, 0.71, -4.78, true);
      const top = new THREE.Mesh(cyl1, mailboxMat);
      top.rotation.z = Math.PI / 2;
      top.scale.set(0.48, 0.52, 0.52);
      top.position.set(mailX, 1.19, -4.78);
      group.add(top);
    }

    // Street sign / stop sign
    const signX = -CHUNK_WIDTH / 2 + 4.0 + seededRand(seedBase + 491) * (CHUNK_WIDTH - 8);
    if (sidewalkEdge.tryReserve(signX, 0.35, 0.3)) {
      const sp = new THREE.Mesh(cyl1, signPostMat);
      sp.scale.set(0.08, 2.8, 0.08);
      sp.position.set(signX, 1.62, -4.58);
      group.add(sp);
      const isStop = seededRand(seedBase + 492) > 0.5;
      addScaledBox(group, isStop ? 0.56 : 1.05, isStop ? 0.56 : 0.28, 0.06, isStop ? signRedMat : signGreenMat, signX, 2.95, -4.58);
    }

    // Traffic cones near curb (strictly outside combat lane z = -3.78, clear of cars)
    const coneX = -CHUNK_WIDTH / 2 + 3.0 + seededRand(seedBase + 511) * (CHUNK_WIDTH - 6);
    if (seededRand(seedBase + 510) > 0.45 && curbCars.tryReserve(coneX, 0.75, 0.2)) {
      [0, 0.65].forEach((off) => {
        const cone = new THREE.Mesh(cone1, coneMat);
        cone.scale.set(0.32, 0.52, 0.32);
        cone.position.set(coneX + off, 0.26, -3.78);
        cone.castShadow = true;
        group.add(cone);
        const stripe = new THREE.Mesh(cone1, coneStripeMat);
        stripe.scale.set(0.2, 0.14, 0.2);
        stripe.position.set(coneX + off, 0.34, -3.78);
        group.add(stripe);
      });
    }

    // Storefront edge props: bench, newspaper boxes, crates/boxes (non-overlapping!)
    const benchX = -6.0 + seededRand(seedBase + 520) * 12.0;
    if (storefrontEdge.tryReserve(benchX, 0.9, 0.4)) {
      group.add(createBench(benchX, -6.58));
    }
    const newsX = -CHUNK_WIDTH / 2 + 4.0 + seededRand(seedBase + 481) * (CHUNK_WIDTH - 8);
    if (storefrontEdge.tryReserve(newsX, 0.65, 0.35)) {
      addScaledBox(group, 0.44, 0.88, 0.4, getLambertMat(0x2d6a9f), newsX - 0.24, 0.67, -6.55, true);
      addScaledBox(group, 0.44, 0.88, 0.4, getLambertMat(0xd6453a), newsX + 0.28, 0.67, -6.55, true);
    }
    const crateX = -CHUNK_WIDTH / 2 + 3.0 + seededRand(seedBase + 501) * (CHUNK_WIDTH - 6);
    if (storefrontEdge.tryReserve(crateX, 0.65, 0.35)) {
      addScaledBox(group, 0.65, 0.6, 0.65, crateMat, crateX, 0.53, -6.62, true);
      addScaledBox(group, 0.5, 0.42, 0.5, cardboardMat, crateX + 0.12, 1.04, -6.62, true);
    }

    // Sculpted Pixel-Art Sidewalk Spectators (non-overlapping!)
    const specCount = 3 + Math.floor(seededRand(seedBase + 550) * 3);
    for (let sp = 0; sp < specCount; sp++) {
      const spx = -CHUNK_WIDTH / 2 + 2.2 + seededRand(seedBase + 551 + sp * 7) * (CHUNK_WIDTH - 4.4);
      if (!sidewalkSpec.tryReserve(spx, 0.55, 0.35)) continue;
      const spz = -5.18 - seededRand(seedBase + 552 + sp * 7) * 0.4;
      const style = CIVILIAN_STYLES[Math.floor(seededRand(seedBase + 560 + sp * 11) * CIVILIAN_STYLES.length)];
      const skinIdx = Math.floor(seededRand(seedBase + 561 + sp * 11) * 5);
      const rig = createCivilianRig(style, skinIdx, 0.9 + seededRand(seedBase + 562 + sp * 11) * 0.12);
      rig.root.position.set(spx, 0.23, spz);
      group.add(rig.root);
      animatedRefs.spectators.push({
        rig,
        excited: seededRand(seedBase + 563 + sp * 11) > 0.45,
        speed: 2.5 + seededRand(seedBase + 564 + sp * 11) * 2.2,
        phase: seededRand(seedBase + 565 + sp * 11) * Math.PI * 2
      });
    }

    // Walking sculpted civilian along the main sidewalk walk lane (z = -5.85)
    {
      const style = CIVILIAN_STYLES[Math.floor(seededRand(seedBase + 580) * CIVILIAN_STYLES.length)];
      const dir = seededRand(seedBase + 581) > 0.5 ? 1 : -1;
      const rig = createCivilianRig(style, Math.abs(chunkIdx) + 2, 0.92);
      rig.root.position.set(0, 0.23, -5.85);
      rig.root.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      group.add(rig.root);
      animatedRefs.walkers.push({
        rig,
        dir,
        speed: 1.05 + seededRand(seedBase + 582) * 0.55,
        minX: -CHUNK_WIDTH / 2 + 1.0,
        maxX: CHUNK_WIDTH / 2 - 1.0,
        phase: seededRand(seedBase + 583) * Math.PI * 2
      });
    }

    // =====================================================================
    // LAYER 3: Full Second Street & Mid-Ground City Block (z = -13.5..-33.5)
    // =====================================================================
    // Near sidewalk of second street
    addScaledBox(group, CHUNK_WIDTH, 0.34, 2.2, sidewalkMat, 0, 0.05, -14.4, false, true);
    addScaledBox(group, CHUNK_WIDTH, 0.36, 0.32, curbMat, 0, 0.08, -15.45, false, true);

    // Full 2-lane secondary asphalt road (z = -15.5..-22.5)
    addScaledBox(group, CHUNK_WIDTH, 0.24, 7.2, backAsphaltMat, 0, -0.12, -19.0, false, true);
    for (let lx = -CHUNK_WIDTH / 2 + 2.0; lx < CHUNK_WIDTH / 2; lx += 4.8) {
      addScaledBox(group, 2.35, 0.016, 0.2, roadLineMat, lx, 0.008, -19.0);
    }

    // Far sidewalk of second street
    addScaledBox(group, CHUNK_WIDTH, 0.36, 0.32, curbMat, 0, 0.08, -22.55, false, true);
    addScaledBox(group, CHUNK_WIDTH, 0.34, 2.8, sidewalkMat, 0, 0.05, -23.85, false, true);

    // Street trees along the far sidewalk of the second street
    [-7.5, 1.5, 9.0].forEach((ftx, fi) => {
      group.add(createTree(seedBase + 620 + fi * 13, ftx, -23.5, animatedRefs, 0.92));
    });

    // Walking civilian along the second street near sidewalk (z = -14.6)
    {
      const style = CIVILIAN_STYLES[Math.floor(seededRand(seedBase + 640) * CIVILIAN_STYLES.length)];
      const dir = seededRand(seedBase + 641) > 0.5 ? 1 : -1;
      const rig = createCivilianRig(style, Math.abs(chunkIdx) + 4, 0.9);
      rig.root.position.set(-4.0, 0.22, -14.6);
      rig.root.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      group.add(rig.root);
      animatedRefs.walkers.push({
        rig,
        dir,
        speed: 1.2 + seededRand(seedBase + 642) * 0.45,
        minX: -CHUNK_WIDTH / 2 + 1.0,
        maxX: CHUNK_WIDTH / 2 - 1.0,
        phase: seededRand(seedBase + 643) * Math.PI * 2
      });
    }

    // Mid-ground row of detailed buildings across the second street (z = -25.0..-33.0)
    let mbx = -CHUNK_WIDTH / 2 + 0.2;
    let mbIdx = 0;
    while (mbx < CHUNK_WIDTH / 2 - 3.0) {
      const mr1 = seededRand(seedBase + 700 + mbIdx * 11);
      const mr2 = seededRand(seedBase + 701 + mbIdx * 11);
      const mr3 = seededRand(seedBase + 702 + mbIdx * 11);
      const mr4 = seededRand(seedBase + 703 + mbIdx * 11);
      const mw = Math.min((CHUNK_WIDTH / 2) - mbx, 5.4 + mr1 * 3.2);
      if (mw < 3.6) break;

      buildDetailedBuilding(group, {
        x: mbx + mw / 2,
        width: mw,
        depth: 5.5,
        frontZ: -25.0,
        floors: 5 + Math.floor(mr2 * 4),
        groundH: 2.8,
        floorH: 2.1,
        brickHex: brickPalette[Math.floor(mr3 * brickPalette.length) % brickPalette.length],
        brickVariant: mbIdx + 1,
        trimHex: trimPalette[Math.floor(mr4 * trimPalette.length) % trimPalette.length],
        awningHex: awningPalette[Math.floor(mr2 * awningPalette.length) % awningPalette.length],
        signIdx: mbIdx,
        isMidground: true
      }, seedBase + 720 + mbIdx * 19, animatedRefs);

      mbx += mw + 1.2 + mr4 * 1.4;
      mbIdx++;
    }

    // =====================================================================
    // LAYER 4: Grounded Horizon Base & Textured Distant Skyline
    // =====================================================================
    addScaledBox(group, CHUNK_WIDTH + 0.2, 0.3, 28.0, horizonGroundMat, 0, -0.15, -45.0);

    for (let s = 0; s < 5; s++) {
      const sr1 = seededRand(seedBase + 800 + s * 11);
      const sr2 = seededRand(seedBase + 801 + s * 11);
      const sr3 = seededRand(seedBase + 802 + s * 11);
      const sw = 4.5 + sr1 * 4.2;
      const sh = 18 + sr2 * 22;
      const sx = -CHUNK_WIDTH / 2 + 2.2 + s * 4.9 + (sr3 - 0.5) * 1.2;
      const sz = -37 - sr3 * 12;
      const mat = sr2 > 0.45 ? skylineNearMat : skylineFarMat;
      addScaledBox(group, sw, sh, 4.8, mat, sx, sh / 2 - 0.2, sz);
      // Stepped skyscraper crown & spire
      if (sr1 > 0.45) {
        addScaledBox(group, sw * 0.68, 3.6, 3.2, mat, sx, sh + 1.6, sz);
        addScaledBox(group, 0.22, 4.5, 0.22, ironMat, sx, sh + 5.4, sz);
      }
    }

    group.userData.animatedRefs = animatedRefs;
    return group;
  }

  // -----------------------------------------------------------------------
  // Global Ambient Systems (Traffic on Second Street, Clouds, Birds, Litter)
  // -----------------------------------------------------------------------
  const cloudsGroup = new THREE.Group();
  const clouds = [];
  for (let i = 0; i < 12; i++) {
    const cg = new THREE.Group();
    const s1 = seededRand(900 + i * 7);
    const s2 = seededRand(901 + i * 7);
    const s3 = seededRand(902 + i * 7);
    const puffs = [
      [0, 0, 0, 3.6 + s1 * 2.2, 1.4 + s2 * 0.5, 1.8],
      [-2.1, -0.25, 0.2, 2.5, 1.15, 1.5],
      [2.2, -0.2, -0.1, 2.7, 1.2, 1.5],
      [0.6, 0.72, 0.1, 2.1, 1.05, 1.4]
    ];
    puffs.forEach(([px, py, pz, sx, sy, sz]) => {
      const p = new THREE.Mesh(sphere1, cloudMat);
      p.scale.set(sx, sy, sz);
      p.position.set(px, py, pz);
      cg.add(p);
    });
    const startX = -48 + i * 8.5 + (s3 - 0.5) * 3.0;
    const startY = 13.0 + s2 * 7.0;
    const startZ = -26 - s1 * 20;
    cg.position.set(startX, startY, startZ);
    cloudsGroup.add(cg);
    clouds.push({ group: cg, speed: 0.42 + s2 * 0.5, baseY: startY, phase: s3 * Math.PI * 2 });
  }
  scene.add(cloudsGroup);

  // Flocking City Pigeons
  const birdsGroup = new THREE.Group();
  const birdFlocks = [];
  const wingGeo = new THREE.PlaneGeometry(0.32, 0.14);
  for (let fi = 0; fi < 3; fi++) {
    const members = [];
    for (let bi = 0; bi < 4; bi++) {
      const bird = new THREE.Group();
      const wingL = new THREE.Mesh(wingGeo, birdMat);
      wingL.position.x = -0.15;
      const wingR = new THREE.Mesh(wingGeo, birdMat);
      wingR.position.x = 0.15;
      bird.add(wingL);
      bird.add(wingR);
      bird.rotation.x = -0.35;
      birdsGroup.add(bird);
      members.push({
        bird, wingL, wingR,
        offX: (bi - 1.5) * 0.9,
        offY: (bi % 2) * 0.45,
        offZ: ((bi * 1.3) % 2 - 0.5) * 0.8,
        flapSpeed: 10.5 + bi * 1.4,
        phase: bi * 1.3 + fi
      });
    }
    birdFlocks.push({
      x: -22 + fi * 20,
      y: 8.2 + fi * 1.6,
      z: -6.5 - fi * 4.5,
      speed: (fi % 2 === 0 ? 1 : -1) * (3.6 + fi * 0.65),
      members
    });
  }
  scene.add(birdsGroup);

  // Blowing street litter / leaves along back gutter
  const litterGroup = new THREE.Group();
  const blowingLitter = [];
  for (let li = 0; li < 10; li++) {
    const isLeaf = li % 2 === 0;
    const mat = isLeaf ? foliageMats[li % foliageMats.length] : paperLitterMat;
    const mesh = new THREE.Mesh(box1, mat);
    mesh.scale.set(isLeaf ? 0.14 : 0.2, 0.025, isLeaf ? 0.1 : 0.15);
    const z = -3.62 - (li % 3) * 0.48;
    mesh.position.set(-18 + li * 3.8, 0.14, z);
    litterGroup.add(mesh);
    blowingLitter.push({ mesh, baseZ: z, speed: 1.7 + (li % 4) * 0.55, phase: li * 0.9 });
  }
  scene.add(litterGroup);

  // Animated Two-Way Traffic on the Second Street (z = -17.3 eastbound, z = -20.6 westbound)
  const backTrafficGroup = new THREE.Group();
  const backCars = [];
  const trafficSpecs = [
    { kind: 'sedan', color: 0xdcc991, dir: 1,  z: -17.3, x: -24, speed: 5.8 },
    { kind: 'taxi',  color: 0xf4c430, dir: 1,  z: -17.3, x: 4,   speed: 6.4 },
    { kind: 'van',   color: 0xebeef0, dir: 1,  z: -17.3, x: 30,  speed: 5.1 },
    { kind: 'hatch', color: 0x547aa5, dir: -1, z: -20.6, x: -18, speed: -6.1 },
    { kind: 'sedan', color: 0xb84a45, dir: -1, z: -20.6, x: 10,  speed: -5.5 },
    { kind: 'taxi',  color: 0xf4c430, dir: -1, z: -20.6, x: 34,  speed: -6.6 }
  ];
  trafficSpecs.forEach((sp) => {
    const { group: car, wheels } = createVehicle(sp.kind, sp.color, sp.dir);
    car.position.set(sp.x, 0, sp.z);
    backTrafficGroup.add(car);
    backCars.push({ group: car, wheels, speed: sp.speed });
  });
  scene.add(backTrafficGroup);

  // Ghetto Ambient Traffic (muted/rusty beaters) & Tumbling Newspapers/Bags
  const ghettoBackTrafficGroup = new THREE.Group();
  const ghettoBackCars = [];
  const ghettoTrafficSpecs = [
    { kind: 'sedan', color: 0x6e5b48, dir: 1,  z: -17.3, x: -24, speed: 5.2 },
    { kind: 'hatch', color: 0x5a6369, dir: 1,  z: -17.3, x: 4,   speed: 5.9 },
    { kind: 'van',   color: 0x63605c, dir: 1,  z: -17.3, x: 30,  speed: 4.8 },
    { kind: 'sedan', color: 0x7a3b34, dir: -1, z: -20.6, x: -18, speed: -5.4 },
    { kind: 'taxi',  color: 0xa68932, dir: -1, z: -20.6, x: 10,  speed: -5.8 },
    { kind: 'hatch', color: 0x4b5c49, dir: -1, z: -20.6, x: 34,  speed: -6.0 }
  ];
  ghettoTrafficSpecs.forEach((sp) => {
    const { group: car, wheels } = createBeaterVehicle(sp.kind, sp.color, sp.dir, false);
    car.position.set(sp.x, 0, sp.z);
    ghettoBackTrafficGroup.add(car);
    ghettoBackCars.push({ group: car, wheels, speed: sp.speed });
  });
  ghettoBackTrafficGroup.visible = currentDistrict === 'ghetto';
  scene.add(ghettoBackTrafficGroup);

  const ghettoLitterGroup = new THREE.Group();
  const ghettoBlowingLitter = [];
  for (let li = 0; li < 16; li++) {
    const isBag = li % 3 === 0;
    const mat = isBag ? trashBagDarkMat : (li % 3 === 1 ? paperLitterMat : cardboardMat);
    const mesh = new THREE.Mesh(box1, mat);
    mesh.scale.set(isBag ? 0.24 : 0.22, isBag ? 0.08 : 0.025, isBag ? 0.18 : 0.16);
    const z = li % 2 === 0 ? (-4.02 - (li % 3) * 0.42) : (3.95 + (li % 3) * 0.24);
    mesh.position.set(-20 + li * 2.6, 0.14, z);
    ghettoLitterGroup.add(mesh);
    ghettoBlowingLitter.push({ mesh, baseZ: z, speed: 1.9 + (li % 4) * 0.65, phase: li * 0.7 });
  }
  ghettoLitterGroup.visible = currentDistrict === 'ghetto';
  scene.add(ghettoLitterGroup);

  backTrafficGroup.visible = currentDistrict === 'city';
  litterGroup.visible = currentDistrict === 'city';

  // Warehouse Ambient Systems: Second-Aisle Forklifts & Sunlit Dust Motes
  const warehouseBackTrafficGroup = new THREE.Group();
  const warehouseBackCars = [];
  const whTrafficSpecs = [
    { color: 0xe8a820, dir: 1,  z: -17.3, x: -24, speed: 4.9 },
    { color: 0xd96b1f, dir: 1,  z: -17.3, x: 4,   speed: 5.4 },
    { color: 0x3b6e8c, dir: 1,  z: -17.3, x: 30,  speed: 4.6 },
    { color: 0xc7921e, dir: -1, z: -20.6, x: -18, speed: -5.2 },
    { color: 0xe8a820, dir: -1, z: -20.6, x: 10,  speed: -5.6 },
    { color: 0x8f3a2e, dir: -1, z: -20.6, x: 34,  speed: -4.8 }
  ];
  whTrafficSpecs.forEach((sp) => {
    const { group: fk, wheels } = createWarehouseForklift(sp.color, sp.dir);
    fk.position.set(sp.x, 0, sp.z);
    warehouseBackTrafficGroup.add(fk);
    warehouseBackCars.push({ group: fk, wheels, speed: sp.speed });
  });
  warehouseBackTrafficGroup.visible = currentDistrict === 'warehouse';
  scene.add(warehouseBackTrafficGroup);

  const warehouseDustGroup = new THREE.Group();
  const warehouseDustMotes = [];
  for (let di = 0; di < 24; di++) {
    const mesh = new THREE.Mesh(box1, dustMoteMat);
    mesh.scale.set(0.08, 0.08, 0.08);
    const x = -22 + di * 1.9;
    const y = 1.6 + seededRand(di * 13 + 7) * 6.5;
    const z = -2.5 - seededRand(di * 17 + 3) * 14.0;
    mesh.position.set(x, y, z);
    warehouseDustGroup.add(mesh);
    warehouseDustMotes.push({
      mesh,
      baseY: y,
      speedX: 0.25 + seededRand(di * 19) * 0.4,
      phase: seededRand(di * 23) * Math.PI * 2
    });
  }
  warehouseDustGroup.visible = currentDistrict === 'warehouse';
  scene.add(warehouseDustGroup);

  // Sewer Ambient Systems: Back-Canal Maintenance Skiffs & Rising Toxic Mist Motes
  const sewerBackTrafficGroup = new THREE.Group();
  const sewerBackCarts = [];
  const swTrafficSpecs = [
    { color: 0x4f785a, dir: 1,  z: -17.3, x: -20, speed: 4.5 },
    { color: 0x7a8a38, dir: -1, z: -20.6, x: 10,  speed: -4.8 },
    { color: 0x3b635e, dir: 1,  z: -17.3, x: 26,  speed: 4.2 }
  ];
  swTrafficSpecs.forEach((sp) => {
    const sk = new THREE.Group();
    const body = new THREE.Mesh(box1, getLambertMat(sp.color));
    body.scale.set(2.5, 0.45, 1.15);
    body.position.y = 0.42;
    const cab = new THREE.Mesh(box1, sewerRustMat);
    cab.scale.set(0.65, 0.58, 1.05);
    cab.position.set(0.75 * sp.dir, 0.85, 0);
    const tank = new THREE.Mesh(cyl1, sewerDrumMat);
    tank.rotation.z = Math.PI / 2;
    tank.scale.set(0.8, 1.25, 0.8);
    tank.position.set(-0.5 * sp.dir, 0.9, 0);
    const glow = new THREE.Mesh(box1, sewerOozeMat);
    glow.scale.set(0.9, 0.1, 0.86);
    glow.position.set(-0.5 * sp.dir, 0.92, 0);
    const lamp = new THREE.Mesh(box1, sewerLampGlowMat);
    lamp.scale.set(0.14, 0.18, 0.36);
    lamp.position.set(1.12 * sp.dir, 0.86, 0);
    const wheels = [];
    [-0.8, 0.8].forEach((wx) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.24, 0.6);
      const wm = new THREE.Mesh(cyl1, ironMat);
      wm.rotation.x = Math.PI / 2;
      wm.scale.set(0.46, 0.16, 0.46);
      wg.add(wm);
      sk.add(wg);
      wheels.push(wg);
    });
    sk.add(body, cab, tank, glow, lamp);
    sk.position.set(sp.x, 0, sp.z);
    sewerBackTrafficGroup.add(sk);
    sewerBackCarts.push({ group: sk, wheels, speed: sp.speed });
  });
  sewerBackTrafficGroup.visible = currentDistrict === 'sewer';
  scene.add(sewerBackTrafficGroup);

  const sewerMistGroup = new THREE.Group();
  const sewerMistMotes = [];
  for (let mi = 0; mi < 26; mi++) {
    const mesh = new THREE.Mesh(box1, sewerMistMoteMat);
    mesh.scale.set(0.1, 0.1, 0.1);
    const x = -22 + mi * 1.8;
    const y = 0.6 + seededRand(mi * 17 + 5) * 6.2;
    const z = -2.0 - seededRand(mi * 19 + 3) * 15.0;
    mesh.position.set(x, y, z);
    sewerMistGroup.add(mesh);
    sewerMistMotes.push({
      mesh,
      baseY: y,
      speedX: 0.35 + seededRand(mi * 13) * 0.45,
      phase: seededRand(mi * 29) * Math.PI * 2
    });
  }
  sewerMistGroup.visible = currentDistrict === 'sewer';
  scene.add(sewerMistGroup);

  // Rail Ambient Systems: Two-Way Background Freight Trains & Tunnel Amber Sparks
  const railBackTrainsGroup = new THREE.Group();
  const railBackTrains = [];
  const createBackgroundTrain = (dir, colorHex, x, z) => {
    const train = new THREE.Group();
    const wheels = [];
    const hullMat = getLambertMat(colorHex);
    const carMat = getLambertMat(dir === 1 ? 0x2b5575 : 0x5c6258);
    // Lead locomotive
    addScaledBox(train, 3.6, 0.38, 1.28, ironMat, 1.8 * dir, 0.48, 0);
    addScaledBox(train, 2.6, 1.22, 1.18, hullMat, 1.6 * dir, 1.22, 0);
    addScaledBox(train, 0.12, 0.26, 0.38, headlightMat, 3.1 * dir, 1.15, 0);
    // 2 coupled freight boxcars trailing behind
    for (let ci = 1; ci <= 2; ci++) {
      const ox = -ci * 4.2 * dir + 0.6 * dir;
      addScaledBox(train, 3.8, 1.56, 1.24, carMat, ox, 1.24, 0);
      addScaledBox(train, 3.9, 0.14, 1.32, ironMat, ox, 2.06, 0);
      addScaledBox(train, 0.6, 0.14, 0.24, ironMat, ox + 2.0 * dir, 0.48, 0);
    }
    [-5.0, -1.0, 2.2].forEach((wx) => {
      const wg = new THREE.Group();
      wg.position.set(wx * dir, 0.26, 0.64);
      const wm = new THREE.Mesh(cyl1, steelRailMat);
      wm.rotation.x = Math.PI / 2;
      wm.scale.set(0.5, 0.16, 0.5);
      wg.add(wm);
      train.add(wg);
      wheels.push(wg);
    });
    train.position.set(x, 0, z);
    railBackTrainsGroup.add(train);
    return { group: train, wheels, speed: dir * 10.5 };
  };
  railBackTrains.push(createBackgroundTrain(1, 0x9e302b, -28, -17.3));
  railBackTrains.push(createBackgroundTrain(-1, 0xd99b26, 26, -20.6));
  railBackTrainsGroup.visible = currentDistrict === 'rail';
  scene.add(railBackTrainsGroup);

  const railTunnelSparksGroup = new THREE.Group();
  const railTunnelSparks = [];
  for (let si = 0; si < 24; si++) {
    const mesh = new THREE.Mesh(box1, railSparkMoteMat);
    mesh.scale.set(0.08, 0.08, 0.08);
    const x = -22 + si * 1.9;
    const y = 1.2 + seededRand(si * 11 + 3) * 6.4;
    const z = -2.0 - seededRand(si * 19 + 5) * 14.0;
    mesh.position.set(x, y, z);
    railTunnelSparksGroup.add(mesh);
    railTunnelSparks.push({
      mesh,
      baseY: y,
      speedX: 0.45 + seededRand(si * 13) * 0.5,
      phase: seededRand(si * 23) * Math.PI * 2
    });
  }
  railTunnelSparksGroup.visible = currentDistrict === 'rail';
  scene.add(railTunnelSparksGroup);

  // -----------------------------------------------------------------------
  // Public Update Loop (Chunk Streaming + Ambient Micro-Animations)
  // -----------------------------------------------------------------------
  function update(centerX, dt = 0.016, timeSec = null) {
    if (timeSec !== null) lastTimeSec = timeSec;
    else lastTimeSec += dt;
    const t = lastTimeSec;

    const centerChunk = Math.floor(centerX / CHUNK_WIDTH);
    for (let c = centerChunk - 2; c <= centerChunk + 2; c++) {
      if (!stageChunks.has(c)) {
        const chunk = createStageChunk(c);
        scene.add(chunk);
        stageChunks.set(c, chunk);
      }
    }
    for (const [cIdx, chunk] of stageChunks.entries()) {
      if (Math.abs(cIdx - centerChunk) > 3) {
        chunk.userData.animatedRefs = null;
        scene.remove(chunk);
        stageChunks.delete(cIdx);
      }
    }

    // Per-chunk micro-animations
    for (const chunk of stageChunks.values()) {
      const refs = chunk.userData.animatedRefs;
      if (!refs) continue;

      for (let i = 0; i < refs.swayers.length; i++) {
        const s = refs.swayers[i];
        s.obj.rotation.z = s.baseRotZ + Math.sin(t * s.speed + s.phase) * s.amp;
      }

      for (let i = 0; i < refs.wires.length; i++) {
        const w = refs.wires[i];
        w.line.position.y = w.baseY + Math.sin(t * w.speed + w.phase) * w.amp;
      }

      // Sculpted civilian spectators / loitering street thugs
      for (let i = 0; i < refs.spectators.length; i++) {
        const sp = refs.spectators[i];
        const r = sp.rig;
        const worldX = chunk.position.x + r.root.position.x;
        const dx = centerX - worldX;
        r.root.rotation.y = Math.max(-0.55, Math.min(0.55, dx * 0.08));
        const bounce = Math.abs(Math.sin(t * sp.speed + sp.phase));
        r.hips.position.y = 0.78 + bounce * (sp.isThug ? 0.03 : 0.04);
        if (sp.isThug) {
          // Swaggering shoulder sway & aggressive taunting gestures
          r.torso.rotation.z = Math.sin(t * sp.speed * 0.8 + sp.phase) * 0.08;
          r.armR.rotation.x = -1.6 + Math.sin(t * sp.speed * 1.2 + sp.phase) * 0.55;
          r.armL.rotation.x = -0.75 + Math.cos(t * sp.speed * 1.1 + sp.phase) * 0.28;
        } else if (sp.excited) {
          r.armR.rotation.x = -2.2 + Math.sin(t * sp.speed * 1.4 + sp.phase) * 0.42;
          r.armL.rotation.x = -0.6 + Math.cos(t * sp.speed + sp.phase) * 0.25;
        } else {
          r.armR.rotation.x = Math.sin(t * sp.speed * 0.7 + sp.phase) * 0.14;
          r.armL.rotation.x = -Math.sin(t * sp.speed * 0.7 + sp.phase) * 0.14;
        }
      }

      // Homeless NPCs (warming hands by burn barrel / seated nodding at shelter)
      if (refs.homeless) {
        for (let i = 0; i < refs.homeless.length; i++) {
          const hm = refs.homeless[i];
          const r = hm.rig;
          if (hm.mode === 'warming') {
            const rub = Math.sin(t * hm.speed * 2.2 + hm.phase);
            r.armL.rotation.x = -1.05 + rub * 0.12;
            r.armR.rotation.x = -1.05 - rub * 0.12;
            r.torso.rotation.x = 0.14 + Math.sin(t * 1.2 + hm.phase) * 0.04;
            r.head.rotation.x = 0.08;
          } else {
            r.torso.rotation.x = 0.16 + Math.sin(t * 1.1 + hm.phase) * 0.05;
            r.head.rotation.x = 0.14 + Math.sin(t * 0.8 + hm.phase) * 0.06;
          }
        }
      }

      // Flickering burn barrel flames
      if (refs.flames) {
        for (let i = 0; i < refs.flames.length; i++) {
          const fl = refs.flames[i];
          const flick = 0.78 + Math.abs(Math.sin(t * fl.speed + fl.phase)) * 0.48;
          const sy = fl.baseSy * flick;
          const sx = fl.baseSx * (0.9 + Math.sin(t * fl.speed * 1.3 + fl.phase) * 0.14);
          fl.mesh.scale.set(sx, sy, sx);
          fl.mesh.position.y = fl.baseY + sy * 0.45;
        }
      }

      // Walking sculpted civilians & homeless cart-pushers with natural stride
      for (let i = 0; i < refs.walkers.length; i++) {
        const wk = refs.walkers[i];
        const r = wk.rig;
        r.root.position.x += wk.dir * wk.speed * dt;
        if (r.root.position.x > wk.maxX) {
          r.root.position.x = wk.maxX;
          wk.dir = -1;
          r.root.rotation.y = -Math.PI / 2;
        } else if (r.root.position.x < wk.minX) {
          r.root.position.x = wk.minX;
          wk.dir = 1;
          r.root.rotation.y = Math.PI / 2;
        }
        const stride = Math.sin(t * wk.speed * 4.8 + wk.phase);
        r.legL.rotation.x = stride * 0.48;
        r.legR.rotation.x = -stride * 0.48;
        if (wk.pushingCart) {
          r.armL.rotation.x = -1.25 + stride * 0.06;
          r.armR.rotation.x = -1.25 - stride * 0.06;
          r.torso.rotation.x = 0.14;
        } else {
          r.armL.rotation.x = -stride * 0.36;
          r.armR.rotation.x = stride * 0.36;
        }
        r.hips.position.y = 0.78 + Math.abs(stride) * 0.032;
      }

      // Rising steam puffs
      for (let i = 0; i < refs.steamPuffs.length; i++) {
        const pf = refs.steamPuffs[i];
        pf.progress = (pf.progress + dt * pf.speed) % 1;
        const p = pf.progress;
        pf.mesh.position.set(pf.driftX * p + Math.sin(t * 2 + i) * 0.08, p * pf.maxH, 0);
        const s = (0.35 + p * 0.95) * pf.scaleBase;
        pf.mesh.scale.setScalar(s);
        pf.mat.opacity = Math.sin(p * Math.PI) * 0.48;
      }

      // Shimmering toxic sludge waterfalls
      if (refs.waterfalls) {
        for (let i = 0; i < refs.waterfalls.length; i++) {
          const wf = refs.waterfalls[i];
          const pulse = 0.88 + Math.sin(t * wf.speed + wf.phase) * 0.18;
          wf.mesh.scale.x = wf.baseSx * pulse;
          wf.splash.scale.x = 1.05 + Math.cos(t * wf.speed * 1.2 + wf.phase) * 0.18;
          wf.splash.scale.z = 0.68 + Math.sin(t * wf.speed * 1.1 + wf.phase) * 0.12;
        }
      }

      // Rotating 3D tunnel exhaust fans
      if (refs.fans) {
        for (let i = 0; i < refs.fans.length; i++) {
          const fn = refs.fans[i];
          fn.rotor.rotation.z += dt * fn.speed;
        }
      }

      // Alternating blinking red railroad crossing warning lights
      if (refs.blinkers) {
        for (let i = 0; i < refs.blinkers.length; i++) {
          const bl = refs.blinkers[i];
          const on = Math.sin(t * bl.speed + bl.phase) > 0;
          bl.mat.color.setHex(on ? 0xff3b2a : 0x42100d);
        }
      }
    }

    // Global drifting clouds
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.group.position.x += c.speed * dt;
      c.group.position.y = c.baseY + Math.sin(t * 0.35 + c.phase) * 0.18;
      if (c.group.position.x > centerX + 58) c.group.position.x = centerX - 58;
      if (c.group.position.x < centerX - 58) c.group.position.x = centerX + 58;
    }

    // Global flocking birds
    for (let fi = 0; fi < birdFlocks.length; fi++) {
      const fl = birdFlocks[fi];
      fl.x += fl.speed * dt;
      if (fl.x > centerX + 34) fl.x = centerX - 34;
      if (fl.x < centerX - 34) fl.x = centerX + 34;
      for (let bi = 0; bi < fl.members.length; bi++) {
        const m = fl.members[bi];
        const bob = Math.sin(t * 2.4 + m.phase) * 0.25;
        m.bird.position.set(fl.x + m.offX, fl.y + m.offY + bob, fl.z + m.offZ);
        const flap = Math.sin(t * m.flapSpeed + m.phase) * 0.72;
        m.wingL.rotation.z = flap;
        m.wingR.rotation.z = -flap;
      }
    }

    // Global blowing street litter/leaves
    for (let li = 0; li < blowingLitter.length; li++) {
      const bl = blowingLitter[li];
      bl.mesh.position.x += bl.speed * dt;
      bl.mesh.position.y = 0.14 + Math.abs(Math.sin(t * 2.8 + bl.phase)) * 0.4;
      bl.mesh.position.z = bl.baseZ + Math.sin(t * 1.6 + bl.phase) * 0.22;
      bl.mesh.rotation.x += dt * 3.0;
      bl.mesh.rotation.y += dt * 2.2;
      if (bl.mesh.position.x > centerX + 22) bl.mesh.position.x = centerX - 22;
      if (bl.mesh.position.x < centerX - 22) bl.mesh.position.x = centerX + 22;
    }

    // Animated two-way traffic on the second street / freight aisle / sewage canal / back rail
    const activeCars = currentDistrict === 'ghetto'
      ? ghettoBackCars
      : currentDistrict === 'warehouse'
        ? warehouseBackCars
        : currentDistrict === 'sewer'
          ? sewerBackCarts
          : currentDistrict === 'rail'
            ? railBackTrains
            : backCars;
    for (let fc = 0; fc < activeCars.length; fc++) {
      const car = activeCars[fc];
      car.group.position.x += car.speed * dt;
      const wheelRot = (car.speed * dt) / 0.28;
      for (let wi = 0; wi < car.wheels.length; wi++) {
        car.wheels[wi].rotation.z -= Math.abs(wheelRot);
      }
      if (car.group.position.x > centerX + 46) car.group.position.x = centerX - 46;
      if (car.group.position.x < centerX - 46) car.group.position.x = centerX + 46;
    }

    if (currentDistrict === 'rail') {
      const outside = centerX < 25;
      cloudsGroup.visible = stageVisible && outside;
      birdsGroup.visible = stageVisible && outside;
      railTunnelSparksGroup.visible = stageVisible && centerX > 14;
      for (let si = 0; si < railTunnelSparks.length; si++) {
        const sp = railTunnelSparks[si];
        sp.mesh.position.x += sp.speedX * dt;
        sp.mesh.position.y = sp.baseY + Math.sin(t * 1.8 + sp.phase) * 0.4;
        if (sp.mesh.position.x > centerX + 24) sp.mesh.position.x = centerX - 24;
        if (sp.mesh.position.x < centerX - 24) sp.mesh.position.x = centerX + 24;
      }
    }

    if (currentDistrict === 'ghetto') {
      for (let li = 0; li < ghettoBlowingLitter.length; li++) {
        const bl = ghettoBlowingLitter[li];
        bl.mesh.position.x += bl.speed * dt;
        bl.mesh.position.y = 0.14 + Math.abs(Math.sin(t * 3.1 + bl.phase)) * 0.46;
        bl.mesh.position.z = bl.baseZ + Math.sin(t * 1.8 + bl.phase) * 0.22;
        bl.mesh.rotation.x += dt * 3.4;
        bl.mesh.rotation.y += dt * 2.5;
        if (bl.mesh.position.x > centerX + 22) bl.mesh.position.x = centerX - 22;
        if (bl.mesh.position.x < centerX - 22) bl.mesh.position.x = centerX + 22;
      }
    }

    if (currentDistrict === 'warehouse') {
      for (let di = 0; di < warehouseDustMotes.length; di++) {
        const dm = warehouseDustMotes[di];
        dm.mesh.position.x += dm.speedX * dt;
        dm.mesh.position.y = dm.baseY + Math.sin(t * 1.1 + dm.phase) * 0.35;
        if (dm.mesh.position.x > centerX + 24) dm.mesh.position.x = centerX - 24;
        if (dm.mesh.position.x < centerX - 24) dm.mesh.position.x = centerX + 24;
      }
    }

    if (currentDistrict === 'sewer') {
      if (sewerWaterTex) sewerWaterTex.offset.x = (sewerWaterTex.offset.x + dt * 0.35) % 1;
      if (sewerBackWaterTex) sewerBackWaterTex.offset.x = (sewerBackWaterTex.offset.x + dt * 0.25) % 1;
      for (let mi = 0; mi < sewerMistMotes.length; mi++) {
        const mm = sewerMistMotes[mi];
        mm.mesh.position.x += mm.speedX * dt;
        mm.mesh.position.y = mm.baseY + Math.sin(t * 1.5 + mm.phase) * 0.45;
        if (mm.mesh.position.x > centerX + 24) mm.mesh.position.x = centerX - 24;
        if (mm.mesh.position.x < centerX - 24) mm.mesh.position.x = centerX + 24;
      }
    }
  }

  function applyDistrictVisibility() {
    const isCity = currentDistrict === 'city';
    const isGhetto = currentDistrict === 'ghetto';
    const isWarehouse = currentDistrict === 'warehouse';
    const isSewer = currentDistrict === 'sewer';
    const isRail = currentDistrict === 'rail';
    cloudsGroup.visible = stageVisible && !isWarehouse && !isSewer;
    birdsGroup.visible = stageVisible && !isWarehouse && !isSewer;
    leftBarrier.group.visible = stageVisible;
    rightBarrier.group.visible = stageVisible;
    litterGroup.visible = stageVisible && isCity;
    backTrafficGroup.visible = stageVisible && isCity;
    ghettoLitterGroup.visible = stageVisible && isGhetto;
    ghettoBackTrafficGroup.visible = stageVisible && isGhetto;
    warehouseBackTrafficGroup.visible = stageVisible && isWarehouse;
    warehouseDustGroup.visible = stageVisible && isWarehouse;
    sewerBackTrafficGroup.visible = stageVisible && isSewer;
    sewerMistGroup.visible = stageVisible && isSewer;
    railBackTrainsGroup.visible = stageVisible && isRail;
    railTunnelSparksGroup.visible = stageVisible && isRail;
  }

  function setTheme(theme, levelId = 1) {
    currentTheme = theme;
    currentDistrict = theme.district || 'city';
    const isGhetto = currentDistrict === 'ghetto';
    themeSeedOffset = levelId * 17;
    sessionSalt = Math.floor(Math.random() * 100000);
    asphaltMat.color.setHex(asphaltTex ? 0x9ea3aa : theme.asphalt);
    backAsphaltMat.color.setHex(backRoadTex ? 0x969ca4 : theme.asphalt);
    curbMat.color.setHex(theme.curb);
    sidewalkMat.color.setHex(sidewalkTex ? 0xebe6de : theme.sidewalk);
    fgSidewalkMat.color.setHex(fgSidewalkTex ? 0xe5dfd6 : theme.sidewalk);
    roadLineMat.color.setHex(theme.roadLine);
    cloudMat.color.setHex(isGhetto ? 0xcac6be : 0xffffff);
    cloudMat.opacity = isGhetto ? 0.88 : 0.94;
    applyDistrictVisibility();

    for (const chunk of stageChunks.values()) {
      chunk.userData.animatedRefs = null;
      scene.remove(chunk);
    }
    stageChunks.clear();
    update(0, 0, lastTimeSec);
  }

  // -----------------------------------------------------------------------
  // Subtle Ground-Level Glowing Intermittent Red Line Arena Barriers
  // -----------------------------------------------------------------------
  function createArenaBarrier() {
    const group = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xff2e2e,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xff1e1e,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });

    const spanZ = LANE_MAX_Z - LANE_MIN_Z + 0.6;
    const midZ = (LANE_MIN_Z + LANE_MAX_Z) * 0.5;
    const dashCount = 9;
    for (let i = 0; i < dashCount; i++) {
      const u = dashCount > 1 ? i / (dashCount - 1) : 0.5;
      const pz = midZ - spanZ / 2 + u * spanZ;
      addScaledBox(group, 0.22, 0.008, 0.48, glowMat, 0, 0.018, pz);
      addScaledBox(group, 0.08, 0.012, 0.38, coreMat, 0, 0.026, pz);
    }

    scene.add(group);
    return { group, coreMat, glowMat };
  }

  const leftBarrier = createArenaBarrier();
  const rightBarrier = createArenaBarrier();

  function updateBarriers(timeSec, arenaMinX, arenaMaxX, zoneActive, isFinalZone) {
    const blink = 0.5 + 0.5 * Math.sin(timeSec * 4.5);
    const coreOpacity = 0.24 + blink * 0.42;
    const glowOpacity = 0.07 + blink * 0.15;

    leftBarrier.group.visible = true;
    leftBarrier.group.position.set(arenaMinX - 0.55, 0, 0);
    leftBarrier.coreMat.opacity = coreOpacity;
    leftBarrier.glowMat.opacity = glowOpacity;

    rightBarrier.group.visible = zoneActive || isFinalZone;
    rightBarrier.group.position.set(arenaMaxX + 0.55, 0, 0);
    rightBarrier.coreMat.opacity = coreOpacity;
    rightBarrier.glowMat.opacity = glowOpacity;
  }

  function setVisible(visible) {
    stageVisible = !!visible;
    applyDistrictVisibility();
    for (const chunk of stageChunks.values()) {
      chunk.visible = stageVisible;
    }
  }

  return { update, setTheme, updateBarriers, setVisible };
}
