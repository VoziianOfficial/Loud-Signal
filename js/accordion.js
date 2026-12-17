(() => {
  if (!Element.prototype.animate) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const accordions = [];
  const bodies = new WeakMap();

  function finish(state) {
    const animation = state.animation;
    state.animation = null;
    state.details.open = state.open;
    state.panel.inert = !state.open;
    state.panel.style.removeProperty('height');
    state.summary.removeAttribute('aria-expanded');
    animation?.cancel();
  }

  function setOpen(state, open) {
    const { details, summary, panel, body } = state;
    const from = details.open ? panel.getBoundingClientRect().height : 0;
    panel.style.height = from + 'px';
    state.animation?.cancel();
    state.animation = null;
    state.open = open;
    details.open = true;
    panel.inert = !open;
    summary.setAttribute('aria-expanded', String(open));

    const fullHeight = body.getBoundingClientRect().height;
    const to = open ? fullHeight : 0;
    state.target = to;
    if (reducedMotion.matches || Math.abs(to - from) < .5) {
      finish(state);
      return;
    }

    const duration = Math.max(170, 420 * Math.min(1, Math.abs(to - from) / Math.max(fullHeight, 1)));
    const animation = panel.animate(
      [{ height: from + 'px' }, { height: to + 'px' }],
      { duration, easing: 'cubic-bezier(.25,.1,.25,1)', fill: 'both' }
    );
    state.animation = animation;
    animation.onfinish = () => {
      if (state.animation === animation) finish(state);
    };
  }

  document.querySelectorAll('.steps > details, details.lp-detail').forEach(details => {
    const summary = details.firstElementChild;
    if (summary?.tagName !== 'SUMMARY') return;

    const panel = document.createElement('div');
    const body = document.createElement('div');
    panel.className = 'accordion-content';
    body.className = 'accordion-body';
    while (summary.nextSibling) body.append(summary.nextSibling);
    panel.append(body);
    details.append(panel);
    details.classList.add('smooth-accordion');
    panel.inert = !details.open;

    const state = { details, summary, panel, body, open: details.open, animation: null, target: 0 };
    accordions.push(state);
    bodies.set(body, state);
    summary.addEventListener('click', event => {
      if (event.defaultPrevented || event.button > 0 || event.target.closest('a, button, input, select, textarea')) return;
      event.preventDefault();
      setOpen(state, !state.open);
    });
    details.addEventListener('toggle', () => {
      if (state.animation) return;
      state.open = details.open;
      panel.inert = !details.open;
    });
  });

  if ('ResizeObserver' in window) {
    const resize = new ResizeObserver(entries => {
      for (const { target } of entries) {
        const state = bodies.get(target);
        if (state.animation && state.open && Math.abs(target.getBoundingClientRect().height - state.target) > .5) {
          setOpen(state, true);
        }
      }
    });
    accordions.forEach(({ body }) => resize.observe(body));
  }

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) accordions.forEach(state => {
      if (state.animation) finish(state);
    });
  });
})();
