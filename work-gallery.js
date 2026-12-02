(() => {
  const gallery = document.querySelector('[data-work-gallery]');
  if (!gallery) return;
  const stage = gallery.querySelector('.work-gallery-stage');
  const cards = [...gallery.querySelectorAll('.work-gallery-card')];
  const filters = gallery.querySelector('.work-filters');
  const categories = {
    Africa: 'Editorial',
    'Body & Soil': 'Food & drink',
    '27 Guns Pop Beer': 'Food & drink',
    Traveltime: 'Travel',
  };
  const highlight = gallery.querySelector('.work-intro');
  const highlightToggle = highlight.querySelector('.work-highlight-toggle');
  const highlightDetails = highlight.querySelector('.work-highlight-details');
  const highlightLink = highlight.querySelector('.work-highlight-link');
  const highlightTitle = highlight.querySelector('[data-highlight-title]');
  const highlightArtwork = highlight.querySelector('[data-highlight-artwork]');
  const highlightDate = highlight.querySelector('[data-highlight-date]');
  const highlightAbout = highlight.querySelector('[data-highlight-about]');
  const highlightDelivered = highlight.querySelector('[data-highlight-delivered]');
  const highlightFormat = highlight.querySelector('[data-highlight-format]');
  const highlightSkills = highlight.querySelector('[data-highlight-skills]');
  // Sample copy for the project highlight layout.
  const projectHighlights = {
    'Body & Soil': {
      date: '2026-09', dateLabel: 'SEPT 2026', about: 'Food innovation',
      delivered: 'Packaging', format: 'System', skills: 'Brand strategy',
    },
    '27 Guns Pop Beer': {
      date: '2026-06', dateLabel: 'JUNE 2026', about: 'Craft beer',
      delivered: 'Can label', format: 'Mockups', skills: 'Illustration',
    },
    Africa: {
      date: '2026-04', dateLabel: 'APR 2026', about: 'Culture in print',
      delivered: 'Editorial', format: 'Toolkit', skills: 'Art direction',
    },
    Traveltime: {
      date: '2026-02', dateLabel: 'FEB 2026', about: 'Travel planning',
      delivered: 'Booking', format: 'Prototype', skills: 'UX design',
    },
  };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobileStack = matchMedia('(max-width: 800px)');
  const scrollStep = 96;
  gallery.style.setProperty('--work-scroll-distance', `${scrollStep * (cards.length - 1)}px`);
  const clamp = value => Math.max(0, Math.min(cards.length - 1, value));
  const hashIndex = /^#work-(\d+)$/.exec(location.hash);
  let selected = hashIndex ? clamp(Number(hashIndex[1]) - 1) : 1;
  let position = selected;
  let target = selected;
  let frameId = 0;
  let drag = null;
  let suppressClick = false;
  let lastFrame = 0;
  let openingAnimation;
  let previousHighlightTap;
  let highlightPinned = false;
  let followPosition = false;
  let wheelSettleTimer;
  let activeCategory = 'All';

  function showHighlight(card) {
    const project = projectHighlights[card.dataset.title];
    highlightLink.href = card.querySelector('.work-artwork').href;
    highlightLink.setAttribute('aria-label', `Open ${card.dataset.title} case study`);
    previousHighlightTap = undefined;
    highlightTitle.textContent = card.dataset.title;
    highlightArtwork.src = card.querySelector('.work-artwork img').getAttribute('src');
    highlightDate.dateTime = project.date;
    highlightDate.textContent = project.dateLabel;
    highlightAbout.textContent = project.about;
    highlightDelivered.textContent = project.delivered;
    highlightFormat.textContent = project.format;
    highlightSkills.textContent = project.skills;
  }

  function updateSelection(index) {
    const next = ((Math.round(index) % cards.length) + cards.length) % cards.length;
    if (next === selected && gallery.hasAttribute('data-active-index')) return;
    selected = next;
    const card = cards[selected];
    showHighlight(card);
    gallery.dataset.activeIndex = selected;
    cards.forEach((item, i) => {
      item.toggleAttribute('data-current', i === selected);
      const link = item.querySelector('.work-artwork');
      link.tabIndex = i === selected ? 0 : -1;
      link.setAttribute('aria-label', `Open ${item.dataset.title}, project ${i + 1} of ${cards.length}`);
    });
    try { history.replaceState(null, '', `#work-${String(selected + 1).padStart(2, '0')}`); } catch (_) { /* File previews may restrict history updates. */ }
  }

  function paint(now = 0) {
    frameId = 0;
    if (openingAnimation || activeCategory !== 'All') return;
    const elapsed = lastFrame ? Math.min(now - lastFrame, 40) : 16.67;
    lastFrame = now;
    const ease = reduceMotion.matches ? 1 : 1 - Math.exp(-elapsed / 140);
    position += (target - position) * ease;
    if (Math.abs(target - position) < .001) position = target;
    if (followPosition) updateSelection(position);
    cards.forEach((card, i) => {
      const offset = i - position;
      const distance = mobileStack.matches ? offset : ((offset + cards.length * 1.5) % cards.length + cards.length) % cards.length - cards.length / 2;
      const depth = Math.abs(distance);
      const visible = mobileStack.matches ? distance > -1 && distance < 5 : depth < 7.5;
      if (!visible) {
        card.style.setProperty('--work-visibility', 'hidden');
        return;
      }
      const spread = Math.min(depth, 1);
      const stack = Math.max(0, depth - 1);
      card.style.setProperty('--work-spread', Math.sign(distance) * spread);
      card.style.setProperty('--work-stack', Math.sign(distance) * stack);
      card.style.setProperty('--work-focus', Math.max(0, 1 - depth));
      card.style.setProperty('--work-layer', 80 - Math.round(distance * 6));
      card.style.setProperty('--work-opacity', Math.min(1, (7.5 - depth) * 2));
      card.style.setProperty('--work-visibility', 'visible');
    });
    if (position !== target) frameId = requestAnimationFrame(paint);
    else lastFrame = 0;
  }
  function render() { if (!frameId) frameId = requestAnimationFrame(paint); }

  function go(index) {
    if (openingAnimation) return;
    clearTimeout(wheelSettleTimer);
    followPosition = false;
    if (mobileStack.matches) {
      position = target = clamp(Math.round(index));
      gallery.scrollTop = target * scrollStep;
      updateSelection(target);
      render();
      return;
    }
    const destination = Math.round(index);
    const delta = ((destination - target + cards.length * 1.5) % cards.length + cards.length) % cards.length - cards.length / 2;
    target = Math.round(target + delta);
    updateSelection(target);
    render();
  }
  function step(direction) { go(Math.round(target) + direction); }

  ['All', ...new Set(Object.values(categories))].forEach(category => {
    const matching = cards.filter(card => category === 'All' || categories[card.dataset.title] === category);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = category;
    button.setAttribute('aria-pressed', String(category === activeCategory));
    const count = document.createElement('sup');
    count.textContent = matching.length;
    button.append(' ', count);
    filters.append(button);

    button.addEventListener('click', () => {
      if (category === activeCategory || openingAnimation) return;
      activeCategory = category;
      clearTimeout(wheelSettleTimer);
      for (const filter of filters.children) filter.setAttribute('aria-pressed', String(filter === button));
      const filtered = category !== 'All';
      gallery.toggleAttribute('data-filtered', filtered);
      stage.scrollTop = 0;
      cards.forEach(card => {
        const visible = matching.includes(card);
        card.hidden = !visible;
        if (filtered) card.querySelector('.work-artwork').tabIndex = visible ? 0 : -1;
      });
      if (filtered) {
        setHighlightExpanded(false);
        highlightPinned = false;
        showHighlight(matching[0]);
      } else {
        showHighlight(cards[selected]);
        cards.forEach((card, index) => {
          card.querySelector('.work-artwork').tabIndex = index === selected ? 0 : -1;
        });
        followPosition = false;
        position = target = selected;
        if (mobileStack.matches) gallery.scrollTop = selected * scrollStep;
        render();
      }
    });
  });
  filters.hidden = false;

  gallery.addEventListener('scroll', () => {
    if (!mobileStack.matches || activeCategory !== 'All' || openingAnimation) return;
    position = target = clamp(gallery.scrollTop / scrollStep);
    followPosition = true;
    render();
  }, { passive: true });

  gallery.addEventListener('scrollend', () => {
    if (!mobileStack.matches || activeCategory !== 'All' || openingAnimation) return;
    const top = Math.round(gallery.scrollTop / scrollStep) * scrollStep;
    if (top !== gallery.scrollTop) gallery.scrollTo({ top, behavior: reduceMotion.matches ? 'instant' : 'smooth' });
  });

  gallery.addEventListener('wheel', event => {
    if (mobileStack.matches || event.ctrlKey || openingAnimation || drag || activeCategory !== 'All') return;
    const raw = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
    if (!raw) return;
    event.preventDefault();
    followPosition = true;
    target += raw * unit / Math.max(stage.clientHeight * .18, 80);
    clearTimeout(wheelSettleTimer);
    wheelSettleTimer = setTimeout(() => {
      target = Math.round(target);
      render();
    }, 110);
    render();
  }, { passive: false });
  gallery.addEventListener('keydown', event => {
    if (activeCategory !== 'All' || event.target.closest('.work-filters,input,select,textarea') || event.altKey || event.metaKey || event.ctrlKey) return;
    const direction = { ArrowRight:1, ArrowDown:1, PageDown:1, ArrowLeft:-1, ArrowUp:-1, PageUp:-1 }[event.key];
    if (direction) { event.preventDefault(); step(direction); if (event.target.closest('.work-artwork')) cards[selected].querySelector('.work-artwork').focus({preventScroll:true}); }
    else if (event.key === 'Home') { event.preventDefault(); go(0); }
    else if (event.key === 'End') { event.preventDefault(); go(cards.length - 1); }
    else if (event.key === ' ' && !event.target.closest('button,a')) { event.preventDefault(); step(event.shiftKey ? -1 : 1); }
  });
  gallery.addEventListener('pointerdown', event => {
    if (mobileStack.matches || openingAnimation || activeCategory !== 'All' || !event.isPrimary || event.button !== 0 || event.target.closest('.work-filters, .work-highlight-link, .work-highlight-toggle')) return;

    suppressClick = false;
    drag = { id:event.pointerId, y:event.clientY, start:position, span:Math.max(stage.clientHeight * .18, 80), lastY:event.clientY, time:event.timeStamp, velocity:0, moved:false };
  });
  gallery.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const delta = drag.y - event.clientY;
    if (Math.abs(delta) < 7 && !drag.moved) return;
    if (!drag.moved) { drag.moved = true; gallery.setPointerCapture(event.pointerId); }

    clearTimeout(wheelSettleTimer);
    gallery.classList.add('is-dragging');
    const elapsed = Math.max(event.timeStamp - drag.time, 8);
    drag.velocity = (drag.lastY - event.clientY) / elapsed;
    drag.lastY = event.clientY;
    drag.time = event.timeStamp;
    followPosition = true;
    position = target = drag.start + delta / drag.span;
    render();
  });
  function finishDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const { moved, span, time, velocity } = drag;
    suppressClick = moved;
    drag = null;
    if (gallery.hasPointerCapture(event.pointerId)) gallery.releasePointerCapture(event.pointerId);
    gallery.classList.remove('is-dragging');
    if (moved && event.type === 'pointerup' && event.timeStamp - time < 100 && !reduceMotion.matches) {
      target += Math.max(-3, Math.min(3, velocity * 180 / span));
    }
    if (moved) {
      target = Math.round(target);
      render();
    }
    setTimeout(() => { suppressClick = false; }, 0);
  }
  gallery.addEventListener('pointerup', finishDrag);
  gallery.addEventListener('pointercancel', finishDrag);
  gallery.addEventListener('pointerleave', event => {
    if (drag?.id === event.pointerId && !drag.moved) drag = null;
  });
  gallery.addEventListener('lostpointercapture', event => { if (drag) finishDrag(event); });
  function setHighlightExpanded(expanded) {
    highlight.toggleAttribute('data-expanded', expanded);
    highlightToggle.setAttribute('aria-expanded', String(expanded));
    highlightDetails.inert = !expanded;
    if (!expanded) previousHighlightTap = undefined;
  }

  highlightToggle.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') setHighlightExpanded(true);
  });
  highlight.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !highlightPinned && !highlightDetails.contains(document.activeElement)) {
      setHighlightExpanded(false);
    }
  });
  highlightToggle.addEventListener('click', () => {
    highlightPinned = !highlightPinned;
    setHighlightExpanded(highlightPinned);
  });
  highlight.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || highlightDetails.inert) return;
    event.preventDefault();
    highlightPinned = false;
    highlightToggle.focus();
    setHighlightExpanded(false);
  });
  highlightLink.addEventListener('click', event => {
    if (event.detail === 0) return;
    event.preventDefault();
    const tap = event.pointerType === 'touch';
    const doubleTap = tap && previousHighlightTap &&
      event.timeStamp - previousHighlightTap.timeStamp < 350 &&
      Math.hypot(event.clientX - previousHighlightTap.clientX, event.clientY - previousHighlightTap.clientY) < 28;
    previousHighlightTap = tap && !doubleTap ? event : undefined;
    if (event.detail === 2 || doubleTap) location.assign(highlightLink.href);
  });
  cards.forEach(card => {
    const link = card.querySelector('.work-artwork');
    link.addEventListener('click', event => {
      if (suppressClick || openingAnimation) {
        event.preventDefault();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (activeCategory !== 'All' || reduceMotion.matches || typeof card.animate !== 'function') return;
      event.preventDefault();
      const stageBounds = stage.getBoundingClientRect();
      const x = document.documentElement.clientWidth / 2 - stageBounds.left - card.offsetLeft;
      const y = document.documentElement.clientHeight / 2 - stageBounds.top - card.offsetTop;
      const startTransform = getComputedStyle(card).transform;
      card.setAttribute('data-opening', '');
      gallery.classList.add('is-opening');
      openingAnimation = card.animate([
        { transform: startTransform },
        { transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(1.18)` },
      ], { duration: 440, easing: 'cubic-bezier(.22, .75, .24, 1)', fill: 'forwards' });
      openingAnimation.onfinish = () => location.assign(link.href);
    });
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    openingAnimation?.cancel();
    openingAnimation = undefined;
    gallery.querySelector('[data-opening]')?.removeAttribute('data-opening');
    gallery.classList.remove('is-opening');
    lastFrame = 0;
    render();
  });
  reduceMotion.addEventListener('change', () => {
    render();
  });
  mobileStack.addEventListener('change', () => {
    position = target = selected;
    if (mobileStack.matches) gallery.scrollTop = selected * scrollStep;
    render();
  });
  updateSelection(selected);
  if (mobileStack.matches) gallery.scrollTop = selected * scrollStep;
  paint();
})();
