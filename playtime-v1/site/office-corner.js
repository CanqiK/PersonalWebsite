import {apparition,apparitionDuration} from './apparition.js?rev=crt-6';
import {rooftop} from './night-shift.js?rev=desk-2';
import * as T from 'three';
export function architecture(scene,phone){
 const room=new T.Group();scene.add(room);
 const cube=new T.BoxGeometry(1,1,1),obj=new T.Object3D(),buckets=new Map();
 let seed=904;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const lit=(color,metalness=.24,roughness=.58)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const raw=c=>new T.MeshBasicMaterial({color:c});
 const steel=lit(0x293642,.61,.37),edge=lit(0x52606a,.64,.29),black=lit(0x111d29),wall=lit(0x2b3641),tread=lit(0x243243,.32,.44),seam=lit(0x16222e),strip=raw(0xbadcef),bar=raw(0x476b87);
 function box(mat,x,y,z,w,h,d,color,angle=0){
  let list=buckets.get(mat);if(!list)buckets.set(mat,list=[]);
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.y=angle;obj.updateMatrix();
  list.push([obj.matrix.clone(),color])
 }
 const gx=-2.88,gz=-2.82;
 // Orthogonal circulation aisles. Both façades use the same floor and ceiling datum.
 box(seam,2,-.784,1,14,.04,12);
 for(let i=0;i<15;i++)for(let j=0;j<13;j++)box((i+j)%2?wall:tread,gx+.35+i*.7,-.76,gz+.35+j*.7,.696,.01,.696);
 const extra=phone?.56:0;
 box(wall,2,2.42+extra,2.18,12,.08,10);
 for(let j=0;j<2;j++){
  const pane=(mat,u,y,d,w,h,b)=>j?box(mat,gx+d,y,gz+u,b,h,w):box(mat,gx+u,y,gz+d,w,h,b);
  pane(steel,5,-.68,0,10,.16,.18);
  for(const h of [-.19,phone?1.31:1.58,2.31+extra]){
   pane(black,5,h,0,10,.062,.092);pane(edge,5,h+.026,.05,10,.008,.008)
  }
  for(let i=0;i<10;i++){
   pane(black,i*1.06,.8+extra/2,0,.077,3.18+extra,.134);
   pane(edge,i*1.06+.027,.8+extra/2,.068,.009,3.18+extra,.008);
   pane(steel,i*1.06,.8+extra/2,.077,.022,3.18+extra,.021);
   for(let a=0;a<8;a++)pane(steel,i*1.06+.013,-.56+a*.415,.069,.05,.011,.012);
   pane(steel,i*1.06+.53,2.34+extra,1.05,.03,.07,2.16);
   if(i%2==0&&(!j||i>0)){
    pane(black,i*1.06+.55,2.27+extra,.93,.95,.073,.23);
    pane(strip,i*1.06+.55,2.228+extra,.93,.89,.009,.148);
   }
  }
  for(let q=0;q<5;q++)pane(edge,5,2.342+extra,.13+q*.53,10,.044,.022);
  pane(steel,5,-.57,.22,10,.33,.09);pane(bar,5,-.41,.22,10,.012,.084);
 }
 box(steel,gx+.078,.8,gz+.078,.235,3.3,.235);
 // Two curtain walls meeting at the corner. Streaks are anchored in glass coordinates.
 const wetClock={value:0};
 const wet=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:wetClock},
 vertexShader:`varying vec2 st;varying vec3 N,V;
 void main(){vec4 w=modelMatrix*vec4(position,1.);st=uv*vec2(10.6,3.08);V=cameraPosition-w.xyz;N=mat3(modelMatrix)*normal;
 gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec2 st;varying vec3 N,V;uniform float clock;
 void main(){
 float col=floor(st.x*18.);float phase=fract(sin(col*29.2)*437.77);
 float y=fract(st.y*.55+clock*(.04+phase*.135)+phase*7.);
 float dx=abs(fract(st.x*18.)-.15-.7*phase-.035*sin(st.y*47.+col));
 float streak=(1.-smoothstep(.002,.042,dx))*max(0.,1.-y*4.7);
 vec3 v=normalize(V);float fresnel=pow(1.-abs(dot(normalize(N),v)),3.);
 float rib=1.-smoothstep(.003,.032,abs(fract(st.x/1.06)-.032));
 float lamp=exp(-24.*abs(v.y+.285))*smoothstep(.2,.85,cos(st.x*3.));
 gl_FragColor=vec4(.48,.74,.93,.018+.14*streak+.13*fresnel+.045*rib+.12*lamp);
 }`});
 for(let left of [false,true]){
  const wallPane=new T.Mesh(new T.PlaneGeometry(10.6,3.08),wet);
  wallPane.position.set(gx+(left?0:5.3),.82,gz+(left?5.3:0));
  wallPane.rotation.y=left?Math.PI/2:0;room.add(wallPane)
 }
 // Opaque return at the adjacent workstation.
 const endX=phone?.625:1.22,endZ=phone?-.45:-.59,H=phone?1.4:.925;
 const fabric=lit(0x1a2e3f,.05,.82);
 box(fabric,endX,(H-.75)*.5,endZ+.697,.037,H+.75,1.4);
 box(edge,endX,H,endZ+.697,.05,.018,1.42);
 box(steel,endX,.08,endZ+1.39,.053,H+.82,.042);
 for(let i=0;i<3;i++)box(black,endX-.019,.008+i*.009,endZ+.697,.006,.004,1.38);
 // Adjacent cubicles setback from both circulation paths.
 for(let i=0;i<5;i++){
  const x=3.58+i*1.75;
  box(steel,x,.02,-.67,1.71,1.54,.06);
  box(edge,x,.805,-.67,1.73,.032,.068);
  box(steel,x-.846,.02,.26,.04,1.55,1.84);
  box(edge,x-.846,.8,.26,.048,.018,1.84);
  box(black,x,0,-.2,1.68,.052,.71);
  box(black,x,.34,-.33,.63,.38,.066);
  box(i%2?bar:strip,x,.34,-.29,.59,.34,.009);
 }
 // Façades use local building coordinates, including side elevations, lintels and individual rooms.
 const bands=raw(0x0b1521),windows=raw(0xffffff);
 const strike={value:0};
 let neon,firstTower;const block=new T.ShaderMaterial({uniforms:{strike},vertexShader:`
 varying vec3 P,N;varying float id;
 void main(){
   vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
   P=world.xyz; N=normal;id=instanceMatrix[3].x+instanceMatrix[3].z*3.;
   gl_Position=projectionMatrix*viewMatrix*world;
 }`,fragmentShader:`
 varying vec3 P,N;varying float id;uniform float strike;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 void main(){
  float dist=length(cameraPosition-P);
  float seed=hash(vec2(id,7.));
  vec2 grid=vec2(dot(P.xz,abs(N.zx)),P.y)*vec2(2.9+seed,1.45+seed*.38)+id;
  vec2 cell=floor(grid),uv=fract(grid)-.5;
  float row=hash(vec2(cell.y,id)),room=hash(cell),suite=hash(floor(cell/vec2(3.,1.)));
  float side=.65+.35*abs(N.z);
  vec3 base=vec3(.029,.065,.106)*(side+.46*seed+strike*.91);
  base+=vec3(.012,.021,.028)*step(.39,abs(uv.y));
  base*=.75+.55*hash(vec2(cell.x,id))+.08*room;
  vec2 q=abs(uv)/vec2(.31+.08*seed,.175+.14*row);
  float facade=1.-abs(N.y);
  float glow=step(.71,room*.6+suite*.4+row*.13)*facade;
  float edge=max(q.x,q.y);
  float windowLight=(1.-smoothstep(.74,1.04,edge))*(.76+.24*uv.y);
  windowLight*=mix(1.,.44,step(.92,fract(grid.y*5.))*step(.65,suite));
  vec3 bulb=mix(vec3(.37,.68,.93),vec3(.88,.95,1.),row);
  if(hash(cell+6.7)>.82)bulb=vec3(1.,.8,.54);
  vec3 city=base+bulb*glow*(.28+.97*hash(cell+3.45))*(windowLight+.18*exp(-1.48*dot(uv,uv)*9.));
  vec3 mist=vec3(.109,.2,.296)*(1.+strike*2.25);
  gl_FragColor=vec4(mix(city,mist,smoothstep(8.,87.,dist)*.97),1.);
 }`});
 for(let j=0;j<2;j++){
  const b=(m,u,y,d,w,h,l,c)=>j?box(m,-d,y,u,l,h,w,c):box(m,u,y,-d,w,h,l,c);
  for(let r=0;r<3;r++)for(let k=-8;k<=8;k++){
   let u=k*8.9+rnd()*1.8,dep=17+18*r+rnd()*6,w=3.2+rnd()*4.1,top=-2+rnd()*12+3*r;
   if(r===0&&k===0)top=2.15;
   const perch=!j&&!r&&k===0;
   if(perch){
    top=phone?7.59:5.68;
    firstTower={x:u,top,front:-dep,width:w,depth:5.2};
    // Projecting cornice, mechanical room at the rear, ledges against the front wall.
    b(bands,u,top-.04,dep+2.56,w+.19,.13,5.39);
    for(const level of [.22,.41,1.54,2.69,3.82]){
     b(bands,u,top-level,dep-.084,w+.24,.065,.2);
    }
    for(const edge of [-1,1]){
     b(bands,u+edge*w*.478,top-2.68,dep-.073,.12,5.34,.18);
     b(windows,u+edge*w*.459,top-.23,dep-.206,.046,.064,.05,0xff8b52)
    }
   }
   if(!j&&!r&&k===-1){
    top=4.0;
    if(!phone)neon=rooftop(room,u+1.33,top,-dep+.12)
   }
   if(perch&&phone)neon=rooftop(room,u-.26,top-.64,-dep+.12);
   if(u< -dep+1)continue;
   b(block,u,top-17,dep+2.6,w,34,5.2);
   const service=perch?4.19:1.5;
   b(block,u,top+.45,dep+service,w*.6,.9,1.9);
   b(bands,u-.7,top+1.03,dep+service+.4,.043,2.1,.043);
   b(windows,u-.7,top+2.09,dep+service+.4,.07,.099,.07,0xef4938);
   for(let i=-2;i<=2;i++)b(bands,u+i*w*.207,top-12,dep-.053,.085,24,.083);
  }
 }
 // Frame around the full worktop, with a short left return below the window.
 const span=phone?1.25:2.44,high=phone?1.4:.925,X=span/2,Z=phone?-.45:-.59;
 const glass=new T.MeshPhysicalMaterial({color:0x85afc7,roughness:.237,metalness:.02,transmission:.927,thickness:.018,ior:1.4,side:T.FrontSide,envMapIntensity:.12});
 const pane=new T.Mesh(cube,glass);pane.position.set(0,high/2-.06,Z);pane.scale.set(span,high+.12,.015);room.add(pane);
 for(const x of [-X,X]){
  box(steel,x,(high-.74)*.5,Z,.028,high+.74,.042);box(edge,x+.01,high/2,Z+.022,.003,high,.003)
 }
 box(edge,0,high,Z,span+.023,.017,.032);
 box(steel,0,.019,Z,span,.036,.038);
 box(black,0,.047,Z+.017,span,.017,.012);
 const side=new T.Mesh(cube,glass);side.position.set(-X,.183,Z+.455);side.scale.set(.015,.49,.9);room.add(side);
 box(steel,-X,.43,Z+.45,.026,.019,.916);box(steel,-X,-.04,Z+.897,.026,.95,.025);
 for(let i=0;i<6;i++)box(steel,-X+.03+i*(span-.06)/5,high-.012,Z+.013,.023,.045,.018);
 for(const [mat,list] of buckets){
  const m=new T.InstancedMesh(cube,mat,list.length);
  list.forEach(([a,c],i)=>{m.setMatrixAt(i,a);if(c!=null)m.setColorAt(i,new T.Color(c))});
  m.frustumCulled=false;m.receiveShadow=!!mat.isMeshStandardMaterial;room.add(m)
 }
 // Rain volume outside both façades. Each segment falls in world space on the GPU.
 const pos=[],info=[];
 for(let i=0;i<(phone?3400:6700);i++){
  let side=i%2,u=-7+rnd()*16,d=-2.99-rnd()**2*7,v=rnd()*7,spd=2+rnd()*4;
  for(let k=0;k<=1;k++){
   pos.push(side?d:u,v,side?u:d);info.push(spd,k,rnd()*.18+.055)
  }
 }
 const rg=new T.BufferGeometry();
 rg.setAttribute('position',new T.Float32BufferAttribute(pos,3));rg.setAttribute('drop',new T.Float32BufferAttribute(info,3));
 const uniforms={time:wetClock,flash:strike};
 const rm=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute vec3 drop;uniform float time;varying float light;
 void main(){vec3 p=position;float y=mod(p.y-time*drop.x,7.)-3.;p.y=y+drop.y*drop.x*.021;p.x-=.064*p.y;
 vec4 view=modelViewMatrix*vec4(p,1.);light=(.3+drop.y)*drop.z*min(1.,4.8/-view.z);gl_Position=projectionMatrix*view;}`,
 fragmentShader:`varying float light;uniform float flash;void main(){gl_FragColor=vec4(.5,.72,1.,light*(1.+flash*3.8));}`});
 const rain=new T.LineSegments(rg,rm);rain.frustumCulled=false;room.add(rain);
 const beads=new T.InstancedMesh(new T.SphereGeometry(1,5,4),new T.MeshStandardMaterial({color:0x7898ac,transparent:true,opacity:.38,roughness:.14,metalness:.74,depthWrite:false}),1100);
 for(let i=0;i<beads.count;i++){
  const a=rnd()*6-2.8,r=.001+rnd()**4*.006;
  obj.position.set(i%2?a:gx-.016,rnd()*3-.7,i%2?gz-.016:a);obj.scale.set(r,r*(1+rnd()*2),r);obj.updateMatrix();beads.setMatrixAt(i,obj.matrix)
 }
 room.add(beads);
 // Backlight the wet air behind the creature. Its depth and the window geometry cut into the glare.
 const burst=new T.Mesh(new T.PlaneGeometry(94,46),new T.ShaderMaterial({
  uniforms:{strike},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 pos;void main(){
   pos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`varying vec2 pos;uniform float strike;
  void main(){
   float d=length(pos*vec2(.44,.65));
   float core=1.56*exp(-.106*d*d)+.63*exp(-.075*d);
   float threads=exp(-.68*abs(pos.y+.08*pos.x));
   core+=.68*exp(-.042*dot(pos-vec2(13.,3.),pos-vec2(13.,3.)));
   gl_FragColor=vec4(vec3(.79,.91,1.)*(core+.16*threads),strike);
  }`
 }));
 burst.position.set(phone?-2.3:-6.4,phone?12.6:8.54,-34.65);
 room.add(burst);
 const bolt=new T.Group();room.add(bolt);
 const lm=raw(0xe9faff);
 const main=[];
 for(let i=0;i<=55;i++){
  let v=i/55;
  main.push(new T.Vector3((phone?-3.25:-13.65)-v*5.1+Math.sin(i*.75)*.32+rnd()*.65,(phone?19.4:14.74)-v*15.8,-34.02+.2*v))
 }
 function arc(pts,r){
  bolt.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),pts.length*2,r,5),lm))
 }
 arc(main,.05);
 for(let k=0;k<7;k++){
  const branch=[main[6+k*4]];
  for(let j=0;j<11;j++)branch.push(branch.at(-1).clone().add(new T.Vector3((k%2?1:-1)*rnd()*.16-.014,-rnd()*.094,.014)));
  arc(branch,.016)
 }
 bolt.visible=false;
 const omen=apparition(room,phone,firstTower);
 return {room,apparitionDuration,update(t,flash,age){
  omen(age);
  burst.visible=flash>0;
  glass.roughness=.237-flash*.17;
  glass.transmission=.927+flash*.07;
  glass.emissive.setRGB(.009*flash,.021*flash,.034*flash);
  wetClock.value=t;strike.value=flash;bolt.visible=flash>.28;neon(t)
 }};
}
