import * as T from 'three';

export function showcase({root,desk,gl,scene,cam,on,signal,buttons,items,reduce,screenStorm,switchLamp}){
 const canvas=root.querySelector('canvas'),close=root.querySelector('.nd-close');
 const groups=items.map(item=>item.part);
 const ui=root.querySelector('.viewer-caption'),model=new T.Group(),stage=new T.Scene(),eye=new T.PerspectiveCamera(32,1,.001,12);
 stage.environment=scene.environment;stage.environmentIntensity=.85;
 const ambient=new T.HemisphereLight(0xe8f3ff,0x7890aa,1.46),key=new T.DirectionalLight(0xfff4df,1.86),rim=new T.DirectionalLight(0x9ccfff,2.25);
 key.position.set(-2,3,3);rim.position.set(2,1,-2);
 stage.add(model,ambient,key,rim);
 const dim=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{progress:{value:0}},depthWrite:false,depthTest:false,transparent:true,
  vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 st;uniform float progress;void main(){
   float glow=exp(-8.*dot(st-.5,st-.5));
   gl_FragColor=vec4(mix(vec3(.008,.021,.035),vec3(.085,.14,.20),glow),progress*(.97-.056*glow));}`
 }));
 const shade=new T.Scene();shade.add(dim);dim.frustumCulled=false;
 let transition=0,active=null,drag=null,elapsed=0,closing=false,heading=0,tilt=0;
 const bounds=new T.Box3(),center=new T.Vector3(),extent=new T.Vector3(),source=new T.Vector3();
 const f=Math.tan(eye.fov*Math.PI/360);
 const rotation=new T.Quaternion(),base=new T.Quaternion(),angles=new T.Euler(),view=new T.Vector3();
 const ray=new T.Raycaster();ray.layers.set(1);
 function indexAt(e){
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam);
  let o=ray.intersectObjects(desk.glb.children,true)[0]?.object;
  while(o&&o!==desk.glb){const i=groups.indexOf(o.userData.part);if(i>=0)return i;o=o.parent}
  return -1
 }
 function pickup(i){
  if(active||i<0)return;
  const id=groups[i],objects=[];
  desk.glb.traverse(o=>{if(o.userData.part===id&&o.visible&&!(id==='mug'&&o.material?.name==='Dark stained ash'))objects.push(o)});
  if(!objects.length)return;
  window.canqiCue('lift');
  elapsed=0;transition=performance.now();closing=false;
  tilt=({mouse:.88,keyboard:1.12,papers:1.30,car:.37,moon:.36,clock:.08,speaker:.03,books:.14,headphones:.16})[id]??.18;
  heading=id==='car'?-.26:id==='crt'?-.17453:0;
  bounds.makeEmpty();for(let o of objects)bounds.expandByObject(o,true);
  bounds.getCenter(center);bounds.getSize(extent);
  // A resize returns to the desk, so the inspection framing is fixed until then.
  eye.aspect=cam.aspect;eye.updateProjectionMatrix();
  const radius=extent.length()*(id==='speaker'?.395:id==='keyboard'?.42:.48);
  const fit=f*Math.min(eye.aspect,1)*.78;
  active={id,i,objects,button:buttons[i],distance:radius*Math.sqrt(1+1/(fit*fit))};
  for(let obj of objects)obj.traverse(o=>{
   if(!o.isMesh)return;
   const copy=new T.Mesh(o.geometry,o.material);
   copy.renderOrder=o.renderOrder;model.add(copy);
   o.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);copy.position.sub(center);
   copy.userData.source=o
  });
  for(let obj of objects)obj.visible=false;
  gl.shadowMap.needsUpdate=true;
  root.dataset.holding=id;root.classList.add('studying');close.hidden=false;
  ui.querySelector('strong').textContent=active.button.dataset.label;
  close.focus({preventScroll:true})
 }
 function finish(){
  if(!active)return;
  model.clear();
  for(let obj of active.objects)obj.visible=true;
  gl.shadowMap.needsUpdate=true;
  const button=active.button;
  active=null;drag=null;closing=false;elapsed=0;
  root.classList.remove('studying','rotating','returning');delete root.dataset.holding;close.hidden=true;
  button.focus({preventScroll:true})
 }
 function back(){
  if(!active||closing)return;
  window.canqiCue('back');
  drag=null;transition=performance.now()-(1-elapsed)*420;closing=true;root.classList.add('returning');
  if(reduce.matches)finish()
 }
 function draw(dt){
  if(!active)return;
  const phase=T.MathUtils.clamp((performance.now()-transition)/420,0,1);
  elapsed=reduce.matches?1:closing?1-phase:phase;
  if(elapsed<=0){finish();return}
  const k=elapsed*elapsed*(3-2*elapsed);
  source.copy(center).project(cam);
  const startDepth=-view.copy(center).applyMatrix4(cam.matrixWorldInverse).z*Math.tan(cam.fov*Math.PI/360)/f;
  const z=1/T.MathUtils.lerp(1/startDepth,1/active.distance,k);
  model.position.set(source.x*(1-k)*z*f*eye.aspect,(source.y*(1-k)+.07*Math.sin(Math.PI*k))*z*f,-z);
  base.copy(cam.quaternion).invert();
  rotation.setFromEuler(angles.set(tilt,heading,0));
  model.quaternion.slerpQuaternions(base,rotation,k);
  if(active.id==='clock')for(const o of model.children)o.geometry=o.userData.source.geometry;
  dim.material.uniforms.progress.value=k;
  gl.clearDepth();gl.render(shade,eye);gl.render(stage,eye)
 }
 on(close,'click',back);
 on(document,'keydown',e=>{
  if(!active)return;
  if(e.key==='Escape'){e.preventDefault();back()}
  if(e.key==='Tab'){
   e.preventDefault();(document.activeElement===close?root.querySelector('.system-input'):close).focus({preventScroll:true})
  }
  if(e.key.startsWith('Arrow')){
   e.preventDefault();heading+=e.key==='ArrowLeft'?-.22:e.key==='ArrowRight'?.22:0;
   tilt+=e.key==='ArrowDown'?.18:e.key==='ArrowUp'?-.18:0
  }
 });
 for(const [i,el] of buttons.entries())on(el,'click',()=>{if(!active)pickup(i)});
 on(root,'pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||closing||e.target.closest('.nd-controls,.nd-close,.nd-display,a'))return;
  if(active&&e.target!==canvas)return;
  let i;
  if(active)i=active.i;
  else if(e.target.matches('.nd-tv'))i=groups.indexOf('crt');
  else if(e.target.matches('.nd-lamp'))i=groups.indexOf('lamp');
  else {
   i=indexAt(e);
   const zone=e.target.closest('[data-piece]');
   if(i<0&&zone)i=Number(zone.dataset.piece)
  }
  if(i<0)return;
  drag={i,id:e.pointerId,x:e.clientX,y:e.clientY,viewer:!!active,move:false};
  canvas.setPointerCapture(e.pointerId)
 });
 on(root,'pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.move&&Math.hypot(dx,dy)<5)return;
  drag.move=true;
  if(!drag.viewer){if(!active)pickup(drag.i);return}
  if(!active)return;
  root.classList.add('rotating');
  heading+=dx*.011;tilt+=dy*.009;
  drag.x=e.clientX;drag.y=e.clientY
 });
 on(root,'pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {i,viewer,move}=drag;drag=null;root.classList.remove('rotating');
  if(viewer||move)return;
  if(groups[i]==='lamp')switchLamp();
  else if(groups[i]==='crt')screenStorm();
  else pickup(i)
 });
 const release=()=>{drag=null;root.classList.remove('rotating')};
 on(root,'pointercancel',release);on(window,'blur',release);
 signal.addEventListener('abort',()=>{model.clear();dim.material.dispose();dim.geometry.dispose()},{once:true});
 return {draw,finish,get active(){return !!active}}
}
