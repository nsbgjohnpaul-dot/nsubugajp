(() => {
  const gallery = document.querySelector('[data-work-gallery]');
  if (!gallery) return;
  const stage = gallery.querySelector('.work-gallery-stage');
  const cards = [...gallery.querySelectorAll('.work-gallery-card')];
  const highlight = gallery.querySelector('.work-creative');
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
  const blobClip = gallery.querySelector('#work-blob-clip path');
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const blobOutline = document.createElementNS(svgNamespace, 'svg');
  const blobOutlinePath = document.createElementNS(svgNamespace, 'path');
  blobOutline.setAttribute('class', 'work-blob-outline');
  blobOutline.setAttribute('aria-hidden', 'true');
  blobOutline.setAttribute('viewBox', '0 0 1 1');
  blobOutline.setAttribute('preserveAspectRatio', 'none');
  blobOutlinePath.setAttribute('vector-effect', 'non-scaling-stroke');
  blobOutline.append(blobOutlinePath);
  let blobLink;
  let blobPointer;
  let blobStrength = 0;
  let blobX = 0;
  let blobY = 0;
  let blobFrame = 0;
  let blobLastTime = 0;

  function clearBlob() {
    if (blobFrame) cancelAnimationFrame(blobFrame);
    blobFrame = 0;
    blobLastTime = 0;
    blobPointer = undefined;
    blobStrength = 0;
    blobX = blobY = 0;
    if (!blobLink) return;
    blobLink.classList.remove('has-blob');
    blobLink.style.removeProperty('--work-blob-scale');
    blobLink.style.removeProperty('--work-blob-strength');
    blobOutline.remove();
    blobLink = undefined;
  }

  function paintBlob(now = performance.now()) {
    blobFrame = 0;
    const elapsed = blobLastTime ? Math.min(now - blobLastTime, 64) : 1000 / 60;
    blobLastTime = now;
    const easing = 1 - Math.exp(-Math.max(0, elapsed) / 53);
    const strength = blobPointer ? 1 : 0;
    const x = blobPointer?.x ?? 0;
    const y = blobPointer?.y ?? 0;
    blobStrength += (strength - blobStrength) * easing;
    blobX += (x - blobX) * easing;
    blobY += (y - blobY) * easing;
    if (!strength && blobStrength < .012) {
      clearBlob();
      return;
    }
    const bend = .065 * blobStrength;
    const side = .055 + bend * .52;
    const cap = .045 + bend * .55;
    const top = .014 - bend * (.44 - blobY * .22);
    const bottom = .986 + bend * (.44 + blobY * .22);
    const left = .014 - bend * (.44 - blobX * .22);
    const right = .986 + bend * (.44 + blobX * .22);
    const path = `M ${side} ${cap} C .32 ${top} .68 ${top} ${1 - side} ${cap}
      Q .975 ${cap} .967 .14 C ${right} .36 ${right} .64 .967 .86
      Q .975 ${1 - cap} ${1 - side} ${1 - cap}
      C .68 ${bottom} .32 ${bottom} ${side} ${1 - cap}
      Q .025 ${1 - cap} .033 .86 C ${left} .64 ${left} .36 .033 .14
      Q .025 ${cap} ${side} ${cap} Z`;
    blobClip.setAttribute('d', path);
    blobOutlinePath.setAttribute('d', path);
    blobLink.style.setProperty('--work-blob-scale', 1 + blobStrength * .11);
    blobLink.style.setProperty('--work-blob-strength', blobStrength);
    if (Math.abs(strength - blobStrength) + Math.abs(x - blobX) + Math.abs(y - blobY) > .012) {
      blobFrame = requestAnimationFrame(paintBlob);
    } else {
      blobLastTime = 0;
    }
  }

  function releaseBlob() {
    blobPointer = undefined;
    if (blobLink && !blobFrame) blobFrame = requestAnimationFrame(paintBlob);
  }

  stage.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduceMotion.matches || drag || openingAnimation) return;
    const link = event.target.closest('.work-artwork');
    if (!link) {
      releaseBlob();
      return;
    }
    if (link !== blobLink) {
      clearBlob();
      blobLink = link;
      link.classList.add('has-blob');
      link.append(blobOutline);
    }
    const bounds = link.getBoundingClientRect();
    blobPointer = {
      x: (event.clientX - bounds.left) / bounds.width * 2 - 1,
      y: (event.clientY - bounds.top) / bounds.height * 2 - 1,
    };
    if (!blobFrame) paintBlob();
  });
  stage.addEventListener('pointerleave', releaseBlob);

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
    if (openingAnimation) return;
    const elapsed = lastFrame ? Math.min(now - lastFrame, 40) : 16.67;
    lastFrame = now;
    const ease = reduceMotion.matches ? 1 : 1 - Math.exp(-elapsed / 140);
    position += (target - position) * ease;
    if (Math.abs(target - position) < .001) position = target;
    if (followPosition) updateSelection(position);
    cards.forEach((card, i) => {
      const distance = ((i - position + cards.length * 1.5) % cards.length + cards.length) % cards.length - cards.length / 2;
      const depth = Math.abs(distance);
      if (depth >= 2.5) {
        card.style.visibility = 'hidden';
        return;
      }
      card.style.setProperty('--work-offset', distance);
      card.style.setProperty('--work-focus', Math.max(0, 1 - depth));
      card.style.setProperty('--work-card-scale', 1 / (1 + depth * .37));
      card.style.setProperty('--work-layer', 100 - Math.round(depth * 10));
      card.style.opacity = Math.min(1, (2.5 - depth) * 2);
      card.style.visibility = 'visible';
    });
    if (position !== target) frameId = requestAnimationFrame(paint);
    else lastFrame = 0;
  }
  function render() { if (!frameId) frameId = requestAnimationFrame(paint); }

  function go(index) {
    if (openingAnimation) return;
    clearTimeout(wheelSettleTimer);
    clearBlob();
    followPosition = false;
    const destination = Math.round(index);
    const delta = ((destination - target + cards.length * 1.5) % cards.length + cards.length) % cards.length - cards.length / 2;
    target = Math.round(target + delta);
    updateSelection(target);
    render();
  }
  function step(direction) { go(Math.round(target) + direction); }

  gallery.addEventListener('wheel', event => {
    if (event.ctrlKey || openingAnimation || drag) return;
    const raw = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
    if (!raw) return;
    event.preventDefault();
    releaseBlob();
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
    if (event.target.closest('input,select,textarea') || event.altKey || event.metaKey || event.ctrlKey) return;
    const direction = { ArrowRight:1, ArrowDown:1, PageDown:1, ArrowLeft:-1, ArrowUp:-1, PageUp:-1 }[event.key];
    if (direction) { event.preventDefault(); step(direction); if (event.target.closest('.work-artwork')) cards[selected].querySelector('.work-artwork').focus({preventScroll:true}); }
    else if (event.key === 'Home') { event.preventDefault(); go(0); }
    else if (event.key === 'End') { event.preventDefault(); go(cards.length - 1); }
    else if (event.key === ' ' && !event.target.closest('button,a')) { event.preventDefault(); step(event.shiftKey ? -1 : 1); }
  });
  gallery.addEventListener('pointerdown', event => {
    if (openingAnimation || !event.isPrimary || event.button !== 0 || event.target.closest('.work-highlight-link, .work-highlight-toggle')) return;

    suppressClick = false;
    drag = { id:event.pointerId, y:event.clientY, start:position, span:Math.max(stage.clientHeight * .18, 80), lastY:event.clientY, time:event.timeStamp, velocity:0, moved:false };
  });
  gallery.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const delta = drag.y - event.clientY;
    if (Math.abs(delta) < 7 && !drag.moved) return;
    if (!drag.moved) { drag.moved = true; gallery.setPointerCapture(event.pointerId); }

    clearTimeout(wheelSettleTimer);
    clearBlob();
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
      if (reduceMotion.matches || typeof card.animate !== 'function') return;
      event.preventDefault();
      clearBlob();
      const bounds = card.getBoundingClientRect();
      const x = (document.documentElement.clientWidth - bounds.width) / 2 - bounds.left;
      const y = (document.documentElement.clientHeight - bounds.height) / 2 - bounds.top;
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
    clearBlob();
    render();
  });
  updateSelection(selected);
  paint();
})();
