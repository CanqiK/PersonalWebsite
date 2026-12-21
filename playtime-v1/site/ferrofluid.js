import * as T from 'three';
export function ferrofluid(desk,root,signal,zh){
 const button=root.querySelector('.system-input'),note=root.querySelector('.input-note');
 let bead;
 desk.props.traverse(o=>{if(o.material?.name==='Ferrofluid | suspended bead')bead=o});
 if(!bead){button.hidden=true;return ()=>{}}
 bead.geometry.dispose();
 // A height field on the front of the sealed cell. The unoccupied area sinks
 // below the cyan lens. Individual lobes can detach, collide and rejoin.
 const N=108,S=N+1;
 const geo=bead.geometry=new T.PlaneGeometry(2,2,N,N);
 bead.position.set(-.613,.258,.005);bead.scale.set(.051,.051,.011);
 bead.material.roughness=.125;bead.material.metalness=.24;
 const pos=geo.attributes.position,field=new Float32Array(S*S);
 pos.setUsage(T.DynamicDrawUsage);geo.boundingSphere=new T.Sphere(new T.Vector3(),1.65);
 for(let j=0;j<pos.count;j++){
  const x=pos.getX(j),y=pos.getY(j),r=Math.max(1,Math.hypot(x,y));pos.setXY(j,x/r,y/r)
 }
 let stream,ctx,meter,wave,generation=0,enabled=false,timer;
 let pulse=0,lastAmp=0,band,lowBed=0,level=0,velocity=0,tone=.4,spin=0,prev=0,amp=0,pitch=.4;
 function message(en,cn){
  clearTimeout(timer);note.hidden=false;note.textContent=zh?cn:en;
  timer=setTimeout(()=>note.hidden=true,3800);
 }
 function label(on){
  button.setAttribute('aria-pressed',String(on));
  button.textContent=zh?(on?'停止接收':'系统音频'):(on?'STOP SYNC':'SYNC AUDIO');
  button.title=zh?(on?'停止分析系统声音':'让磁流体跟随电脑或标签页的声音'):(on?'Stop system audio capture':'Animate the speaker with computer or tab audio');
 }
 function stop(){
  ++generation;enabled=false;meter=null;stream?.getTracks().forEach(t=>t.stop());stream=null;
  ctx?.close().catch(()=>{});ctx=null;label(false);amp=pulse=lastAmp=lowBed=0;clearTimeout(timer);note.hidden=true;
 }
 async function toggle(){
  if(enabled){stop();return}
  if(!navigator.mediaDevices?.getDisplayMedia||!window.AudioContext){
   message('Open in desktop Chrome or Edge to share computer audio','请在桌面版 Chrome 或 Edge 中打开并共享系统音频');return
  }
  const id=++generation;enabled=true;button.textContent=zh?'取消':'CANCEL';
  message('Choose Entire Screen and enable system audio, or share a music tab with audio.','请选择整个屏幕并勾选共享系统音频，或共享播放音乐的标签页及其音频。');
  try{
   // Display capture requires video. Discard the track immediately, without reading a frame.
   ctx=new AudioContext();const resumed=ctx.resume().catch(()=>{});
   const feed=await navigator.mediaDevices.getDisplayMedia({
    video:{frameRate:{ideal:1}},audio:{suppressLocalAudioPlayback:false},
    systemAudio:'include',selfBrowserSurface:'exclude',surfaceSwitching:'exclude'
   });
   feed.getVideoTracks().forEach(track=>track.stop());
   if(id!==generation){feed.getTracks().forEach(t=>t.stop());return}
   stream=feed;
   const track=feed.getAudioTracks().find(t=>t.readyState==='live');
   if(!track){stop();message('No audio shared. Select Entire Screen + system audio, or a tab + audio.','没有共享声音。请选整个屏幕并勾选系统音频，或共享带声音的标签页。');return}
   track.addEventListener('ended',()=>{if(id===generation)stop()},{once:true});
   await resumed;if(id!==generation)return;
   meter=ctx.createAnalyser();meter.fftSize=2048;meter.smoothingTimeConstant=.27;
   wave=new Float32Array(meter.fftSize);band=new Float32Array(meter.frequencyBinCount);
   ctx.createMediaStreamSource(new MediaStream([track])).connect(meter);
   label(true);message('Audio sync on · local analysis only','已同步播放声音 · 仅本机分析');
  }catch(e){
   if(id!==generation)return;
   stop();
   if(e.name==='NotAllowedError'||e.name==='AbortError')message('Sharing cancelled or denied · audio sync is off','未授权或已取消共享，音频同步已关闭');
   else message('Audio capture unavailable. Try desktop Chrome or Edge.','无法接收声音，请用桌面版 Chrome 或 Edge 打开。')
  }
 }
 label(false);
 button.addEventListener('click',toggle,{signal});
 signal.addEventListener('abort',stop,{once:true});
 root.addEventListener('desk-pause',stop,{signal});
 window.addEventListener('pagehide',stop,{signal});
 // RMS + normalised autocorrelation. The analyser has no connection to output.
 function sample(){
  meter.getFloatTimeDomainData(wave);
  let energy=0;for(let v of wave)energy+=v*v;
  const rms=Math.sqrt(energy/wave.length);
  // Gate quiet passages. Use low-frequency onsets for small, distinct kicks.
  const body=T.MathUtils.clamp((rms-.012)/.17,0,1);
  meter.getFloatFrequencyData(band);
  let bassPower=0;
  for(let i=1;i*ctx.sampleRate/meter.fftSize<=180;i++)bassPower+=10**(band[i]/10);
  const bass=Math.sqrt(bassPower);
  const kick=Math.max(0,bass-lowBed);
  lowBed+=(bass-lowBed)*.15;
  amp=.67*Math.pow(body,.78);
  const accent=body>0?Math.min(.42,1.35*Math.max(0,amp-lastAmp)+kick*1.65):0;
  pulse=Math.max(pulse,accent);
  lastAmp=amp;
  if(amp<.045)return;
  let best=.38,period=0,rate=ctx.sampleRate,limit=Math.min(1000,Math.floor(rate/70));
  for(let k=Math.floor(rate/1200);k<=limit;k+=2){
   let a=0,b=0;
   for(let j=0;j<1024;j+=3){const x=wave[j],y=wave[j+k];a+=x*y;b+=x*x+y*y}
   const corr=2*a/(b+1e-9);
   if(corr>best){best=corr;period=k}
   if(best>.78&&best-corr>.045)break;
  }
  if(period)pitch=T.MathUtils.clamp(Math.log2(rate/period/80)/3.55,0,1)
 }
 function blob(x,y,r,strength=1){
  const u=(x+1)*N*.5,v=(1-y)*N*.5,radius=r*N*.5,inv=1/(radius*radius);
  for(let j=Math.max(0,Math.floor(v-radius));j<=Math.min(N,v+radius);j++){
   const y2=(j-v)**2;
   for(let i=Math.max(0,Math.floor(u-radius));i<=Math.min(N,u+radius);i++){
    const q=1-((i-u)**2+y2)*inv;
    if(q>0)field[j*S+i]+=q*q*strength;
   }
  }
 }
 function surface(t){
  field.fill(0);
  const e=Math.min(1,Math.max(0,level)),drive=Math.min(1,1.20*e+.39*pulse);
  // At rest only the centre of the liquid rises above the lens. Skip the
  // submerged rows, keeping the full grid for sound and electrical impulses.
  const margin=drive>0?0:Math.floor(N*.30);
  geo.setDrawRange(margin*N*6,(N-2*margin)*N*6);
  const x=.143*e*Math.sin(spin*1.75),y=.12*e*Math.cos(spin*2.1);
  blob(x,y,.457-.045*e);
  for(let i=0;i<3;i++){
   const a=spin+i*Math.PI*2/3+.3*Math.sin(i+2*t);
   const d=drive*(.29+.12*Math.sin(i*2.3+t*5.2));
   if(d>.01)blob(x+Math.cos(a)*d,y+Math.sin(a)*d,.31-.065*tone,drive*.96)
  }
  const bands=5+tone*9,lo=Math.floor(bands);
  for(let i=0;i<=lo;i++){
   const strength=i===lo?bands-lo:1;
   const a=i*6.283185/bands+spin*.48+.127*Math.sin(t*4+i*2.3);
   const dx=Math.cos(a),dy=Math.sin(a);
   const length=drive*(.60+.12*Math.cos(5.8*t+i*1.96)+.16*pulse);
   for(let j=1;j<=6;j++){
    const dist=.12+j*length/6;
    blob(x+dx*dist,y+dy*dist,.178-j*.016,drive*strength*(.86-j*.053))
   }
   const free=.575+.26*Math.cos(i*5.7+t*4.2)+.089*pulse;
   blob(dx*free,dy*free,.087+.038*Math.cos(i+t),drive*strength)
  }
  for(let i=0;i<pos.count;i++){
   const q=(field[i]-.22)*1.35;
   pos.setZ(i,q<=0?-.07:Math.sqrt(Math.min(1.55,q))*.87);
  }
  pos.needsUpdate=true;geo.computeVertexNormals()
 }
 surface(0);
 return (dt,time,surge=0)=>{
  if(meter&&time-prev>1/48){prev=time;sample()}
  if(!amp&&!level&&!velocity&&!pulse&&!surge)return;
  // The magnetic impulse uses the same liquid surface even without audio sharing.
  const drive=Math.max(amp,.79*surge);
  if(surge)pulse=Math.max(pulse,.72*surge);
  let remaining=dt;
  while(remaining>0){
   const d=Math.min(remaining,.012);remaining-=d;
   velocity+=((drive-level)*310-velocity*29)*d;level+=velocity*d;
   tone+=(Math.max(pitch,.82*surge)-tone)*(1-Math.exp(-d*13));
   spin+=d*(1.02+tone*1.25)*level;pulse*=Math.exp(-d*6.6)
  }
  if(!drive&&Math.abs(level)<.003&&Math.abs(velocity)<.025)level=velocity=pulse=0;
  surface(time)
  return true
 }
}
