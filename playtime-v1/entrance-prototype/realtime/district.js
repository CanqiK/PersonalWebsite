import {texture} from './annex.js';
import * as T from 'three';
export function district(k,scene,halos,small,geo){
 const {box:b,rod,can,lit,steel}=k;
 let seed=91572;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const time={value:0};
 const horizon=new T.Mesh(new T.SphereGeometry(148,24,12),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying float h;void main(){h=position.y/148.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying float h;void main(){
   float light=exp(-abs(h+.064)*13.);
   gl_FragColor=vec4(mix(vec3(.004,.008,.019),vec3(.018,.042,.074),light),1.);
   #include <colorspace_fragment>
  }`
 }));horizon.renderOrder=-2;scene.add(horizon);
 // The grids live in local facade coordinates. Massing, roof setbacks and light rails are geometry.
 const elevations=new T.ShaderMaterial({uniforms:{time,concrete:{value:texture('cast')}},vertexShader:`
 varying vec3 wp,n,local,base; varying float building;
 void main(){
  vec4 w=instanceMatrix*vec4(position,1.);
  building=fract(dot(instanceMatrix[3].xz,vec2(.189,.317)));wp=w.xyz;n=normal;local=w.xyz-instanceMatrix[3].xyz;
  base=instanceColor;
  gl_Position=projectionMatrix*viewMatrix*w;
 }`,fragmentShader:`
 varying vec3 wp,n,local,base;
 uniform sampler2D concrete;uniform float time;varying float building;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 void main(){
  float d=distance(cameraPosition,wp);
  float f=building;
  vec2 p=vec2(abs(n.x)>.5?local.z:local.x,wp.y)*vec2(1.62+f*1.83,1.14+f*.6);
  vec2 cell=floor(p);vec2 u=abs(fract(p)-.5);
  float h=hash(cell+f*50.);
  float row=hash(vec2(cell.y,f));
  vec3 shade=base*(.44+.76*abs(n.x))*(.55+.45*row)*(.22+texture2D(concrete,p*.097).r);
  shade+=vec3(.009,.013,.017)*step(.461,u.x)*step(.29,f);
  vec2 a=max(fwidth(p),vec2(.008));
  vec2 win=1.-smoothstep(vec2(.276,.186)-a*.54,vec2(.276,.186)+a*.54,u);
  float l=step(.88-.137*row-.095*building,h)*(.14+.86*fract(h*63.));
  l*=.84+.05*sin(time*.15+cell.y);
  vec3 color=mix(vec3(.24,.66,.89),vec3(.91,.96,1.),row);
  if(fract(h*41.)>.81)color=vec3(1.,.55,.22);
  if(row>.92)color=mix(color,vec3(.98,.17,.12),.84);
  float blind=.58+.42*smoothstep(.03,.17,abs(fract(p.x*2.)-.5));
  shade+=(color*l*blind*.89+vec3(.002,.008,.015))*win.x*win.y*(1.-abs(n.y));
  // Recessed service floors and narrow mullions separate the lit bays.
  float service=step(.915,fract((cell.y+floor(f*12.))/11.));
  shade*=1.-.67*service;
  shade+=vec3(.025,.046,.069)*service*step(.29,u.y);
  shade*=1.-.32*step(.46,u.x);
  float haze=1.-exp(-max(0.,d-21.)*.017);
  vec3 mist=vec3(.006,.014,.026)+vec3(.012,.029,.049)*exp(-abs(wp.y-1.5)*.23);
  shade=mix(shade,mist,haze*.72);
  shade+=vec3(.002,.006,.014)*exp(-abs(wp.y-2.)*.42);
  gl_FragColor=vec4(shade,1.);
  #include <colorspace_fragment>
 }`});
 const glow=(x,y,z,w,h,col,opacity)=>halos.push({xyz:[x,y,z],size:[w,h],material:{color:new T.Color(col),opacity},base:opacity,phase:rnd()*5,kind:'fog'});
 // Close rooftops use Blender meshes, distant elevations keep the same facade shader.
 const roof=new T.MeshStandardMaterial({map:texture('cast'),color:0x9cafbc,emissive:0x081322,emissiveIntensity:.85,vertexColors:true,roughness:.82});
 // Keep two broad sightlines through the front blocks, with lower buildings in the gaps.
 function block(x,z,top,w,d,style){
  const distant=style===null;
  if(distant){
   // Stepped service penthouses, parapets and fins share the facade batches.
   const id=Math.abs(Math.round(x+z))%5;
   const h=.75+id*.36;
   b(x,top+.09,z,w+.16,.18,d+.17,0x293b4f,steel);
   b(x+w*(.12-.05*id),top+h*.5,z,w*(.51+.063*id),h,d*.72,0x27334a,steel);
   if(id%2) b(x,top+h+.39,z,w*.39,.78,d*.41,0x1e2a34,steel);
   for(let j=0;j<3;j++){
    const y=top-3.2-j*5.65;
    b(x,y,z,w+.16,.21,d+.18,0x34425a,steel);
    if(id===1||id===3)b(x+w*.5+.04,y+.32,z,.08,.08,d*.71,0x779ab2,lit);
   }
  }
  if(style!==null){
   k.put(geo['Crown'+style],x,top,z,w/4.1,1,d/4.96,0xffffff,roof);
   if(style===3||style===1){
    const y=top+(style===3?5.62:3.58),tx=x+(style===3?0:-.6*w/4.1);
    can(tx,y,z,.081,.126,.081,0xe05438,lit);glow(tx,y,z,1.12,1.08,0xe45e31,.3)
   }
  }
  if(!distant){
   // Narrow flashing, roof-level utility lights and vertical service piers.
   b(x,top-.08,z,w+.17,.16,d+.17,0x4c6577,steel);
   for(const side of [-1,1]){
    b(x+w*.5+.043,top-9.08,z+side*d*.39,.095,18,.105,0x445563,steel);
    if(style!==4)b(x+w*.5+.075,top-.23,z+side*d*.33,.046,.047,.4,0x8fa8ac,lit);
   }
  }
  b(x,top-19,z,w+.034,38,d+.034,style===4?0x373638:style===2?0x23293a:0x1a2938,elevations);
 }
 // Distinct stepped, industrial and office silhouettes at varying depths.
 for(let a of [
  [-37,-7,-2.6,5.4,7.3,0],[-38,-16,2.3,4.35,4.32,3],
  [-34,-24,-6.8,6.2,5.9,4],[-35,-33,4.89,5.4,6.54,2],
  [-38,-45,-1.75,6.8,8.7,4],[-36,-57,3.84,4.7,4.7,1],
  [-39,-66,-3.3,5.4,7.8,0],[-39,-82,4.2,7.1,5.6,3],
  [-52,-10,6.4,5.33,6.2,1],[-47,-29,-8.12,7.1,8.2,0],
  [-53,-43,-3.1,6.5,4.6,4],[-50,-56,-8.4,3.5,4.2,0],
  [-55,-66,7,4.6,6,3],[-54,-79,5.8,5,7,2],
  [-24,-92,1,8.2,7.2,0],[-9,-91,4.4,5.6,8.6,3],[5,-102,-2.1,8.4,8.1,2]
 ]){
  if(a[1]>-90)a[0]+=6.6;
  else a[1]+=5;
  a[2]+=1.65;
  block(...a)
 }
 for(let layer=0;layer<3;layer++)for(let i=0;i<12;i++){
  if(rnd()<.31||i===4&&layer<2||i===8&&layer===0)continue;
  block(-58-layer*18-rnd()*5,-5-i*10.5+rnd()*2, -4+rnd()*17,4+rnd()*4,4+rnd()*4,null)
 }
 for(let i=0;i<10;i++)block(-50+i*9,-111-rnd()*11,-4+rnd()*18,3+rnd()*5,6,null);
 // The far end of the hall looks straight down -Z. Break the horizon into separate blocks.
 for(let [x,z,top,w,d] of [[-21,-82,13,7,6],[-14,-98,18,6,6],[-1,-86,9,5.3,6],[12,-95,16,5.6,6],[20,-104,8,7,7],[27,-92,17,5,6],[-33,-104,10,7,5]]){
  z+=6;top+=1.4;
  block(x,z,top,w,d,null);
  for(let side of [-1,1])b(x+side*w*.425,top-7,z+d*.505,.22,14,.16,0x233646,steel);
  can(x,top+2.54,z,.086,2.24,.086,0x334556,steel);
  can(x,top+3.68,z,.18,.16,.18,0xde6b47,lit)
 }
 // Trussed maintenance crossing between the two industrial blocks.
 for(let side of [-1,1]){
  let x=-30.4+side*.5;
  b(x,-2.97,-38,.16,.25,9.9,0x304154,steel);
  b(x,-2.17,-38,.1,.082,9.9,0x39445a,steel);
  for(let j=0;j<9;j++)b(x,-2.57,-34-j,.063,.068,1.27,0x243647,steel,0,j%2?.68:-.68)
 }
 b(-30.4,-2.93,-38,1.12,.09,9.9,0x293b51,steel);
 // Illuminated vertical porcelain channel letters, with a housing, projecting brackets and atmospheric spill.
 function beacon(x,z,y,chars,color,w,h){
  const c=document.createElement('canvas');c.width=192;c.height=896;
  const ctx=c.getContext('2d');ctx.fillStyle='#09111c';ctx.fillRect(0,0,192,896);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 149px Arial';
  ctx.shadowColor=color;ctx.shadowBlur=23;ctx.fillStyle=color;
  for(let i=0;i<chars.length;i++)ctx.fillText(chars[i],96,840/ chars.length*(i+.5)+23,168);
  ctx.strokeStyle=color;ctx.lineWidth=5;ctx.strokeRect(8,8,176,880);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
  panel.rotation.y=1.06;panel.position.set(x,y,z);scene.add(panel);
  b(x-.13,y,z-.076,w+.095,h+.094,.27,0x192938,steel,1.06);
  for(let i of [-1,1])b(x-.75,y+h*i*.43,z,1.46,.079,.16,0x354854,steel);
  glow(x+.3,y,z+.15,w*6,h*1.64,color,.46)
 }
 beacon(-26.44,-56.2,3.96,'夜航','#87d1db',1.17,3.14);
 return t=>{time.value=t};
}
