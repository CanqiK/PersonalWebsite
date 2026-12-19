import * as THREE from 'three';

// Chunky, authored letterforms keep the sign in the low-poly scene's vocabulary.
const glyphs = {
  H: ['11011','11011','11011','11111','11011','11011','11011'],
  A: ['01110','11011','11011','11111','11011','11011','11011'],
  V: ['11011','11011','11011','11011','11011','01110','00100'],
  E: ['11111','11000','11000','11110','11000','11000','11111'],
  Y: ['11011','11011','11011','01110','00100','00100','00100'],
  O: ['01110','11011','11011','11011','11011','11011','01110'],
  U: ['11011','11011','11011','11011','11011','11011','01110'],
  S: ['01111','11000','11000','01110','00011','00011','11110'],
  N: ['11001','11101','11101','11011','11011','11011','11001'],
  C: ['01111','11000','11000','11000','11000','11000','01111'],
  Q: ['01110','11011','11011','11011','11011','01110','00011'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  '?': ['11110','00011','00011','00110','00100','00000','00100'],
};

function makeLetterTexture(glow = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 1056;
  canvas.height = 352;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#dcefff';
  if (glow) {
    ctx.shadowColor = '#a9d9ff';
    ctx.shadowBlur = 18;
    ctx.globalAlpha = .72;
  }
  for (const [line, y] of [['HAVE YOU', 24], ['SEEN CANQI?', 192]]) {
    const width = [...line].reduce((sum, character) => sum + (character === ' ' ? 48 : 96), -16);
    ctx.save();
    ctx.translate(24, y);
    ctx.scale(992 / width, 1);
    let x = 0;
    for (const character of line) {
      const glyph = glyphs[character];
      if (glyph) glyph.forEach((row, j) => [...row].forEach((pixel, i) => {
        if (pixel === '1') ctx.fillRect(x + i * 16, j * 16, 16, 16);
      }));
      x += character === ' ' ? 48 : 96;
    }
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Both the tube and the skyline sign share a single irregular relay timeline.
// Generate once per fault. The view and sound share each strike's envelope.
function faultPattern(){
 const range=(a,b)=>a+Math.random()*(b-a);
 const count=3+Math.floor(Math.random()*3),events=[];
 const sustain=1+Math.floor(Math.random()*(count-1));
 let at=0;
 for(let i=0;i<count;i++){
  const long=i===sustain;
  const buzz=long?range(.64,1.18):range(.105,.31);
  const hold=long?range(1.65,2.85):buzz+range(.01,.15);
  events.push({at,buzz,hold,power:range(.54,1),rate:range(.74,1.14),pan:range(.43,.75)});
  at+=hold+(long?range(.32,.84):Math.random()<.63?range(.14,.34):range(.47,.92));
 }
 return {events,duration:at}
}
export function glassSignState(age,pattern){
 const index=pattern.events.findLastIndex(event=>age>=event.at);
 if(index<0)return {level:0,spark:0,edge:0};
 const event=pattern.events[index],dt=age-event.at;
 const {buzz,hold,power,rate,pan}=event;
 const remaining=Math.max(0,buzz-dt);
 const spark=Math.max(0,1-dt/Math.min(.34,buzz+.045));
 const level=dt<hold?power*(remaining>0 ? .88+.10*Math.sin(dt*28*rate):1):0;
 return {level,spark,edge:index+1,remaining,power,rate,pan}
}
export function createGlassSign(scene) {
  const preview = new URLSearchParams(location.search).get('sign') === 'preview';
  const assembly = new THREE.Group();
  assembly.name = 'Have you seen Canqi? — behind right glazing';
  // The x=2 structural piers sit just inside this glazing. Normal faces the room;
  // local +X runs toward the camera along the wall, so the lettering reads correctly.
  assembly.position.set(2.19, 3.85, -28);
  assembly.rotation.y = -Math.PI / 2;
  const geometry = new THREE.PlaneGeometry(24, 4.3);
  const coreMaterial = new THREE.MeshBasicMaterial({
    map: makeLetterTexture(), color: 0xebf6ff, transparent: true,
    opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
  });
  const core = new THREE.Mesh(geometry, coreMaterial);
  const bloomMaterial = new THREE.MeshBasicMaterial({
    map: makeLetterTexture(true), transparent: true, opacity: 0,
    depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const bloom = new THREE.Mesh(geometry, bloomMaterial);
  bloom.position.z = -.025;
  assembly.add(bloom, core);
  // A faint displaced reflection places the light behind the glass surface.
  const reflection = new THREE.Mesh(geometry, bloomMaterial.clone());
  reflection.position.set(.08, -.045, .035);
  assembly.add(reflection);

  const sparkMaterial = new THREE.MeshBasicMaterial({ color: 0xd8f0ff,
    transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const sparks = new THREE.InstancedMesh(new THREE.PlaneGeometry(.18,.044),sparkMaterial,19);
  sparks.frustumCulled = false;
  assembly.add(sparks);
  const dummy = new THREE.Object3D();
  scene.add(assembly);
  const spill = new THREE.PointLight(0x9bc8e7, 0, 9, 2);
  spill.position.set(1.65, 3.2, -18);
  scene.add(spill);
  let nextStart=1.7,cycle=0,pattern=faultPattern();
  function update(elapsed, active) {
    if(active&&elapsed>=nextStart+pattern.duration){
      cycle++;
      nextStart=elapsed+5.7+Math.random()*5.2;
      pattern=faultPattern();
    }
    const state=preview?{level:.9,spark:0,edge:0}:glassSignState(elapsed-nextStart,pattern);
    state.arcId=active&&state.remaining>0?cycle*10+state.edge:0;
    scene.userData.neon=state;
    assembly.visible = state.level > 0 || state.spark > 0;
    coreMaterial.opacity = state.level * .94;
    bloomMaterial.opacity = state.level * .44;
    reflection.material.opacity = state.level * .12;
    spill.intensity = state.level * 3.2;
    sparkMaterial.opacity = state.spark;
    sparks.visible = state.spark > 0;
    if (sparks.visible) {
      for (let i = 0; i < 19; i++) {
        const scatter = 1 - state.spark;
        const vx=Math.sin(i*2.4+state.edge)*1.9,vy=Math.cos(i*1.33)*.67;
        dummy.position.set(-5.4+(state.edge%3)*2.13+vx*scatter, -.91+vy*scatter-scatter*scatter*1.5,.095+i*.004);
        dummy.rotation.z=Math.atan2(vy-3*scatter,vx);
        dummy.scale.set(.55+(i%4)*.41,.64+i%2,1);
        dummy.updateMatrix();
        sparks.setMatrixAt(i, dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
    return active ? state : { level: 0, spark: 0 };
  }
  update(0, false);
  return { update };
}
