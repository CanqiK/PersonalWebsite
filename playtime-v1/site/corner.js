import {showcase} from './showcase.js?rev=desk-2';
import {employee,patrol} from './night-shift.js?rev=desk-2';
import {ferrofluid} from './ferrofluid.js?rev=desk-2';
import * as T from 'three';
import {station,lighting} from './live-model.js?rev=desk-2';
import {architecture} from './office-corner.js?rev=crt-6';
import {screens} from './displays.js?rev=lairomem-1';
const V=T.Vector3,clamp=T.MathUtils.clamp;
function free(tree){
 let all=new Set();
 tree.traverse(o=>{if(o.geometry)all.add(o.geometry);if(o.isInstancedMesh)all.add(o);if(o.material)for(let m of [o.material].flat()){all.add(m);for(let t of Object.values(m))if(t?.isTexture)all.add(t)}});
 all.forEach(a=>a.dispose());
}
export async function openRoom({root,lang,works,start,remember,audio,signal,items}){
 const $=s=>root.querySelector(s),all=s=>Array.from(root.querySelectorAll(s)),on=(el,t,fn,opt={})=>el.addEventListener(t,fn,{...opt,signal});
 const zh=lang==='zh',canvas=$('.room-gl'),project=$('.nd-project'),display=$('.nd-display'),status=$('.nd-loading'),readout=$('#readout');
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const [desk,staff]=await Promise.all([station(),employee(signal).catch(e=>{if(!signal.aborted)console.warn(e);return null})]);
 if(signal.aborted){free(desk.glb);if(staff)free(staff.scene);return}
 const respond=ferrofluid(desk,root,signal,zh);
 const gl=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 gl.outputColorSpace=T.SRGBColorSpace;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.shadowMap.autoUpdate=false;
 gl.transmissionResolutionScale=.36;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.016,90);
 scene.background=new T.Color(0x1e3449);scene.fog=new T.FogExp2(0x102236,.027);scene.add(desk.glb);
 const lights=lighting(scene,gl),ui=screens(scene,desk,zh,signal),worlds=[];
 // The workstation is always inside the booth. Keep it out of the glass refraction pass.
 scene.traverse(o=>{if(o.isLight)o.layers.enable(1);else if(o.isMesh)o.layers.set(1)});
 const fly=patrol(scene,audio);
 if(staff)scene.add(staff.scene);
 const sky=scene.background;
 // Both passes share one world transform update, including the moving lights.
 gl.autoClear=false;scene.matrixWorldAutoUpdate=false;
 let width,height,lastDpr,phone,world,index=start,swipe=null,blocked=0,locked=0;
 let baseDpr,quality=1,sampled=0,slow=0;
 let px=0,py=0,lookX=0,lookY=0,t=0,last=0,raf=0,flashAt=-9,apparitionAt=-9,lampOn=true,entry=true;
 const nav=all('.nd-id'),prints=all('.nd-print'),buttons=all('[data-piece]');
 const lamp=$('.nd-lamp'),tv=$('.nd-tv'),file=$('.nd-file'),laptop=$('.nd-laptop');
 function show(delta){
  if(delta)window.canqiCue(delta>0?'next':'previous');
  index=(index+delta+works.length)%works.length;remember(index);
  project.href=works[index].href||'#artist/project/'+works[index].id;
  project.setAttribute('aria-label',[(zh?works[index].zh:works[index].title),works[index].byline?.[lang]].filter(Boolean).join(' · '));
  ui.project(works[index],index,lang,works.length);
 }
 show(0);document.title='CANQI 燦琪 — '+(zh?'雨夜工位':'Night Shift');
 const q=new V(),rects=new WeakMap();
 function hit(el,object,x,y,z,w,h){
  let x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity;
  for(let i=0;i<4;i++){
   q.set(x+(i%2?.5:-.5)*w,y+(i>1?.5:-.5)*h,z).applyMatrix4(object.matrixWorld).project(cam);
   const a=width*(1+q.x)/2,b=height*(1-q.y)/2;
   x1=Math.min(x1,a);x2=Math.max(x2,a);y1=Math.min(y1,b);y2=Math.max(y2,b);
  }
  const min=phone?19:12,dw=Math.max(x2-x1,min),dh=Math.max(y2-y1,min);
  const css='left:'+((x1+x2-dw)*.5).toFixed(1)+'px;top:'+((y1+y2-dh)*.5).toFixed(1)+'px;width:'+dw.toFixed(1)+'px;height:'+dh.toFixed(1)+'px';
  if(rects.get(el)!==css){el.style.cssText=css;rects.set(el,css)}
 }
 function plane(el,{mesh}){
  const {width,height}=mesh.geometry.parameters;
  hit(el,mesh,0,0,0,width,height)
 }
 function align(){
  plane(display,ui.display);plane(file,phone?ui.fileMobile:ui.file);
  plane(tv,ui.tv);if(!phone)plane(laptop,ui.laptop);
  nav.forEach((e,i)=>plane(e,ui.cards[i]));
  buttons.forEach((e,i)=>hit(e,desk.props,...items[i].hit));
  prints.forEach((e,i)=>hit(e,desk.props,-.696+.124*i,.002,.365,.105,.036));
  hit(lamp,desk.props,.803,.433,-.132,.233,.159)
 }
 function switchLamp(){
  window.canqiCue('switch');
  lampOn=!lampOn;lamp.setAttribute('aria-pressed',String(lampOn))
 }
 function screenStorm(){storm(true)}
 const viewer=showcase({root,desk,gl,scene,cam,on,signal,buttons,items,reduce,screenStorm,switchLamp});

 // Zoom the perspective projection. Re-render the original detail at canvas resolution.
 let lens=null,magnification=1,focusX=0,focusY=0,aimX=0,aimY=0;
 function aim(e){
  const box=canvas.getBoundingClientRect();
  aimX=clamp(2*(e.clientX-box.left)/box.width-1,-1,1);
  aimY=clamp(1-2*(e.clientY-box.top)/box.height,-1,1)
 }
 function releaseLens(){
  if(!lens)return;
  const {id}=lens;lens=null;
  window.canqiCue('select');
  root.classList.remove('desk-zooming');
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
 }
 on(root,'pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==2||e.buttons!==2||viewer.active||e.target.closest('.nd-controls'))return;
  e.preventDefault();e.stopImmediatePropagation();swipe=null;
  window.canqiCue('zoom');
  lens={id:e.pointerId,scale:clamp(5400/width,4,6)};
  canvas.setPointerCapture(e.pointerId);root.classList.add('desk-zooming');
  aim(e);focusX=aimX;focusY=aimY
 },{capture:true});
 on(root,'contextmenu',e=>{if(!viewer.active&&!e.target.closest('.nd-controls'))e.preventDefault()});
 on(root,'pointermove',e=>{
  if(e.pointerId!==lens?.id)return;
  if(!(e.buttons&2))releaseLens();else aim(e)
 },{capture:true});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])on(root,event,e=>{if(e.pointerId===lens?.id)releaseLens()},{capture:true});
 on(window,'blur',releaseLens);
 on(document,'visibilitychange',releaseLens);
 on(document,'keydown',e=>{if(e.key==='Escape')releaseLens()});
 signal.addEventListener('abort',releaseLens,{once:true});
 function resize(){
  if(!root.isConnected)return;
  const w=root.clientWidth,h=Math.max(180,innerHeight-document.getElementById('header').offsetHeight);
  if(w===width&&h===height&&window.devicePixelRatio===lastDpr)return;
  releaseLens();magnification=1;viewer.finish();
  width=w;height=h;lastDpr=window.devicePixelRatio;
  root.style.setProperty('--room-h',height+'px');const ratio=width/height;
  phone=ratio<.9||(width<761&&ratio<1.1);
  root.classList.toggle('portrait',phone);laptop.hidden=phone;
  desk.resize(phone);ui.resize(phone);
  if(world)world.room.visible=false;
  world=worlds[+phone]??=architecture(scene,phone);world.room.visible=true;
  baseDpr=Math.min(phone?2:1.65,lastDpr||1,Math.sqrt((phone?1100000:2100000)/(width*height)));
  quality=1;sampled=slow=0;
  gl.setDrawingBufferSize(width,height,baseDpr);gl.shadowMap.needsUpdate=true;cam.aspect=ratio;
  lookX=lookY=px=py=0;scene.updateMatrixWorld(true);camera(1,true)
 }
 // Adapt to sustained GPU pressure, ignoring pauses, storms and inspection.
 // Only step down once per viewport to avoid reallocating the canvas in a loop.
 function sampleDesk(gap){
  if(quality<1||gap>150||t<.6||reduce.matches||viewer.active||lens||t-flashAt<1.6)return;
  if(gap>26)slow++;
  if(++sampled<90)return;
  if(slow>=10){
   quality=slow>=36?.82:.90;
   gl.setDrawingBufferSize(width,height,baseDpr*quality)
  }
  sampled=slow=0
 }
 const target=new V(),eye=new V();
 const interferenceEnd=1.36,thunderTail=3.8,returnDuration=1.35;
 let lastGlance=0;
 function camera(f,force=false){
  // Begin the return on the same frame the watcher disappears.
  const age=t-apparitionAt;
  const returnAge=age-world.apparitionDuration;
  const glance=reduce.matches||lens||viewer.active?0:
   T.MathUtils.smoothstep(age,0,.27)*(1-T.MathUtils.smootherstep(returnAge,0,returnDuration));
  const shifted=glance!==lastGlance;
  lastGlance=glance;
  if(!force&&!shifted&&!lens&&magnification===1&&Math.abs(lookX-px)+Math.abs(lookY-py)<.00003)return;
  if(!lens){px+=(lookX-px)*f;py+=(lookY-py)*f}
  const k=1-(1-f)**2.9;
  focusX+=(aimX-focusX)*k;focusY+=(aimY-focusY)*k;
  magnification+=((lens?.scale??1)-magnification)*k;
  if(!lens&&magnification<1.001)magnification=1;
  // Level horizon, centred behind the keyboard. Pitch the optical axis toward the desktop.
  const d=phone?2.1:1.50, ch=(phone?.78:.55)+py*.013+.064*glance;
  const sy=phone?Math.max(1.81,.907/cam.aspect):Math.max(1.135,2.10/cam.aspect);
  const pitch=phone?0:.146;
  eye.set(px*(phone?.018:.033),ch,d);

  const shift=phone?1-2*(1.028+py*.014+Math.min(.25,Math.max(0,sy-1.4)*.25))/sy:0;
  const fov=2*Math.atan(sy/(2*d));
  const rise=Math.atan(Math.tan(fov*.5)*(1+shift))-pitch;
  const tilt=clamp(Math.atan(phone?.441:.382)-rise,0,.161);
  target.y=ch-d*Math.tan(pitch-glance*tilt)-py*.01;
  cam.position.copy(eye);cam.lookAt(target);cam.fov=T.MathUtils.radToDeg(fov);
  cam.zoom=magnification;cam.updateProjectionMatrix();
  const limit=magnification-1;
  // Keep the point under the pointer fixed as the lens changes focal length.
  cam.projectionMatrix.elements[8]=focusX*limit;
  cam.projectionMatrix.elements[9]=shift*magnification+focusY*limit;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld(true);
  align()
 }
 function storm(summon=false){
  if(!summon)window.canqiCue('switch');
  if(t-flashAt<1.55)return;
  audio.thunder(summon?thunderTail:0);
  if(reduce.matches)return;
  flashAt=t;root.classList.add('storm');
  if(summon)apparitionAt=t
 }
 const brand=document.querySelector('#header .brand');
 if(brand)on(brand,'click',e=>{
  if(!root.isConnected||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||location.hash!=='#main')return;
  e.preventDefault();viewer.finish();storm()
 });
 on(tv,'click',screenStorm);on(lamp,'click',switchLamp);
 all('[data-step]').forEach(el=>on(el,'click',()=>show(+el.dataset.step)));
 on(display,'wheel',e=>{if(e.ctrlKey)return;e.preventDefault();if(performance.now()>locked){show(Math.sign(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY));locked=performance.now()+440}},{passive:false});
 on(display,'keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(e.key==='ArrowLeft'?-1:1)}});
 on(project,'pointerdown',e=>{if(e.button!==0)return;swipe=e.clientX;project.setPointerCapture(e.pointerId)});
 on(project,'pointercancel',()=>swipe=null);
 on(project,'pointerup',e=>{if(swipe!==null&&Math.abs(e.clientX-swipe)>25){show(e.clientX<swipe?1:-1);blocked=performance.now()+320}swipe=null});
 on(root,'click',e=>{if(performance.now()<blocked){e.preventDefault();e.stopImmediatePropagation()}},{capture:true});
 on(root,'dragstart',e=>e.preventDefault());
 on(root,'pointermove',e=>{
   if(viewer.active||e.pointerType!=='mouse'||e.buttons||reduce.matches||swipe!==null)return;
   const r=root.getBoundingClientRect();
   lookX=1-2*(e.clientX-r.left)/width;lookY=1-2*(e.clientY-r.top)/height;
 });
 function rest(){lookX=lookY=0}
 on(root,'pointerleave',rest);on(window,'blur',rest);
 function room(flash,age,bulb,time){
  world.update(time,flash,age);staff?.walk(time);
  lights.update(phone,bulb,flash);desk.lamp(bulb);
  const dirty=gl.shadowMap.needsUpdate;
  const relight=lights.shadowFrame(flash,t-flashAt,dirty);
  gl.shadowMap.needsUpdate=false;cam.layers.set(0);scene.background=sky;
  scene.updateMatrixWorld();
  gl.render(scene,cam);
  cam.layers.set(1);scene.background=null;gl.shadowMap.needsUpdate=dirty||relight;
  gl.render(scene,cam)
 }
 function frame(now){
  if(signal.aborted||document.hidden||!root.isConnected)return;
  raf=requestAnimationFrame(frame);
  if(now-last<(reduce.matches&&!viewer.active&&!lens?120:15))return;
  sampleDesk(now-last);
  const dt=Math.min(.09,(now-last)*.001);t+=dt;last=now;
  const a=t-flashAt;
  // Return stroke, brief lull and weaker second arc. Always render the peak on slow GPUs.
  const flash=Math.max(0,1-Math.max(0,a-.085)*4.15,.93-Math.abs(.435-a)*3.04);
  const flicker=a<1.36&&(a<.15||a>.31&&a<.44||a>.69&&a<.855)?.075:1;
  if(a>1.5)root.classList.remove('storm');
  // Only the CRT summons the interference. A final pulse trails the return stroke.
  const age=t-apparitionAt;
  const surge=age>=0&&age<interferenceEnd?Math.max(0,1.24-age*5.4,
   1-Math.abs(age-.435)*4.7,.63-Math.abs(age-1.12)*2.8):0;
  const time=reduce.matches?0:t;
  fly(time,phone);
  const clockChanged=ui.tick(readout,age,Math.min(1,surge));
  const fluidChanged=(!viewer.cached||viewer.part==='speaker')&&respond(dt,t,surge);
  if(viewer.cached){
   viewer.draw(viewer.part==='clock'&&clockChanged||viewer.part==='speaker'&&fluidChanged);
   if(viewer.active)return
  }
  if(!viewer.active)camera(reduce.matches?1:1-Math.exp(-dt*8));
  room(flash,age,lampOn?flicker:0,time);
  if(viewer.active)viewer.draw(true);
  if(entry){
   entry=false;status.hidden=true;root.dataset.live='webgl2';
   console.info('CANQI corner WebGL2',gl.info.render.triangles,gl.info.render.calls)
  }
 }
 signal.addEventListener('abort',()=>{
  cancelAnimationFrame(raf);ro.disconnect();free(scene);lights.dispose();gl.dispose()
 },{once:true});
 const ro=new ResizeObserver(resize);
 resize();
 // Queue both sets of lighting programs together. Put the moving actors in
 // view for the glass pass while the loading screen still covers the canvas.
 await Promise.all([gl.compileAsync(scene,cam),viewer.warmup()]);
 if(signal.aborted||!root.isConnected)return;
 fly(10,phone,true);
 room(0,9,1,10);
 ro.observe(document.getElementById('header'));on(window,'resize',resize);
 on(document,'visibilitychange',()=>{cancelAnimationFrame(raf);if(!document.hidden)raf=requestAnimationFrame(frame)});
 on(root,'desk-pause',()=>{
  cancelAnimationFrame(raf);ro.disconnect();releaseLens();viewer.finish();rest();audio.pause(true);
  flashAt=apparitionAt=-9;root.classList.remove('storm');
 });
 on(root,'desk-resume',()=>{
  entry=true;last=0;ro.observe(document.getElementById('header'));resize();
  document.title='CANQI 燦琪 — '+(zh?'雨夜工位':'Night Shift');
  audio.pause(document.hidden);cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
 });
 raf=requestAnimationFrame(frame);
}
