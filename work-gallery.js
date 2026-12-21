(() => {
  const gallery = document.querySelector('[data-work-gallery]');
  if (!gallery) return;
  const stage = gallery.querySelector('.work-gallery-stage');
  const { projects, logos } = window.workCatalog;
  const cards = projects.map((project, index) => {
    const card = document.createElement('article');
    card.className = 'work-gallery-card';
    card.dataset.title = project.title;
    card.setAttribute('role','group');
    card.setAttribute('aria-label', 'Project ' + (index + 1) + ' of ' + projects.length);
    const link = document.createElement('a');
    link.className = 'work-artwork';
    link.href = project.href;
    link.draggable = false;
    const image = new Image();
    image.alt = project.title;
    image.src = project.images[0];
    image.draggable = false;
    link.append(image);
    card.append(link);
    stage.append(card);
    return card;
  });
  gallery.setAttribute('aria-label', 'Selected work, ' + cards.length + ' artworks');
  const list = document.querySelector('.work-list');
  const views = document.querySelectorAll('.work-views button');
  const navigation = document.querySelector('.site-header nav');
  const menuButton = document.querySelector('.home-menu-launch');
  function spaceBelowHeader() {
    const desktop = navigation.offsetHeight > 0;
    const controls = desktop ? navigation : menuButton;
    const bottom = controls.getBoundingClientRect().bottom;
    const top = parseFloat(getComputedStyle(list).top);
    list.style.setProperty('--project-header-gap', Math.max(0, bottom + (desktop ? 40 : 28) - top) + 'px');
  }
  const headerObserver = new ResizeObserver(spaceBelowHeader);
  headerObserver.observe(navigation);
  if (menuButton) headerObserver.observe(menuButton);
  window.addEventListener('resize', spaceBelowHeader);

  function buildLogos() {
    const section = document.createElement('li');
    section.className = 'work-logos';
    const panels = document.createElement('div');
    panels.className = 'logo-panels';
    for (let start = 0; start < logos.length; start += 7) {
      const group = logos.slice(start, start + 7);
      const button = document.createElement('button');
      button.type = 'button';
      const image = new Image();
      const label = document.createElement('small');
      let current = 0;
      function show() {
        const logo = group[current];
        image.src = logo.image;
        image.alt = '';
        label.textContent = logo.name + '  ' + logo.year;
        button.setAttribute('aria-label', label.textContent + ', change logo');
      }
      button.onclick = event => {
        const previous = event.detail && event.clientX < button.getBoundingClientRect().left + button.clientWidth / 2;
        current = (current + (previous ? -1 : 1) + group.length) % group.length;
        show();
      };
      button.append(image, label);
      panels.append(button);
      show();
    }
    section.append(panels);
    const title = document.createElement('strong');
    title.textContent = 'Logo collection';
    const caption = document.createElement('span');
    caption.textContent = '2013–2026';
    section.append(title, caption);
    return section;
  }

  function buildList() {
    const grid = list.querySelector('ol');
    cards.forEach((card, index) => {
      const project = projects[index];
      const row = document.createElement('li');
      row.classList.toggle('wide', project.wide);
      const link = document.createElement('a');
      link.href = project.href;
      const cover = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = project.title;
      const detail = document.createElement('span');
      detail.textContent = project.client;
      const image = card.querySelector('img').cloneNode();
      image.alt = '';
      cover.append(image);
      if (project.images.length > 1) {
        const alternate = new Image();
        alternate.src = project.images[1];
        alternate.alt = '';
        cover.append(alternate);
        card.querySelector('.work-artwork').append(alternate.cloneNode());
      }
      link.append(cover, title, detail);
      const select = () => {
        if (!gallery.hidden) return;
        followPosition = false;
        position = target = index;
        updateSelection(index);
      };
      if (project.hero) {
        const feature = document.createElement('a');
        feature.href = project.href;
        const picture = document.createElement('picture');
        const source = document.createElement('source');
        source.media = '(max-width: 767px)';
        source.srcset = project.mobileHero || project.hero;
        const hero = new Image();
        hero.alt = project.title + ' — ' + project.client;
        hero.src = project.hero;
        picture.append(source, hero);
        feature.append(picture, title.cloneNode(true), detail.cloneNode(true));
        feature.addEventListener('click', select);
        list.querySelector('.work-feature').append(feature);
      }
      link.addEventListener('focus', select);
      link.addEventListener('pointerdown', select);
      link.addEventListener('click', select);
      link.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') select();
      });
      row.append(link);
      grid.append(row);
      if (index === 8 && logos.length) grid.append(buildLogos());
    });
  }
  views.forEach(button => button.addEventListener('click', () => {
    const showList = button.dataset.view === 'list';
    if (openingAnimation || gallery.hidden === showList) return;
    gallery.hidden = showList;
    list.hidden = !showList;
    for (const view of views) view.setAttribute('aria-pressed', String(view === button));
    if (showList) {
      spaceBelowHeader();
      clearTimeout(wheelSettleTimer);
      position = target = selected;
      const item = list.querySelectorAll('li:not(.work-logos)')[selected];
      list.scrollTop = selected < 2 ? 0 : item.offsetTop - 12;
    } else {
      if (mobileStack.matches) gallery.scrollTop = selected * scrollStep;
      render();
    }
  }));
  const highlight = gallery.querySelector('.work-intro');
  const highlightToggle = highlight.querySelector('.work-highlight-toggle');
  const highlightDetails = highlight.querySelector('.work-highlight-details');
  const highlightLink = highlight.querySelector('.work-highlight-link');
  const highlightTitle = highlight.querySelector('[data-highlight-title]');
  const highlightArtwork = highlight.querySelector('[data-highlight-artwork]');
  const highlightClient = highlight.querySelector('[data-highlight-client]');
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

  function showHighlight(card) {
    const project = projects[selected];
    highlightLink.href = card.querySelector('.work-artwork').href;
    highlightLink.setAttribute('aria-label', `Open ${card.dataset.title} case study`);
    previousHighlightTap = undefined;
    highlightTitle.textContent = card.dataset.title;
    highlightArtwork.src = card.querySelector('.work-artwork img').getAttribute('src');
    highlightClient.textContent = project.client;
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

  gallery.addEventListener('scroll', () => {
    if (gallery.hidden || !mobileStack.matches || openingAnimation) return;
    position = target = clamp(gallery.scrollTop / scrollStep);
    followPosition = true;
    render();
  }, { passive: true });

  gallery.addEventListener('scrollend', () => {
    if (!mobileStack.matches || openingAnimation) return;
    const top = Math.round(gallery.scrollTop / scrollStep) * scrollStep;
    if (top !== gallery.scrollTop) gallery.scrollTo({ top, behavior: reduceMotion.matches ? 'instant' : 'smooth' });
  });

  gallery.addEventListener('wheel', event => {
    if (mobileStack.matches || event.ctrlKey || openingAnimation || drag) return;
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
    if (event.target.closest('input,select,textarea') || event.altKey || event.metaKey || event.ctrlKey) return;
    const direction = { ArrowRight:1, ArrowDown:1, PageDown:1, ArrowLeft:-1, ArrowUp:-1, PageUp:-1 }[event.key];
    if (direction) { event.preventDefault(); step(direction); if (event.target.closest('.work-artwork')) cards[selected].querySelector('.work-artwork').focus({preventScroll:true}); }
    else if (event.key === 'Home') { event.preventDefault(); go(0); }
    else if (event.key === 'End') { event.preventDefault(); go(cards.length - 1); }
    else if (event.key === ' ' && !event.target.closest('button,a')) { event.preventDefault(); step(event.shiftKey ? -1 : 1); }
  });
  gallery.addEventListener('pointerdown', event => {
    if (mobileStack.matches || openingAnimation || !event.isPrimary || event.button !== 0 || event.target.closest('.work-highlight-link, .work-highlight-toggle')) return;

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
      if (reduceMotion.matches || typeof card.animate !== 'function') return;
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
  buildList();
  updateSelection(selected);
  if (mobileStack.matches) gallery.scrollTop = selected * scrollStep;
  paint();
})();
