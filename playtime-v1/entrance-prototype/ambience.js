const button = document.getElementById('sound-toggle');
const label = button.querySelector('.sound-label');
const realtimeFrame = document.getElementById('realtime-scene');
const entrance = document.getElementById('entrance');
const bootSound = document.getElementById('boot-sound');
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
// Only the room bed follows the ambient toggle, including when returning from the desk.
let userMuted = false;
try { userMuted = sessionStorage.getItem('canqi-ambient')==='off'; } catch {}
let leaving=false;
let engine = null;
let audible = false;
let sceneEntered = entrance.classList.contains('scene-entered');

function targetFoundSignal(unit = .07) {
  const alphabet = { T: '-', A: '.-', R: '.-.', G: '--.', E: '.',
    F: '..-.', O: '---', U: '..-', N: '-.', D: '-..' };
  const pulses = [];
  let cursor = 0;
  for (const [wordIndex, word] of 'TARGET FOUND'.split(' ').entries()) {
    if (wordIndex) cursor += unit * 7;
    for (const [letterIndex, letter] of [...word].entries()) {
      if (letterIndex) cursor += unit * 3;
      const code = alphabet[letter];
      for (const [symbolIndex, symbol] of [...code].entries()) {
        if (symbolIndex) cursor += unit;
        const duration = unit * (symbol === '-' ? 3 : 1);
        pulses.push({ at: cursor, duration });
        cursor += duration;
      }
    }
  }
  return { pulses, duration: cursor };
}

// Field recordings are decoded only after playback has been authorised.
function createEngine(){
 const context=new AudioContextClass(),master=context.createGain(),compressor=context.createDynamicsCompressor();
 master.gain.value=0;compressor.threshold.value=-15;compressor.ratio.value=4;
 const effects=context.createGain();
 effects.gain.value=0;
 master.connect(compressor).connect(context.destination);
 effects.connect(compressor);
 const files=new Map(),beds=new Map();
 let enabled=false,latest=null,lastArc=0;
 const clip=name=>{
  if(!files.has(name))files.set(name,fetch('./assets/foley/'+name+'.mp3')
   .then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer()})
   .then(data=>context.decodeAudioData(data)).catch(err=>{files.delete(name);console.warn('Audio unavailable',name,err)}));
  return files.get(name)
 };
 function channel(name,buf,db,pan,hz,rate,bus){
  const src=context.createBufferSource(),gain=context.createGain(),pos=context.createStereoPanner(),lp=context.createBiquadFilter();
  src.buffer=buf;src.playbackRate.value=rate;lp.frequency.value=hz;lp.Q.value=-2;
  gain.gain.value=db;pos.pan.value=pan;src.connect(lp).connect(pos).connect(gain).connect(bus);
  src.onended=()=>{src.disconnect();lp.disconnect();pos.disconnect();gain.disconnect()};
  return {src,gain,pos,lp}
 }
 async function one(name,vol,pan=0,rate=1,hz=6000,offset=0,length=99,delay=0,bus=effects){
  if(leaving||document.hidden||!sceneEntered)return;
  const buf=await clip(name);if(!buf||leaving||document.hidden||offset>=buf.duration)return;
  const {src,gain}=channel(name,buf,vol,pan,hz,rate,bus);
  const now=context.currentTime+delay,d=Math.min(length,(buf.duration-offset)/rate);
  gain.gain.setValueAtTime(vol,now+Math.max(.002,d-Math.min(.055,d*.28)));
  gain.gain.linearRampToValueAtTime(0,now+d);src.start(now,offset);src.stop(now+d)
 }
 async function bed(name,vol,pan,hz,rate=1){
  const buf=await clip(name);if(!buf)return;
  const item=channel(name,buf,vol,pan,hz,rate,name==='airship'?effects:master);
  item.src.loop=true;item.src.start();beds.set(name,item);if(latest)sync(latest)
 }
 // One carrier with gated gain keeps the Morse timing independent of sample decoding and frame rate.
 function target(){
  const osc=context.createOscillator(),env=context.createGain(),t=context.currentTime+.015;
  const code=targetFoundSignal();
  osc.frequency.value=790;env.gain.value=0;
  osc.connect(env).connect(effects);
  for(const {at,duration} of code.pulses){
   const a=t+at,b=a+duration;
   env.gain.setValueAtTime(0,a);
   env.gain.linearRampToValueAtTime(.128,a+.005);
   env.gain.setValueAtTime(.128,b-.009);
   env.gain.linearRampToValueAtTime(0,b);
  }
  osc.onended=()=>{osc.disconnect();env.disconnect()};
  osc.start(t);osc.stop(t+code.duration+.02)
 }
 async function street(){
  // JW_Audio, Birmingham, Freesound 853022 (CC BY 4.0). Keep the original
  // stereo pass, pitch and Doppler. Only the glazing and distance filter it.
  const sound=await clip('uk-police');
  if(!sound||!sceneEntered||document.hidden||leaving)return;
  const {src,pos,lp}=channel('uk-police',sound,.175,-.39,1150,1,effects);
  const t=context.currentTime,d=sound.duration;
  pos.pan.linearRampToValueAtTime(.12,t+d*.82);
  lp.frequency.linearRampToValueAtTime(2200,t+d*.51);
  lp.frequency.linearRampToValueAtTime(910,t+d);
  src.start(t)
 }
 async function discharge(data){
  const {arcId,arcPan,arcLength,arcRate,arcPower}=data;
  if(!arcLength||!sceneEntered||leaving||document.hidden||context.state!=='running')return;
  const requestAt=context.currentTime;
  const buf=await clip('zap');
  const d=arcLength-(context.currentTime-requestAt);
  if(!buf||d<.025||leaving||document.hidden||arcId!==lastArc)return;
  // Vary the recorded section, pitch and envelope together with the light.
  const {src,gain}=channel('zap',buf,0,arcPan,5700+arcPower*4900,arcRate,effects);
  const t=context.currentTime,peak=.17+.13*arcPower;
  const offset=Math.random()*Math.max(0,buf.duration-d*arcRate-.04);
  gain.gain.setValueAtTime(0,t);
  gain.gain.linearRampToValueAtTime(peak,t+.006);
  gain.gain.linearRampToValueAtTime(peak*.68,t+d*.49);
  gain.gain.linearRampToValueAtTime(peak*.93,t+d*.78);
  gain.gain.linearRampToValueAtTime(0,t+d);
  src.start(t,offset);src.stop(t+d);
  one('arc',.17*arcPower,arcPan,.61*arcRate,10200,0,Math.min(.115,d))
 }
 function sync(data){
  latest=data;
  const t=context.currentTime,ship=data.airships?.[0],voice=beds.get('airship');
  if(voice&&ship){
   const level=Math.max(0,Math.min(1,ship.level||0));
   voice.gain.gain.setTargetAtTime(.76*level,t,.044);
   voice.pos.pan.setTargetAtTime(ship.pan,t,.07);
   voice.lp.frequency.setTargetAtTime(ship.cutoff,t,.055);
   voice.src.playbackRate.setTargetAtTime(.87*ship.doppler,t,.07)
  }
  beds.get('fan')?.gain.gain.setTargetAtTime(.064+.018*data.searchlight,t,.31);
  if(data.arcId && data.arcId!==lastArc){
   lastArc=data.arcId;
   discharge(data);
  }
 }
 function begin(){
  if(enabled||context.state!=='running')return;enabled=true;
  bed('airship',0,-.75,1200,.87);clip('zap');clip('uk-police');clip('arc');clip('switch');clip('smash');clip('bell');
  bed('rain',.215,-.43,4100);bed('office',.27,.15,3000);bed('fan',.064,.31,1100,.95);
  const room=(name,v,p,r,h,o=0,d=99,delay=0)=>one(name,v,p,r,h,o,d,delay,master);
  let key=1,page=4,ring=12,siren=context.currentTime+.55,notice=7;
  setInterval(()=>{
   if(!sceneEntered||leaving||document.hidden||context.state!=='running')return;
   const t=context.currentTime;
   if(audible&&t>key){room('type',.32,Math.random()*1.45-.65,.85+Math.random()*.31,2700,Math.random()*3.6,1.05+Math.random()*2.25);key=t+2.9+Math.random()*4}
   if(audible&&t>page){room('paper',.16,-.35+Math.random(),.9+Math.random()*.18,4700);page=t+9+Math.random()*13}
   if(t>notice){one('bell',.061,-.25,.97,2800,0,.48);notice=t+16+Math.random()*11}
   if(t>ring){one('phone',.045,.54,.94,1900);one('hang',.13,.54,1,3200,0,.48,3.4);ring=t+39+Math.random()*26}
   if(t>siren){street();siren=t+32+Math.random()*15}
  },330)
 }
 return {context,master,effects,one,sync,begin,target}
}

function renderButton() {
  button.dataset.sound = audible ? 'on' : userMuted ? 'off' : 'pending';
  button.setAttribute('aria-pressed', String(audible));
  button.setAttribute('aria-label', audible ? 'Mute ambient sound' : userMuted ? 'Enable ambient sound' : 'Sound enabled automatically; click to allow playback');
  button.title = 'Ambient noise only · 提示音和操作音始终开启';
  label.textContent = audible ? 'ROOM ON' : userMuted ? 'ROOM OFF' : 'ROOM AUTO';
  if (bootSound) {
    const unlocked = engine?.context.state === 'running' && !userMuted;
    bootSound.textContent = unlocked ? 'ROOM READY' : userMuted ? 'ROOM OFF' : 'CLICK FOR SOUND';
    bootSound.setAttribute('aria-label', unlocked ? 'Sound will fade in after the scene opens' : 'Enable sound after the scene opens');
  }
}

function prepareEngine() {
  if (!engine && AudioContextClass) {
    engine = createEngine();
    engine.context.addEventListener('statechange', syncAudioState);
  }
}
entrance.addEventListener('scene:preparing', () => {
  try { prepareEngine(); } catch (error) { console.warn('Ambient audio preparation skipped:', error); }
});
async function startSound() {
  if (!AudioContextClass || document.hidden) return;
  leaving = false;
  try {
    prepareEngine();
    // Unlock during loading, but keep the mix silent until the iris has opened.
    engine.effects.gain.setTargetAtTime(sceneEntered ? 1 : 0,engine.context.currentTime,.018);
    engine.master.gain.setTargetAtTime(sceneEntered && !userMuted ? 1.14 : 0, engine.context.currentTime, sceneEntered ? 1.05 : .02);
    await engine.context.resume();
    syncAudioState();
  } catch (error) {
    console.warn('Ambient audio could not start:', error);
  }
}

function syncAudioState() {
  engine?.begin();
  audible = Boolean(sceneEntered && engine && engine.context.state === 'running' && !userMuted && !document.hidden);
  renderButton();
}

function muteSound() {
  audible = false;
  userMuted = true;
  if (engine) engine.master.gain.setTargetAtTime(0, engine.context.currentTime, .06);

  renderButton();
}

button.addEventListener('click', () => {
  if (audible) muteSound();
  else {userMuted=false;startSound()}
  try{sessionStorage.setItem('canqi-ambient',userMuted?'off':'on')}catch{}
  engine?.one('switch',.22,.16,userMuted ? .92 : 1.18,5200,0,.18);
});
bootSound?.addEventListener('click', () => {
  userMuted=false;
  try{sessionStorage.setItem('canqi-ambient','on')}catch{}
  startSound();
});
entrance.addEventListener('scene:entered', () => {
  sceneEntered = true;
  startSound();
});
entrance.addEventListener('scene:leaving', () => {
  leaving=true;
  if(engine){
    engine.master.gain.setTargetAtTime(0,engine.context.currentTime,.09);
    engine.effects.gain.setTargetAtTime(0,engine.context.currentTime,.09);
  }
});
entrance.addEventListener('scene:handoff', () => {
  try {
    sessionStorage.setItem('canqi-ambient',userMuted?'off':'on');
    sessionStorage.setItem('canqi-intro-sound','on');
  } catch {}
});
entrance.addEventListener('scene:returned', () => {
  startSound();
});

entrance.addEventListener('scene:bubble-sound',({detail:{kind,level,pan}})=>{
 if(!engine||document.hidden||leaving)return;
 const {one}=engine,v=Math.max(.25,Math.min(1,level||1)),p=Math.max(-.85,Math.min(.85,pan||0));
 if(kind==='target'){
  engine.target();
 }else if(kind==='break')one('smash',.36*v,p,1.07,7600);
 else if(kind==='hover')one('type',.29*v,p,1.18,4200,.51,.092);
 else if(kind==='open')one('switch',.19*v,p,1.1,6000,0,.16);
 else one('hang',.21*v,p,1.25,4100,0,.24)
});

// Browsers need a gesture before audio can play. The first interaction with the
// scene starts the default ambience; the explicit button also works immediately.
function unlockFromGesture(event) {
  if (!leaving && engine?.context.state!=='running' && !button.contains(event.target)) startSound();
}
document.addEventListener('pointerdown', unlockFromGesture);
// Touch browsers may grant audio activation only on release or click.
document.addEventListener('pointerup', unlockFromGesture);
document.addEventListener('click', unlockFromGesture);
document.addEventListener('keydown', event => {
  if (!leaving && engine?.context.state!=='running' && event.key !== 'Tab') startSound();
});

window.addEventListener('message',event=>{
 if(event.origin===location.origin&&event.source===realtimeFrame.contentWindow&&event.data?.type==='canqi:ambience-state')engine?.sync(event.data)
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) engine?.context.suspend();
  else if(!leaving) startSound();
});
document.getElementById('entry-link')?.addEventListener('click',()=>engine?.one('hang',.34,0,.83,5100,0,.38),true);
document.getElementById('scene-noise')?.addEventListener('change',()=>engine?.one('type',.27,.44,1.13,4200,.51,.11));

if (!AudioContextClass) {
  button.disabled = true;
  button.setAttribute('aria-label', 'Ambient sound is unavailable in this browser');
  label.textContent = 'NO AUDIO';
  if (bootSound) { bootSound.disabled = true; bootSound.textContent = 'AUDIO UNAVAILABLE'; }
} else {
  renderButton();
  // Autoplay succeeds where permitted. Otherwise resume remains pending until
  // the first pointer/keyboard gesture handled above; never report false playback.
  startSound();
}
