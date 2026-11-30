// Cursor interaction uses the original Figma positions and leaves page controls clickable.
(() => {
  const field = document.querySelector('.about-character-field');
  const stage = document.querySelector('.about-background-stage');
  if (!field || !stage || typeof DOMMatrix !== 'function' || typeof DOMPoint !== 'function') return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bucketSize = 100;
  const buckets = new Map();
  const active = new Set();
  const glyphs = [];
  [...field.children].forEach((element, index) => {
    const glyph = { element, index, x:parseFloat(element.style.left), y:parseFloat(element.style.top), opacity:element.style.opacity, strength:0 };
    glyphs.push(glyph);
    const key = `${Math.floor(glyph.x / bucketSize)},${Math.floor(glyph.y / bucketSize)}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(glyph);
  });
  let pointer = null;
  let frame = 0;
  let previousTime = 0;
  const canvas = document.body.classList.contains('page-idea') ? document.createElement('canvas') : null;
  const context = canvas?.getContext('2d', { willReadFrequently: true });
  const bleed = 96;
  let previousBounds;
  let paintColor;

  function paintCharacters(full = false) {
    const scaleX = Number(stage.dataset.scaleX) || 1;
    const scaleY = Number(stage.dataset.scaleY) || 1;
    const glyphScale = Math.sqrt(scaleX * scaleY);
    const stretchX = glyphScale / scaleX;
    const stretchY = glyphScale / scaleY;
    const padding = Math.ceil(32 * Math.max(1, stretchX, stretchY) + 40);
    const bounds = active.size ? [Infinity, Infinity, -Infinity, -Infinity] : null;
    for (const glyph of active) {
      bounds[0] = Math.min(bounds[0], glyph.x - padding);
      bounds[1] = Math.min(bounds[1], glyph.y - padding);
      bounds[2] = Math.max(bounds[2], glyph.x + padding);
      bounds[3] = Math.max(bounds[3], glyph.y + padding);
    }
    if (!full && !bounds && !previousBounds) return;
    let area = bounds || previousBounds;
    if (full || !bounds) {
      area = [-bleed, -bleed, canvas.width - bleed, canvas.height - bleed];
    } else if (bounds && previousBounds) {
      area = [
        Math.min(bounds[0], previousBounds[0]), Math.min(bounds[1], previousBounds[1]),
        Math.max(bounds[2], previousBounds[2]), Math.max(bounds[3], previousBounds[3]),
      ];
    }
    previousBounds = bounds;
    const left = Math.floor(area[0]);
    const top = Math.floor(area[1]);
    const right = Math.ceil(area[2]);
    const bottom = Math.ceil(area[3]);
    context.save();
    context.translate(bleed, bleed);
    context.beginPath();
    context.rect(left, top, right - left, bottom - top);
    context.clip();
    context.clearRect(left, top, right - left, bottom - top);
    if (full || !paintColor) paintColor = getComputedStyle(field).color;
    context.fillStyle = paintColor;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (const glyph of glyphs) {
      if (glyph.x < left - padding || glyph.x > right + padding ||
        glyph.y < top - padding || glyph.y > bottom + padding) continue;
      const x = glyph.x + (glyph.offsetX || 0);
      const y = glyph.y + (glyph.offsetY || 0);
      context.globalAlpha = glyph.paintOpacity ?? Number(glyph.opacity);
      context.font = glyph.font;
      context.setTransform(stretchX, 0, 0, stretchY, x + bleed, y + bleed);
      context.fillText(glyph.element.textContent, 0, 0);
    }
    context.restore();
    canvas.toggleAttribute('data-reacting', Boolean(bounds));
  }

  if (context) {
    canvas.className = 'idea-character-canvas';
    canvas.width = Math.ceil(field.offsetWidth) + 2 * bleed;
    canvas.height = Math.ceil(field.offsetHeight) + 2 * bleed;
    for (const glyph of glyphs) glyph.font = `500 ${glyph.element.style.fontSize} "DM Mono", monospace`;
    paintCharacters(true);
    field.append(canvas);
    const redraw = () => paintCharacters(true);
    document.fonts?.load('500 16px "DM Mono"').then(redraw, () => {});
    new MutationObserver(redraw).observe(document.body, { attributes:true, attributeFilter:['class'] });
    if (typeof ResizeObserver === 'function') new ResizeObserver(redraw).observe(stage);
    else window.addEventListener('resize', redraw);
  }
  function restore(glyph) {
    if (context) {
      glyph.offsetX = glyph.offsetY = 0;
      glyph.paintOpacity = undefined;
    } else {
      glyph.element.style.opacity = glyph.opacity;
      glyph.element.style.removeProperty('translate');
    }
    glyph.strength = 0;
    active.delete(glyph);
  }
  function tick(now) {
    if (reduced.matches) { reset(); return; }
    frame = 0;
    const elapsed = previousTime ? Math.min(64, now - previousTime) : 16.67;
    previousTime = now;
    if (pointer && now - pointer.lastMove > 350) pointer = null;
    const nearby = new Set();
    let local = null;
    const scaleX = Number(stage.dataset.scaleX) || 1;
    const scaleY = Number(stage.dataset.scaleY) || 1;
    let radius = 125;
    if (pointer && !reduced.matches && !document.hidden) {
      const box = stage.getBoundingClientRect();
      const transform = getComputedStyle(field).transform;
      const matrix = transform === 'none' ? new DOMMatrix() : new DOMMatrix(transform);
      local = matrix.inverse().transformPoint(new DOMPoint((pointer.x - box.left) / scaleX, (pointer.y - box.top) / scaleY));
      radius = Math.min(125, box.width * .25);
      const radiusX = radius / scaleX, radiusY = radius / scaleY;
      const lowX = Math.floor((local.x - radiusX) / bucketSize), highX = Math.floor((local.x + radiusX) / bucketSize);
      const lowY = Math.floor((local.y - radiusY) / bucketSize), highY = Math.floor((local.y + radiusY) / bucketSize);
      for (let x = lowX; x <= highX; x++) for (let y = lowY; y <= highY; y++) {
        for (const glyph of buckets.get(`${x},${y}`) || []) {
          if (Math.hypot((glyph.x - local.x) * scaleX, (glyph.y - local.y) * scaleY) < radius) { nearby.add(glyph); active.add(glyph); }
        }
      }
    }
    for (const glyph of active) {
      const dx = local ? (glyph.x - local.x) * scaleX : 0, dy = local ? (glyph.y - local.y) * scaleY : 0;
      const distance = Math.hypot(dx, dy);
      const desired = nearby.has(glyph) ? Math.pow(1 - distance / radius, 1.5) : 0;
      glyph.strength += (desired - glyph.strength) * (1 - Math.exp(-elapsed / 100));
      if (!nearby.has(glyph) && glyph.strength < .008) { restore(glyph); continue; }
      const strength = glyph.strength;
      const angle = local && nearby.has(glyph) ? Math.atan2(dy, dx) : glyph.index * 2.4;
      const drift = strength * 16 * Math.min(scaleX, scaleY);
      const x = Math.cos(angle) * drift / scaleX;
      const y = Math.sin(angle) * drift / scaleY + Math.sin(now / 240 + glyph.index) * strength * 3;
      const baseOpacity = Number(glyph.opacity);
      const opacity = baseOpacity + (1 - baseOpacity) * strength * .25;
      if (context) {
        glyph.offsetX = x;
        glyph.offsetY = y;
        glyph.paintOpacity = opacity;
      } else {
        glyph.element.style.translate = `${x}px ${y}px`;
        glyph.element.style.opacity = String(opacity);
      }
    }
    if (context) paintCharacters();
    if (pointer || active.size) frame = requestAnimationFrame(tick);
    else previousTime = 0;
  }
  function start() { if (!frame && !reduced.matches) frame = requestAnimationFrame(tick); }
  function leave() { pointer = null; start(); }
  document.addEventListener('pointermove', event => { if (reduced.matches || event.pointerType === 'touch') return; pointer = { x:event.clientX, y:event.clientY, lastMove:performance.now() }; start(); }, {passive:true});
  document.documentElement.addEventListener('pointerleave', leave);
  document.addEventListener('pointerup', event => { if (event.pointerType === 'touch') leave(); }, {passive:true});
  document.addEventListener('pointercancel', leave);
  window.addEventListener('blur', reset);
  function reset() {
    pointer = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    [...active].forEach(restore);
    if (context) paintCharacters();
  }
  reduced.addEventListener('change', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
})();
