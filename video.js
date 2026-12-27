// Nothing is requested from YouTube until the visitor presses play.
for (const link of document.querySelectorAll('a[data-youtube]')) {
  link.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // let the link open in a new tab
    e.preventDefault();
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${link.dataset.youtube}?autoplay=1`;
    frame.title = link.dataset.title;
    frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    link.replaceWith(frame);
    frame.focus();
  });
}
