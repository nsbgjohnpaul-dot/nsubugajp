const homeMenu = document.querySelector('.home-menu');
const homeMenuToggle = document.querySelector('.home-menu-toggle');

homeMenuToggle.addEventListener('click', () => {
  homeMenu.showModal();
  homeMenuToggle.setAttribute('aria-expanded', 'true');
});
homeMenu.addEventListener('close', () => {
  homeMenuToggle.setAttribute('aria-expanded', 'false');
  homeMenuToggle.focus();
});
homeMenu.addEventListener('click', event => {
  if (event.target === homeMenu && event.clientX < homeMenu.getBoundingClientRect().left) homeMenu.close();
});

const homeReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const portraitFrame = document.querySelector('.home-portrait-frame');
const portrait = portraitFrame.querySelector('img');
const portraitCanvas = portraitFrame.querySelector('canvas');
const portraitContext = portraitCanvas.getContext('2d');
const stillCanvas = document.createElement('canvas');
const stillContext = stillCanvas.getContext('2d');
const sampleCanvas = document.createElement('canvas');
const sampleContext = sampleCanvas.getContext('2d', { willReadFrequently: true });
const portraitCharacters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const portraitRadius = 82;
let portraitRows = [];
let portraitStep = 1;
let portraitScale = 1;
let portraitPointer;
let portraitStrength = 0;
let portraitDirty;
let portraitFrameId = 0;

function drawPortraitGlyph(context, glyph, x = glyph.x, y = glyph.y, opacity = glyph.opacity) {
  context.globalAlpha = opacity;
  context.font = glyph.font;
  context.fillText(glyph.character, x, y);
}

function setPortraitBrush(context) {
  context.setTransform(portraitScale, 0, 0, portraitScale, 0, 0);
  context.fillStyle = '#0d0d0d';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
}

function renderPortrait() {
  const { width, height } = portraitFrame.getBoundingClientRect();
  if (!width || !height) return;
  portraitScale = Math.min(devicePixelRatio || 1, 2);
  portraitStep = Math.max(3.2, width / 180);
  const columns = Math.ceil(width / portraitStep);
  const rows = Math.ceil(height / portraitStep);
  const fonts = [1, 1.18, 1.42].map(size => `500 ${portraitStep * size}px "DM Mono", monospace`);
  sampleCanvas.width = columns;
  sampleCanvas.height = rows;
  sampleContext.drawImage(portrait, 0, 0, columns, rows);
  const { data } = sampleContext.getImageData(0, 0, columns, rows);
  portraitCanvas.width = stillCanvas.width = Math.round(width * portraitScale);
  portraitCanvas.height = stillCanvas.height = Math.round(height * portraitScale);
  setPortraitBrush(stillContext);
  portraitRows = Array.from({ length: rows }, (_, row) => {
    const glyphs = [];
    for (let column = 0; column < columns; column++) {
      const cell = row * columns + column;
      const pixel = cell * 4;
      if (data[pixel + 3] < 48) continue;
      const darkness = 1 - data[pixel] / 255;
      const noise = Math.imul(cell + 1, 2654435761) >>> 0;
      const glyph = {
        x: (column + .35 + (noise & 15) / 48) * portraitStep,
        y: (row + .35 + ((noise >>> 4) & 15) / 48) * portraitStep,
        character: portraitCharacters[(noise >>> 8) % portraitCharacters.length],
        font: fonts[Math.min(2, Math.floor(darkness * 3))],
        opacity: (data[pixel + 3] / 255) * (.06 + .94 * darkness ** 1.4),
      };
      glyphs.push(glyph);
      drawPortraitGlyph(stillContext, glyph);
    }
    return glyphs;
  });
  portraitContext.drawImage(stillCanvas, 0, 0);
  portraitDirty = undefined;
  portraitCanvas.hidden = false;
  portraitFrame.setAttribute('data-glyphs-ready', '');
}

function restorePortraitRegion() {
  if (!portraitDirty) return;
  const [x, y, width, height] = portraitDirty;
  portraitContext.setTransform(1, 0, 0, 1, 0, 0);
  portraitContext.globalAlpha = 1;
  portraitContext.clearRect(x, y, width, height);
  portraitContext.drawImage(stillCanvas, x, y, width, height, x, y, width, height);
  portraitDirty = undefined;
}

function animatePortrait() {
  portraitFrameId = 0;
  restorePortraitRegion();
  if (!portraitPointer || !portraitRows.length || homeReducedMotion.matches) return;
  const target = portraitPointer.active ? 1 : 0;
  portraitStrength += (target - portraitStrength) * .23;
  if (!target && portraitStrength < .015) {
    portraitStrength = 0;
    portraitPointer = undefined;
    return;
  }

  const { x, y } = portraitPointer;
  const margin = portraitRadius + 23;
  const left = Math.max(0, Math.floor((x - margin) * portraitScale));
  const top = Math.max(0, Math.floor((y - margin) * portraitScale));
  const right = Math.min(portraitCanvas.width, Math.ceil((x + margin) * portraitScale));
  const bottom = Math.min(portraitCanvas.height, Math.ceil((y + margin) * portraitScale));
  if (right <= left || bottom <= top) return;
  portraitDirty = [left, top, right - left, bottom - top];
  portraitContext.save();
  portraitContext.beginPath();
  portraitContext.rect(...portraitDirty);
  portraitContext.clip();
  portraitContext.clearRect(...portraitDirty);
  setPortraitBrush(portraitContext);
  const firstRow = Math.max(0, Math.floor((y - margin - 6) / portraitStep));
  const lastRow = Math.min(portraitRows.length, Math.ceil((y + margin + 6) / portraitStep));
  for (let row = firstRow; row < lastRow; row++) {
    for (const glyph of portraitRows[row]) {
      const dx = glyph.x - x;
      if (Math.abs(dx) > margin + 6) continue;
      const dy = glyph.y - y;
      const distance = Math.hypot(dx, dy);
      const force = Math.max(0, 1 - distance / portraitRadius) ** 1.6 * portraitStrength;
      const shift = 16 * force / Math.max(1, distance);
      drawPortraitGlyph(portraitContext, glyph, glyph.x + dx * shift, glyph.y + dy * shift, glyph.opacity * (1 - force * .34));
    }
  }
  portraitContext.restore();
  if (Math.abs(target - portraitStrength) > .015) portraitFrameId = requestAnimationFrame(animatePortrait);
}

function schedulePortrait() {
  if (!portraitFrameId) portraitFrameId = requestAnimationFrame(animatePortrait);
}

function resetPortrait() {
  if (portraitFrameId) cancelAnimationFrame(portraitFrameId);
  portraitFrameId = 0;
  portraitPointer = undefined;
  portraitStrength = 0;
  restorePortraitRegion();
}

if (portraitContext && stillContext && sampleContext) {
  portrait.decode().then(async () => {
    if (document.fonts) await document.fonts.load('500 12px "DM Mono"').catch(() => {});
    renderPortrait();
    if (typeof ResizeObserver === 'function') new ResizeObserver(renderPortrait).observe(portraitFrame);
    else window.addEventListener('resize', renderPortrait);
    portraitFrame.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' || homeReducedMotion.matches) return;
      const bounds = portraitFrame.getBoundingClientRect();
      portraitPointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top, active: true };
      schedulePortrait();
    });
    portraitFrame.addEventListener('pointerleave', () => {
      if (!portraitPointer) return;
      portraitPointer.active = false;
      schedulePortrait();
    });
    window.addEventListener('blur', resetPortrait);
    homeReducedMotion.addEventListener('change', resetPortrait);
  }).catch(() => {
    // Keep the portrait image if the canvas cannot sample it.
  });
}

// Natural Earth 1:110m public-domain land polygons sampled at five-degree intervals.
const globeLand = [
  'f0ffffffffffffffff',
  '08fff1d8fffffffff1',
  '00efff00effffffff3',
  '00000c0000dfbffff0',
  '000000000000000000',
  '000000000000000000',
  '000004000000000000',
  '000006000000000000',
  '000004000000000004',
  '00000c000000000008',
  '00000c100000000070',
  '00000c300070008f70',
  '00000c700872008f70',
  '00000cf00872000f30',
  '00000ef108f5000e20',
  '00000ef108f0000140',
  '00000ff108f0002130',
  '00000f300cf100d100',
  '00000e300cf3008000',
  '00008e00cff7002000',
  '0000c000eff7813000',
  '00085200effe8b7000',
  '00081000cf7fcff000',
  '000ef0008ffbfff100',
  '000ff100872ffff800',
  '000ff30081dffff210',
  '000fff000fbfffff00',
  '000ff7000effffff10',
  '00cffe1080efffff01',
  '07ff3e000ccfffff72',
  'bffff6c0385effffff',
  '0f4ea7cf0060cffff0',
  '0004f1ef00001c7050',
  '0000ebff1030080000',
  '000000000000000000',
];

const globe = document.querySelector('.home-globe');
const globeContext = globe.getContext('2d');
const degrees = Math.PI / 180;
const landPoints = [];
const gridPoints = [];
const globeTilt = 12 * degrees;
const globeMidpoint = globe.width / 2;
const globeRadius = globeMidpoint - 3;
let globeFrame;
let previousGlobeTime = -Infinity;

function globePoint(latitude, longitude) {
  const lat = latitude * degrees;
  const lon = longitude * degrees;
  return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
}

globeLand.forEach((row, index) => {
  for (let column = 0; column < 72; column++) {
    const cell = Number.parseInt(row[Math.floor(column / 4)], 16);
    if (cell & (1 << (column % 4))) landPoints.push(globePoint(index * 5 - 85, column * 5 - 180));
  }
});

for (let lat = -60; lat <= 60; lat += 30) {
  for (let lon = -180; lon < 180; lon += 3) gridPoints.push(globePoint(lat, lon));
}
for (let lon = -180; lon < 180; lon += 45) {
  for (let lat = -75; lat <= 75; lat += 3) gridPoints.push(globePoint(lat, lon));
}
const kampala = globePoint(.35, 32.58);

function drawGlobe(longitude) {
  const cos = Math.cos(longitude);
  const sin = Math.sin(longitude);
  const cosTilt = Math.cos(globeTilt);
  const sinTilt = Math.sin(globeTilt);
  function project([x, y, z]) {
    const depth = z * cos + x * sin;
    return [
      globeMidpoint + globeRadius * (x * cos - z * sin),
      globeMidpoint - globeRadius * (y * cosTilt - depth * sinTilt),
      depth * cosTilt + y * sinTilt,
    ];
  }

  globeContext.clearRect(0, 0, globe.width, globe.height);
  globeContext.strokeStyle = '#a6a0a0';
  globeContext.lineWidth = 1.1;
  globeContext.beginPath();
  globeContext.arc(globeMidpoint, globeMidpoint, globeRadius, 0, Math.PI * 2);
  globeContext.stroke();
  globeContext.fillStyle = '#c4bfc0';
  for (const point of gridPoints) {
    const [x, y, depth] = project(point);
    if (depth > .02) globeContext.fillRect(x, y, .85, .85);
  }
  globeContext.fillStyle = '#363232';
  for (const point of landPoints) {
    const [x, y, depth] = project(point);
    if (depth > .015) {
      const size = .75 + depth * .95;
      globeContext.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
  const [x, y, depth] = project(kampala);
  if (depth > .08) {
    globeContext.strokeStyle = '#8e523a';
    globeContext.fillStyle = '#8e523a';
    globeContext.beginPath();
    globeContext.arc(x, y, 5.1, 0, Math.PI * 2);
    globeContext.stroke();
    globeContext.beginPath();
    globeContext.arc(x, y, 2.2, 0, Math.PI * 2);
    globeContext.fill();
  }
}

function animateGlobe(now) {
  if (homeReducedMotion.matches || document.hidden) return;
  if (now - previousGlobeTime >= 33) {
    previousGlobeTime = now;
    drawGlobe(28 * degrees + now / 8400);
  }
  globeFrame = requestAnimationFrame(animateGlobe);
}

function syncGlobe() {
  if (globeFrame) cancelAnimationFrame(globeFrame);
  globeFrame = undefined;
  drawGlobe(28 * degrees);
  if (!homeReducedMotion.matches && !document.hidden) globeFrame = requestAnimationFrame(animateGlobe);
}

if (globeContext) {
  syncGlobe();
  homeReducedMotion.addEventListener('change', syncGlobe);
  document.addEventListener('visibilitychange', syncGlobe);
}
