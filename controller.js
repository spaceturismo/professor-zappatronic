(() => {
  'use strict';
  if (!navigator.getGamepads) return;
  const frame = document.getElementById('game');
  const slug = new URLSearchParams(location.search).get('game');
  const mapped = slug === 'heartbox-dodge-3d-expanded';
  let gameMode = false;
  let previous = [];
  let activeIndex;
  let direction = '';
  let nextMove = 0;
  let marked;
  let held = new Set();
  let heldWindow;
  let editingSelect;
  const keyNames = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyQ: 'q', KeyE: 'e', Space: ' ', Enter: 'Enter', Escape: 'Escape' };
  function emit(target, type, code) {
    target.dispatchEvent(new target.KeyboardEvent(type, { code, key: keyNames[code] || code, bubbles: true, cancelable: true }));
  }
  function release() {
    if (heldWindow) for (const code of held) emit(heldWindow, 'keyup', code);
    held.clear();
    heldWindow = null;
  }
  function gameDocument() {
    try { return frame && frame.contentDocument; } catch { return null; }
  }
  function select(element) {
    if (marked) marked.removeAttribute('data-controller-focus');
    marked = element;
    if (!element) return;
    element.setAttribute('data-controller-focus', '');
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function items(doc) {
    const dialog = [...doc.querySelectorAll('dialog[open], [role="dialog"]:not([hidden])')].find(element => element.getClientRects().length && doc.defaultView.getComputedStyle(element).display !== 'none');
    return [...(dialog || doc).querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex="0"]')].filter(element => {
      const style = doc.defaultView.getComputedStyle(element);
      return !element.disabled && !element.closest('[hidden],[inert]') && element.getClientRects().length && style.visibility !== 'hidden' && style.display !== 'none';
    });
  }
  function move(doc, value) {
    const candidates = items(doc);
    if (!candidates.length) return;
    const current = candidates.includes(doc.activeElement) ? doc.activeElement : candidates.includes(marked) ? marked : null;
    if (editingSelect && editingSelect === current) {
      const options = [...current.options].filter(option => !option.disabled && !option.parentElement.disabled);
      const offset = value === 'left' || value === 'up' ? -1 : 1;
      const option = options[Math.max(0, Math.min(options.length - 1, options.indexOf(current.selectedOptions[0]) + offset))];
      if (option && option !== current.selectedOptions[0]) {
        current.value = option.value;
        current.dispatchEvent(new doc.defaultView.Event('input', { bubbles: true }));
        current.dispatchEvent(new doc.defaultView.Event('change', { bubbles: true }));
      }
      return;
    }
    if (!current) { select(candidates[0]); return; }
    const origin = current.getBoundingClientRect();
    const originX = origin.left + origin.width / 2;
    const originY = origin.top + origin.height / 2;
    const horizontal = value === 'left' || value === 'right';
    const sign = value === 'left' || value === 'up' ? -1 : 1;
    let best;
    let score = Infinity;
    for (const candidate of candidates) {
      if (candidate === current) continue;
      const bounds = candidate.getBoundingClientRect();
      const deltaX = bounds.left + bounds.width / 2 - originX;
      const deltaY = bounds.top + bounds.height / 2 - originY;
      const forward = (horizontal ? deltaX : deltaY) * sign;
      if (forward < 4) continue;
      const cost = forward + Math.abs(horizontal ? deltaY : deltaX) * 3;
      if (cost < score) { score = cost; best = candidate; }
    }
    if (best) select(best);
  }
  function activate(doc) {
    const candidates = items(doc);
    const element = candidates.includes(doc.activeElement) ? doc.activeElement : candidates.includes(marked) ? marked : candidates[0];
    if (!element) return;
    select(element);
    if (element.tagName === 'SELECT') editingSelect = editingSelect === element ? null : element;
    else if (element.tagName !== 'TEXTAREA' && (element.tagName !== 'INPUT' || ['checkbox', 'radio', 'button', 'submit', 'reset'].includes(element.type))) element.click();
  }
  function setGameMode(enabled) {
    release();
    gameMode = enabled;
    editingSelect = null;
    if (marked) marked.removeAttribute('data-controller-focus');
    marked = null;
    if (!enabled && frame) select(document.querySelector('#toolbar a'));
    const toggle = document.getElementById('controller');
    if (toggle) toggle.setAttribute('aria-pressed', String(enabled));
  }
  document.getElementById('controller')?.addEventListener('click', () => setGameMode(!gameMode));
  frame?.addEventListener('load', () => { release(); setGameMode(gameMode); });
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); previous = []; } });
  window.addEventListener('gamepaddisconnected', () => { release(); previous = []; activeIndex = undefined; });
  const style = document.createElement('style');
  style.textContent = '[data-controller-focus]{outline:3px solid #ffe14a!important;outline-offset:-3px!important;box-shadow:0 0 0 2px #171717!important}';
  document.head.appendChild(style);
  function poll(time) {
    requestAnimationFrame(poll);
    if (document.hidden) return;
    const pad = [...navigator.getGamepads()].find(item => item && item.connected && item.mapping === 'standard');
    if (!pad) { release(); previous = []; activeIndex = undefined; return; }
    if (activeIndex !== pad.index) { release(); previous = []; activeIndex = pad.index; }
    const buttons = pad.buttons.map(button => button.pressed || button.value > .5);
    const pressed = index => buttons[index] && !previous[index];
    if (pressed(8) && frame) setGameMode(!gameMode);
    const doc = gameMode ? gameDocument() : document;
    if (!doc) { release(); previous = buttons; return; }
    if (gameMode && !doc.getElementById('controller-focus-style')) {
      const gameStyle = doc.createElement('style');
      gameStyle.id = 'controller-focus-style';
      gameStyle.textContent = style.textContent;
      doc.head.appendChild(gameStyle);
    }
    const menu = mapped && gameMode && ['menuScreen', 'pauseScreen', 'turnScreen', 'slotScreen', 'victoryScreen', 'secondChanceScreen'].some(id => {
      const element = doc.getElementById(id);
      return element && doc.defaultView.getComputedStyle(element).display !== 'none';
    });
    if (gameMode && mapped && !menu) {
      const desired = new Set();
      const bindings = [[0,'Space'],[1,'KeyQ'],[2,'KeyE'],[3,'Enter'],[9,'Escape'],[12,'KeyW'],[13,'KeyS'],[14,'KeyA'],[15,'KeyD']];
      for (const [index, code] of bindings) if (buttons[index]) desired.add(code);
      for (const [axis, negative, positive] of [[0,'KeyA','KeyD'],[1,'KeyW','KeyS'],[2,'ArrowLeft','ArrowRight'],[3,'ArrowUp','ArrowDown']]) {
        if (pad.axes[axis] < -.25) desired.add(negative);
        if (pad.axes[axis] > .25) desired.add(positive);
      }
      const target = doc.defaultView;
      if (heldWindow && heldWindow !== target) release();
      heldWindow = target;
      for (const code of held) if (!desired.has(code)) emit(target, 'keyup', code);
      for (const code of desired) if (!held.has(code)) emit(target, 'keydown', code);
      held = desired;
    } else if (!gameMode || mapped || slug !== 'photon-arena') {
      release();
      const value = buttons[14] || pad.axes[0] < -.5 ? 'left' : buttons[15] || pad.axes[0] > .5 ? 'right' : buttons[12] || pad.axes[1] < -.5 ? 'up' : buttons[13] || pad.axes[1] > .5 ? 'down' : '';
      if (value && (value !== direction || time >= nextMove)) { move(doc, value); nextMove = time + (value !== direction ? 350 : 130); }
      direction = value;
      if (pressed(0)) activate(doc);
      if (pressed(1) && gameMode) { emit(doc.defaultView, 'keydown', 'Escape'); emit(doc.defaultView, 'keyup', 'Escape'); }
      if (pressed(1) && !gameMode) {
        if (editingSelect) editingSelect = null;
        else document.querySelector('dialog[open]')?.close();
      }
    }
    previous = buttons;
  }
  requestAnimationFrame(poll);
})();