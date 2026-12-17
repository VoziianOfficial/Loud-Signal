for (const card of document.querySelectorAll('.lp-flip')) {
  let pinned = false;
  const turn = open => card.setAttribute('aria-pressed', String(open));
  card.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') turn(true);
  });
  card.addEventListener('pointerleave', () => turn(pinned || card.matches(':focus-visible')));
  card.addEventListener('focus', () => {
    if (card.matches(':focus-visible')) turn(true);
  });
  card.addEventListener('blur', () => {
    pinned = false;
    turn(false);
  });
  card.addEventListener('click', () => {
    pinned = !pinned;
    turn(pinned);
  });
  card.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      pinned = false;
      turn(false);
      event.stopPropagation();
    }
  });
}

const contents = document.querySelector('[data-contents]');
if (contents) {
  const anchors = [...contents.querySelectorAll('a')];
  const sections = anchors.map(anchor => document.getElementById(anchor.hash.slice(1)));
  let frame;
  function markSection() {
    frame = null;
    const boundary = Math.min(innerHeight * .28, 165);
    let current = sections[0];
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      current = sections.at(-1);
    } else {
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= boundary) current = section;
      }
    }
    for (const anchor of anchors) {
      if (anchor.hash === '#' + current.id) anchor.setAttribute('aria-current', 'location');
      else anchor.removeAttribute('aria-current');
    }
  }
  function scheduleMark() {
    if (frame == null) frame = requestAnimationFrame(markSection);
  }
  addEventListener('scroll', scheduleMark, {passive: true});
  addEventListener('resize', scheduleMark);
  markSection();
}
