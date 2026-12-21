import {kit} from './kit.js';
import {texture} from './annex.js';
import * as THREE from 'three';
import { createGlassSign } from './glass-sign.js?v=playtime-v1-cursors';
import { airshipAcoustics } from './airship-acoustics.js?v=window-18';

const paneX = -12.27;

function rainTexture(seed, streaks, beads, renderer) {
  const canvas = document.createElement('canvas');
  const logicalWidth = 1024;
  const logicalHeight = 256;
  const textureLimit = renderer?.capabilities.maxTextureSize || 4096;
  canvas.width = 2 ** Math.floor(Math.log2(Math.min(innerWidth<820||matchMedia("(pointer:coarse)").matches?2048:4096, textureLimit)));
  canvas.height = canvas.width / 4;
  const context = canvas.getContext('2d');
  // Draw in the original coordinates so extra texels refine edges, not drop size or density.
  context.scale(canvas.width / logicalWidth, canvas.height / logicalHeight);
  context.lineCap = 'round';
  let state = seed;
  const random = () => ((state = (1664525 * state + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < streaks; i++) {
    const x = random() * logicalWidth;
    const y = random() * logicalHeight;
    const length = 4 + random() ** 2 * 31;
    const alpha = .09 + random() * .30;
    context.strokeStyle = `rgba(202,224,241,${alpha})`;
    context.lineWidth = random() > .90 ? .77 : .37;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + (random() - .5) * .72, y + length*.55, x, y + length);
    context.stroke();
    context.fillStyle = `rgba(235,246,255,${alpha * .74})`;
    context.beginPath();
    context.ellipse(x, y + length, .46, 1.12, 0, 0, Math.PI * 2);
    context.fill();
  }
  for (let i = 0; i < beads; i++) {
    const x = random() * logicalWidth;
    const y = random() * logicalHeight;
    const radius = .33 + random()**2 * .89;
    const height = radius * (1.89 + random() * 1.84);
    const opacity = .29 + random() * .55;
    context.fillStyle = 'rgba(2,15,27,.52)';
    context.beginPath();
    context.ellipse(x, y, radius, height, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = `rgba(198,231,246,${opacity})`;
    context.lineWidth = .38;
    context.beginPath();
    context.ellipse(x, y, radius, height, 0, .55, 2.35);
    context.stroke();
    context.fillStyle = `rgba(230,246,255,${opacity})`;
    context.beginPath();
    context.ellipse(x-radius*.25, y-height*.54, .20, .49, 0, 0, 2*Math.PI);
    context.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.56, 1.24);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(8, renderer?.capabilities.getMaxAnisotropy() || 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeRain(scene, renderer) {
  const movingTexture = rainTexture(2771, 760, 80, renderer);
  const fixedTexture = rainTexture(8107, 138, 820, renderer);
  for (const [texture, x, opacity] of [
    [movingTexture, paneX, .52], [fixedTexture, paneX + .012, .69],
  ]) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(64, 7), new THREE.MeshBasicMaterial({
      map: texture, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide,
    }));
    pane.rotation.y = Math.PI / 2;
    pane.position.set(x, 3.5, -28);
    pane.renderOrder = 4;
    scene.add(pane);
  }

  const count = 380;
  const positions = new Float32Array(count * 6);
  const drops = Array.from({ length: count }, () => ({
    x: -12.65 - Math.random() * 5.4,
    z: 3 - Math.random() * 62,
    y: Math.random() * 8,
    length: .12 + Math.random() * .31,
    speed: 3.7 + Math.random() * 4.1,
  }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  const rain = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
    color: 0xa8c7d9, transparent: true, opacity: .30, depthWrite: false,
  }));
  rain.frustumCulled = false;
  scene.add(rain);

  function update(elapsed, dt) {
    // Positive UV offset moves the sampled image down the upright glass plane.
    movingTexture.offset.y = elapsed * .118;
    fixedTexture.offset.y = elapsed * .004;
    for (let i = 0; i < count; i++) {
      const drop = drops[i];
      drop.y -= drop.speed * dt;
      if (drop.y < -.4) drop.y += 8.3;
      const j = i * 6;
      positions[j] = positions[j + 3] = drop.x;
      positions[j + 1] = drop.y;
      positions[j + 4] = drop.y + drop.length;
      positions[j + 2] = positions[j + 5] = drop.z;
    }
    geometry.attributes.position.needsUpdate = true;
  }
  update(0, 0);
  return update;
}

function makeAirship(scene) {
  const ship = new THREE.Group();
  ship.scale.setScalar(1.62);
  ship.name = 'Patrol airship outside left glazing';
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1,40,22), new THREE.MeshStandardMaterial({
    color: 0x8094a2,roughness:.64,metalness:.25,map:texture('plate'),normalMap:texture('plate-n'),roughnessMap:texture('plate-r'),
    emissive: 0x1a3046, emissiveIntensity: .43, flatShading: false,
  }));
  hull.scale.set(.89, .67, 2.75);
  ship.add(hull);
  const belt=new THREE.MeshStandardMaterial({color:0x7091a8,roughness:.39,metalness:.53});
  const rings=new THREE.InstancedMesh(new THREE.TorusGeometry(1,.012,4,32),belt,7);
  for(let i=-3;i<=3;i++){
    const z=i*.615,r=Math.sqrt(1-z*z/7.5625);
    rings.setMatrixAt(i+3,new THREE.Matrix4().makeScale(.896*r,.676*r,1).setPosition(0,0,z))
  }
  ship.add(rings);
  const dark = new THREE.MeshStandardMaterial({ color: 0x233649, emissive:0x060c13, roughness: .72, metalness: .17 });
  const model=kit(ship),{box:b,can,rod,steel,lit}=model;
  b(0,-.69,.14,.68,.35,1.32,0xffffff,dark);
  b(0,.48,2.20,.10,.76,.87,0xffffff,dark);
  b(0,.02,2.28,1.23,.09,.78,0xffffff,dark);
  const nickel=0x85969e;
  // Port and starboard nacelles, suspension, rudder linkage, panel seams.
  for(const side of [-1,1]){
    b(.335*side,-.658,.105,.046,.25,1.28,0x465667,steel);
    rod(.31*side,-.76,.94,.74*side,-.256,.88,.045,nickel);
    rod(.32*side,-.76,-.3,.74*side,-.255,-.89,.035,nickel);
    rod(.306*side,-.868,-.466,.306*side,-.868,.78,.031,nickel);
    b(.627*side,-.305,1.49,.551,.047,.205,0x546371,steel);
    can(.856*side,-.309,1.48,.298,.674,.298,0x576778,steel,0,Math.PI/2);
    can(.856*side,-.309,1.152,.26,.052,.26,0x1a212d,steel,0,Math.PI/2);
    can(.856*side,-.309,1.83,.289,.075,.289,nickel,steel,0,Math.PI/2);
    can(.856*side,-.309,1.88,.201,.054,.201,0x111921,steel,0,Math.PI/2);
    for(let i=0;i<7;i++){
     const a=i*Math.PI*2/7;
     b(side*.856+.069*Math.cos(a),-.309+.069*Math.sin(a),1.914,.073,.013,.021,nickel,steel,0,.3,a+.49);
    }
    for(let i=0;i<6;i++)b(.062*side,.386+i*.073,2.35,.026,.029,.42-.015*i,0x737f88,steel);
    for(let j=0;j<3;j++){
     const y=(j-1)*.267;
     for(let i=-6;i<=5;i++){
      const point=q=>[side*.894*Math.sqrt(Math.max(.001,1-(q*.38/2.75)**2-(y/.67)**2)),y,q*.38];
      rod(...point(i),...point(i+1),j===1?.018:.009,nickel)
     }
    }
    for(let j=0;j<3;j++)b(side*.891,.068,-.24+j*.24,.012,.045,.142,0xd4a25d,lit)
  }
  can(0,0,-2.712,.266,.092,.266,0x28323f,steel,0,Math.PI/2);
  can(0,0,-2.775,.099,.025,.099,0xabebff,lit,0,Math.PI/2);
  can(0,-1.025,-.55,.154,.022,.154,0xd0f1ff,lit);
  const signal=new THREE.MeshBasicMaterial(),marker=new THREE.IcosahedronGeometry(.07,0);
  for(const side of [-1,1]){
    for(let i=0;i<4;i++)b(side*.366,-.69,-.30+i*.28,.037,.081,.157,0xf6c67e,signal);
    model.put(marker,side*.89,-.03,1.15,1,1,1,side<0?0xd5473a:0x85c8bd,signal);
  }
  model.commit();
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, .18, 8),
    new THREE.MeshStandardMaterial({ color: 0xb6a57b, metalness: .5, roughness: .4 }));
  lamp.position.set(0, -.94, -.55);
  ship.add(lamp);
  const rim = new THREE.PointLight(0x88aac8, 1.1, 4.5, 2);
  rim.position.set(.25, .2, 0);
  ship.add(rim);
  scene.add(ship);
  return ship;
}

function makeSearchlight(scene, offset = 0) {
  const light = new THREE.SpotLight(0xc9ddff, 0, 42, .22, .72, 1.25);
  light.position.set(-16, 4, -16);
  const target = new THREE.Object3D();
  scene.add(light, target);
  light.target = target;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.035, 1.65, 1, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xbdd9ff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.visible = false;
  scene.add(beam);
  const spotCanvas = document.createElement('canvas');
  spotCanvas.width = spotCanvas.height = 64;
  const spotContext = spotCanvas.getContext('2d');
  const gradient = spotContext.createRadialGradient(32, 32, 2, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(230,242,255,.55)');
  gradient.addColorStop(.25, 'rgba(185,217,255,.16)');
  gradient.addColorStop(1, 'rgba(185,217,255,0)');
  spotContext.fillStyle = gradient;
  spotContext.fillRect(0, 0, 64, 64);
  const glassSpot = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(spotCanvas), transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true,
  }));
  glassSpot.scale.set(4.1, 4.1, 1);
  glassSpot.visible = false;
  scene.add(glassSpot);
  const direction = new THREE.Vector3();
  const source = new THREE.Vector3();
  const inside = new THREE.Vector3();
  const midpoint = new THREE.Vector3();
  const localDown = new THREE.Vector3(0, -1, 0);

  function update(elapsed, ship, active) {
    // Both fixtures remain lit in flight, sweeping continuously with the ship.
    // Only fade the route ends, where the ship wraps outside the room's view.
    const envelope = THREE.MathUtils.smoothstep(ship.position.z, -62, -53) *
      (1 - THREE.MathUtils.smoothstep(ship.position.z, 4, 10));
    // Keep the spotlight in the lighting program even at the route ends.
    // Their intensity reaches zero without recompiling every lit surface.
    beam.visible = glassSpot.visible = envelope > .001;
    const sweep = Math.sin(elapsed * .83 + offset);
    source.set(0,-1.04,-.55).applyQuaternion(ship.quaternion).multiplyScalar(ship.scale.x).add(ship.position);
    inside.set(-2.7 + 1.8 * Math.sin(elapsed * .37 + offset),
      1.0 + .65 * Math.sin(elapsed * .57 + offset), ship.position.z - 3 + 8 * sweep);
    light.position.copy(source);
    target.position.copy(inside);
    light.intensity = 65 * envelope;
    direction.subVectors(inside, source);
    const distance = direction.length();
    beam.position.copy(midpoint.addVectors(source, inside).multiplyScalar(.5));
    beam.scale.set(1, distance, 1);
    beam.quaternion.setFromUnitVectors(localDown, direction.normalize());
    beam.material.opacity = .023 * envelope;
    const fraction = (paneX - source.x) / (inside.x - source.x);
    glassSpot.position.set(paneX + .045,
      THREE.MathUtils.lerp(source.y, inside.y, fraction),
      THREE.MathUtils.lerp(source.z, inside.z, fraction));
    glassSpot.material.opacity = .46 * envelope;
    return envelope;
  }
  return update;
}

export function createNightWeather(scene, camera, renderer) {
  const updateRain = makeRain(scene, renderer);
  const patrols = [0].map(index => ({ ship: makeAirship(scene),
    searchlight: makeSearchlight(scene, index * 2.4), offset: index * 20 }));
  const sign = createGlassSign(scene);
  let lastMessage = 0;
  let previousNeon = 0,previousArc = 0;
  const listener = new THREE.Vector3();
  const projection = new THREE.Matrix4();
  const listenerRight = new THREE.Vector3();
  function update(elapsed, dt, active, embedded) {
    if (active) updateRain(elapsed, dt);
    let beam = 0;
    camera.getWorldPosition(listener);
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    listenerRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    const airships = [];
    for (const [index, patrol] of patrols.entries()) {
      const { ship, searchlight, offset } = patrol;
      const progress = ((elapsed + offset) % 40) / 40;
      ship.position.set(-15.75 - index * 3.24 + .18 * Math.sin(elapsed * .17 + index),
        4.55 + index * .65 + .10 * Math.sin(elapsed * .31 + index), 10 - 72 * progress);
      ship.rotation.y = -.04 + .025 * Math.sin(elapsed * .12 + index);
      beam = Math.max(beam, searchlight(elapsed, ship, active));
      airships.push(airshipAcoustics(ship.position, listener, listenerRight, projection, active));
    }
    const neon = sign.update(elapsed, active);
    if (embedded && (performance.now() - lastMessage > (airships[0].level > 0 ? 50 : 100) || neon.level !== previousNeon || neon.arcId!==previousArc)) {
      window.parent.postMessage({ type: 'canqi:ambience-state', airships,
        searchlight: active ? beam : 0, neon: neon.level, spark: neon.spark,arcId:neon.arcId,arcPan:neon.pan,
        arcLength:neon.remaining,arcPower:neon.power,arcRate:neon.rate }, location.origin);
      lastMessage = performance.now();
      previousNeon = neon.level;previousArc=neon.arcId;
    }
  }
  update(0, 0, true, false);
  return { update };
}
