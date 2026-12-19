import {finish,texture} from './annex.js';
export function hall(k,lower){
 const {box:b,rod,can,orb,lit,glass,steel,paint}=k;
 const alloy=0x8cabb9, trim=0x455966, black=0x111a22,white=0xe1ded1;
 // Close-up glazing and stainless fittings use independent view-dependent finishes.
 const rail=finish('plate',0xffffff,.21);rail.vertexColors=false;rail.metalness=.51;
 rail.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
     vMapUv=vRoughnessMapUv=vNormalMapUv=vec2(uv.x,uv.y*4.);`);
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 ref=reflect(-normalize(vViewPosition),normal);
     float line=pow(max(0.,1.-abs(ref.y-.41)),24.);
     outgoingLight+=vec3(.14,.22,.28)*(.25+line)*(.27+texture2D(map,vMapUv).r);
     #include <opaque_fragment>`)
 };
 glass.roughnessMap=texture('glaze');glass.roughness=.47;glass.metalness=.06;
 glass.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float film=texture2D(roughnessMap,vRoughnessMapUv*vec2(1.7,1.)).r;
    float fres=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
    vec3 ref=reflect(-normalize(vViewPosition),normal);
    float strip=pow(max(0.,1.-abs(ref.y-.39)),26.)*.14;
    float innerEdge=1.-smoothstep(.0,.019,min(vRoughnessMapUv.x,1.-vRoughnessMapUv.x));
    diffuseColor.a=clamp(.092+fres*.36+film*.046+innerEdge*.19,.09,.63);
    outgoingLight+=vec3(.16,.32,.39)*(fres+strip+film*.145+innerEdge*.27);
    #include <opaque_fragment>`)
 };
 // Broadloom installed in one continuous piece on each floor, without seams.
 const wool=finish('carpet',0x727a86,.48);wool.metalness=0;wool.vertexColors=false;
 wool.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 ground;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   ground=(instanceMatrix*vec4(position,1.)).xyz;
   vMapUv=vNormalMapUv=vRoughnessMapUv=ground.xz*.53;`);
  s.fragmentShader='varying vec3 ground;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 p=ground.xz;
   if(ground.y>2.){
    float rail=exp(-abs(p.y-.55)*7.);
    float feet=1.-smoothstep(.05,.68,length((p-vec2(-4.57,1.3))*vec2(1.,.74)));
    outgoingLight*=.93*(1.-.5*rail)*(1.-.82*feet);
   }else{
    vec2 q=vec2((p.x+7.)/4.65,(p.y+3.)/5.);
    float pool=smoothstep(.02,.94,.5+.25*(cos(q.x*6.283)+cos(q.y*6.283)));
    float dx=min(abs(p.x+9.5),min(abs(p.x+4.6),min(abs(p.x+.2),abs(p.x-4.2))));
    vec2 d=vec2(dx,abs(mod(p.y+5.95,4.3)-2.15))-vec2(1.35,1.775);
    float ao=smoothstep(.0,.43,length(max(d,0.)));
    outgoingLight=(outgoingLight+vec3(.007,.013,.019))*(.66+.39*pool)*(.36+.64*ao);
   }
   #include <opaque_fragment>`)
 };
 lower.box(-.38,-.016,-31,23.6,.055,69.3,0x9da6ae,wool);
 // Slab, guard return and steel shoe underneath the escalator comb plate.
 b(-6.99,3.196,2.506,10.02,.198,3.948,0x273139);
 b(-6.99,3.302,2.506,10.02,.016,3.948,0xb1bcc1,wool);
 b(-1.103,3.194,-.098,1.765,.222,1.824,0x34404a,steel);
 b(-1.104,3.263,-.972,1.762,.18,.071,alloy,steel);
 b(-1.93,3.362,-.126,.079,.109,1.438,trim,steel);
 b(-1.93,3.487,-.82,.065,.378,.066,alloy,steel);
 b(-1.93,3.516,-.134,.061,.288,1.298,0x526273,steel);
 rod(-1.93,3.668,.55,-1.93,3.668,-.82,.043,0x35414a);
 b(-1.832,3.666,-.82,.226,.054,.075,alloy,steel);
 b(-1.763,3.602,-.82,.084,.161,.096,trim,steel);
 b(-1.837,3.387,-.81,.226,.143,.198,trim,steel);
 b(-1.792,3.519,-.81,.134,.241,.137,alloy,steel);
  // Office shell, service spine and suspended ceiling.
 b(10.9,3.5,-29,.23,7,62,0x485764);
 for(let z=-1;z>-60;z-=2.5){
  b(-.5,6.988,z,23.5,.049,.034,trim,steel);
  b(10.74,3.45,z,.12,6.87,.032,alloy,steel);
  b(10.766,2.4,z-1.25,.06,4.55,2.43,z%5===-1?0x4a5c66:0x465760);
  b(10.68,4.32,z-1.25,.06,.035,2.4,0x6c9cab,lit);
  b(10.68,1.1,z-1.25,.08,.14,2.4,black);
  if(z>-26){
   for(let j=0;j<5;j++)b(10.68,5.4+j*.09,z-1.25,.12,.046,2.27,trim,steel);
  }
 }
 for(let x=-11.9;x<11;x+=1.25)b(x,6.99,-28,.026,.045,60,0x526676,steel);
 for(let z=-3;z>=-58;z-=5){
  for(let x of [-7,.5]){
   b(x,6.976,z,1.24,.065,.83,0x1b2b35,steel);
   b(x,6.937,z,1.12,.02,.71,0x8298a5);
   for(let i=-2;i<=2;i++)b(x,6.915,z+i*.131,1.03,.028,.104,0x697e90,lit);
   if(z>-23)for(let i=-2;i<=2;i++)b(x+i*.18,6.896,z,.012,.024,.7,trim);
  }
  const x=-3.26;
  b(x,6.967,z,1.04,.08,.46,0x121d26);
  for(let i=-4;i<=4;i++)b(x,6.91,z+i*.046,.98,.038,.018,0x728691,steel);
  if(z>-29){
   can(-5.3,6.92,z,.19,.14,.19,0xb9b9af);orb(-5.3,6.835,z,.156,.124,.156,black,steel);
   b(-5.31,6.79,z+.069,.032,.011,.016,0xe45d3b,lit);
  }
 }
 for(let x of [-11.76,1.962])for(let z of [-10,-22,-36,-50]){
  b(x,3.494,z,.294,7,.294,0x4c6070);
  b(x,.22,z,.343,.42,.343,trim,steel);
  for(let dx of [-.138,.138])b(x+dx,3.63,z+.155,.018,6.4,.018,alloy,steel);
  b(x,6.81,z,.43,.26,.43,trim,steel);
  b(x,5.95,z+.156,.25,.024,.014,0x83cfdc,lit);
 }
 for(let z=0;z>=-60;z-=4){
  b(-12.11,3.5,z,.034,6.99,.077,alloy,steel);
  for(let y of [3.5,5.15]){
   b(-12.074,y,z,.072,.27,.31,trim,steel);
   if(z>-20)for(let i of [-1,1])can(-12.028,y,z+i*.101,.045,.03,.045,alloy,steel,0,0,Math.PI/2);
  }
 }
 b(-12.07,.162,-28,.25,.31,60,trim);
 b(-12.09,3.61,-28,.04,.017,60,alloy,steel);
 for(let x of [-11.76,1.962])for(let z of [-10,-22,-36,-50])b(x,-.8,z,.3,1.6,.3,trim);
 b(-12.2,-.8,-29,.14,1.6,67,trim);
 b(10.9,-.8,-29,.23,1.6,67,0x485764);
 for(let i=0;i<5;i++){
  let x=-1.93-i*1.39;
  b(x,3.72,.55,.049,.83,.055,alloy,rail);
  b(x,3.396,.55,.087,.045,.093,trim,rail);
  b(x,4.105,.55,.084,.046,.087,alloy,rail);
  b(x-.695,4.123,.55,1.331,.009,.014,0x65868e,rail);
  b(x,3.342,.55,.138,.068,.122,trim,steel);
  for(let side of [-1,1])for(let h of [3.48,4.038]){
   b(x+side*.054,h,.55,.086,.064,.056,0x9badb5,steel);
   can(x+side*.066,h,.582,.025,.015,.025,alloy,rail,0,Math.PI/2);
   b(x+side*.066,h,.591,.015,.003,.002,black,steel,0,0,side*.71);
   b(x+side*.054,h,.581,.084,.056,.004,0x5d757e,rail);
  }
  b(x-.695,3.745,.55,1.33,.75,.015,0x568398,glass);
  b(x-.695,3.383,.564,1.33,.012,.012,0x8aacb3,steel);
 }
 for(let [x,len] of [[-5.76,7.7]]){
  b(x,4.148,.55,len,.035,.071,alloy,steel);
  rod(x-len/2,4.187,.55,x+len/2,4.187,.55,.072,0x394754,rail);
  b(x,4.208,.582,len,.006,.008,0x879ead,rail);
  b(x,3.379,.55,len,.035,.046,alloy,steel)
 }
}
