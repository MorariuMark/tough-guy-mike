// =========================================================================
// Core physics, arena bounds, collision dimensions, and color palettes
// =========================================================================

export const GRAVITY = 24.5;
export const LANE_MIN_Z = -3.25;
export const LANE_MAX_Z = 3.55;
export const CHUNK_WIDTH = 24;

// Ground locomotion tuning
export const WALK_ACCEL = 30.0;
export const WALK_DECEL = 24.0;
export const BASE_WALK_SPEED = 4.6;
export const BASE_RUN_SPEED = 7.4;

// Rigid-body separation & hurtbox dimensions
export const BODY_SEPARATION_RADIUS = 0.36;
export const BODY_VERTICAL_OVERLAP = 1.35;
export const HURTBOX_STANDING_RADIUS = 0.33;
export const HURTBOX_DOWNED_RADIUS = 0.24;
export const HITBOX_Z_FORGIVENESS = 0.14;

// Anti-infinite juggle cap: max times an enemy can be hit while airborne before forced knockdown
export const MAX_AIR_HITS = 3;

// Anti-click-spam tuning for simple click attacks
export const CLICK_HIT_COOLDOWN = 0.38;
export const CLICK_SPAM_THRESHOLD = 4;
export const CLICK_SPAM_WINDOW = 2.5;

export const PALETTES = {
  player:    { body: 0xc61e1e, accent: 0xffffff, glow: 0x00f5ff, headband: 0x00f5ff },
  brawler:   { body: 0xff4d6d, accent: 0xffbe0b, glow: 0xff2a85, headband: 0xffbe0b },
  kickboxer: { body: 0x38ff7a, accent: 0x00f5ff, glow: 0x38ff7a, headband: 0x00f5ff },
  striker:   { body: 0xffbe0b, accent: 0xff2a85, glow: 0xffbe0b, headband: 0xff2a85 },
  skater:    { body: 0x1fb6aa, accent: 0xff5c8a, glow: 0x00f5ff, headband: 0x00e5ff },
  shielder:  { body: 0xc26a2b, accent: 0xffaa22, glow: 0xff7a1a, headband: 0xffbe0b },
  acrobat:   { body: 0x4b38b3, accent: 0x00f5ff, glow: 0x00f5ff, headband: 0xff2a85 },
  bladesman:  { body: 0x9e1b2d, accent: 0xf4c430, glow: 0xff2a55, headband: 0xffd166 },
  thrower:    { body: 0x5c6638, accent: 0xff6b35, glow: 0xff5a1f, headband: 0xff9f1c },
  boxer:      { body: 0xd93838, accent: 0xffd166, glow: 0xffbe0b, headband: 0xffd166 },
  grappler:   { body: 0x8f2d56, accent: 0xf4a261, glow: 0xff4d6d, headband: 0xf4a261 },
  juggernaut: { body: 0xd98a1c, accent: 0x3b424c, glow: 0xffbe0b, headband: 0xf2be22 },
  toxifier:   { body: 0x99b82c, accent: 0x38ff7a, glow: 0x6bff38, headband: 0x38ff7a },
  lurker:     { body: 0x2f6b57, accent: 0xb8ff38, glow: 0x7aff38, headband: 0xb8ff38 },
  spiker:     { body: 0x3b5978, accent: 0xd99b26, glow: 0xffaa22, headband: 0xc93830 },
  switchman:  { body: 0x2a3b52, accent: 0xffbe0b, glow: 0xff5c38, headband: 0xffbe0b },
  stoker:     { body: 0x3a322e, accent: 0xff6b21, glow: 0xff6b21, headband: 0xd98a2b },
  boss:       { body: 0xb5179e, accent: 0x00f5ff, glow: 0xff2a85, headband: 0xff2a85 }
};

export const BOSS_PALETTES = {
  RAZOR:          { body: 0xd90429, accent: 0xffbe0b, glow: 0xff2a85, headband: 0xffbe0b },
  KENJI:          { body: 0x00b4d8, accent: 0xffffff, glow: 0x00f5ff, headband: 0x38ff7a },
  CRUSHER:        { body: 0xf77f00, accent: 0x3d405b, glow: 0xffbe0b, headband: 0xff2a85 },
  VORTEX:         { body: 0xb5179e, accent: 0x00f5ff, glow: 0xff2a85, headband: 0x00f5ff },
  'LORD VEX':     { body: 0x9b002c, accent: 0xffd166, glow: 0xffbe0b, headband: 0xffd166 },
  'BIG MAC':      { body: 0x7c2d12, accent: 0xf59e0b, glow: 0xff6b35, headband: 0xffd166 },
  'FOREMAN KANE':   { body: 0xd97706, accent: 0xfef08a, glow: 0xffbe0b, headband: 0x38bdf8 },
  'SLUDGE KING':    { body: 0x4ea832, accent: 0xd8ff38, glow: 0x38ff7a, headband: 0xffbe0b },
  'RAILBREAKER':    { body: 0x5c3624, accent: 0xffaa22, glow: 0xff6b21, headband: 0xf2be22 },
  'IRON CONDUCTOR': { body: 0x7a1c28, accent: 0xf4c430, glow: 0xff451a, headband: 0xffd166 }
};
