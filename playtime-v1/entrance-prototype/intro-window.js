const root = document.getElementById('entrance');
const target = document.getElementById('canqi-target');
const panel = document.getElementById('intro-window');
const close = document.getElementById('intro-close');
const heading = panel.querySelector('.window-top');
const realtime = document.getElementById('realtime-scene');
let drag=null;
function toggle(open){
  if(panel.hidden===!open)return;
  panel.hidden=!open;
  panel.classList.toggle('is-pinned',open);
  root.classList.toggle('canqi-active',open);
  target.setAttribute('aria-expanded',String(open));
  realtime.contentWindow?.postMessage({type:'canqi:portrait-glitch',active:open},location.origin);
  root.dispatchEvent(new CustomEvent('scene:bubble-sound',{detail:{kind:open?'open':'close',pan:-.65,level:.65}}));
  if(open){
    root.dispatchEvent(new Event('scene:intro-layout'));
    heading.title='Drag to move';
    close.focus({preventScroll:true});
  }else{
    drag=null;panel.classList.remove('is-dragging');target.focus({preventScroll:true});
  }
}
target.setAttribute('aria-controls',panel.id);
target.addEventListener('click',e=>{if(e.button===0)toggle(panel.hidden)});
close.addEventListener('click',()=>toggle(false));
addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden)toggle(false)});

heading.addEventListener('pointerdown', event => {
  if (panel.hidden || event.button !== 0 || event.target.closest('button')) return;
  const rect = panel.getBoundingClientRect();
  drag = { id: event.pointerId, x: event.clientX - rect.left, y: event.clientY - rect.top };
  panel.classList.add('is-dragging');
  heading.setPointerCapture(event.pointerId);
  event.preventDefault();
});
heading.addEventListener('pointermove', event => {
  if (!drag || drag.id !== event.pointerId) return;
  const rect = root.getBoundingClientRect();
  const x = Math.max(8, Math.min(root.clientWidth - panel.offsetWidth - 8, event.clientX - rect.left - drag.x));
  const y = Math.max(8, Math.min(root.clientHeight - panel.offsetHeight - 8, event.clientY - rect.top - drag.y));
  panel.dataset.dragX = String(x);
  panel.dataset.dragY = String(y);
  panel.style.left = `${root.scrollLeft + x}px`;
  panel.style.top = `${y}px`;
});
function endDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  drag = null;
  panel.classList.remove('is-dragging');
  if (heading.hasPointerCapture(event.pointerId)) heading.releasePointerCapture(event.pointerId);
}
heading.addEventListener('pointerup', endDrag);
heading.addEventListener('pointercancel', endDrag);
heading.addEventListener('lostpointercapture', endDrag);
