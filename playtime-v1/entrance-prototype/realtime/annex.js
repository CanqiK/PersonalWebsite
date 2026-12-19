import * as T from 'three';
import parts from './annex-parts.js';
const loader=new T.TextureLoader(),textures={};
export function texture(key){
 if(textures[key])return textures[key];
 const map=loader.load('./'+key+'.webp');map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 return textures[key]=map
}
export function finish(key,tint,amount){
 const m=new T.MeshStandardMaterial({color:tint,map:texture(key),normalMap:texture(key+'-n'),roughnessMap:texture(key+'-r'),roughness:.92,metalness:key==='plate'?.23:.018,vertexColors:true});
 m.normalScale.setScalar(amount);
 return m
}
export async function annex(){
 const r=await fetch('annex.bin.gz');if(!r.ok)throw Error('Annex data unavailable');
 const buffer=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const data=new DataView(buffer),geo={};
 for(let [name,[start,count,n]] of Object.entries(parts)){
  const g=geo[name]=new T.BufferGeometry(),v=new Float32Array(3*count),norm=new Int8Array(3*count),rgb=new Uint8Array(3*count),uv=new Float32Array(2*count);
  for(let i=0;i<count;i++){
   let j=start+22*i;
   for(let c=0;c<3;c++){
    v[i*3+c]=data.getFloat32(j+c*4,true);norm[i*3+c]=data.getInt8(j+12+c);
    rgb[i*3+c]=Math.round(255*(data.getUint8(j+15+c)/255)**2.2)
   }
   uv[2*i]=T.DataUtils.fromHalfFloat(data.getUint16(j+18,true));uv[2*i+1]=T.DataUtils.fromHalfFloat(data.getUint16(j+20,true));
  }
  g.setAttribute('position',new T.BufferAttribute(v,3));g.setAttribute('normal',new T.BufferAttribute(norm,3,true));
  g.setAttribute('color',new T.BufferAttribute(rgb,3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(new T.BufferAttribute(new Uint16Array(buffer,start+count*22,n),1));
 }
 return geo
}
export function furnish(k,lower,geo){
 const metal=finish('plate',0xf5f7ff,.22);metal.emissive.setHex(0x14212b);metal.emissiveIntensity=.86;metal.side=T.DoubleSide;
 const panel=finish('cast',0xffffff,.21);
 panel.onBeforeCompile=s=>{
  s.vertexShader='varying float h;varying vec3 bay;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nh=position.y;bay=position;');
  s.fragmentShader='varying float h;varying vec3 bay;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float level=smoothstep(.06,1.53,h);
   vec3 finish=texture2D(map,vMapUv).rgb;
   float fleck=.74+.55*finish.g;
   float corner=1.-.39*smoothstep(1.05,1.36,abs(bay.x))*smoothstep(1.15,1.8,abs(bay.z));
   float desk=exp(-2.08*distance(bay,vec3(.29,1.09,-1.24)));
   float sky=.75+.25*max(0.,normal.y);
   outgoingLight*=mix(.61,1.44,level);
   outgoingLight+=vec3(.025,.046,.056)*(.22+level)*sky*fleck*corner;
   outgoingLight+=vec3(.092,.119,.126)*desk+vec3(.021,.026,.031)*smoothstep(1.387,1.4,h);
   #include <opaque_fragment>`)
 };
 k.put(geo.Travelator,-1.31,3.31,0,1,1,1,0xffffff,metal);
 const desk=new T.MeshStandardMaterial({roughness:.6,vertexColors:true});
 for(let r=0;r<14;r++)for(let i=0;i<4;i++){
  const x=[-9.5,-4.6,-.2,4.2][i],z=-3.8-r*4.3;
  lower.put(geo.Bay,x,0,z,1,1,1,[0xd5e5ee,0xe5efef,0xdce5df][(i+r)%3],panel);
  lower.put(geo.Door,x+1.35,0,z+.735,1,1,1,0xffffff,panel,(i+4*r)%5===0?-.87:(i+r)%3===0?-.235:-.024);
  lower.put(geo.Terminal,x,0,z,1,1,1,0xffffff,desk);
  if(r<5)lower.put(geo.Instruments,x,0,z,1,1,1,0xffffff,desk);
  // Analog file trays, calendar rails, clipped memos, terminal floppies and cable runs.
  if(r<5){
   const q=i+4*r,{box:b,can,rod,steel,lit}=lower;
   b(x+.14,1.18,z-1.731,.23,.013,.024,0x8c9ba2,steel);
   b(x+.12,1.181,z-1.72,.038,.016,.029,0xa75740);
   b(x-.942,1.122,z-1.717,.25,.014,.029,0x394658);
   for(let j=0;j<3;j++)b(x-.956,1.076-j*.035,z-1.717,.222-.024*j,.011,.008,0x59646c);
   if(q%3!==0){
    b(x-.87,.785,z-.718,.225,.042,.17,0x33454f);
    b(x-.87,.813,z-.718,.218,.014,.15,0xc5c0ac);
    b(x-.87,.834,z-.718,.222,.021,.162,q%2?0x623b2a:0x374a57);
   }else{
    can(x-.934,.819,z-.744,.102,.146,.102,0x57636a,steel);
    for(let j=0;j<4;j++)rod(x-.93,.81,z-.744,x-.984+j*.032,.993+.032*(j%2),z-.754,.012,j===1?0xdb9d55:0x30383b)
   }
   b(x+.672,1.127,z-1.193,.122,.008,.078,q%3?0x929997:0xe4c680,lit);
   b(x+.448,.807,z-.945,.012,.011,.012,0x9fffbb,lit);
   for(let j=0;j<6;j++){
    const u=j/6,v=(j+1)/6;
    rod(x+.298-u*.24,.757,z-1.17+.414*u-.07*Math.sin(u*3.14),x+.298-v*.24,.757,z-1.17+.414*v-.07*Math.sin(v*3.14),.009,0x172029)
   }
   b(x+.657,.753,z-.633,.164,.011,.096,0x29363b);
   b(x+.645,.761,z-.635,.121,.005,.071,0xc5b49a)
  }
  if(r<8)lower.box(x+1.405,1.1,z+.566,.015,.046,.035,(i+r)%4?0x834c29:0xf2b376,lower.lit)
 }
}
