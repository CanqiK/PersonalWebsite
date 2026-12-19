import * as T from 'three';
// A single indexed, articulated mesh per uniform type. Joint pivots are in model space.
function uniform(sitting,variant,far,time){
 const positions=[],colors=[],bones=[],indices=[];
 let bone=0;
 const coat=variant?0x46546a:0x303d51,pants=0x242c38,shoe=0x141c29;
 const skin=variant?0xbf9171:0xcd9e7b,hair=variant?0x392d2b:0x1a1c25;
 const n=far?5:9;
 function vert(x,y,z,c){
  positions.push(x,y,z);colors.push(c.r,c.g,c.b);bones.push(bone)
 }
 // Profiles [height,width,depth,forward offset,lateral offset] form shaped clothing and faces.
 function loft(profiles,tint,N=n){
  const color=new T.Color(tint),start=bones.length;
  for(let j=0;j<profiles.length;j++){
   let [y,w,d,z=0,x=0]=profiles[j];
   for(let i=0;i<N;i++){
    const a=i*2*Math.PI/N;
    vert(x+w*.5*Math.sin(a),y,z+d*.5*Math.cos(a),color);
    if(j){let p=start+(j-1)*N+i,q=start+(j-1)*N+(i+1)%N;indices.push(p,q,p+N,q,q+N,p+N)}
   }
  }
  const end=start+(profiles.length-1)*N;
  for(let i=1;i<N-1;i++)indices.push(start,start+i+1,start+i,end,end+i,end+i+1)
 }
 const cube=new T.BoxGeometry();
 function patch(x,y,z,w,h,d,c,a=0){
  const i=bones.length,tint=new T.Color(c),p=cube.attributes.position;
  for(let j=0;j<p.count;j++){
   let dx=p.getX(j)*w,dy=p.getY(j)*h;
   vert(x+dx*Math.cos(a)-dy*Math.sin(a),y+dx*Math.sin(a)+dy*Math.cos(a),z+p.getZ(j)*d,tint)
  }
  for(let j of cube.index.array)indices.push(j+i)
 }
 const offset=sitting?-.406:0;
 const top=(pr,c,N)=>loft(pr.map(([y,...p])=>[y+offset,...p]),c,N);
 top([[.82,.392,.278],[.92,.39,.278],[1.09,.342,.216],[1.296,.421,.273,.017],[1.392,.464,.231],[1.46,.265,.17]],coat);
 top([[1.414,.16,.154],[1.534,.124,.13,.017]],skin);
 top([[1.415,.272,.205],[1.468,.193,.18]],0xd1d4cf);
 if(!far){
  patch(0,1.343+offset,.139,.084,.172,.016,0xc5d1d5);
  patch(0,1.337+offset,.153,.036,.168,.017,variant?0x8c4b32:0x233448);
  for(let s of [-1,1])patch(s*.08,1.322+offset,.143,.052,.246,.021,0x445369,-s*.421);
  patch(.139,1.247+offset,.147,.089,.067,.014,0xf3ddae);
  patch(.139,1.261+offset,.156,.068,.021,.006,0x397288);
  patch(0,1.218+offset,-.118,.009,.335,.017,pants)
 }
 bone=3;
 {
  top([[1.486,.085,.115,.061],[1.521,.134,.166,.047],[1.584,.177,.187,.042],[1.634,.171,.204,.033],[1.698,.15,.162,.022]],skin);
  top([[1.568,.176,.133,-.014],[1.642,.2,.216,.019],[1.691,.184,.203,.02],[1.733,.113,.139,.021],[1.745,.043,.06,.019]],hair);
  if(variant)top([[1.43,.187,.101,-.069],[1.525,.217,.147,-.043],[1.654,.202,.172,-.014]],hair);
  if(!far){
   patch(0,1.573+offset,.141,.029,.042,.028,skin);
   for(let side of [-1,1]){
    patch(side*.09,1.57+offset,.009,.024,.049,.032,skin);
    patch(side*.042,1.604+offset,.132,.057,.016,.012,0x312726)
   }
  }
 }
 for(let side of [-1,1]){
  let x=.099*side;
  bone=sitting?0:side;
  if(!sitting){
   loft([[.104,.131,.156,0,x],[.36,.126,.161,0,x],[.52,.132,.16,.013,x],[.808,.174,.227,0,x],[.927,.172,.19,0,x]],pants,far?5:7);
   loft([[.018,.134,.274,.059,x],[.075,.142,.264,.056,x],[.15,.108,.131,0,x]],shoe,6);
  }else if(!far){
   patch(x,.483,.168,.154,.131,.408,pants);
   patch(x,.273,.358,.114,.411,.132,pants)
  }
  x=.218*side;
  bone=side*2;
  let elbow=sitting?.12:.012,wrist=sitting?.392:variant&&side===1?.214:.077;
  top([[sitting?1.176:1.019,.124,.127,elbow,x*1.12],[1.284,.14,.165,.0,x],[1.37,.136,.157,0,x],[1.415,.059,.063,0,x*.95]],coat,far?5:7);
  const wy=sitting?1.217:wrist>.12?1.034:.823;
  if(sitting){
   patch(x,wy+offset-.035,.234,.101,.104,.316,coat);
  }else{
   top([[wy,.108,.114,wrist,x],[wy+.058,.116,.115,wrist*.85,x],[1.096,.121,.13,elbow,x*1.12]],coat,7)
  }
  top([[wy-.096,.061,.087,wrist,x],[wy-.061,.086,.113,wrist,x],[wy,.076,.081,wrist,x]],skin,6);
  if(!far){
   patch(x,wy+offset,wrist,.092,.032,.09,0xc5d0cf);
   if(!sitting&&side===1){
    patch(x+.039,wy-.174,wrist,.045,.29,.37,variant?0x936d3c:0x334f60);
    patch(x+.039,wy-.037,wrist,.03,.021,.35,0xd7c7ae)
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('joint',new T.Float32BufferAttribute(bones,1));
 geo.setIndex(indices);geo.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:.01});
 mat.onBeforeCompile=s=>{
  s.uniforms.clock=time;
  s.vertexShader='attribute float joint;attribute vec2 gait;uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   if(joint==3.){
    float a=.118*sin(clock*.53+gait.x*3.);
    transformed.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*transformed.xz;
    transformed.y+=.009*sin(clock*2.+gait.x);
   }else if(joint!=0.){
    float a=(abs(joint)==1.?-.39:.22)*sign(joint)*gait.y;
    float pivot=abs(joint)==1.?.86:1.365;
    transformed.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*(transformed.yz-vec2(pivot,0.))+vec2(pivot,0.);
   }`)
 };
 return {geo,mat}
}
export function staff(scene,k,small){
 const clock={value:0},groups=new Map(),walkers=[],tmp=new T.Object3D();
 function add(x,z,seat,variant,far,travel=0){
  let key=[seat,variant,far].join('/');
  if(!groups.has(key))groups.set(key,{...uniform(seat,variant,far,clock),entries:[]});
  let list=groups.get(key).entries;
  list.push({x,z,travel,seat,phase:Math.abs(z)*.651+x*3.08})
 }
 for(let r=0;r<14;r++)for(let i=0;i<4;i++){
  const x=[-9.5,-4.6,-.2,4.2][i],z=-4.05-4.3*r;
  if((r===0&&i===2)||r>3&&(r+i*4)%7===5)continue;
  add(x-.38,z,true,(r+i)%2===1,r>=(small?3:5))
 }
 add(-7.06,-9.5,false,false,false,3.4);
 add(-2.41,-19,false,true,false,4.8);
 const shade=document.createElement('canvas');shade.width=shade.height=64;
 const ctx=shade.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);
 grad.addColorStop(0,'#000b');grad.addColorStop(1,'#0000');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false});
 const floor=new T.PlaneGeometry();
 for(let {geo,mat,entries} of groups.values()){
  const mesh=new T.InstancedMesh(geo,mat,entries.length),gait=new T.InstancedBufferAttribute(new Float32Array(2*entries.length),2);
  geo.setAttribute('gait',gait);scene.add(mesh);
  entries.forEach(({x,z,travel,seat,phase},j)=>{
   tmp.position.set(x,.015,z);tmp.rotation.y=seat?Math.PI-.39:travel?0:x<-4?-4: -.9;
   tmp.scale.setScalar(.971+.029*Math.sin(phase));tmp.updateMatrix();mesh.setMatrixAt(j,tmp.matrix);
   gait.setXY(j,phase,0);
   if(travel){
    const foot=new T.Mesh(floor,shadow);foot.rotation.x=-Math.PI/2;foot.scale.set(1.04,1.14,1);scene.add(foot);
    walkers.push({mesh,gait,j,phase,travel,x,z,foot});mesh.frustumCulled=false
   }else if(z>-20)k.put(floor,x,.019,z,1.18,1.1,1,0xffffff,shadow,0,-Math.PI/2)
  });
 }
 return t=>{
  clock.value=t;
  for(let {mesh,gait,j,phase,travel,x,z,foot} of walkers){
   const a=t*.49/travel+phase,speed=Math.cos(a),step=Math.sin(phase+3.55*t)*Math.abs(speed);
   tmp.position.set(x,.018+.015*step*step,z+travel*Math.sin(a));
   tmp.rotation.y=Math.atan2(.064,speed);tmp.scale.setScalar(1);tmp.updateMatrix();
   foot.position.set(x,.019,tmp.position.z);
   mesh.setMatrixAt(j,tmp.matrix);mesh.instanceMatrix.needsUpdate=true;
   gait.setY(j,step);gait.needsUpdate=true
  }
 }
}
