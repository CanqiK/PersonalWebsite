import {kit} from './kit.js';
import {hall} from './hall.js';
import {annex,furnish} from './annex.js';
import {staff} from './staff.js';
import {district} from './district.js';
let walk,city;
import {mountOptics} from './optics.js';
let syncOptics;
import * as THREE from 'three';
import { officeFinish, softenCloth } from './office-finish.js?v=night-shift-1';
import { loadOfficeModel } from './office-loader.js?v=night-shift-1';
import { createNightWeather } from './night-weather.js?rev=office-2';
import { createCharacterGlitch } from './character-glitch.js?v=entry-flow-50';
import { createCameraFollow } from './camera-follow.js?v=night-shift-1';
const embedded = new URLSearchParams(location.search).has('embed');
document.documentElement.classList.toggle('embedded', embedded);

const canvas = document.querySelector('#scene');
const stage = document.querySelector('#stage');
const status = document.querySelector('#status');
const metrics = document.querySelector('#metrics');
const calibration = document.querySelector('#calibration');
const lightLevel = document.querySelector('#light-level');
const lightValue = document.querySelector('#light-value');
const motionToggle = document.querySelector('#motion-toggle');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const probes = new URLSearchParams(location.search);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const exposureKey = 'canqi-realtime-exposure-v2';
const storedExposure = Number(localStorage.getItem(exposureKey));
renderer.toneMappingExposure = storedExposure >= .8 && storedExposure <= 1.8 ? storedExposure : 1.075;
lightLevel.value = renderer.toneMappingExposure.toFixed(2);
lightValue.value = renderer.toneMappingExposure.toFixed(2);
// Bound GPU work on high-DPI/large displays; rain textures remain full resolution.
let renderQuality = 1;
let signalMode = false;
const compactGPU=matchMedia("(pointer: coarse)").matches||innerWidth<760;
const scenePixelRatio = () => Math.min(devicePixelRatio || 1, compactGPU?1.45:1.72,
  Math.sqrt((compactGPU?980000:2300000) / Math.max(1, stage.clientWidth * stage.clientHeight))) * renderQuality;
renderer.setDrawingBufferSize(stage.clientWidth, stage.clientHeight, scenePixelRatio());

const scene = new THREE.Scene();
scene.background = new THREE.Color('#101f2c');
scene.fog = new THREE.FogExp2('#081625', 0.0135);
// Keep blue shadows but separate the people and aisles from their backgrounds.
scene.add(new THREE.HemisphereLight(0xcadff3,0x8299ae,.62));
const moon = new THREE.DirectionalLight(0xb5d1e7, 1.03);
moon.position.set(-8, 12, 6);
scene.add(moon);
const warm = new THREE.DirectionalLight(0x99bbda, 0.23);
warm.position.set(7, 8, -6);
scene.add(warm);
const portrait = new THREE.PointLight(0xbbd5e9, 6.3, 7, 2);
portrait.position.set(-3.45, 5.32, 2.2);
if (probes.get('lights') !== 'off') scene.add(portrait);
const shoulderRim = new THREE.PointLight(0x9aceff, 4.65, 5, 2);
shoulderRim.position.set(-6.2, 5.2, -1.5);
if (probes.get('lights') !== 'off') scene.add(shoulderRim);

// The first four rows have independent CRT faces, halos, and short-range lights.
const screenHalos = [];
const frontLamps = new Map();
const screenPalette = ['#ffd953','#ff762d','#59c4ff','#91fa63','#ffdc9f','#43e6cc','#779fff'].map(color => new THREE.Color(color));
// Forty distant monitors share one mesh. Keep that draw call and tint each
// complete CRT by its position in the same grid as the sixteen near lights.
function tintDistantScreens(object) {
  const vertices=object.geometry.getAttribute('position');
  const colors=new Float32Array(vertices.count*3);
  for(let i=0;i<vertices.count;i++){
    const row=Math.round((-vertices.getZ(i)-4.767)/4.3);
    const column=Math.round((vertices.getX(i)+9.2)/4.55);
    screenPalette[(row*3+column*2)%screenPalette.length].toArray(colors,3*i);
  }
  object.geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  object.material=new THREE.MeshBasicMaterial({name:'Distant CRT phosphors',vertexColors:true, toneMapped:false});
}
let sceneStartTime = 0;
function displayCRT(lamp,color,intensity){
  lamp.light.color.copy(color);
  lamp.light.intensity=intensity;
  for(const halo of lamp.halos)halo.color.copy(color);
  if(lamp.faceMaterial){
    // The nearby spill light is for the desk. A diffuse CRT would reflect its
    // own light back into the camera, clipping the phosphor hue to white.
    lamp.faceMaterial.color.setScalar(0);
    lamp.faceMaterial.roughness=1;
    lamp.faceMaterial.emissive.copy(color);
    lamp.faceMaterial.emissiveIntensity=.79;
  }
}
function addLampHalos(anchors) {
  for (const { row, column, position } of anchors) {
    const phase = row * 1.91 + column * 2.67;
    const light = new THREE.PointLight(0x95d6ff, .88, 2.25, 2);
    light.position.set(position[0], position[1]+.14, position[2] + .12);
    if(!compactGPU || row<2) scene.add(light);
    const lamp = { row, column, light, phase, halos: [], faceMaterial: null, color: new THREE.Color(),
      offset: (row * 4.13 + column * 2.72) % 15 };
    frontLamps.set(`${row}-${column}`, lamp);
    for (const [kind, size, offset, opacity] of [
      ['screen', [1.29, 1.07], [.0, .03, .18], .52],
      ['desk', [1.92, 1.05], [0, -.19, .38], .29],
    ]) {
      const material={color:new THREE.Color(0x99cadc),opacity};
      screenHalos.push({material,base:opacity,phase,kind,size,xyz:position.map((p,i)=>p+offset[i])});
      lamp.halos.push(material);
    }
  }
}

let camera;
let chestMeshes = [];
const canqiParts = {};
let glowMaterials = [];
let weather;
let portraitGlitch;
let cameraFollow;
let weatherTime = 0;
let lastFrame = 0;
let animationFrame = 0;
let nextFrameAt = 0;
let qualitySampleStart = 0;
let qualityElapsed = 0;
let qualitySamples = 0;
let lastQualityChange = 0;
function requestSceneFrame() {
  if (!animationFrame && !document.hidden && camera) animationFrame = requestAnimationFrame(update);
}
function sampleFrameLoad(t, gap) {
  if (!qualitySampleStart) qualitySampleStart = t;
  if (gap > 0 && gap < 200) { qualityElapsed += gap; qualitySamples++; }
  if (t - qualitySampleStart < 3500) return;
  const mean = qualityElapsed / Math.max(1, qualitySamples);
  let next = renderQuality;
  if (!signalMode && t - lastQualityChange > 8000 && qualitySamples > 50) {
    if (mean > 25) next = Math.max(.87, renderQuality - .065);
    else if (mean < 18 && t - lastQualityChange > 16000) next = Math.min(1, renderQuality + .05);
  }
  if (next !== renderQuality) {
    renderQuality = next;
    renderer.setPixelRatio(scenePixelRatio());
    lastQualityChange = t;
  }
  qualitySampleStart = t; qualityElapsed = qualitySamples = 0;
}
const tunedMaterials = new Set();
let moving = false;
const motionProbe = probes.get('motion') !== 'off';
let motionEnabled = motionProbe && !reducedMotion.matches;
const smoothstep = value => value * value * (3 - 2 * value);
const transition = (time, begin, end) => smoothstep(Math.max(0, Math.min(1, (time - begin) / (end - begin))));

const gaze = { active: false, x: 0, y: 0 };
const headScreen = new THREE.Vector3();
const gazeYaw = new THREE.Quaternion();
const gazePitch = new THREE.Quaternion();
const gazeTarget = new THREE.Quaternion();
const worldUp = new THREE.Vector3(0, 1, 0);
const cameraRight = new THREE.Vector3();
function receivePointer(data) {
  if (!Number.isFinite(data.x) || !Number.isFinite(data.y)) return;
  gaze.active = Boolean(data.active);
  gaze.x = THREE.MathUtils.clamp(data.x, -1, 1);
  gaze.y = THREE.MathUtils.clamp(data.y, -1, 1);
}
addEventListener('message', event => {
  if (embedded && event.origin === location.origin && event.source === window.parent &&
      event.data?.type === 'canqi:camera-follow') {
    if (event.data.freeze) cameraFollow?.freeze();
    else cameraFollow?.setTarget(event.data);
    return;
  }
  if (embedded && event.origin === location.origin && event.source === window.parent &&
      event.data?.type === 'canqi:portrait-glitch') {
    portraitGlitch?.setActive(event.data.active === true);
    return;
  }
  if (embedded && event.origin === location.origin && event.source === window.parent &&
      event.data?.type === 'canqi:signal-mode') {
    const signal = event.data.active === true;
    signalMode = signal;
    const ratio = signal ? Math.min(.6,640/stage.clientWidth) : scenePixelRatio();
    // setPixelRatio already resizes/clears the drawing buffer. Repaint in this
    // same task so the compositor never sees the cleared intermediate canvas.
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    canvas.style.imageRendering = signal ? 'pixelated' : 'auto';
    if (camera) {
      if (!portraitGlitch?.render(performance.now() / 1000)) renderer.render(scene, camera);
      window.parent.postMessage({ type:'canqi:signal-ready', requestId:event.data.requestId }, location.origin);
    }
    return;
  }
  if (embedded && event.origin === location.origin && event.source === window.parent &&
      event.data?.type === 'canqi:pointer') receivePointer(event.data);
});
canvas.addEventListener('pointermove', event => {
  if (embedded || event.pointerType === 'touch') return;
  const rect = canvas.getBoundingClientRect();
  receivePointer({ active: true, x: (event.clientX - rect.left) / rect.width * 2 - 1,
    y: 1 - (event.clientY - rect.top) / rect.height * 2 });
}, { passive: true });
canvas.addEventListener('pointerleave', () => { gaze.active = false; });

function updateHead(dt, inhale) {
  const head = canqiParts.head;
  if (!head) return;
  head.object.getWorldPosition(headScreen).project(camera);
  const yaw = gaze.active ? THREE.MathUtils.clamp(-Math.atan((gaze.x - headScreen.x) * 1.1), -.72, .72) : 0;
  const pitch = gaze.active ? THREE.MathUtils.clamp((gaze.y - headScreen.y) * .32, -.24, .20) : 0;
  cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
  gazeYaw.setFromAxisAngle(worldUp, yaw);
  gazePitch.setFromAxisAngle(cameraRight, pitch);
  gazeTarget.copy(gazePitch).multiply(gazeYaw).multiply(head.baseQuaternion);
  head.object.quaternion.slerp(gazeTarget, 1 - Math.exp(-dt * 6));
  head.object.position.y = head.basePosition.y + .003 * inhale;
}

let fittedWidth = 0, fittedHeight = 0;
function fit(paint = true) {
  if (!camera) return;
  const width = stage.clientWidth, height = stage.clientHeight;
  if (width === fittedWidth && height === fittedHeight) return;
  fittedWidth = width; fittedHeight = height;
  renderer.setDrawingBufferSize(width, height, signalMode ? Math.min(.6, 640 / width) : scenePixelRatio());
  if (camera.userData.baseProjectionX) {
    camera.projectionMatrix.elements[0] = camera.userData.baseProjectionX *
      ((1280 / 720) / (stage.clientWidth / stage.clientHeight));
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  camera.updateProjectionMatrix();
  if (paint) renderer.render(scene, camera);
}
new ResizeObserver(() => fit()).observe(stage);

function update(t) {
  animationFrame = 0;
  if (!camera || document.hidden) return;
  // Do not redraw the same scene at 120/144 Hz on fast monitors.
  if (t < nextFrameAt - 1) { requestSceneFrame(); return; }
  nextFrameAt = Math.max(nextFrameAt + 1000 / 60, t);
  sampleFrameLoad(t, lastFrame ? t - lastFrame : 0);
  const time = t / 1000;
  const dt = lastFrame ? Math.min(.05, (t - lastFrame) / 1000) : 0;
  lastFrame = t;
  if (moving) cameraFollow?.update(dt);
  if (motionEnabled && moving) {weatherTime += dt; walk(weatherTime);city(weatherTime);}
  weather?.update(weatherTime, dt, motionEnabled && moving, embedded);
  if (motionEnabled && moving) {
    const inhale = .25 + .75 * (1 + Math.sin(time * Math.PI * 2 / 4.4)) / 2;
    for (const {mesh, index} of chestMeshes) mesh.morphTargetInfluences[index] = inhale;
    updateHead(dt, inhale);
    for (const side of ['leftarm', 'rightarm']) {
      const arm = canqiParts[side];
      if (!arm) continue;
      arm.object.position.y = arm.basePosition.y + .0025 * inhale;
      arm.object.position.x = arm.basePosition.x + (side === 'leftarm' ? -.002 : .002) * inhale;
    }
    for (let i = 0; i < glowMaterials.length; i++) {
      const { material, base } = glowMaterials[i];
      material.emissiveIntensity = base * (1 + .095 * Math.sin(time * .48 + i * .7));
    }
    for (const { material, base, phase, kind } of screenHalos) {
      const breathe = .79 + .21 * Math.sin(time * (.33 + (phase % 3) * .07) + phase);
      const flicker = kind === 'screen' ? .08 * Math.sin(time * 6.2 + phase * 3.4) : 0;
      material.opacity = base * Math.max(.45, breathe + flicker);
    }
    for (const lamp of frontLamps.values()) {
      const elapsed = Math.max(0, time - sceneStartTime) + lamp.offset;
      const cycle = Math.floor(elapsed / 15);
      const progress = elapsed - cycle * 15;
      const blend = transition(progress, 0, .55);
      const index = (cycle + lamp.row * 2 + lamp.column) % screenPalette.length;
      const previous = (index - 1 + screenPalette.length) % screenPalette.length;
      const color = lamp.color.copy(screenPalette[previous]).lerp(screenPalette[index], blend);
      const switchDip = .78 + .22 * blend;
      displayCRT(lamp,color,(1.76 + .15 * Math.sin(time * (.55 + (lamp.phase % 3) * .1) + lamp.phase)) * switchDip);
    }
    syncOptics?.();
  }
  if (!portraitGlitch?.render(time)) renderer.render(scene, camera);
  requestSceneFrame();
}

async function load() {
  const timings = {};
  let checkpoint = performance.now();
  const record = name => {
    const now = performance.now();
    timings[name] = Math.round(now - checkpoint);
    checkpoint = now;
    stage.dataset.bootTimings = JSON.stringify(timings);
  };
  const reportProgress = (value, label) => {
    if (embedded) window.parent.postMessage({ type: 'canqi:3d-progress', value, label }, location.origin);
  };
  try {
    reportProgress(5, 'LOADING THE OFFICE');
    const [meta, gltf, geo] = await Promise.all([
      fetch('./scene-meta.json?v=workers-5').then(response => { if (!response.ok) throw new Error('Camera metadata missing'); return response.json(); }),
      loadOfficeModel(event => {
        if (event.lengthComputable && event.total > 0) {
          reportProgress(5 + event.loaded / event.total * 75, 'LOADING THE OFFICE');
        } else reportProgress(5, 'RECEIVING THE OFFICE');
      }),
      annex(),
    ]);
    reportProgress(85, 'ASSEMBLING THE SCENE');
    record('model');
    scene.add(gltf.scene);
    camera = gltf.cameras[0];
    if (!camera) throw new Error('Blender camera missing from model');
    camera.projectionMatrix.set(...meta.projectionRows.flat());
    camera.userData.baseProjectionX = camera.projectionMatrix.elements[0];
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix = () => {};
    const lowerFloor=new THREE.Group();
    lowerFloor.position.set(-.65,-1.60,-3.28);
    scene.add(lowerFloor);
    const shift=lowerFloor.position;
    const chairs={artist:[0,3],designer:[0,1],mentor:[2,3],director:[2,1]};
    for(const [key,[i,r]] of Object.entries(chairs)){
      const p=new THREE.Vector3([-9.5,-4.6,-.2,4.2][i]-.38,1.23,-4.05-r*4.3).add(shift).project(camera);
      meta.bubbleAnchors[key]=[(p.x+1)*640,(1-p.y)*360];
    }
    addLampHalos(meta.frontLampAnchors.map(l=>({...l,position:l.position.map((v,i)=>v+shift.getComponent(i))})));
    weather = createNightWeather(scene, camera, renderer);

    const finish = officeFinish();
    gltf.scene.traverse(object => {
      softenCloth(object);
      const nodeKey = object.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      for (const part of ['head', 'chest', 'leftarm', 'rightarm', 'lower']) {
        if (nodeKey === `canqi${part}`) {
          canqiParts[part] = { object, basePosition: object.position.clone(), baseQuaternion: object.quaternion.clone() };
        }
      }
      if (!object.isMesh) return;
      if(/amber.lamps/i.test(object.material.name))object.position.add(shift);

      let ancestor = object;
      while (ancestor && ancestor.name.toLowerCase().replace(/[^a-z0-9]/g, '') !== 'canqichest') ancestor = ancestor.parent;
      if (ancestor && object.morphTargetInfluences) {
        const map = object.morphTargetDictionary || {};
        const breath = Object.keys(map).find(key => /Chest.inhale/i.test(key));
        if (breath !== undefined) chestMeshes.push({mesh:object,index:map[breath]});
      }
      if (object.isMesh && /amber.lamps$/i.test(object.material?.name)) {
        tintDistantScreens(object);
        return;
      }
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material || tunedMaterials.has(material)) continue;
        tunedMaterials.add(material);
        if (/grey.green.partitions/i.test(material.name)) material.color.multiplyScalar(1.03);
        if (/partition.edges/i.test(material.name)) material.color.multiplyScalar(1.21);
        if (/worn.black.trench|lighter.cloth.facets|charcoal.woven.scarf/i.test(material.name)) {
          material.color.multiplyScalar(1.12);
          material.emissive.set('#14243a');
          material.emissiveIntensity = .30;
        }
        if (/rounded.soft.fur.cap/i.test(material.name)) {
          material.color.multiplyScalar(1.25);
          material.emissive.set('#152235');
          material.emissiveIntensity = .19;
        }
        if (/black.leather.bird.mask/i.test(material.name)) {
          material.roughness = .58;
          material.emissive.set('#263446');
          material.emissiveIntensity = .22;
        }
        if (/pewter.goggle.rim/i.test(material.name)) {
          material.color.set('#a69b84');
          material.metalness = .35;
          material.roughness = .4;
        }
        if (/amber.lamps|warm.ceiling.lights/i.test(material.name)) {
          const frontMatch = material.name.match(/front.*r(\d+).*c(\d+)/i);
          if (/amber.lamps/i.test(material.name)) {
            material.color.set('#344d57');
            material.emissive.set('#b1d2dd');
            material.emissiveIntensity = 1.25;
          } else {
            material.color.set('#647884');
            material.emissive.set('#cfecff');
            material.emissiveIntensity = .66;
          }
          if (frontMatch) {
            const lamp = frontLamps.get(`${frontMatch[1]}-${frontMatch[2]}`);
            if (lamp) lamp.faceMaterial = material;
          } else {
            glowMaterials.push({ material, base: material.emissiveIntensity });
          }
        }
        material.side = THREE.DoubleSide;
        finish(material);
      }
    });

    // The static first frame also serves visitors with reduced motion enabled.
    for (const lamp of frontLamps.values()) {
      displayCRT(lamp,screenPalette[(lamp.row*2+lamp.column)%screenPalette.length],1.65);
    }
    cameraFollow = createCameraFollow(camera, gltf.scene, meta, canqiParts, reducedMotion);
    portraitGlitch = createCharacterGlitch(renderer, scene, camera, canqiParts, reducedMotion);
    const workshop=kit(scene);
    const floorKit=kit(lowerFloor);
    hall(workshop,floorKit);
    furnish(workshop,floorKit,geo);
    walk=staff(lowerFloor,floorKit,compactGPU);
    city=district(workshop,scene,screenHalos,compactGPU,geo);
    floorKit.commit();workshop.commit();walk(0);city(0);
    syncOptics=mountOptics(scene,screenHalos);
    reportProgress(92, 'WARMING UP THE LIGHTS');
    record('assembly');
    await new Promise(requestAnimationFrame);
    fit(false);
    // Upload the sign and searchlight maps before the first flash. Their
    // meshes are hidden at time zero and otherwise miss the initial draw.
    scene.traverse(o => {
      const map = o.material?.map;
      if (map?.isCanvasTexture) renderer.initTexture(map);
    });
    // Issue all shader variants together while the loading UI still covers us.
    // Waiting for each variant in sequence creates a visible pause at 92%.
    await Promise.all([
      renderer.compileAsync ? renderer.compileAsync(scene, camera) : renderer.compile(scene, camera),
      portraitGlitch.warmup(),
    ]);
    record('compile');
    await new Promise(requestAnimationFrame);
    renderer.render(scene, camera);
    record('firstRender');
    // Wait for the first rendered frame before allowing the parent to reveal it.
    await new Promise(requestAnimationFrame);
    sceneStartTime = performance.now() / 1000;
    moving = !document.hidden;
    metrics.textContent = `LIVE WEBGL  ·  ${renderer.info.render.calls} DRAWS  ·  ${renderer.info.render.triangles.toLocaleString()} TRIS`;
    status.hidden = true;
    if (embedded && window.parent !== window) {
      reportProgress(100, 'OFFICE READY');
      window.parent.postMessage({ type: 'canqi:3d-ready',
        bubbleAnchors: meta.bubbleAnchors, canqiBox: meta.canqiBox, timings }, location.origin);
    }
    metrics.hidden = false;
    calibration.hidden = false;
    motionToggle.setAttribute('aria-pressed', String(motionEnabled));
    motionToggle.textContent = motionEnabled ? 'MOTION ON' : 'MOTION OFF';
    console.info(`CANQI live scene: camera=${camera.name}; parts=${Object.keys(canqiParts).join(',')}; chestMeshes=${chestMeshes.length}; patrols=2; coloredScreens=${[...frontLamps.values()].filter(lamp => lamp.faceMaterial).length}; draws=${renderer.info.render.calls}`);
    requestSceneFrame();
  } catch (error) {
    status.textContent = `LIVE 3D LOAD FAILED — ${error.message}`;
    console.error(error);
    if (embedded && window.parent !== window) window.parent.postMessage({ type: 'canqi:3d-error' }, location.origin);
  }
}

document.addEventListener('visibilitychange', () => {
  moving = !document.hidden;
  lastFrame = nextFrameAt = qualitySampleStart = qualityElapsed = qualitySamples = 0;
  cancelAnimationFrame(animationFrame); animationFrame = 0;
  if (moving) requestSceneFrame();
});
lightLevel.addEventListener('input', () => {
  renderer.toneMappingExposure = Number(lightLevel.value);
  lightValue.value = renderer.toneMappingExposure.toFixed(2);
  localStorage.setItem(exposureKey, lightValue.value);
  if (camera) renderer.render(scene, camera);
});
motionToggle.addEventListener('click', () => {
  motionEnabled = !motionEnabled;
  motionToggle.setAttribute('aria-pressed', String(motionEnabled));
  motionToggle.textContent = motionEnabled ? 'MOTION ON' : 'MOTION OFF';
});
load();
