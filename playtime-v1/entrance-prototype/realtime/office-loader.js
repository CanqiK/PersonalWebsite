import {GLTFLoader} from '../vendor/GLTFLoader.js';
export async function loadOfficeModel(onProgress){
 const response=await fetch('./gallery.glb.gz');
 if(!response.ok)throw Error('Office unavailable');
 const total=+response.headers.get('content-length');
 let loaded=0;
 const stream=response.body.pipeThrough(new TransformStream({transform(c,ctl){
  loaded+=c.byteLength;onProgress({loaded,total,lengthComputable:!!total});ctl.enqueue(c)
 }})).pipeThrough(new DecompressionStream('gzip'));
 return new GLTFLoader().parseAsync(await new Response(stream).arrayBuffer(),new URL('./',location.href).href)
}
