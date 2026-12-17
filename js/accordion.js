(() => {
  const running = new WeakMap();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button > 0 || reducedMotion.matches) return;
    const summary = event.target.closest('summary');
    if (!summary || event.target.closest('a, button, input, select, textarea')) return;
    const details = summary.parentElement;
    if (details.tagName !== 'DETAILS' || !details.animate || details.firstElementChild !== summary) return;

    event.preventDefault();
    const previous = running.get(details);
    const open = previous ? !previous.open : !details.open;
    const from = details.getBoundingClientRect().height;
    const overflow = previous ? previous.overflow : details.style.overflow;
    previous?.animation.cancel();
    details.open = open;
    const to = details.getBoundingClientRect().height;
    details.open = true;
    details.style.overflow = 'hidden';
    summary.setAttribute('aria-expanded', String(open));

    const duration = Math.min(390, Math.max(160, Math.abs(to - from) * 2.4));
    const animation = details.animate(
      [{ height: from + 'px' }, { height: to + 'px' }],
      { duration, easing: 'cubic-bezier(.22,.75,.24,1)', fill: 'both' }
    );
    running.set(details, {open, animation, overflow});
    animation.onfinish = () => {
      if (running.get(details)?.animation !== animation) return;
      details.open = open;
      animation.cancel();
      details.style.overflow = overflow;
      summary.removeAttribute('aria-expanded');
      running.delete(details);
    };
  });
})();
