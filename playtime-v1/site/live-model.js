import * as T from 'three';
import {GLTFLoader} from '../entrance-prototype/vendor/GLTFLoader.js';
import textures from './desk-maps.js';
const base='./assets/corner/';
let bytes,packed=typeof WebAssembly==='object';
async function readDesk(file){
 const r=await fetch(base+file);
 if(!r.ok)throw Error('desk geometry '+r.status);
 return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function model(){
 const loader=new GLTFLoader(),useCodec=packed;
 try{
  bytes??=readDesk(useCodec?'desk.meshopt.glb.gz':'desk.glb.gz');
  const [data,codec]=await Promise.all([bytes,useCodec?import('./assets/corner/meshopt-decoder.js'):null]);
  if(codec)loader.setMeshoptDecoder(codec.MeshoptDecoder);
  return (await loader.parseAsync(data,'')).scene
 }catch(error){
  if(useCodec===packed)bytes=null;
  if(!useCodec)throw error;
  // WASM may be unavailable under the page's content security policy.
  packed=false;
  return model()
 }
}
function printNotebook(sheet){
 // Restore paper-local UVs after the export baked the board's 8° turn into its vertices.
 const pos=sheet.geometry.attributes.position,uv=new T.BufferAttribute(new Float32Array(pos.count*2),2);
 const a=T.MathUtils.degToRad(8),cs=Math.cos(a),sn=Math.sin(a);
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i)-.528,z=pos.getZ(i)-.226;
  uv.setXY(i,.5+(cs*x+sn*z)/(.216*.882),.5+(sn*x-cs*z)/(.279*.882))
 }
 sheet.geometry.setAttribute('uv',uv);
 const page=document.createElement('canvas');page.width=864;page.height=1116;
 const c=page.getContext('2d');
 c.fillStyle='#fff';c.fillRect(0,0,page.width,page.height);
 c.fillStyle='#242326';c.fillRect(84,322,652,3);
 c.font='900 129px Arial, sans-serif';
 c.fillText('Speak for',80,487,647);c.fillText('Jacky.',80,609);
 c.strokeStyle='#a12722';c.lineWidth=9;c.lineCap='round';
 c.beginPath();c.moveTo(86,646);c.quadraticCurveTo(266,623,483,639);c.stroke();
 c.font='bold 74px Arial, sans-serif';
 c.fillText('Stop Asian hate.',84,798,608);
 const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 sheet.material=sheet.material.clone();sheet.material.map=map;
}
// Start the desk's texture manifest alongside the GLB download and parsing.
async function loadMaps(){
 const loader=new T.TextureLoader();
 return new Map(await Promise.all(Object.entries(textures).map(async ([name,id])=>{
  const normal=/nor_gl|normal/.test(name),rough=name.includes('Rough');
  const im=await loader.loadAsync(base+id+'.webp').catch(()=>null);
  if(im){
   im.colorSpace=normal||rough?T.NoColorSpace:T.SRGBColorSpace;
   im.flipY=false;im.wrapS=im.wrapT=T.RepeatWrapping;im.anisotropy=4
  }
  return [name,{im,normal,rough}]
 })))
}
export async function station(){
 const [glb,maps]=await Promise.all([model(),loadMaps()]);
 const mats=new Set(),objects=[];
 glb.traverse(o=>{if(o.isMesh){mats.add(o.material);objects.push(o);o.castShadow=!['Borosilicate','LCD scattering','04 / Frosted glass','04 / Reflector'].includes(o.material.name);o.receiveShadow=true}});
 for(const m of mats){
  const {source,tint,power}=m.userData;
  if(tint)m.color.fromArray(tint);
  if(power){m.emissive.copy(m.color);m.emissiveIntensity=power;m.color.multiplyScalar(.12)}
  if(m.name==='LCD scattering'||m.name==='05 / CRT glass'){m.emissive.set(0);m.color.setHex(0x121c26)}
  if(m.name==='Borosilicate'){m.transparent=true;m.opacity=.19;m.depthWrite=false;m.metalness=.63;m.roughness=.11;m.side=T.FrontSide}
  if(['Viridian','Cobalt','Vermilion','Mondrian | emerald acrylic'].includes(m.name)){m.transparent=true;m.opacity=.81;m.depthWrite=false}
  if(m.name==='Ferrofluid | suspended bead'){m.color.set(0x010203);m.metalness=.04}
  if(m.name==='04 / Frosted glass'||m.name==='04 / Reflector')m.side=T.DoubleSide;
  if(m.name==='Ice'){m.color.set(0x167d9d);m.emissive.set(0x49cdfc);m.emissiveIntensity=.95;
   m.onBeforeCompile=shader=>{shader.vertexShader="varying vec2 disk;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n disk=(position.xy-vec2(-.613,.258))/.052;");shader.fragmentShader="varying vec2 disk;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`totalEmissiveRadiance*=.32+.58*smoothstep(.14,.56,length(disk))+.17*disk.y;totalEmissiveRadiance*=1.-.86*smoothstep(.74,1.,length(disk));`)}}
  if(m.name.startsWith('Study |'))m.roughness=.66;
  for(const name of source||[]){
   const entry=maps.get(name);if(!entry?.im)continue;
   const {im,normal,rough}=entry;
   if(normal){m.normalMap=im;m.normalScale.set(.54,-.54)}
   else if(rough){m.roughnessMap=im;m.roughness=Math.min(1,m.roughness*1.6)}
   else m.map=im
  }
  if(m.name.includes('Gayer Anderson')){
    m.onBeforeCompile=shader=>shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 ink=texture2D(map,vMapUv).rgb;
      diffuseColor.rgb*=mix(vec3(.012,.015,.019),vec3(.81,.49,.16),smoothstep(.022,.23,dot(ink,vec3(.333))));`);
  }
  m.needsUpdate=true
 }
 const paper=objects.find(o=>o.userData.part==='papers'&&o.material.name==='01 / Manuscript');
 if(paper)printNotebook(paper);
 const props=new T.Group();glb.add(props);
 const small=['riser','plant','crt','lamp','books','papers','mug','clock','moon','kiwi','scent','car','headphones','pens','ludens','birds','bird2','bird3','stone','photos','speaker'];
 for(let o of objects)if(small.includes(o.userData.part))props.add(o);
 const phoneArm=new T.Mesh(new T.CylinderGeometry(.021,.025,.54,24),new T.MeshStandardMaterial({color:0x1f2c38,metalness:.42}));phoneArm.position.set(0,.27,-.205);glb.add(phoneArm);
 function resize(phone){
  props.scale.setScalar(phone?.435:1);phoneArm.visible=phone;
  for(const o of objects){
   if(o.material.name==='Ferrofluid | suspended bead')continue;
   let k=o.userData.part;
   if(paper&&k==='papers'&&o.material.name==='01 / Burnished steel'){o.visible=false;continue} // old ruling
   if(o.material.name==='05 / CRT glass'){o.position.set(-.010*Math.sin(.17453),0,-.010*Math.cos(.17453));continue}
   o.visible=!(phone&&['laptop','hanger'].includes(k));o.scale.setScalar(1);o.position.set(0,0,0);
   if(k==='desktop'||k==='table')o.scale.x=phone?.264:.518;
   if(phone&&['mouse','mat','keyboard','rest'].includes(k)){o.scale.setScalar(.76);o.position.z=.155}
   if(phone&&k==='monitor'){o.scale.set(1.21,1.21,1);o.position.set(.21*1.21,.544-.577*1.21,0)}
  }
 }
 const bulbs=[...mats].filter(m=>m.name==='04 / Frosted glass'||m.name==='04 / Reflector').map(m=>[m,m.emissiveIntensity]);
 return {glb,props,resize,lamp(level){for(const [m,p] of bulbs)m.emissiveIntensity=p*(level<.5?.008:1)}}
}
export function lighting(scene,renderer){
 const hemi=new T.HemisphereLight(0xbad8ff,0x687789,1.02);scene.add(hemi);
 const key=new T.DirectionalLight(0xdbefff,1.30);key.position.set(-2,3,2.45);scene.add(key);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-1.52,right:1.52,top:1.34,bottom:-1.34,near:.1,far:9});key.shadow.camera.updateProjectionMatrix();
 key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.0012;key.shadow.bias=-.00023;key.shadow.radius=2.2;
 const blue=new T.DirectionalLight(0x75baff,1.05);blue.position.set(-1.45,1,-1.7);scene.add(blue);
 const point=(x,y,z,c,p,d)=>{let l=new T.PointLight(c,p,d,2);l.position.set(x,y,z);scene.add(l);return l};
 const lamp=point(.795,.37,-.12,0xfff2d6,.35,1.35),screen=point(-.216,.516,.015,0x96ddff,.082,.76);
 const tube=point(-.405,.15,.05,0xff6726,.0036,.25);
 // Rays travel from the far side of the apparition through the glazing to the viewer.
 const storm=new T.DirectionalLight(0xc4e5ff,0);
 storm.position.set(-6.4,8.54,-34.65);scene.add(storm);
 storm.castShadow=true;
 Object.assign(storm.shadow.camera,{left:-1.65,right:1.65,top:1.62,bottom:-1.1,near:.1,far:45});
 storm.shadow.camera.updateProjectionMatrix();
 storm.shadow.mapSize.set(1536,1536);
 storm.shadow.normalBias=.0014;storm.shadow.bias=-.000029;storm.shadow.radius=2;
 // Cache each shadow independently. A flash does not have to re-render the static key.
 key.shadow.autoUpdate=false;storm.shadow.autoUpdate=false;
 let phase=-1;
 // Prefiltered softboxes provide view-dependent reflection on coated metals and glass.
 const studio=new T.Scene(),box=new T.BoxGeometry(1,1,1);
 studio.background=new T.Color(0x314455);
 for(const [x,y,z,w,h,d,col] of [[-4,1,0,.1,4,4,0x9bccff],[1,4,1,5,.1,1.3,0xb4c8e4],[3,1,1,.1,2,1,0xf6eee3],[0,0,5,4,2,.1,0x6e899c]]){
 const obj=new T.Mesh(box,new T.MeshBasicMaterial({color:col}));obj.position.set(x,y,z);obj.scale.set(w,h,d);studio.add(obj)}
 const pmrem=new T.PMREMGenerator(renderer),probe=pmrem.fromScene(studio,.024,.1,16);
 scene.environment=probe.texture;scene.environmentIntensity=.48;
 pmrem.dispose();box.dispose();studio.children.forEach(o=>o.material.dispose());
 return {shadowFrame(flash,age,dirty){
  if(dirty)key.shadow.needsUpdate=true;
  const next=flash>0?(age<.28?0:1):-1;
  const refresh=dirty||next!==phase&&next!==-1;
  if(refresh)storm.shadow.needsUpdate=true;
  phase=next;
  return refresh;
 },update(phone,flicker,flash){
  const f=phone?.435:1;
  lamp.position.set(.795*f,.37*f,-.12*f);lamp.intensity=.35*f*f*flicker;
  tube.position.set(-.405*f,.15*f,.05*f);tube.intensity=.0036*f*f;
  screen.position.x=phone?0:-.216;storm.position.set(phone?-2.3:-6.4,phone?12.6:8.54,-34.65);
  storm.intensity=flash*(phone?13:22);
  blue.intensity=1.05+flash*3.9;
  hemi.intensity=1.02+flash*.46;
  key.intensity=1.30-flash*.54;
  scene.environmentIntensity=.48+flash*.73;
 },dispose(){probe.dispose();key.shadow.dispose();storm.shadow.dispose()}}
}
