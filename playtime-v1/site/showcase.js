import * as T from 'three';

export function showcase({root,desk,gl,scene,cam,on,signal,buttons,items,reduce,screenStorm,switchLamp}){
 const canvas=root.querySelector('canvas'),close=root.querySelector('.nd-close');
 const groups=items.map(item=>item.part);
 const ui=root.querySelector('.viewer-caption'),model=new T.Group(),stage=new T.Scene(),eye=new T.PerspectiveCamera(32,1,.001,12);
 stage.environment=scene.environment;stage.environmentIntensity=.85;
 const ambient=new T.HemisphereLight(0xe8f3ff,0x7890aa,1.46),key=new T.DirectionalLight(0xfff4df,1.86),rim=new T.DirectionalLight(0x9ccfff,2.25);
 key.position.set(-2,3,3);rim.position.set(2,1,-2);
 stage.add(model,ambient,key,rim);
 // Keep the last desk image on the GPU, in canvas colour space. The object
 // still renders in 3D, with its own lights and full-resolution materials.
 let backdrop;
 const dim=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{progress:{value:0},deskImage:{value:null}},depthWrite:false,depthTest:false,
  vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 st;uniform float progress;uniform sampler2D deskImage;void main(){
   float glow=exp(-8.*dot(st-.5,st-.5));
   vec3 tint=mix(vec3(.008,.021,.035),vec3(.085,.14,.20),glow);
   gl_FragColor=vec4(mix(texture2D(deskImage,st).rgb,tint,progress*(.97-.056*glow)),1.);}`
 }));
 const shade=new T.Scene();shade.add(dim);dim.frustumCulled=false;
 let transition=0,active=null,drag=null,elapsed=0,closing=false,heading=0,tilt=0;
 const bounds=new T.Box3(),center=new T.Vector3(),extent=new T.Vector3(),source=new T.Vector3();
 const f=Math.tan(eye.fov*Math.PI/360);
 const rotation=new T.Quaternion(),base=new T.Quaternion(),angles=new T.Euler(),view=new T.Vector3();
 const ray=new T.Raycaster();ray.layers.set(1);
 const parts=groups.map(()=>[]),pickables=[];
 desk.glb.traverse(o=>{
  const i=groups.indexOf(o.userData.part);
  if(i<0||groups[i]==='mug'&&o.material?.name==='Dark stained ash')return;
  parts[i].push(o);o.traverse(child=>{if(child.isMesh)pickables.push(child)})
 });
 function warmup(){
  // Prepare the inspection lighting variants without moving the real props.
  const samples=new T.Group();
  for(const o of pickables)samples.add(new T.Mesh(o.geometry,o.material));
  return Promise.all([gl.compileAsync(samples,eye,stage),gl.compileAsync(shade,eye)])
 }
 function capture(){
  if(!backdrop||backdrop.image.width!==canvas.width||backdrop.image.height!==canvas.height){
   backdrop?.dispose();
   backdrop=new T.FramebufferTexture(canvas.width,canvas.height);
   dim.material.uniforms.deskImage.value=backdrop
  }
  gl.copyFramebufferToTexture(backdrop);
  active.captured=true
 }
 function indexAt(e){
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam);
  let o=ray.intersectObjects(pickables,false).find(hit=>hit.object.visible)?.object;
  while(o&&o!==desk.glb){const i=groups.indexOf(o.userData.part);if(i>=0)return i;o=o.parent}
  return -1
 }
 function pickup(i){
  if(active||i<0)return;
  const id=groups[i],objects=parts[i].filter(o=>o.visible);
  if(!objects.length)return;
  window.canqiCue('lift');
  elapsed=0;transition=performance.now();closing=false;
  tilt=({mouse:.88,keyboard:1.12,papers:1.30,car:.37,moon:.36,clock:.08,speaker:.03,books:.14,headphones:.16})[id]??.18;
  heading=id==='car'?-.26:id==='crt'?-.17453:0;
  bounds.makeEmpty();for(let o of objects)bounds.expandByObject(o);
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
  root.dataset.holding=id;root.classList.add('studying');close.hidden=false;
  ui.querySelector('strong').textContent=active.button.dataset.label;
  close.focus({preventScroll:true})
 }
 function finish(){
  if(!active)return;
  model.clear();
  for(let obj of active.objects)obj.visible=true;
  const button=active.button;
  active=null;drag=null;closing=false;elapsed=0;
  root.classList.remove('studying','rotating','returning');delete root.dataset.holding;close.hidden=true;
  button.focus({preventScroll:true})
 }
 function back(){
  if(!active||closing)return;
  window.canqiCue('back');
  drag=null;transition=performance.now()-(1-elapsed)*420;closing=true;root.classList.add('returning');
  // Refresh the backdrop while still dim, before the return animation.
  if(reduce.matches)finish();else active.captured=false
 }
 function draw(changed){
  if(!active)return;
  if(!active.captured)capture();
  if(elapsed===1&&!closing&&!changed&&!active.dirty)return;
  active.dirty=false;
  const phase=T.MathUtils.clamp((performance.now()-transition)/420,0,1);
  elapsed=closing?(reduce.matches?0:1-phase):reduce.matches?1:phase;
  if(closing&&elapsed<=0){finish();return}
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
   active.dirty=true;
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
  active.dirty=true;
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
 signal.addEventListener('abort',()=>{model.clear();backdrop?.dispose();dim.material.dispose();dim.geometry.dispose()},{once:true});
 return {draw,finish,warmup,get active(){return !!active},get cached(){return !!active?.captured},get part(){return active?.id}}
}
