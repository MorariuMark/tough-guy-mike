// =========================================================================
// Pose Blending, Keyframe Sampling, Angle Normalization & Biomechanical Gait
// =========================================================================
import { GUARD_POSE } from '../config/moves.js';

export const JOINT_KEYS = [
  'hips', 'spine', 'chest', 'head',
  'armL', 'forearmL', 'armR', 'forearmR',
  'thighL', 'shinL', 'footL',
  'thighR', 'shinR', 'footR'
];

export function normalizeAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function lerpPose(a, b, t) {
  const s = t * t * (3 - 2 * t);
  const out = { hipsY: lerp(a.hipsY ?? 0.94, b.hipsY ?? 0.94, s) };
  for (let i = 0; i < JOINT_KEYS.length; i++) {
    const k = JOINT_KEYS[i];
    const va = a[k] || [0, 0, 0];
    const vb = b[k] || [0, 0, 0];
    out[k] = [
      lerp(va[0], vb[0], s),
      lerp(va[1], vb[1], s),
      lerp(va[2], vb[2], s)
    ];
  }
  return out;
}

export function sampleKeyframes(keyframes, normT) {
  if (normT <= keyframes[0].t) return keyframes[0].p;
  for (let i = 0; i < keyframes.length - 1; i++) {
    const k0 = keyframes[i];
    const k1 = keyframes[i + 1];
    if (normT >= k0.t && normT <= k1.t) {
      const localT = (normT - k0.t) / Math.max(0.0001, k1.t - k0.t);
      return lerpPose(k0.p, k1.p, localT);
    }
  }
  return keyframes[keyframes.length - 1].p;
}

export function applyPoseToRig(rig, pose, blend = 1.0) {
  const targetY = pose.hipsY !== undefined ? pose.hipsY : 0.94;
  rig.joints.hips.position.y += (targetY - rig.joints.hips.position.y) * blend;
  for (let i = 0; i < JOINT_KEYS.length; i++) {
    const k = JOINT_KEYS[i];
    const j = rig.joints[k];
    const v = pose[k];
    if (!j || !v) continue;
    j.rotation.x += (v[0] - j.rotation.x) * blend;
    j.rotation.y += (v[1] - j.rotation.y) * blend;
    j.rotation.z += (v[2] - j.rotation.z) * blend;
  }
}

/**
 * Biomechanical speed-driven Walk <-> Run gait cycle.
 * Local rig axes: +Z is forward; negative thigh.x swings leg forward;
 * positive shin.x bends knee backward; negative arm.x swings arm forward;
 * negative forearm.x flexes elbow upward.
 */
export function computeLocomotionPose(phase, runBlend = 0, speedRatio = 1) {
  const rb = Math.max(0, Math.min(1, runBlend));
  const ampScale = Math.max(0.25, Math.min(1.15, speedRatio));
  const s = Math.sin(phase);
  const c = Math.cos(phase);

  // Double-bounce hip bob: lowest at heel-strike/contact, highest at mid-stance
  const bobAmp = lerp(0.04, 0.095, rb) * ampScale;
  const hipsY = 0.95 - bobAmp * (1 - Math.abs(s)) - 0.03 * rb;

  // Pelvic yaw & subtle lateral hip roll
  const hipsYaw = -s * lerp(0.14, 0.24, rb) * ampScale;
  const hipsRoll = s * lerp(0.045, 0.085, rb) * ampScale;

  // Progressive forward athletic lean + stabilized level head
  const spinePitch = lerp(0.08, 0.24, rb) * Math.max(0.5, ampScale);
  const chestPitch = lerp(0.06, 0.16, rb) * Math.max(0.5, ampScale);
  const headPitch = -(spinePitch + chestPitch) * 0.72;

  // Torso counter-twist opposing the hips
  const chestYaw = s * lerp(0.18, 0.36, rb) * ampScale;

  // Thigh swing (negative = forward)
  const thighAmp = lerp(0.54, 0.96, rb) * ampScale;
  const thighBias = -0.08 * rb;
  const thighLX = -s * thighAmp + thighBias;
  const thighRX = s * thighAmp + thighBias;

  // Knee bend: high recovery fold during forward swing-through, nearly straight on contact/stance
  const kneeSwingAmp = lerp(0.75, 1.38, rb) * ampScale;
  const shinLX = 0.1 + kneeSwingAmp * Math.max(0, c) + 0.14 * Math.max(0, -s);
  const shinRX = 0.1 + kneeSwingAmp * Math.max(0, -c) + 0.14 * Math.max(0, s);

  // Ankle pitch: dorsiflex approaching heel-strike, plantarflex pushing off toe
  const footLX = s > 0.3 ? lerp(0, -0.22, Math.min(1, (s - 0.3) / 0.7)) * ampScale
    : s < -0.3 ? lerp(0, 0.34, Math.min(1, (-s - 0.3) / 0.7)) * ampScale : 0;
  const footRX = -s > 0.3 ? lerp(0, -0.22, Math.min(1, (-s - 0.3) / 0.7)) * ampScale
    : -s < -0.3 ? lerp(0, 0.34, Math.min(1, (s - 0.3) / 0.7)) * ampScale : 0;

  // Opposite-phase arm swing: relaxed guard-carry in walk -> energetic pump in run
  const armAmp = lerp(0.46, 0.92, rb) * ampScale;
  const armBaseX = lerp(-0.36, -0.14, rb);
  const armLX = armBaseX + s * armAmp;
  const armRX = armBaseX - s * armAmp;

  // Dynamic elbow bend (bends more on forward swing)
  const elbowBackL = lerp(-0.45, -1.1, rb);
  const elbowFwdL = lerp(-1.05, -1.85, rb);
  const forearmLX = lerp(elbowBackL, elbowFwdL, Math.max(0, -s));
  const forearmRX = lerp(elbowBackL, elbowFwdL, Math.max(0, s));

  // Slight outward shoulder flare during running pump
  const armFlare = lerp(0.14, 0.24, rb);

  return {
    ...GUARD_POSE,
    hipsY,
    hips: [0.04 + 0.06 * rb, hipsYaw, hipsRoll],
    spine: [spinePitch, -hipsYaw * 0.35, -hipsRoll * 0.45],
    chest: [chestPitch, chestYaw, -hipsRoll * 0.35],
    head: [headPitch, -chestYaw * 0.35, 0],
    armL: [armLX, lerp(0.1, 0.08, rb), armFlare],
    forearmL: [forearmLX, 0, 0],
    armR: [armRX, lerp(-0.1, -0.08, rb), -armFlare],
    forearmR: [forearmRX, 0, 0],
    thighL: [thighLX, 0, 0.055],
    shinL: [shinLX, 0, 0],
    footL: [footLX, 0, 0],
    thighR: [thighRX, 0, -0.055],
    shinR: [shinRX, 0, 0],
    footR: [footRX, 0, 0]
  };
}
