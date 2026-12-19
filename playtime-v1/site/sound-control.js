// One output per AudioContext. Keep the last non-zero level when muting.
window.CanqiSound = (() => {
  const outputs = new WeakMap();
  const changes = new EventTarget();
  const supported = Boolean(window.AudioContext || window.webkitAudioContext);
  let volume = 100, muted = false;
  function restore() {
    try {
      const saved = Number(sessionStorage.getItem('canqi-volume'));
      if (saved > 0 && saved <= 100) volume = Math.round(saved);
      muted = sessionStorage.getItem('canqi-ambient') === 'off';
    } catch {}
  }
  restore();
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    restore();
    changes.dispatchEvent(new Event('change'));
  });
  function set(value) {
    muted = value === 0;
    if (!muted) volume = value;
    try {
      sessionStorage.setItem('canqi-volume', String(volume));
      sessionStorage.setItem('canqi-ambient', muted ? 'off' : 'on');
    } catch {}
    changes.dispatchEvent(new Event('change'));
  }
  function output(context) {
    if (outputs.has(context)) return outputs.get(context);
    const node = context.createGain();
    const level = () => muted ? 0 : volume / 100;
    node.gain.value = level();
    node.connect(context.destination);
    outputs.set(context, node);
    function update() {
      const now = context.currentTime, gain = node.gain;
      const current = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(current, now);
      gain.linearRampToValueAtTime(level(), now + .018);
    }
    changes.addEventListener('change', update);
    context.addEventListener('statechange', () => {
      if (context.state === 'closed') changes.removeEventListener('change', update);
    });
    return node;
  }
  function mount(button, onChange, signal) {
    const zh = document.documentElement.lang.startsWith('zh');
    const group = document.createElement('div');
    group.className = 'sound-control';
    button.before(group);
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.id = 'page-volume';
    slider.setAttribute('aria-label', zh ? '页面音量' : 'Page volume');
    const value = document.createElement('output');
    value.htmlFor.add(slider.id);
    value.setAttribute('aria-hidden','true');
    group.append(button, slider, value);
    let running = false;
    function render(active) {
      running = active;
      const state = muted ? 'off' : running ? 'on' : 'pending';
      const action = running && !muted ? (zh ? '静音' : 'Mute all page sounds') : (zh ? '开启页面声音' : 'Enable page sound');
      button.dataset.sound = state;
      button.title = action;
      button.setAttribute('aria-label', action);
      button.setAttribute('aria-pressed', String(state === 'on'));
      button.querySelector('span').textContent = zh ? {on:'声音开', off:'静音', pending:'开启声音'}[state]
        : {on:'SOUND ON', off:'SOUND OFF', pending:'SOUND AUTO'}[state];
      slider.value = String(muted ? 0 : volume);
      value.value = slider.value + '%';
      slider.setAttribute('aria-valuetext', value.value);
    }
    if (!supported) { group.hidden = true; return () => {}; }
    button.addEventListener('click', () => set(muted || !running ? volume : 0), {signal});
    slider.addEventListener('input', () => set(slider.valueAsNumber), {signal});
    changes.addEventListener('change', () => { render(running); onChange(); }, {signal});
    render(false);
    return render;
  }
  return {mount, output, enable: () => set(volume), get muted() { return muted; }};
})();
