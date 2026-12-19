import * as T from 'three';
// Shared indexed prototypes. Each geometry/material pair is committed in one call.
export function kit(scene){
 const paint=new T.MeshStandardMaterial({roughness:.64,metalness:.09});
 const steel=new T.MeshStandardMaterial({roughness:.29,metalness:.54});
 // Soft strip-light reflections on brushed metal, evaluated from live view direction.
 steel.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 v=normalize(vViewPosition);
   vec3 R=reflect(-v,normal);
   float fres=1.-max(0.,dot(v,normal));
   float rim=smoothstep(.53,1.,fres);
   float panel=pow(max(0.,1.-abs(R.y-.39)),14.);
   outgoingLight+=vec3(.18,.28,.35)*(panel*.42+.47*rim)*(.3+diffuseColor.b);
   #include <opaque_fragment>`);
 };
 const lit=new T.MeshBasicMaterial({toneMapped:false});
 const glass=new T.MeshStandardMaterial({roughness:.15,metalness:.3,transparent:true,opacity:.19,depthWrite:false});
 const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,10),ball=new T.SphereGeometry(.5,10,7);
 const batches=new Map(),tmp=new T.Object3D(),Y=new T.Vector3(0,1,0),axis=new T.Vector3();
 function put(geo,x,y,z,w,h,d,col,m=paint,ry=0,rx=0,rz=0){
  const id=geo.id+'-'+m.id;
  if(!batches.has(id))batches.set(id,{geo,m,items:[]});
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);
  if(ry?.isQuaternion)tmp.quaternion.copy(ry);else tmp.rotation.set(rx,ry,rz,'YXZ');
  tmp.updateMatrix();
  batches.get(id).items.push([tmp.matrix.clone(),new T.Color(col)])
 }
 const box=(...a)=>put(cube,...a),orb=(...a)=>put(ball,...a),can=(...a)=>put(cylinder,...a);
 function rod(x,y,z,u,v,s,r,c,m=steel){
  axis.set(u-x,v-y,s-z);const l=axis.length();
  can((x+u)*.5,(y+v)*.5,(z+s)*.5,r,l,r,c,m,new T.Quaternion().setFromUnitVectors(Y,axis.normalize()))
 }
 function commit(){
  for(let {geo,m,items} of batches.values()){
   const mesh=new T.InstancedMesh(geo,m,items.length);
   items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)});
   mesh.name='Gallery / '+geo.type;mesh.computeBoundingSphere();scene.add(mesh)
  }
  batches.clear()
 }
 return {box,can,orb,rod,put,paint,steel,lit,glass,commit}
}
