(() => {
  const player = document.getElementById('player');
  const viewport = document.getElementById('viewport');
  const surface = document.getElementById('surface');
  const frame = document.getElementById('game');
  const fullscreen = document.getElementById('fullscreen');
  const reset = document.getElementById('zoom-reset');
  const status = document.getElementById('status');
  const pan = document.getElementById('pan');
  const panLayer = document.getElementById('pan-layer');
  let drag;
  let zoom = 1;
  let expanded = false;
  let noticeTimer;
  function notice(message) {
    clearTimeout(noticeTimer);
    status.textContent = message;
    status.hidden = false;
    noticeTimer = setTimeout(() => { status.hidden = true; }, 6000);
  }
  function resize() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    frame.style.width = width + 'px';
    frame.style.height = height + 'px';
    frame.style.transform = 'scale(' + zoom + ')';
    surface.style.width = Math.ceil(width * zoom) + 'px';
    surface.style.height = Math.ceil(height * zoom) + 'px';
  }
  function setZoom(value) {
    const previous = zoom;
    zoom = Math.max(1, Math.min(2.5, Math.round(value * 100) / 100));
    const centerX = (viewport.scrollLeft + viewport.clientWidth / 2) / previous;
    const centerY = (viewport.scrollTop + viewport.clientHeight / 2) / previous;
    resize();
    viewport.scrollLeft = centerX * zoom - viewport.clientWidth / 2;
    viewport.scrollTop = centerY * zoom - viewport.clientHeight / 2;
    reset.textContent = Math.round(zoom * 100) + '%';
    document.getElementById('zoom-out').disabled = zoom === 1;
    document.getElementById('zoom-in').disabled = zoom === 2.5;
    pan.disabled = zoom === 1;
    if (zoom === 1) { panLayer.hidden = true; pan.setAttribute('aria-pressed', 'false'); }
  }
  pan.addEventListener('click', () => {
    panLayer.hidden = !panLayer.hidden;
    pan.setAttribute('aria-pressed', String(!panLayer.hidden));
  });
  panLayer.addEventListener('pointerdown', event => {
    drag = { x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
    panLayer.setPointerCapture(event.pointerId);
  });
  panLayer.addEventListener('pointermove', event => {
    if (!drag) return;
    viewport.scrollLeft = drag.left + drag.x - event.clientX;
    viewport.scrollTop = drag.top + drag.y - event.clientY;
  });
  panLayer.addEventListener('pointerup', () => { drag = null; });
  panLayer.addEventListener('pointercancel', () => { drag = null; });
  function syncFullscreen() {
    expanded = !!(document.fullscreenElement || document.webkitFullscreenElement);
    player.classList.toggle('expanded', expanded);
    updateFullscreen();
  }
  function updateFullscreen() {
    fullscreen.setAttribute('aria-pressed', String(expanded));
    fullscreen.setAttribute('aria-label', expanded ? 'Exit fullscreen' : 'Enter fullscreen');
    fullscreen.title = expanded ? 'Exit fullscreen' : 'Enter fullscreen';
    fullscreen.querySelector('use').setAttribute('href', expanded ? '#minimize' : '#maximize');
    requestAnimationFrame(resize);
  }
  fullscreen.addEventListener('click', async () => {
    if (expanded) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if ((document.fullscreenElement || document.webkitFullscreenElement) && exit) await exit.call(document);
      else { expanded = false; player.classList.remove('expanded'); updateFullscreen(); }
      return;
    }
    const request = player.requestFullscreen || player.webkitRequestFullscreen;
    try {
      if (!request) throw new Error('Unavailable');
      await request.call(player);
    } catch {
      expanded = true;
      player.classList.add('expanded');
      updateFullscreen();
      notice('Browser fullscreen is unavailable. Expanded view is active.');
    }
  });
  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('webkitfullscreenchange', syncFullscreen);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded && !document.fullscreenElement && !document.webkitFullscreenElement) {
      expanded = false; player.classList.remove('expanded'); updateFullscreen();
    }
  });
  document.getElementById('zoom-in').addEventListener('click', () => setZoom(zoom + .25));
  document.getElementById('zoom-out').addEventListener('click', () => setZoom(zoom - .25));
  reset.addEventListener('click', () => setZoom(1));
  new ResizeObserver(resize).observe(viewport);
  setZoom(1);
  const slug = new URLSearchParams(location.search).get('game');
  fetch('catalog.json').then(response => {
    if (!response.ok) throw new Error('Catalog unavailable');
    return response.json();
  }).then(catalog => {
    const entry = [...catalog.games, ...catalog.apps, { slug: 'keypad', name: 'Keypad', url: 'https://zappatronic.com/minigames/keypad.html' }].find(item => item.slug === slug);
    if (!entry) throw new Error('Game not found. Return to the catalog to choose a game.');
    const url = new URL(entry.url, location.href);
    if (url.origin !== location.origin && url.origin !== 'https://zappatronic.com') throw new Error('This game cannot be opened in the local player.');
    document.getElementById('title').textContent = entry.name;
    document.title = entry.name + ' | Professor Zappatronic';
    frame.title = entry.name;
    frame.src = url.pathname + url.search + url.hash;
  }).catch(error => {
    status.textContent = error.message;
    status.hidden = false;
  });
})();