(function () {
  document.querySelectorAll('[data-media]').forEach(function (button) {
    button.hidden = false;
    button.addEventListener('click', function () {
      var frame = document.createElement('iframe');
      frame.className = 'tiktok-player'; frame.title = button.textContent;
      frame.src = 'https://www.tiktok.com/player/v1/' + button.dataset.media;
      frame.allow = 'fullscreen';
      button.replaceWith(frame);
      frame.focus();
    });
  });
}());