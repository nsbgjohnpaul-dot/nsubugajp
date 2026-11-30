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
homeMenu.querySelector('[aria-current="page"]').addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  homeMenu.close();
});

const homeReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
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
const globeRotationPeriod = 18000;
let globeFrame;
let previousGlobeTime;
let globeElapsed = 0;
let globeColors;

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

function drawGlobe(longitude, rippleTime) {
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
  globeContext.strokeStyle = globeColors.outline;
  globeContext.lineWidth = 1.1;
  globeContext.beginPath();
  globeContext.arc(globeMidpoint, globeMidpoint, globeRadius, 0, Math.PI * 2);
  globeContext.stroke();
  globeContext.fillStyle = globeColors.grid;
  for (const point of gridPoints) {
    const [x, y, depth] = project(point);
    if (depth > .02) globeContext.fillRect(x, y, .85, .85);
  }
  globeContext.fillStyle = globeColors.land;
  for (const point of landPoints) {
    const [x, y, depth] = project(point);
    if (depth > .015) {
      const size = .75 + depth * .95;
      globeContext.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
  const [x, y, depth] = project(kampala);
  if (depth > .08) {
    globeContext.save();
    globeContext.beginPath();
    globeContext.arc(globeMidpoint, globeMidpoint, globeRadius, 0, Math.PI * 2);
    globeContext.clip();
    globeContext.strokeStyle = globeColors.marker;
    globeContext.fillStyle = globeColors.marker;
    if (rippleTime === undefined) {
      globeContext.beginPath();
      globeContext.arc(x, y, 5.1, 0, Math.PI * 2);
      globeContext.stroke();
    } else {
      const cycle = rippleTime / 1650;
      for (const offset of [0, .5]) {
        const progress = (cycle + offset) % 1;
        globeContext.globalAlpha = .8 * (1 - progress) ** 1.5;
        globeContext.beginPath();
        globeContext.arc(x, y, 3.2 + progress * 9, 0, Math.PI * 2);
        globeContext.stroke();
      }
      globeContext.globalAlpha = 1;
    }
    globeContext.beginPath();
    globeContext.arc(x, y, 2.2, 0, Math.PI * 2);
    globeContext.fill();
    globeContext.restore();
  }
}

function animateGlobe(now) {
  if (homeReducedMotion.matches || document.hidden) return;
  previousGlobeTime ??= now;
  const elapsed = now - previousGlobeTime;
  if (elapsed >= 33) {
    globeElapsed += elapsed;
    previousGlobeTime = now;
    drawGlobe(28 * degrees + globeElapsed / globeRotationPeriod * 2 * Math.PI, globeElapsed);
  }
  globeFrame = requestAnimationFrame(animateGlobe);
}

function syncGlobe() {
  const theme = getComputedStyle(document.body);
  globeColors = {
    outline: theme.getPropertyValue('--muted').trim(),
    grid: theme.getPropertyValue('--line').trim(),
    land: theme.getPropertyValue('--ink').trim(),
    marker: theme.getPropertyValue('--accent').trim(),
  };
  if (globeFrame) cancelAnimationFrame(globeFrame);
  globeFrame = undefined;
  previousGlobeTime = undefined;
  drawGlobe(28 * degrees + globeElapsed / globeRotationPeriod * 2 * Math.PI);
  if (!homeReducedMotion.matches && !document.hidden) globeFrame = requestAnimationFrame(animateGlobe);
}

if (globeContext) {
  syncGlobe();
  homeReducedMotion.addEventListener('change', syncGlobe);
  document.addEventListener('visibilitychange', syncGlobe);
  new MutationObserver(syncGlobe).observe(document.body, { attributes: true, attributeFilter: ['class'] });
}
