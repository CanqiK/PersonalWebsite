import * as T from 'three';
function drawPhoto(ctx,image,x,y,w,h){
 const sw=Math.min(image.naturalWidth,image.naturalHeight*w/h),sh=sw*h/w;
 ctx.drawImage(image,(image.naturalWidth-sw)/2,(image.naturalHeight-sh)/2,sw,sh,x,y,w,h)
}
export function screens(scene,station,zh,signal){
 const $img=(src,apply)=>{let im=new Image();im.onload=()=>{if(!signal.aborted)apply(im)};im.src=src};
 function print(parent,w,h,pw,ph,x,y,z,rotation=0){
  const surface=document.createElement('canvas');surface.width=pw;surface.height=ph;
  const tex=new T.CanvasTexture(surface);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const m=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m);
  mesh.position.set(x,y,z);mesh.rotation.z=rotation;parent.add(mesh);
  const ctx=surface.getContext('2d');
  return {mesh,ctx,done(){tex.needsUpdate=true}}
 }
 const display=print(scene,.626,.353,1280,720,-.21,.577,-.097);
 const laptop=print(scene,.373,.213,720,410,.349,.534,-.1758);
 // Both LCDs sample the native canvas. Interference stays on the panels.
 const surge={value:0},burstFrame={value:0};
 function videoSignal(shader){
  shader.uniforms.surge=surge;shader.uniforms.burstFrame=burstFrame;
  shader.fragmentShader=`
   uniform float surge,burstFrame;
   float panelHash(float n){return fract(sin(n*41.327+burstFrame*11.391)*43758.54);}
  `+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(surge>0.){
    vec2 uv=vMapUv;
    float row=floor(uv.y*311.);
    float band=panelHash(floor(uv.y*19.));
    float split=step(.70,band);
    float tear=(band-.84)*.77*split+(panelHash(row)-.5)*.012;
    vec2 st=clamp(uv+vec2(tear*surge,0.),0.,1.);
    vec2 delta=vec2((.004+.018*split)*surge,0.);
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    vec3 signal=vec3(textureGrad(map,st+delta,dx,dy).r,
                     textureGrad(map,st,dx,dy).g,textureGrad(map,st-delta,dx,dy).b);
    float grain=panelHash(row*317.+floor(uv.x*511.));
    float tracking=step(.94,panelHash(row+77.));
    signal*=1.-.38*split-.18*mod(row,2.);
    signal+=vec3(.58,.87,1.)*(.025+.42*tracking)*grain;
    diffuseColor.rgb=mix(diffuseColor.rgb,signal,min(1.,surge*1.35));
   }
  `)
 }
 display.mesh.material.onBeforeCompile=laptop.mesh.material.onBeforeCompile=videoSignal;
 // Recess the phosphor surface behind the Bakelite lip. Coordinates are local to the CRT.
 const a=.17453,face=new T.Group();face.position.set(-.855,.19785,-.016);face.rotation.y=a;
 face.userData.part='crt';station.props.add(face);
 const tv=print(face,.195,.141,480,344,0,0,.0888);
 const rounded=(w,h,r)=>{
  const path=new T.Shape(),x=w/2,y=h/2;
  path.moveTo(-x+r,-y);path.lineTo(x-r,-y);path.quadraticCurveTo(x,-y,x,-y+r);
  path.lineTo(x,y-r);path.quadraticCurveTo(x,y,x-r,y);path.lineTo(-x+r,y);
  path.quadraticCurveTo(-x,y,-x,y-r);path.lineTo(-x,-y+r);path.quadraticCurveTo(-x,-y,-x+r,-y);return path
 };
 const trim=rounded(.211,.157,.012);trim.holes.push(rounded(.19,.136,.014));
 const lip=new T.Mesh(new T.ExtrudeGeometry(trim,{depth:.0074,bevelSize:.0011,bevelThickness:.0009,bevelSegments:4,curveSegments:10}),
  new T.MeshStandardMaterial({color:0x101923,metalness:.28,roughness:.37}));
 lip.position.z=.0838;face.add(lip);
 tv.mesh.material.onBeforeCompile=shader=>{
  videoSignal(shader);
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 at=abs(vMapUv-.5)*2.;
   float rim=smoothstep(.68,1.,max(at.x,at.y));
   diffuseColor.rgb*=1.-.49*rim;
   diffuseColor.rgb+=.043*pow(1.-vMapUv.x,3.)*vMapUv.y;
  `)
 };
 let laptopRequested=false;
 $img('assets/crocursionism-logo.webp',im=>{
  const c=tv.ctx;c.fillStyle='#a0c3c6';c.fillRect(0,0,480,344);
  const f=Math.min(397/im.width,302/im.height);
  c.globalCompositeOperation='multiply';c.drawImage(im,240-im.width*f/2,172-im.height*f/2,im.width*f,im.height*f);
  c.fillStyle='#192e3a44';for(let i=0;i<344;i+=5)c.fillRect(0,i,480,2);tv.done()
 });
 // Bend a thin glowing wire inside each of the six glass tubes.
 const paths=[
  '4 1 2 2 1 5 1 9 2 12 4 13 6 12 7 9 7 5 6 2 4 1',
  '2 4 5 1 5 13',
  '1 4 2 2 4 1 6 2 7 4 6 6 3 9 1 12.8 7 12.8',
  '1 2 4 1 6 2 7 4 6 6 3 7 6 7.5 7 10 6 12 4 13 1 12',
  '6 13 6 1 1 9 8 9',
  '7 1 2 1 1.5 6 4 5.5 6 6 7 9 6 12 4 13 1 12',
  '6 1 3 3 1 7 1 10 2 12 4 13 6 12 7 9 6 7 4 6 1 7',
  '1 1 7 1 4 7 3 13',
  '4 7 1 4 2 2 4 1 6 2 7 4 4 7 1 10 2 12 4 13 6 12 7 10 4 7',
  '7 7 4 8 2 7 1 4 2 2 4 1 6 2 7 5 6 9 3 13'
 ];
 const numerals=paths.map((path,i)=>{
  const v=path.split(' ').map(Number),pts=[];
  for(let j=0;j<v.length;j+=2)pts.push(new T.Vector3((v[j]-4)*.002,(7-v[j+1])*.00205,0));
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts,false,'catmullrom',[1,2,4,5,7].includes(i)?.14:.5),56,.00094,7,false)
 });
 const filament=new T.MeshBasicMaterial({color:0xffae54});
 const glow=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`varying vec2 coord;void main(){coord=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 coord;void main(){gl_FragColor=vec4(1.,.26,.04,.54*exp(-17.*dot(coord,coord)));}`});
 const halo=new T.PlaneGeometry(.042,.056);
 const digits=Array.from({length:6},(_,i)=>{
  const tube=new T.Mesh(numerals[0],filament);
  tube.position.set(-.49+i*.034,.165,-.015);
  const light=new T.Mesh(halo,glow);light.position.z=.002;tube.add(light);
  tube.userData.part='clock';station.props.add(tube);return tube
 });
 signal.addEventListener('abort',()=>numerals.forEach(n=>n.dispose()),{once:true});
 let lastSecond,lastCode=-1;
 function tick(readout,age,strength){
  surge.value=strength;
  const code=strength>.03?Math.floor(age*19):-1;
  burstFrame.value=code;
  const stamp=Date.now(),second=Math.floor(stamp/1000);
  if(second===lastSecond&&code===lastCode)return;
  const now=new Date(stamp);
  const t=[now.getHours(),now.getMinutes(),now.getSeconds()].map(v=>String(v).padStart(2,'0')).join(':');
  if(second!==lastSecond){
   readout.dateTime=t;readout.setAttribute('aria-label',t);
   lastSecond=second
  }
  lastCode=code;
  // Scramble the physical filaments only. The accessible time never changes to noise.
  const state=code<0?t.replaceAll(':',''):['889988','379416','957380','682799','490867','817694','998888'][code%7];
  digits.forEach((digit,i)=>digit.geometry=numerals[+state[i]])
  return true
 }
 const cards=[];
 const red=new T.MeshStandardMaterial({color:0x922510,metalness:.59,roughness:.28});
 const pinShape=new T.SphereGeometry(.006,12,8);
 function paper(w,h,pw,ph,rot){
  const p=print(scene,w,h,pw,ph,0,0,0,rot);
  const back=new T.Mesh(new T.BoxGeometry(w,h,.002),new T.MeshStandardMaterial({color:0xaeb6b6,roughness:.82}));
  back.position.z=-.0013;back.castShadow=true;p.mesh.add(back);
  const pin=new T.Mesh(pinShape,red);pin.position.set(0,h*.437,.001);p.mesh.add(pin);
  let c=p.ctx,g=c.createLinearGradient(0,0,pw,ph);g.addColorStop(0,'#9eabb1');g.addColorStop(.62,'#d1d2cd');g.addColorStop(1,'#9fa7aa');
  c.fillStyle=g;c.fillRect(0,0,pw,ph);c.fillStyle='#181c20';return p
 }
 // The small pinned card wraps the same titles that run across the phone card.
 const roles=zh?['行为装置艺术家。','空间叙事设计师。','实验戏剧导演。','数字艺术导师。']:
  ['Performative\ninstallation artist.','Spatial narrative\ndesigner.','Experimental theatre\ndirector.','Digital art mentor.'];
 const file=paper(.231,.223,560,540,.087);
 {
  const c=file.ctx;c.fillStyle='#1b1f23';c.font='19px monospace';c.fillText('CANQI / '+(zh?'个人档案':'PERSONAL FILE')+' — 001',34,72);
  c.fillRect(34,98,492,2);c.font='bold 40px Arial';
  roles.flatMap(role=>role.split('\n')).forEach((line,i)=>c.fillText(line,34,169+i*50));file.done()
 }
 const fileMobile=paper(.72,.204,1080,306,.043);
 const fm=fileMobile.ctx;fm.font='22px monospace';fm.fillText('CANQI / '+(zh?'个人档案':'PERSONAL FILE')+' — 001',38,46);
 fm.fillRect(38,64,1004,2);fm.font='bold 46px Arial';
 roles.forEach((role,i)=>fm.fillText(role.replace('\n',' '),38,117+i*52));fileMobile.done();
 for(let i=0;i<3;i++){
  let p=paper(.225,.131,630,366,[.045,-.035,.047][i]),c=p.ctx;
  c.font='21px monospace';c.fillText('CANQI / ID 0'+(i+1),33,51);c.fillText('燦琪',536,51);
  c.fillRect(32,74,566,2);c.fillRect(32,278,566,2);
  c.font='bold 54px Arial';c.fillText(zh?'燦琪，作为':'Canqi as',231,165);c.fillText(zh?['艺术家','导师','设计师'][i]:['artist','mentor','designer'][i],231,226);
  c.font='21px monospace';c.fillText((zh?['艺术 / 表演','教学 / 指导','空间 / 设计']:['ART / PERFORMANCE','TEACHING / MENTORING','SPACE / DESIGN'])[i],32,332);c.font='39px Arial';c.fillText('→',546,334);
  $img('assets/canqi-'+['artist','mentor','designer'][i]+'.webp',im=>{c.globalCompositeOperation='multiply';drawPhoto(c,im,32,90,167,167);p.done()});cards.push(p)
 }
 function resize(phone){
  laptop.mesh.visible=!phone;
  if(!phone&&!laptopRequested){
   laptopRequested=true;
   $img('office-screen.webp',im=>{drawPhoto(laptop.ctx,im,0,0,720,410);laptop.done()})
  }
  display.mesh.scale.setScalar(phone?1.21:1);display.mesh.position.set(phone?0:-.21,phone?.544:.577,-.097);
  file.mesh.visible=!phone;fileMobile.mesh.visible=phone;
  file.mesh.position.set(-.934,.715,-.574);fileMobile.mesh.position.set(0,1.25,-.435);
  cards.forEach((card,i)=>{
   card.mesh.position.set(phone?(i-1)*.331:.323+i*.278,phone?.985:.819+(i===1?.008:0),phone?-.435:-.574);
   card.mesh.scale.setScalar(phone?1.32:1)
  })
 }
 let frame=0;
 function project(w,index,lang,total){
  const local=++frame,c=display.ctx;
  c.fillStyle='#d3d7d3';c.fillRect(0,0,1280,720);c.fillStyle='#17212b';c.fillRect(569,0,711,720);
  const text=zh?w.zh:w.title.toUpperCase();
  let size=w.id==='power-off'||w.showBothTitles?128:w.id==='gavel-room'?101:85;
  if(w.byline){c.fillStyle='#26292a';c.font='bold 34px Arial';c.fillText(w.byline[lang],43,60,489)}
  let lines=[];
  do{
   c.font='1000 '+size+'px Arial';lines=[];
   for(let word of text.split(zh?'':' ')){
    let last=lines.length-1,attempt=(lines[last]||'')+(zh?'':' ')+word;
    if(last>=0&&c.measureText(attempt).width<490)lines[last]=attempt;else lines.push(word)
   }
   size-=4
  }while((lines.length*size>(w.byline?305:341)||lines.some(v=>c.measureText(v).width>498))&&size>48);
  c.fillStyle=c.strokeStyle='#191c21';c.lineWidth=3;
  const top=w.showBothTitles?235-size:w.byline?97:74;
  lines.forEach((v,i)=>{c.fillText(v,43,top+size*(i+1));if(!zh)c.strokeText(v,43,top+size*(i+1))});
  if(w.showBothTitles){c.font='bold 57px Arial';c.fillText(zh?w.title:w.zh,43,331,489)}
  c.fillRect(45,420,475,2);c.fillRect(45,551,475,2);
  c.font='bold 54px Arial';c.fillText('0'+(index+1),44,507);c.font='35px monospace';c.fillText('/ '+String(total).padStart(2,'0'),121,505);
  c.font='58px Arial';c.fillText('←',318,505);c.fillText('→',452,505);
  c.font='36px monospace';c.fillText(zh?'进入项目　→':'Open project  →',43,634);
  display.done();
  const tmp=document.createElement('template');tmp.innerHTML=window.CanqiProjects.thumbnail(w.id,lang,true,true);
  const src=tmp.content.querySelector('img')?.src;
  if(src)$img(src,im=>{
   if(local!==frame)return;
   drawPhoto(c,im,569,0,711,720);
   display.done()
  })
 }
 return {resize,project,tick,display,laptop,file,fileMobile,tv,cards}
}
