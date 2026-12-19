(()=>{
// Keep the model id, accessible labels and local hit rectangle together.
// Hit coordinates are [x, y, z, width, height] relative to desk.props.
const items=[
 {part:'mug',en:'Gayer-Anderson cat mug',zh:'黑金猫纹杯',hit:[-0.51,0.065,0.209,0.14,0.132]},
 {part:'car',en:'Silver coupe',zh:'银灰跑车',hit:[-0.198,0.124,-0.021,0.157,0.061]},
 {part:'headphones',en:'Nothing Headphone (1)',zh:'Nothing 耳机',hit:[0.224,0.12,0.03,0.16,0.24]},
 {part:'ludens',en:'Ludens',zh:'卢登斯',hit:[0.36,0.11,0.096,0.132,0.218]},
 {part:'pens',en:'Mondrian pen holder',zh:'蒙德里安笔筒',hit:[0.784,0.117,0.156,0.129,0.235]},
 {part:'clock',en:'Nixie clock',zh:'辉光管钟',hit:[-0.405,0.152,-0.017,0.222,0.111]},
 {part:'moon',en:'Moon diffuser',zh:'月球调香台',hit:[0.003,0.061,0.061,0.152,0.104]},
 {part:'speaker',en:'Ferrofluid speaker',zh:'磁流体音响',hit:[-0.613,0.245,-0.091,0.188,0.213]},
 {part:'books',en:'Reading stack',zh:'桌边读物',hit:[0.622,0.062,-0.01,0.28,0.121]},
 {part:'kiwi',en:'Kiwi',zh:'咕咕鸡',hit:[0.03,0.148,-0.099,0.162,0.105]},
 {part:'birds',en:'Photographer',zh:'摄影师',hit:[0.531,0.163,-0.048,0.056,0.081]},
 {part:'bird2',en:'Chain',zh:'项链小鸟',hit:[0.601,0.163,-0.047,0.068,0.085]},
 {part:'stone',en:'Sculpture',zh:'雕塑',hit:[0.678,0.2,-0.105,0.088,0.15]},
 {part:'bird3',en:'Resin figurine',zh:'白色小鸟',hit:[0.74,0.166,-0.045,0.052,0.09]},
 {part:'scent',en:'Fragrance',zh:'香氛瓶',hit:[0.107,0.055,0.111,0.04,0.096]},
 {part:'mouse',en:'Mouse',zh:'鼠标',hit:[0.288,0.039,0.266,0.087,0.077]},
 {part:'papers',en:'Notebook',zh:'笔记本',hit:[0.524,0.014,0.229,0.224,0.075]},
 {part:'keyboard',en:'Keyboard',zh:'键盘',hit:[-0.046,0.04,0.3,0.466,0.08]},
 {part:'plant',en:'Plant',zh:'绿植',hit:[-0.833,0.345,-0.318,0.28,0.086]},
 {part:'lamp',en:'Desk lamp',zh:'台灯',hit:[0.8,0.43,-0.129,0.22,0.16]},
 {part:'crt',en:'CRT television',zh:'小电视',hit:[-0.855,0.18,-0.016,0.24,0.26]}
];
// The workstation has its own programme. Leave the artist archive's selection intact.
function programme(works){
 const extras=['gafa-presence','sfk-mit-tongji-2026','student26-hallucination','student26-echoes-from-the-old-factory'];
 return works.concat(extras.flatMap(id=>{
  const info=window.CANQI_PROJECTS?.[id];
  if(!info?.title)return [];
  const gafa=id.startsWith('gafa-');
  const byline=info.student?
   {en:'Student · '+info.student.en,zh:'学生作品 · '+info.student.zh}:
   {en:(gafa?'GAFA':'SFK')+' · Teaching',zh:(gafa?'广美':'SFK')+' · 课程指导'};
  return [{id,title:info.title.en,zh:info.title.zh,byline,href:'#'+(info.detailRoute||'mentor/project')+'/'+id}]
 }))
}
function html(lang,works,index){
 works=programme(works);index%=works.length;
 const zh=lang==='zh',t=(a,b)=>zh?b:a;
 return `<section class="night-stage" aria-label="${t('Canqi’s workstation','燦琪的工位')}">
 <canvas class="room-gl" tabindex="0" aria-label="${t('3D workstation. Hold right mouse button to zoom.','三维工位。按住鼠标右键放大。')}"></canvas>
 <div class="nd-loading" role="status">CANQI　/　${t('NIGHT SHIFT','夜班')}<progress></progress></div>
 <div class="live-hits">
 <a class="nd-file" href="#about" aria-label="${t('About','关于')}"></a>
 <div class="nd-display"><a class="nd-project" href="${works[index].href||'#artist/project/'+works[index].id}"></a>
 <button type="button" data-step="-1" aria-label="${t('Previous project','上一项')}"></button>
 <button type="button" data-step="1" aria-label="${t('Next project','下一项')}"></button></div>
 <a class="nd-laptop" href="../entrance-prototype/" aria-label="${t('Back to office','回到办公室')}"></a>
 ${['artist','mentor','artist-spatial'].map((v,i)=>'<a class="nd-id" href="#'+v+'" aria-label="'+t(['Artist','Mentor','Designer'][i],['艺术家','导师','设计师'][i])+'"></a>').join('')}
 <button class="nd-tv" type="button" aria-label="${t('CRT · thunderstorm','电视 · 雷电')}"></button>
 <button class="nd-lamp" type="button" aria-pressed="true" aria-label="${t('Desk lamp','台灯')}"></button>
 <a class="nd-print" href="#about" aria-label="${t('About','关于')}"></a>
 <a class="nd-print" href="#who" aria-label="${t('Who am I?','我是谁？')}"></a>
 ${items.map(({en,zh},i)=>'<button class="nd-item" type="button" data-label="'+t(en,zh)+'" data-piece="'+i+'" aria-label="'+t('Inspect '+en,'放大'+zh)+'"></button>').join('')}
 </div>
 <div class="viewer-caption"><strong></strong><span>${t('Drag to rotate','拖动旋转')}</span></div>
 <div class="input-note" role="status" hidden></div>
 <time id="readout"></time>
 ${loadControls()}
 <button type="button" hidden class="nd-close">${t('Back to desk','返回工位')}　×</button>
 </section>`;
 function loadControls(){return `<div class="nd-controls">  <button type="button" class="desk-sound" aria-pressed="false"><svg width="18" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 8h3l5-4v12l-5-4H2z"/><path class="waves" d="M13 7q3 3 0 6m2-9q6 6 0 12"/><path class="quiet" d="m13 8 5 5m0-5-5 5"/></svg><span>SOUND OFF</span></button>   <button class="system-input" aria-pressed="false" type="button" title="${t('Share computer audio · local analysis','接收电脑声音 · 仅本机分析')}">${t('SYNC AUDIO','系统音频')}</button> <a href="#artist-selected">${t('ALL WORKS','精选作品')} ↗</a></div>  `}
}
let parked;
function mount(root,lang,works,start,remember){
 if(parked){
  const old=parked;parked=null;clearTimeout(old.expiry);
  if(old.lang===lang&&!old.root.querySelector('canvas').getContext('webgl2')?.isContextLost()){
   root.replaceWith(old.root);delete old.root.dataset.live;
   old.root.dispatchEvent(new Event('desk-resume'));return old.leave
  }
  old.ac.abort()
 }
 works=programme(works);start%=works.length;
 const ac=new AbortController(),signal=ac.signal;
 const desk=window.CanqiDeskAudio(root.querySelector('.desk-sound'),signal);
 document.addEventListener('visibilitychange',()=>desk.pause(document.hidden||!root.isConnected),{signal});
 import('./corner.js').then(m=>{if(!signal.aborted)return m.openRoom({root,lang,works,start,remember,audio:desk,signal,items})}).catch(e=>{
 if(signal.aborted)return;
 root.dataset.live="failed";console.error(e);root.querySelector('.nd-loading').textContent=(lang==='zh'?'无法启动三维预览，请检查 WebGL 2 后刷新。':'3D preview unavailable. Check WebGL 2 and reload.');
 });
 function leave(){
  if(root.dataset.live!=='webgl2'){ac.abort();return}
  root.dispatchEvent(new Event('desk-pause'));root.remove();
  const expiry=setTimeout(()=>{if(parked?.root===root){parked=null;ac.abort()}},120000);
  parked={root,lang,ac,expiry,leave}
 }
 return leave
}
window.NightDesk={html,mount};
})();


// Preload only on the transition from the office.
let frontPage;
function cover(){
 const image=new Image();
 image.src=window.CANQI_PROJECT_IMAGES?.['meilishuo-hero']?.file||'assets/projects/meilishuo-hero-view.webp';
 return image
}
if(document.documentElement.classList.contains('home-intro-pending'))frontPage=cover();
window.drawPress=async canvas=>{
 const image=frontPage||cover();
 await Promise.race([image.decode(),new Promise((_,fail)=>setTimeout(()=>fail(Error('Cover timeout')),2300))]);
 const w=canvas.width=1000,h=canvas.height=1100,c=canvas.getContext('2d');
 const s=Math.max(w/image.width,h/image.height);
 c.drawImage(image,(w-image.width*s)/2,(h-image.height*s)/2,image.width*s,image.height*s);
 const p=c.getImageData(0,0,w,h).data;
 c.fillStyle='#cbcbcb';c.fillRect(0,0,w,h);c.fillStyle='#222';
 for(let y=5;y<h;y+=10)for(let x=5;x<w;x+=10){
  let sum=0;
  for(let j=-4;j<=4;j+=2)for(let i=-4;i<=4;i+=2){
    const k=((y+j)*w+x+i)*4;
    sum+=.26*p[k]+.62*p[k+1]+.12*p[k+2];
  }
  const ink=Math.min(1,Math.max(0,(224-sum/25)/198));
  c.beginPath();c.arc(x,y,Math.sqrt(ink)*(5.47+1.42*ink**5),0,2*Math.PI);c.fill();
 }
};
