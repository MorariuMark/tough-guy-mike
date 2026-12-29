// =========================================================================
// Three.js Retro Pixelated Renderer, Daylight Sky Backdrop & Lighting Setup
// =========================================================================
import * as THREE from 'three';

function hexToCss(hex) {
  return `#${new THREE.Color(hex).getHexString()}`;
}

function createSkyGradientTexture(topHex, midHex, horizonHex) {
  if (typeof document === 'undefined') return null;
  const cvs = document.createElement('canvas');
  cvs.width = 16;
  cvs.height = 128;
  const ctx = cvs.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createLinearGradient(0, 0, 0, cvs.height);
  grad.addColorStop(0.0, hexToCss(topHex));
  grad.addColorStop(0.55, hexToCss(midHex));
  grad.addColorStop(0.88, hexToCss(horizonHex));
  grad.addColorStop(1.0, hexToCss(horizonHex));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cvs.width, cvs.height);
  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

export function createGameScene(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x82c8f7);
  scene.fog = new THREE.Fog(0xcfe8ff, 30, 96);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.35, 130);
  camera.position.set(0, 5.2, 13.8);

  // Follow-camera Daylight Sky Backdrop & Warm Sun Disc
  const skyMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    depthWrite: false,
    fog: false
  });
  const initSkyTex = createSkyGradientTexture(0x5caee8, 0x82c8f7, 0xdff1ff);
  if (initSkyTex) {
    skyMat.map = initSkyTex;
  } else {
    skyMat.color.setHex(0x82c8f7);
  }
  const skyBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(180, 68), skyMat);
  skyBackdrop.position.set(0, 22, -58);
  skyBackdrop.renderOrder = -10;
  scene.add(skyBackdrop);

  const sunGroup = new THREE.Group();
  const sunCore = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff9e2, depthWrite: false, fog: false })
  );
  const sunHalo = new THREE.Mesh(
    new THREE.CircleGeometry(7.2, 20),
    new THREE.MeshBasicMaterial({
      color: 0xffeeb8,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      fog: false
    })
  );
  sunHalo.position.z = -0.1;
  sunGroup.add(sunHalo);
  sunGroup.add(sunCore);
  sunGroup.position.set(18, 22, -55);
  sunGroup.renderOrder = -9;
  scene.add(sunGroup);

  // Calibrated for crisp broad-daylight Three.js r170+ physically-based light units
  const hemiLight = new THREE.HemisphereLight(0xd8f0ff, 0x8d8274, 1.55);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff6e3, 2.35);
  dirLight.position.set(10, 18, 12);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 48;
  const d = 22;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);
  scene.add(dirLight.target);

  // Soft daylight bounce fill lights (preserve exported names & shape)
  const neonCyanLight = new THREE.PointLight(0xfff3d6, 0.35, 28, 1);
  neonCyanLight.position.set(-5, 5.0, -2.5);
  scene.add(neonCyanLight);

  const neonPinkLight = new THREE.PointLight(0xe6f2ff, 0.35, 28, 1);
  neonPinkLight.position.set(5, 5.0, -2.5);
  scene.add(neonPinkLight);

  // Resize renderer to ~420p internal vertical resolution for crisp retro raster pixels
  function resizeRenderer() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const targetH = 420;
    const targetW = Math.max(560, Math.round((w / h) * targetH));
    renderer.setSize(targetW, targetH, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  window.addEventListener('resize', resizeRenderer);
  resizeRenderer();

  function applyThemeLighting(theme) {
    const skyTop = theme.skyTop ?? theme.sky;
    const skyHorizon = theme.skyHorizon ?? theme.fog;
    scene.background.setHex(theme.sky);
    scene.fog.color.setHex(theme.fog);
    scene.fog.near = 30;
    scene.fog.far = 96;

    const nextTex = createSkyGradientTexture(skyTop, theme.sky, skyHorizon);
    if (nextTex) {
      if (skyMat.map) skyMat.map.dispose();
      skyMat.map = nextTex;
      skyMat.color.setHex(0xffffff);
      skyMat.needsUpdate = true;
    } else {
      skyMat.color.setHex(theme.sky);
    }

    hemiLight.color.setHex(theme.hemiSky);
    hemiLight.groundColor.setHex(theme.hemiGround);
    hemiLight.intensity = 1.55;
    dirLight.color.setHex(theme.dirLight);
    dirLight.intensity = 2.35;
    neonCyanLight.color.setHex(theme.lampA);
    neonCyanLight.intensity = 0.35;
    neonPinkLight.color.setHex(theme.lampB);
    neonPinkLight.intensity = 0.35;
  }

  const _tmpBgOut = new THREE.Color();
  const _tmpBgIn = new THREE.Color(0x1c222a);
  const _tmpFogOut = new THREE.Color();
  const _tmpFogIn = new THREE.Color(0x232a33);
  const _tmpHemiSkyOut = new THREE.Color();
  const _tmpHemiSkyIn = new THREE.Color(0x7a8ca3);
  const _tmpHemiGndOut = new THREE.Color();
  const _tmpHemiGndIn = new THREE.Color(0x4f3d2d);
  const _tmpDirOut = new THREE.Color();
  const _tmpDirIn = new THREE.Color(0xffd394);
  const _tmpLampAOut = new THREE.Color();
  const _tmpLampAIn = new THREE.Color(0xffb347);
  const _tmpLampBOut = new THREE.Color();
  const _tmpLampBIn = new THREE.Color(0x6ec6ff);

  function updateDistrictAtmosphere(cameraX, district, theme) {
    if (district !== 'rail' || !theme) return;
    const t = Math.max(0, Math.min(1, (cameraX - 15.0) / 11.0));

    _tmpBgOut.setHex(theme.sky);
    scene.background.copy(_tmpBgOut).lerp(_tmpBgIn, t);

    _tmpFogOut.setHex(theme.fog);
    scene.fog.color.copy(_tmpFogOut).lerp(_tmpFogIn, t);
    scene.fog.near = 30 + (20 - 30) * t;
    scene.fog.far = 96 + (56 - 96) * t;

    _tmpHemiSkyOut.setHex(theme.hemiSky);
    hemiLight.color.copy(_tmpHemiSkyOut).lerp(_tmpHemiSkyIn, t);
    _tmpHemiGndOut.setHex(theme.hemiGround);
    hemiLight.groundColor.copy(_tmpHemiGndOut).lerp(_tmpHemiGndIn, t);
    hemiLight.intensity = 1.55 + (1.08 - 1.55) * t;

    _tmpDirOut.setHex(theme.dirLight);
    dirLight.color.copy(_tmpDirOut).lerp(_tmpDirIn, t);
    dirLight.intensity = 2.35 + (1.55 - 2.35) * t;

    _tmpLampAOut.setHex(theme.lampA);
    neonCyanLight.color.copy(_tmpLampAOut).lerp(_tmpLampAIn, t);
    neonCyanLight.intensity = 0.35 + t * 1.45;

    _tmpLampBOut.setHex(theme.lampB);
    neonPinkLight.color.copy(_tmpLampBOut).lerp(_tmpLampBIn, t);
    neonPinkLight.intensity = 0.35 + t * 0.75;

    skyBackdrop.visible = t < 0.78;
    sunGroup.visible = t < 0.65;
  }

  function set2DSkyVisible(visible) {
    skyBackdrop.visible = !!visible;
    sunGroup.visible = !!visible;
  }

  function updateLights(cameraX) {
    dirLight.position.set(cameraX + 10, 18, 12);
    dirLight.target.position.set(cameraX, 0, 0);
    neonCyanLight.position.set(cameraX - 5, 5.0, -2.5);
    neonPinkLight.position.set(cameraX + 5, 5.0, -2.5);
    skyBackdrop.position.x = cameraX;
    sunGroup.position.x = cameraX + 18;
  }

  function updateLightsAt(x, z) {
    dirLight.position.set(x + 14, 22, z + 12);
    dirLight.target.position.set(x, 0, z);
    dirLight.target.updateMatrixWorld();
    neonCyanLight.position.set(x - 6, 5.5, z - 4);
    neonPinkLight.position.set(x + 6, 5.5, z + 4);
  }

  return {
    renderer,
    scene,
    camera,
    hemiLight,
    dirLight,
    neonCyanLight,
    neonPinkLight,
    applyThemeLighting,
    updateDistrictAtmosphere,
    set2DSkyVisible,
    updateLights,
    updateLightsAt,
    resizeRenderer
  };
}
