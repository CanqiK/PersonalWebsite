import * as THREE from 'three';
export function officeFinish(){
  return function finish(material) {
    const name = material.name;
    if (/CANQI/i.test(name)) {
      const cloth = /trench|cloth|seam|cap|scarf/i.test(name);
      const trim = /metal|goggle.rim|stitch/i.test(name);
      material.roughness = cloth ? .82 : trim ? .24 : .42;
      material.metalness = trim ? .56 : .035;
      material.emissiveIntensity *= .38;
      if (cloth) material.color.multiplyScalar(.87);
      if (/ochre/i.test(name)) material.color.set('#97603b');
      if (trim) { material.emissive.set('#6d939d'); material.emissiveIntensity=.24; }
      material.onBeforeCompile = program => {
        program.vertexShader='varying vec3 vWeave;\n'+program.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n vWeave = position;');
        program.fragmentShader='varying vec3 vWeave;\n'+program.fragmentShader.replace('#include <opaque_fragment>', `
          vec3 p = floor(vWeave * 535.0);
          float fibre = fract(52.982 * fract(dot(p,vec3(.06711,.00583,.03123))));
          float facing = 1. - abs(dot(normalize(vViewPosition),normal));
          float rim = pow(max(facing,0.),2.1);
          outgoingLight *= .89 + fibre * .22;
          outgoingLight += rim * (vec3(.048,.084,.125)*max(0.,-normal.x)+vec3(.012,.024,.032)*max(0.,normal.x));
          #include <opaque_fragment>
        `);
      };
      material.customProgramCacheKey = () => 'night-costume-1';
      return;
    }
    if (/graphite.metal|partition.edges/i.test(name)) {
      material.roughness=.31; material.metalness=.42;
    }
    if (/blue.glass/i.test(name)) { material.roughness=.18; material.opacity=.068; }
  };
}

// Smooth the contiguous panels in the existing low-poly costume. Keep opposing
// faces, hard seams and the head/chest morph boundaries independent.
export function softenCloth(mesh) {
  if (!mesh.isMesh || !/CANQI.*(cloth|trench|fur.cap|scarf|mask)/i.test(mesh.material?.name)) return;
  const p=mesh.geometry.getAttribute('position'), n=mesh.geometry.getAttribute('normal');
  if (!p || !n) return;
  const buckets=new Map(), v=new THREE.Vector3(), a=new THREE.Vector3();
  for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e5)).join('/');
    if(!buckets.has(key)) buckets.set(key,[]);
    buckets.get(key).push(i);
  }
  const old=n.clone();
  for(const ids of buckets.values()) for(const i of ids) {
    v.fromBufferAttribute(old,i);
    const avg=v.clone();
    for(const j of ids) if(j!==i && v.dot(a.fromBufferAttribute(old,j))>.28) avg.add(a);
    avg.normalize(); n.setXYZ(i,avg.x,avg.y,avg.z);
  }
  n.needsUpdate=true;
}
