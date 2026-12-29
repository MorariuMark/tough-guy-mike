// =========================================================================
// Third-Person Martial Arts Camera (Sifu-Style, Pulled Back & Elevated)
// Mouse Orbit | Lock-On | Throwing Crosshair Aim Zoom | Takedown Framing
// =========================================================================
import * as THREE from 'three';
import { normalizeAngle } from './animation.js';

export function createSifuCamera(camera) {
  let orbitYaw = 0;         // Camera behind player looking toward -Z initially
  let orbitPitch = 0.34;    // Elevated angle for clear 360° open-field awareness
  let currentDist = 6.2;
  let currentFov = 50;
  let currentLook = new THREE.Vector3(0, 1.48, 0);
  let currentPos = new THREE.Vector3(0, 3.7, 6.2);
  let manualLookTimer = 0;

  function reset(playerPos, initialYaw = 0) {
    orbitYaw = initialYaw;
    orbitPitch = 0.34;
    currentDist = 6.2;
    currentFov = 50;
    manualLookTimer = 0;
    const px = playerPos ? playerPos.x : 0;
    const py = playerPos ? playerPos.y : 0;
    const pz = playerPos ? playerPos.z : 0;
    currentLook.set(px, py + 1.48, pz);
    const horizDist = Math.cos(orbitPitch) * currentDist;
    const vertOffset = Math.sin(orbitPitch) * currentDist;
    currentPos.set(
      px + Math.sin(orbitYaw) * horizDist,
      py + 1.65 + vertOffset,
      pz + Math.cos(orbitYaw) * horizDist
    );
  }

  function applyMouseDelta(dx, dy) {
    orbitYaw -= dx * 0.0036;
    orbitPitch = Math.max(0.18, Math.min(0.76, orbitPitch + dy * 0.0026));
    manualLookTimer = 1.6;
  }

  function rotateBy(deltaYaw, deltaPitch = 0) {
    orbitYaw += deltaYaw;
    orbitPitch = Math.max(0.18, Math.min(0.76, orbitPitch + deltaPitch));
    manualLookTimer = 0.8;
  }

  // Forward & Right unit vectors on the XZ ground plane from the camera's perspective
  function getCameraForwardXZ() {
    return { x: -Math.sin(orbitYaw), z: -Math.cos(orbitYaw) };
  }

  function getCameraRightXZ() {
    return { x: Math.cos(orbitYaw), z: -Math.sin(orbitYaw) };
  }

  function update(rawDt, {
    player,
    lockedTarget = null,
    aimingActive = false,
    sprinting = false,
    takedownActive = false,
    cameraShake = 0
  }) {
    if (!player) return;

    if (manualLookTimer > 0) manualLookTimer = Math.max(0, manualLookTimer - rawDt);

    // Softly align behind player toward lockedTarget when hard-locked (not while free-aiming)
    if (lockedTarget && lockedTarget.state !== 'DEAD' && !aimingActive) {
      const toEnemyX = lockedTarget.pos.x - player.pos.x;
      const toEnemyZ = lockedTarget.pos.z - player.pos.z;
      if (Math.hypot(toEnemyX, toEnemyZ) > 0.2) {
        const desiredOrbitYaw = Math.atan2(-toEnemyX, -toEnemyZ);
        const diff = normalizeAngle(desiredOrbitYaw - orbitYaw);
        const pull = manualLookTimer > 0 ? 1.6 : 5.4;
        orbitYaw += diff * Math.min(1, pull * rawDt);
      }
    }

    // Dynamic elevated framing targets
    let targetDist = 6.2;
    let targetFov = 50;
    let shoulderOffset = 0.35;
    let lookHeight = 1.48;

    if (takedownActive) {
      targetDist = 4.1;
      targetFov = 42;
      shoulderOffset = 0.55;
      lookHeight = 1.3;
      orbitYaw += rawDt * 0.55;
    } else if (aimingActive) {
      targetDist = 4.35;
      targetFov = 41;
      shoulderOffset = 0.72;
      lookHeight = 1.52;
    } else if (sprinting) {
      targetDist = 6.75;
      targetFov = 53;
      shoulderOffset = 0.32;
    } else if (lockedTarget && lockedTarget.state !== 'DEAD') {
      targetDist = 5.8;
      targetFov = 48;
      shoulderOffset = 0.42;
    }

    currentDist += (targetDist - currentDist) * Math.min(1, 8.5 * rawDt);
    currentFov += (targetFov - currentFov) * Math.min(1, 9.0 * rawDt);
    if (Math.abs(camera.fov - currentFov) > 0.05) {
      camera.fov = currentFov;
      camera.updateProjectionMatrix();
    }

    const right = getCameraRightXZ();
    const desiredLook = new THREE.Vector3(
      player.pos.x + right.x * (aimingActive ? shoulderOffset : shoulderOffset * 0.45),
      player.pos.y + lookHeight,
      player.pos.z + right.z * (aimingActive ? shoulderOffset : shoulderOffset * 0.45)
    );

    if (lockedTarget && lockedTarget.state !== 'DEAD' && !aimingActive) {
      desiredLook.x = desiredLook.x * 0.72 + lockedTarget.pos.x * 0.28;
      desiredLook.z = desiredLook.z * 0.72 + lockedTarget.pos.z * 0.28;
    }

    const horizDist = Math.cos(orbitPitch) * currentDist;
    const vertOffset = Math.sin(orbitPitch) * currentDist;
    const desiredPos = new THREE.Vector3(
      player.pos.x + Math.sin(orbitYaw) * horizDist + right.x * shoulderOffset,
      Math.max(1.25, player.pos.y + 1.65 + vertOffset),
      player.pos.z + Math.cos(orbitYaw) * horizDist + right.z * shoulderOffset
    );

    const smooth = Math.min(1, 13.5 * rawDt);
    currentPos.lerp(desiredPos, smooth);
    currentLook.lerp(desiredLook, Math.min(1, 16.0 * rawDt));

    let shakeX = 0;
    let shakeY = 0;
    let shakeZ = 0;
    let shakeRoll = 0;
    if (cameraShake > 0) {
      shakeX = (Math.random() - 0.5) * cameraShake * 0.55;
      shakeY = (Math.random() - 0.5) * cameraShake * 0.45;
      shakeZ = (Math.random() - 0.5) * cameraShake * 0.45;
      shakeRoll = (Math.random() - 0.5) * cameraShake * 0.035;
    }

    camera.position.set(currentPos.x + shakeX, currentPos.y + shakeY, currentPos.z + shakeZ);
    camera.lookAt(currentLook.x, currentLook.y, currentLook.z);
    camera.rotation.z += shakeRoll;
  }

  return {
    reset,
    applyMouseDelta,
    rotateBy,
    getCameraForwardXZ,
    getCameraRightXZ,
    getOrbitYaw: () => orbitYaw,
    update
  };
}
