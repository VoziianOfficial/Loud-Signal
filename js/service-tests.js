(() => {
  const section = document.querySelector('#service-tests');
  if (!section) return;
  const stage = section.querySelector('.service-test-stage');
  const slides = Array.from(stage.children);
  let selected = 0;
  let visible = false;
  let timer;
  let version = 0;
  let origin;

  function schedule() {
    clearTimeout(timer);
    if (!visible || document.hidden) return;
    timer = setTimeout(() => show(selected + 1), 3000);
  }

  async function show(requested) {
    clearTimeout(timer);
    const change = ++version;
    const next = (requested + slides.length) % slides.length;
    const picture = slides[next].querySelector('img');
    picture.loading = 'eager';
    try {
      await picture.decode();
    } catch {
      if (!picture.complete || !picture.naturalWidth) {
        if (change === version) schedule();
        return;
      }
    }
    if (change !== version) return;
    for (const [index, slide] of slides.entries()) {
      const active = index === next;
      slide.classList.toggle('active', active);
      slide.setAttribute('aria-hidden', String(!active));
    }
    selected = next;
    schedule();
  }

  section.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next = (selected + (event.key === 'ArrowLeft' ? -1 : 1) + slides.length) % slides.length;
    show(next);
  });
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    origin = {id: event.pointerId, x: event.clientX, y: event.clientY};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointerup', event => {
    if (!origin || event.pointerId !== origin.id) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    origin = null;
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy) * 1.25) show(selected + (dx > 0 ? -1 : 1));
  });
  stage.addEventListener('pointercancel', () => { origin = null; });
  document.addEventListener('visibilitychange', schedule);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(section);
  } else {
    visible = true;
    schedule();
  }
})();
