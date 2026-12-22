// One interaction channel for the entire document, including cached desk visits.
// Short recordings are fetched on demand and shared with the entrance.
const pageSound=window.CanqiSound;
const canqiEffects=(()=>{
 const AC=window.AudioContext||window.webkitAudioContext;
 let ctx;
 const clips=new Map();
 const cues={
  select:['type',.38,1.16,.51,.115],
  open:['paper',.27,1.13,0,.43],
  back:['hang',.26,1.16,0,.31],
  next:['paper',.25,1.28,.08,.26],
  previous:['paper',.25,.93,.08,.3],
  switch:['switch',.24,1.12,0,.2],
  lift:['hang',.24,1.32,0,.22],
  zoom:['switch',.19,.82,.29,.21]
 };
 function unlock(){
  if(!AC||document.hidden)return;
  if(!ctx)ctx=new AC();
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  return ctx
 }
 async function play(kind){
  if(pageSound.muted)return;
  const context=unlock();
  if(!context)return;
  const [name,vol,rate,offset,length]=cues[kind];
  if(!clips.has(name))clips.set(name,fetch('../entrance-prototype/assets/foley/'+name+'.mp3')
   .then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer()})
   .then(data=>context.decodeAudioData(data))
   .catch(()=>{clips.delete(name)}));
  const buf=await clips.get(name);if(!buf||document.hidden||pageSound.muted)return;
  const src=context.createBufferSource(),env=context.createGain();
  src.buffer=buf;src.playbackRate.value=rate;
  const t=context.currentTime;
  env.gain.setValueAtTime(vol,t);
  env.gain.setValueAtTime(vol,t+length*.68);
  env.gain.linearRampToValueAtTime(0,t+length);
  src.connect(env).connect(pageSound.output(context));
  src.onended=()=>{src.disconnect();env.disconnect()};
  src.start(t,offset);src.stop(t+length)
 }
 function gesture(e){if(!pageSound.muted&&!e.target.closest('.sound-control'))unlock()}
 document.addEventListener('pointerdown',gesture,true);
 document.addEventListener('keydown',gesture,true);
 document.addEventListener('click',event=>{
  const el=event.target.closest('a[href],button,[role="button"],[data-route],summary');
  if(!el||el.matches(':disabled,[aria-disabled="true"],.nd-tv,.nd-lamp,.nd-item,.nd-close,.desk-sound,[data-step]'))return;
  if(el.matches('#header .brand')&&document.querySelector('.night-stage[data-live="webgl2"]'))return;
  if(el.matches('[class*="close"],[class*="-back"],[data-close]'))play('back');
  else if(el.matches('.system-input,[aria-pressed],#language'))play('switch');
  else if(el.matches('a,.nd-project,[data-project],[aria-haspopup]'))play('open');
  else play('select')
 },true);
 document.addEventListener('change',e=>{
  if(!e.target.closest('.sound-control')&&e.target.matches('select,input[type=range],input[type=checkbox],input[type=radio]'))play('select')
 });
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)ctx?.suspend().catch(()=>{});else if(ctx)unlock()
 });
 return {play,unlock}
})();
window.canqiCue=canqiEffects.play;

window.CanqiDeskAudio=(button,signal)=>{
 const AC=window.AudioContext||window.webkitAudioContext;
 let ctx,bus,events,hidden=document.hidden,flight=null,lastPass=-1;
 const buffers=new Map(),loops=[];
 const render=pageSound.mount(button,()=>{
  if(!ctx)arm();else mix();
 },signal);
 function setLabel(){render(ctx?.state==='running')}
 function read(name){
  if(!buffers.has(name))buffers.set(name,fetch('./assets/night-sfx/'+name+'.mp3',{signal,priority:ctx?'auto':'low'}).then(r=>{
    if(!r.ok)throw Error(name);return r.arrayBuffer()
   }).then(b=>{
    // A first click on the TV must not wait for decoding behind a WebGL shader compile.
    const decoder=ctx||new OfflineAudioContext(1,1,44100);
    return decoder.decodeAudioData(b)
   }).catch(e=>{if(!signal.aborted)console.warn('Audio unavailable',name,e.message);buffers.delete(name)}));
  return buffers.get(name)
 }
 function channel(buf,gain,pan,hz,rate=1,out=bus){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain(),stereo=ctx.createStereoPanner();
  src.buffer=buf;src.playbackRate.value=rate;filter.type='lowpass';filter.frequency.value=hz;filter.Q.value=.45;
  stereo.pan.value=pan;level.gain.value=gain;
  src.connect(filter).connect(level).connect(stereo).connect(out);
  return {src,volume:level.gain,pan:stereo.pan}
 }
 async function bed(name,gain,pan,hz){
  let buf=await read(name);if(!buf||signal.aborted)return;
  // Crossfade over the head of the loop, trimming the MP3 padding.
  const n=Math.round(buf.sampleRate*1.6),end=buf.length-Math.round(buf.sampleRate*.65);
  for(let j=0;j<buf.numberOfChannels;j++){
   const p=buf.getChannelData(j);
   for(let k=0;k<n;k++){const a=k/n*Math.PI/2;p[end-n+k]=p[end-n+k]*Math.cos(a)+p[k]*Math.sin(a)}
  }
  const v=channel(buf,gain,pan,hz);v.src.loopStart=n/buf.sampleRate;v.src.loopEnd=end/buf.sampleRate;
  loops.push(v.src);v.src.loop=true;v.src.start(0,2.1)
 }
 function setup(){
  ctx=canqiEffects.unlock();if(!ctx)return;
  events=ctx.createGain();bus=ctx.createGain();bus.gain.value=0;
  const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-13;limiter.ratio.value=6;
  events.connect(limiter);bus.connect(limiter).connect(pageSound.output(ctx));
  ctx.addEventListener('statechange',setLabel,{signal});
  read('engine');mix()
 }
 let bedsReady=false;
 function startBeds(){
  if(bedsReady)return;
  bedsReady=true;bed('rain',.97,-.31,5500);bed('office',.99,.27,2900);
 }
 function mix(){
  if(!ctx||signal.aborted)return;
  const audible=!pageSound.muted&&!hidden;
  if(audible)startBeds();
  if(audible)canqiEffects.unlock();
  events.gain.setTargetAtTime(hidden?0:1,ctx.currentTime,.028);
  bus.gain.setTargetAtTime(audible?.87:0,ctx.currentTime,audible?.24:.032);
  setLabel();
 }
 button.addEventListener('click',()=>{
  if(!pageSound.muted)canqiEffects.play('switch');
 },{signal});
 function arm(e){
  if(hidden||!AC||pageSound.muted||e?.target.closest('.sound-control'))return;
  if(!ctx)setup();else if(ctx.state==='suspended')canqiEffects.unlock()
 }
 document.addEventListener('pointerdown',arm,{signal,capture:true});
 document.addEventListener('keydown',arm,{signal,capture:true});
 arm();
 if(AC&&(ctx||window.OfflineAudioContext))read('thunder');
 signal.addEventListener('abort',()=>{
  for(const node of loops)node.stop();flight?.src.stop();bus?.disconnect();events?.disconnect();buffers.clear()
 },{once:true});
 setLabel();
 return {
  pause(value){hidden=value;if(hidden){lastPass=-1;flight?.src.stop();flight=null}mix()},
  async thunder(hold=0){
   arm();if(!ctx||hidden||pageSound.muted)return;
   const due=ctx.currentTime+(hold?0:.22);
   const buf=await read('thunder');if(!buf||signal.aborted||hidden||pageSound.muted)return;
   const n=channel(buf,1.08,-.26,2340,.92+Math.random()*.08,events),at=Math.max(ctx.currentTime,due);
   if(hold){
    // The CRT strike starts at 0.764 s in the recording. Keep a short lead-in.
    n.src.start(at,.72);
    n.volume.setTargetAtTime(0,at+hold-1.75,.5);
    n.src.stop(at+hold+.65);
    return
   }
   n.volume.setTargetAtTime(0,at+9,.52);n.src.start(at,.06,11.4)
  },
  fly(pass,phase,pan){
   if(!ctx||hidden||pageSound.muted)return;
   if(phase<0||phase>1){lastPass=-1;if(flight){flight.volume.setTargetAtTime(0,ctx.currentTime,.21);flight=null}return}
   if(lastPass!==pass){
    lastPass=pass;
    read('engine').then(buf=>{
     if(!buf||signal.aborted||lastPass!==pass||hidden||pageSound.muted)return;
     flight=channel(buf,0,pan,850,.60,events);
     flight.src.start(0,7.35+phase*12)
    })
   }
   if(!flight)return;
   const now=ctx.currentTime;
   flight.pan.setTargetAtTime(pan,now,.12);
   flight.src.playbackRate.setTargetAtTime(.64-phase*.08,now,.22);
   flight.volume.setTargetAtTime(.32*Math.sin(Math.PI*phase),now,.15)
  }
 }
}
