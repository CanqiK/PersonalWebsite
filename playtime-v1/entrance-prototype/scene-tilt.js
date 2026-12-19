// The phone supplies camera offsets only. The panorama remains a native scroller.
const viewport = document.getElementById('entrance');
const toggle = document.getElementById('tilt-toggle');
const label = toggle.querySelector('span');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(any-pointer: coarse)');
const Orientation = window.DeviceOrientationEvent;
const rad = Math.PI / 180;
let enabled = false, pressed = false, origin = null, pending = null;
let frame = 0, timer = 0, request = 0;
const send = (x, y) => viewport.dispatchEvent(new CustomEvent('scene:tilt', {detail:{x,y}}));

function status(text, description, busy = false) {
  label.textContent = text;
  toggle.disabled = busy;
  toggle.setAttribute('aria-label', description);
  toggle.setAttribute('aria-pressed', String(enabled));
}

// Z-X'-Y'' sensor rotation. Use the screen normal in the initial phone frame
// so tilting through the upright position never jumps at a beta/gamma wrap.
function sample(event) {
  if (!enabled || document.hidden || pressed ||
      !Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return;
  const a = (event.alpha ?? 0) * rad, b = event.beta * rad, g = event.gamma * rad;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const cg = Math.cos(g), sg = Math.sin(g);
  const normal = [ca*sg + sa*sb*cg, sa*sg - ca*sb*cg, cb*cg];
  if (!origin) {
    clearTimeout(timer);
    origin = {
      right: [ca*cg - sa*sb*sg, sa*cg + ca*sb*sg, -cb*sg],
      up: [-sa*cb, ca*cb, sb],
      angle: (screen.orientation?.angle ?? window.orientation ?? 0) * rad
    };
    status('TILT ON', 'Turn off tilt control');
  }
  const dot = axis => normal[0]*axis[0] + normal[1]*axis[1] + normal[2]*axis[2];
  const x = dot(origin.right), y = dot(origin.up);
  const c = Math.cos(origin.angle), s = Math.sin(origin.angle);
  pending = [axisValue(x*c - y*s, 16), axisValue(y*c + x*s, 12)];
  if (!frame) frame = requestAnimationFrame(flush);
}
function axisValue(value, limit) {
  const magnitude = Math.max(0, Math.abs(value) - .023);
  return Math.sign(value) * Math.min(1, magnitude / (Math.sin(limit*rad) - .023));
}
function flush() {
  frame = 0;
  if (pending && enabled && !pressed && !document.hidden) send(...pending);
  pending = null;
}
function recalibrate() {
  cancelAnimationFrame(frame);
  frame = 0;
  pending = origin = null;
  pressed = false;
  clearTimeout(timer);
  if (!enabled) return;
  send(0,0);
  if (!document.hidden) timer = setTimeout(() => stop('NO SENSOR', 'No motion readings. Swipe to explore or tap to retry.'), 4000);
}
function stop(text = 'TILT OFF', description = 'Tilt phone to look around') {
  request++;
  window.removeEventListener('deviceorientation', sample);
  if (enabled) send(0,0);
  enabled = false;
  delete viewport.dataset.tilt;
  recalibrate();
  status(text, description);
}
function available() {
  if (!enabled && !toggle.disabled) clearTimeout(timer);
  toggle.hidden = !(touch.matches || navigator.maxTouchPoints > 0) || !Orientation || !window.isSecureContext || reduced.matches;
  if (toggle.hidden) stop();
}
toggle.addEventListener('click', async () => {
  if (enabled) { stop(); return; }
  if (toggle.hidden || toggle.disabled) return;
  const attempt = ++request;
  status('ALLOW…', 'Allow device orientation access', true);
  try {
    // iOS requires a direct user gesture for this request. No compass access.
    if (typeof Orientation.requestPermission === 'function') {
      const result = await Orientation.requestPermission();
      if (attempt !== request) return;
      if (result !== 'granted') { stop('DENIED', 'Motion access denied. Swipe to explore or tap to retry.'); return; }
    }
    enabled = true;
    viewport.dataset.tilt = 'on';
    status('TILT …', 'Waiting for orientation. Tap to turn off.');
    recalibrate();
    window.addEventListener('deviceorientation', sample, {passive:true});
  } catch {
    if (attempt === request) stop('BLOCKED', 'Motion access blocked. Swipe to explore or tap to retry.');
  }
});
// Keep the hit target stable while tapping, swiping or dragging the noise slider.
viewport.addEventListener('pointerdown', () => { if (enabled) pressed = true; }, {passive:true});
function release() { pressed = false; }
window.addEventListener('pointerup', release, {passive:true});
window.addEventListener('pointercancel', release, {passive:true});
window.addEventListener('pagehide', () => stop());
document.addEventListener('visibilitychange', recalibrate);
if (screen.orientation?.addEventListener) screen.orientation.addEventListener('change', recalibrate);
else window.addEventListener('orientationchange', recalibrate);
touch.addEventListener('change', available);
reduced.addEventListener('change', available);
available();
