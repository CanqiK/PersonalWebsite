import * as THREE from 'three';
// One transparent draw, in camera space. Depth test keeps glow behind the rail and passers-by.
export function mountOptics(scene,halos){
  const bulbs=halos.map(h=>h);
  for(const x of [-7,.5]) for(let z=-3;z>=-58;z-=5){
    bulbs.push({xyz:[x,6.96,z],size:[3.6,1.22],material:{color:new THREE.Color('#b7dfff'),opacity:.21}});
    bulbs.push({xyz:[x,6.26,z],size:[2.95,3.45],material:{color:new THREE.Color('#96ceff'),opacity:.045}});
  }
  const n=bulbs.length;
  const shape=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));
  shape.instanceCount=n;
  const tint=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('tint',tint);
  for(const [name,k] of [['xyz',3],['size',2]])shape.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(bulbs.flatMap(b=>b[name])),k));
  const mat=new THREE.ShaderMaterial({depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending,transparent:true,
    vertexShader:`attribute vec3 xyz;attribute vec2 size; attribute vec4 tint;
    varying vec2 st;varying vec4 glow;
    void main(){vec4 m=modelViewMatrix*vec4(xyz,1.);m.xy+=position.xy*size;
      st=uv*2.-1.;glow=vec4(tint.rgb,tint.a*(1.-smoothstep(22.,66.,-m.z)));gl_Position=projectionMatrix*m;}`,
    fragmentShader:`varying vec2 st;varying vec4 glow;
    void main(){float r=dot(st,st);float a=exp(-5.8*r)*.72+exp(-18.*r)*.28;
      gl_FragColor=vec4(sqrt(glow.rgb),glow.a*a*(1.-smoothstep(.65,1.,r)));}`});
  const batch=new THREE.Mesh(shape,mat);batch.frustumCulled=false;batch.renderOrder=1;
  function sync(){
    for(let i=0;i<n;i++){const {color,opacity}=bulbs[i].material;tint.setXYZW(i,color.r,color.g,color.b,opacity)}
    tint.needsUpdate=true;
  }
  scene.add(batch);sync();return sync;
}
