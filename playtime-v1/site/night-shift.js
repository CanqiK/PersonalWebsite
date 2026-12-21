import * as T from 'three';
import {mergeGeometries} from '../entrance-prototype/utils/BufferGeometryUtils.js';
import {GLTFLoader} from '../entrance-prototype/vendor/GLTFLoader.js';

const V=T.Vector3, metal=color=>new T.MeshStandardMaterial({color,roughness:.52,metalness:.34}), unlit=color=>new T.MeshBasicMaterial({color});
function part(parent,shape,material,x,y,z){
 const obj=new T.Mesh(shape,material);obj.position.set(x,y,z);parent.add(obj);return obj
}
function box(parent,m,x,y,z,w,h,d){return part(parent,new T.BoxGeometry(w,h,d),m,x,y,z)}
// Only rigid, untextured parts in the same local frame can share a draw.
function joinFixedParts(parent,parts=parent.children){
 const batches=new Map();
 for(const obj of parts){
  if(!obj.isMesh||obj.children.length||obj.material.map)continue;
  if(!batches.has(obj.material))batches.set(obj.material,[]);
  batches.get(obj.material).push(obj);
 }
 for(const [material,pieces] of batches){
  if(pieces.length<2)continue;
  const merged=mergeGeometries(pieces.map(obj=>{
   obj.updateMatrix();
   const g=obj.geometry.clone().applyMatrix4(obj.matrix);
   g.deleteAttribute('uv');
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
   return g
  }));
  if(!merged)continue;
  parent.remove(...pieces);
  parent.add(new T.Mesh(merged,material))
 }
}
export function rooftop(room,x,y,z){
 const g=new T.Group();room.add(g);g.position.set(x,y,z);
 const frame=metal(0x101b25);
 for(let i=-2;i<=2;i++)box(g,frame,i*.53,.41,0,.042,.85,.055);
 for(const h of [.22,.73])box(g,frame,0,h,0,2.56,.037,.06);
 joinFixedParts(g);
 const c=document.createElement('canvas');c.width=768;c.height=248;
 const ink=c.getContext('2d');ink.font='900 176px Arial';ink.fillStyle='#e3f9ff';ink.textAlign='center';
 ink.shadowColor='#68d6ff';for(const b of [48,23,9,0]){ink.shadowBlur=b;ink.fillText('CANQI',384,182)}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const glow=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,fog:false});
 part(g,new T.PlaneGeometry(2.74,.89),glow,0,.48,.056);
 let next=4.8,end=-1;
 return t=>{
  if(t>next){end=t+.62;next=t+12+Math.random()*24}
  const v=end-t;
  glow.opacity=v>0&&v<.62?(v>.47||v<.23?.14:.84):.95+.03*Math.sin(t*2.2);
 }
}
export async function employee(signal){
 const resp=await fetch('./assets/corner/employee.glb.gz',{signal});
 if(!resp.ok)throw Error('employee unavailable');
 const bytes=await new Response(resp.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const {scene}=await new GLTFLoader().parseAsync(bytes,'');
 const body=scene.children[0];
 const [armL,legL,armR,legR,docs,hair,head]=body.children;
 const navy=metal(0x1a293a),ivory=metal(0xafbfcc),tie=metal(0x283c56),leather=metal(0x0e141d);
 body.traverse(o=>{
  if(!o.isMesh)return;
  const n=o.material.name;
  if(n.includes('suit'))o.material=navy;
  else if(n.includes('skin'))o.material=metal(0x997b6a);
  else if(n.includes('hair'))o.material=leather;
 });
 // Round the original low-poly silhouette with lofted profiles at the neck, jaw and hairline.
 hair.visible=head.visible=body.children[7].visible=false;
 const detailStart=body.children.length;
 const face=new T.Group();body.add(face);face.position.y=1.518;
 const skin=metal(0x906b5b);skin.metalness=0;skin.roughness=.85;
 const black=metal(0x101520);black.metalness=.03;black.roughness=.8;
 function loft(parent,mat,rows,style){
  const a=[],idx=[],N=40;
  rows.forEach(([y,w,d,z],j)=>{
   for(let i=0;i<N;i++){
    const angle=i*Math.PI*2/N,u=Math.sin(angle),v=Math.cos(angle);
    let p=[w*u,y,z+d*v];
    if(style)style(p,u,v,j);
    a.push(...p);
    const l=j*N+i,r=j*N+(i+1)%N;
    if(j)idx.push(l-N,r-N,l,l,r-N,r)
   }
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx);g.computeVertexNormals();
  return part(parent,g,mat,0,0,0)
 }
 loft(body,skin,[[1.32,.057,.058,0],[1.46,.056,.062,-.006],[1.5,.057,.066,-.004]]);
 loft(body,navy,[[1.26,.203,.118,0],[1.332,.19,.103,0],[1.364,.118,.088,0],[1.383,.068,.077,0]]);
 loft(body,ivory,[[1.348,.08,.083,0],[1.402,.069,.071,0]]);
 loft(face,skin,[[-.119,.003,.003,.063],[-.114,.037,.036,.052],[-.093,.061,.066,.024],[-.065,.074,.088,.005],[-.025,.084,.101,0],[-.002,.084,.096,-.003],[.01,.083,.101,-.002],[.05,.086,.103,-.005],[.09,.078,.087,-.009],[.122,.021,.039,-.006]],(p,u,v,j)=>{
  if(v>0)p[2]+=Math.pow(v,36)*[0,0,0,.004,.022,.012,.004,0,0,0][j]
 });
 loft(face,black,[[0,.086,.101,-.006],[.019,.092,.11,-.007],[.074,.094,.116,-.005],[.11,.077,.098,-.002],[.131,.047,.076,.002],[.143,.002,.004,.008]],(p,u,v,j)=>{
  if(j<=1)p[1]+=(.069*v-.012*u)*(1-j*.22);
  if(j>=3)p[0]-=.012
 });
 const small=(m,x,y,z,a,b,c)=>{const o=part(face,new T.SphereGeometry(1,16,12),m,x,y,z);o.scale.set(a,b,c)};
 for(let i of [-1,1]){
  small(skin,i*.084,-.017,-.005,.014,.026,.016);
  small(black,i*.034,.002,.086,.017,.003,.004);
  small(black,i*.035,.013,.089,.024,.004,.004);
  part(face,new T.TorusGeometry(.033,.0034,6,24),leather,i*.041,-.001,.106).scale.y=.74;
  box(face,leather,i*.076,.006,.052,.005,.006,.114);
 }
 box(face,leather,0,.003,.11,.022,.005,.005);
 small(metal(0x593329),0,-.069,.094,.021,.002,.002);
 // Pressed shirt, notched lapels, tie, security pass and wire-frame spectacles.
 function cloth(m,points,z){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  part(body,new T.ExtrudeGeometry(shape,{depth:.004,bevelEnabled:false}),m,0,0,z)
 }
 cloth(ivory,[[-.087,1.382],[0,1.08],[.087,1.382]],.114);
 cloth(tie,[[-.027,1.353],[.025,1.353],[.013,1.302],[.026,1.15],[0,1.09],[-.02,1.14],[-.012,1.3]],.122);
 const lapel=metal(0x243346);
 for(let i of [-1,1]){
  cloth(lapel,[[.078*i,1.39],[.137*i,1.31],[.094*i,1.30],[.121*i,1.277],[0,1.04]],.126);
 }

 box(body,ivory,-.117,1.173,.132,.076,.09,.008);
 box(body,tie,-.117,1.201,.138,.075,.014,.002);
 box(body,navy,-.117,1.17,.139,.032,.023,.002);
 joinFixedParts(face);
 joinFixedParts(body,body.children.slice(detailStart));
 body.updateMatrixWorld(true);armR.attach(docs);
 const route=new T.CatmullRomCurve3([[ -2.08,2.4],[-2.08,-.93],[-1.94,-1.54],[-1.32,-1.79],[4.2,-1.79]].map(([x,z])=>new V(x,0,z)));
 const joints=[armL,legL,armR,legR],swing=[.27,-.31,-.15,.31];
 const initial=joints.map(j=>j.rotation.x),dir=new V();
 body.scale.setScalar(1.13);
 return {scene,walk(t){
  let cycle=Math.floor(t/31),u=(t%31-3.5)/11.3;
  scene.visible=u>0&&u<1;if(!scene.visible)return;
  const direction=cycle%2?-1:1;if(direction<0)u=1-u;
  const a=t*5.2,step=Math.sin(a);
  route.getTangentAt(u,dir);
  route.getPointAt(u,scene.position);scene.position.y=-.755+.022*Math.abs(Math.cos(a));
  scene.rotation.y=Math.atan2(dir.x*direction,dir.z*direction)+.034*Math.cos(a);
  joints.forEach((j,i)=>j.rotation.x=initial[i]+swing[i]*step);
  face.rotation.y=.12*Math.sin(t*1.55)-.29*Math.exp(-Math.pow((u-.41)*12,2))
 }}
}
export function patrol(scene,audio){
 const ship=new T.Group();scene.add(ship);
 const paint=metal(0x46586c),dark=metal(0x101e2b),rail=metal(0x273845),lit=unlit(0xffde9a),nav=unlit(0xff4839);
 const skin=part(ship,new T.SphereGeometry(1,56,28),paint,0,0,0);skin.scale.set(1.02,.259,.28);
 for(let i=-4;i<=4;i++){
  const r=Math.sqrt(1-Math.pow(i*.19/1.02,2));
  const rim=part(ship,new T.TorusGeometry(.26*r,.004,5,36),rail,i*.19,0,0);
  rim.rotation.y=Math.PI/2;rim.scale.x=1.08
 }
 const tail=new T.Shape([new T.Vector2(.55,.09),new T.Vector2(.85,.32),new T.Vector2(1.05,.32),new T.Vector2(.96,0),new T.Vector2(1.05,-.26),new T.Vector2(.9,-.26),new T.Vector2(.6,-.09)]);
 part(ship,new T.ExtrudeGeometry(tail,{depth:.026,bevelEnabled:false}),dark,0,0,-.013);
 box(ship,dark,.843,0,0,.25,.024,.78);
 const pod=part(ship,new T.SphereGeometry(1,30,12),dark,-.06,-.251,0);pod.scale.set(.32,.103,.119);
 for(let i=-3;i<=3;i++)box(ship,lit,i*.062-.06,-.266,.119,.038,.031,.009);
 part(ship,new T.SphereGeometry(.024,8,6),nav,.978,.327,0);
 part(ship,new T.CylinderGeometry(.067,.052,.083,16),rail,-.23,-.349,0);
 const lamp=part(ship,new T.SphereGeometry(.044,14,8),unlit(0xe4f9ff),-.23,-.39,0);
 joinFixedParts(ship);
 const spot=new T.SpotLight(0xb8e0ff,0,17,.135,.83,2);spot.layers.enable(1);scene.add(spot,spot.target);
 const haze=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 uniforms:{brightness:{value:0}},vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 st;uniform float brightness;void main(){
 gl_FragColor=vec4(.58,.81,1.,brightness*(.036+.4*pow(st.y,5.))*smoothstep(.0,.24,st.y));}`});
 const volume=part(scene,new T.CylinderGeometry(.036,1,1,42,1,true),haze,0,0,0);
 const axis=new V(0,1,0),direction=new V();
 return (t,phone,warming=false)=>{
  const pass=Math.floor(t/54),phase=(t%54-2)/20;
  const active=phase>=0&&phase<1;
  volume.visible=ship.visible=active;spot.intensity=0;
  const x=phone?3.75-7.5*phase:7.1-17.5*phase;
  if(!warming)audio.fly(pass,phase,T.MathUtils.clamp((x+(phone?0:1.35))*.17,-.94,.94));
  if(!active)return;
  ship.scale.setScalar(phone?.70:.63);
  // Dip below the line of sight to the opposite rooftop, regardless of
  // whether a storm is in progress. This keeps the trajectory continuous.
  const dip=1-T.MathUtils.smoothstep(Math.abs(x+.5),1.44,phone?3.03:3.88);
  const altitude=(phone?3.65:2.345)-dip*(phone?1.02:.68);
  ship.position.set(x,altitude+.055*Math.sin(t*.83),-7.6+.22*Math.sin(t*.38));
  ship.rotation.y=.095*Math.cos(t*.5);ship.rotation.z=.018*Math.sin(t);
  nav.color.setHex(t%1.6<.2?0xff5139:0x681505);
  lamp.getWorldPosition(spot.position);
  spot.target.position.set(x*.31+2.75*Math.sin(phase*14.5),.26,.23);
  direction.subVectors(spot.position,spot.target.position);
  const length=direction.length(),gain=Math.pow(Math.sin(phase*Math.PI),2);
  spot.intensity=62*gain;
  volume.position.lerpVectors(spot.position,spot.target.position,.5);
  volume.quaternion.setFromUnitVectors(axis,direction.normalize());
  volume.scale.set(length*.13,length,length*.13);haze.uniforms.brightness.value=gain*1.48;
 }
}
