(() => {
  const paths = {
    fullscreen: '<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3"/>',
    plus: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M8 11h6M11 8v6"/>',
    minus: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M8 11h6"/>'
  };
  document.querySelectorAll('.mini').forEach(mini => {
    const name = mini.querySelector('h3').textContent;
    const content = document.createElement('div');
    content.className = 'mini-content';
    while (mini.firstChild) content.appendChild(mini.firstChild);
    const tools = document.createElement('div');
    tools.className = 'mini-view-tools';
    let zoom = 1;
    function button(label, icon, action) {
      const control = document.createElement('button');
      control.type = 'button'; control.className = 'btn';
      control.title = label; control.setAttribute('aria-label', label + ' ' + name);
      control.innerHTML = icon ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths[icon] + '</svg>' : '100%';
      control.addEventListener('click', action);
      tools.appendChild(control);
      return control;
    }
    function setZoom(value) {
      zoom = Math.max(1, Math.min(2, value));
      content.style.zoom = zoom;
      reset.textContent = Math.round(zoom * 100) + '%';
      minus.disabled = zoom === 1; plus.disabled = zoom === 2;
    }
    const minus = button('Zoom out', 'minus', () => setZoom(zoom - .25));
    const reset = button('Reset zoom', null, () => setZoom(1));
    const plus = button('Zoom in', 'plus', () => setZoom(zoom + .25));
    const full = button('Enter fullscreen', 'fullscreen', async () => {
      if (document.fullscreenElement === mini || document.webkitFullscreenElement === mini) {
        try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch {}
      } else if (mini.classList.contains('mini-expanded')) mini.classList.remove('mini-expanded');
      else {
        try { await (mini.requestFullscreen || mini.webkitRequestFullscreen).call(mini); }
        catch { mini.classList.add('mini-expanded'); }
      }
      update();
    });
    function update() {
      const active = document.fullscreenElement === mini || document.webkitFullscreenElement === mini || mini.classList.contains('mini-expanded');
      full.title = active ? 'Exit fullscreen' : 'Enter fullscreen';
      full.setAttribute('aria-label', full.title + ' ' + name);
      full.setAttribute('aria-pressed', String(active));
    }
    document.addEventListener('fullscreenchange', update);
    document.addEventListener('webkitfullscreenchange', update);
    document.addEventListener('keydown', event => { if (event.key === 'Escape') { mini.classList.remove('mini-expanded'); update(); } });
    mini.append(tools, content);
    setZoom(1);
    update();
  });
})();