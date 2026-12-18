const siteHeader = document.querySelector('.site-header');
const mobileNavSource = siteHeader?.querySelector(':scope > nav') ?? document.querySelector('.home-menu nav');
if (siteHeader && mobileNavSource && typeof HTMLDialogElement !== 'undefined' && 'showModal' in HTMLDialogElement.prototype) {
  const menu = document.createElement('dialog');
  menu.className = 'home-mobile-menu';
  menu.id = 'home-mobile-menu';
  menu.setAttribute('aria-labelledby', 'home-mobile-menu-title');
  menu.innerHTML = `
    <div class="mobile-menu-heading">
      <h2 id="home-mobile-menu-title">Menu</h2>
      <form method="dialog"><button autofocus>Close</button></form>
    </div>
    <nav aria-label="Main navigation"></nav>
  `;

  const links = menu.querySelector('nav');
  const home = document.createElement('a');
  home.href = 'index.html';
  home.textContent = 'Home';
  if (document.body.classList.contains('page-home')) home.setAttribute('aria-current', 'page');
  links.append(home, ...Array.from(mobileNavSource.querySelectorAll('a:not([href="index.html"])'), link => link.cloneNode(true)));

  const toggle = document.createElement('button');
  toggle.className = 'home-menu-launch';
  toggle.type = 'button';
  toggle.textContent = 'Menu';
  toggle.setAttribute('aria-haspopup', 'dialog');
  toggle.setAttribute('aria-controls', menu.id);
  toggle.setAttribute('aria-expanded', 'false');
  toggle.addEventListener('click', () => {
    menu.showModal();
    toggle.setAttribute('aria-expanded', 'true');
  });
  menu.addEventListener('close', () => {
    toggle.setAttribute('aria-expanded', 'false');
    if (toggle.getClientRects().length) toggle.focus();
  });
  const mobileNavigation = matchMedia('(max-width: 800px)');
  mobileNavigation.addEventListener('change', () => {
    if (!mobileNavigation.matches && menu.open) menu.close();
  });

  siteHeader.append(toggle);
  siteHeader.after(menu);
  siteHeader.classList.add('has-mobile-nav');
}

const clock = document.querySelector('[data-clock]');
const contactDate = document.querySelector('.contact-date');
const kampalaTimeZone = 'Africa/Kampala';
const clockFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: kampalaTimeZone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const contactDateFormat = contactDate && new Intl.DateTimeFormat('en-GB', {
  timeZone: kampalaTimeZone,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const contactDateISO = contactDate && new Intl.DateTimeFormat('en-CA', {
  timeZone: kampalaTimeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function updateClock() {
  const now = new Date();
  const time = clockFormat.format(now);
  if (clock.dateTime === `${time}+03:00`) return;
  clock.textContent = `EAT ${time}`;
  clock.dateTime = `${time}+03:00`;
  if (contactDate) {
    const date = contactDateISO.format(now);
    if (contactDate.dateTime !== date) {
      contactDate.dateTime = date;
      contactDate.textContent = contactDateFormat.format(now);
    }
  }
}

updateClock();
window.setInterval(updateClock, 1000);

const audioButton = document.querySelector('[data-audio-toggle]');
let clicksEnabled = true;
let clickContext;
function playClick() {
  if (!clicksEnabled) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  clickContext ??= new AudioContext();
  const context = clickContext;
  const play = () => {
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(900, now);
    oscillator.frequency.exponentialRampToValueAtTime(350, now + 0.035);
    gain.gain.setValueAtTime(0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.04);
  };
  if (context.state === 'running') play();
  else context.resume().then(play).catch(() => {});
}
if (audioButton) {
  const syncAudioControl = () => {
    audioButton.setAttribute('aria-pressed', String(clicksEnabled));
    audioButton.setAttribute('aria-label', clicksEnabled ? 'Mute click sounds' : 'Enable click sounds');
    audioButton.querySelector('.audio-play').hidden = clicksEnabled;
    audioButton.querySelector('.audio-reference-control').hidden = !clicksEnabled;
  };
  syncAudioControl();
  audioButton.addEventListener('click', () => {
    clicksEnabled = !clicksEnabled;
    syncAudioControl();
  });
}
document.addEventListener('click', event => {
  if (!event.isTrusted || !(event.target instanceof Element)) return;
  const control = event.target.closest('a, button, input[type="button"], input[type="submit"], [role="button"]');
  if (control && !control.disabled) playClick();
});
const writingsLink = document.querySelector('.about-main .approach-link');
const writingsDialog = document.querySelector('.writings-dialog');
if (writingsLink && writingsDialog) {
  const folder = writingsDialog.querySelector('.writings-folder');
  const tabs = [...folder.querySelectorAll('.writings-tab')];
  const documents = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const paper = folder.querySelector('.writings-paper');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let page = 0;
  let paperAnimation;

  function showWriting(position) {
    const previousPage = page;
    page = Math.max(0, Math.min(documents.length, position));
    folder.toggleAttribute('data-open', page > 0);
    documents.forEach((documentPage, index) => { documentPage.hidden = index !== page - 1; });
    tabs.forEach((tab, index) => {
      if (index === page - 1) tab.setAttribute('aria-current', 'true');
      else tab.removeAttribute('aria-current');
    });
    if (page === previousPage) return;
    paperAnimation?.cancel();
    if (page) paper.scrollTop = 0;
    if (page && previousPage && !reducedMotion.matches) {
      paperAnimation = paper.animate(
        [{ transform: 'var(--paper-stowed)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 750, easing: 'cubic-bezier(.22, .75, .22, 1)' }
      );
    }
  }

  function turnPage() {
    showWriting(page === documents.length ? 0 : page + 1);
  }

  folder.querySelector('.writings-cover').addEventListener('click', turnPage);
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => showWriting(index + 1));
  });
  writingsDialog.addEventListener('click', event => {
    if (event.target === writingsDialog) writingsDialog.close();
  });
  writingsDialog.addEventListener('keydown', event => {
    if (event.target !== folder) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      turnPage();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showWriting(page + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });

  writingsLink.addEventListener('click', event => {
    event.preventDefault();
    showWriting(0);
    writingsDialog.showModal();
  });
  if (['#writings', '#approach'].includes(location.hash)) writingsDialog.showModal();
}

const ideaBoard = document.querySelector('.idea-board');
if (ideaBoard) {
  const projects = {
    '01': ['Spirits Packaging', 'A bottle and label study photographed with smoke and warm lighting.'],
    '02': ['3D Game Art Portfolio', 'A portfolio cover that sets bold typography against an atmospheric 3D cityscape.'],
    '03': ['Spirits Packaging', 'A close-up study of the bottle silhouette, label and textured details.'],
    '04': ['Chill Out Café', 'A café identity applied to menus, takeaway cups and printed graphics.'],
    '05': ['Spirits Packaging', 'A studio study using directional light to reveal the glass and label.'],
    '06': ['Cista', 'A spirits label exploration with botanical artwork and a warm product setting.'],
    '07': ['Cista', 'A botanical label and bottle study styled with natural materials.'],
    '08': ['Catpuccino', 'A playful café website concept built around an illustrated cat identity.'],
    '09': ['Kakira Rum', 'A social campaign artwork featuring three Kakira Rum bottles.'],
  };
  const projectList = document.querySelector('.idea-project-list');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktopCube = matchMedia('(min-width: 801px)');

  const artworks = [...ideaBoard.querySelector('.idea-artworks').content.querySelectorAll('img')];
  const projectWheel = projectList.closest('aside');
  let wheelCycleStart = 0;
  let wheelCycleHeight = 0;
  let wheelTarget = null;
  let wheelPosition = 0;
  let wheelFrame = 0;
  let lastWheelFrameTime = 0;
  let wheelRows = [];
  let measuredWheelHeight = 0;
  let centeringProject = false;
  let wheelDrag = null;
  let suppressWheelClick = false;
  let centeredProject;
  let activeArtwork;
  const artworkButtons = new Map();

  function selectProject(id) {
    for (const button of artworkButtons.get(activeArtwork) || []) {
      button.removeAttribute('data-highlighted');
      button.setAttribute('aria-pressed', 'false');
    }
    activeArtwork = id;
    for (const button of artworkButtons.get(activeArtwork) || []) {
      button.setAttribute('data-highlighted', '');
      button.setAttribute('aria-pressed', 'true');
    }
  }

  function updateProjectWheel() {
    const radius = projectWheel.clientHeight / 2;
    if (!radius) return;
    const curveRadius = radius * 2.45;
    const scrollTop = projectWheel.scrollTop;
    let center = scrollTop + radius;
    // Keep a full cycle on either side so recycling never exposes an end.
    if (wheelCycleHeight && (center < wheelCycleStart - wheelCycleHeight ||
      center >= wheelCycleStart + 2 * wheelCycleHeight ||
      scrollTop < radius || scrollTop + 3 * radius > projectWheel.scrollHeight)) {
      const positionInCycle = ((center - wheelCycleStart) % wheelCycleHeight + wheelCycleHeight) % wheelCycleHeight;
      const previousTop = projectWheel.scrollTop;
      projectWheel.scrollTop = wheelCycleStart + positionInCycle - radius;
      if (wheelTarget !== null) {
        const shift = projectWheel.scrollTop - previousTop;
        wheelTarget += shift;
        wheelPosition += shift;
      }
      center = projectWheel.scrollTop + radius;
    }
    let nearest;
    let nearestDistance = Infinity;
    for (const { item, middle, height } of wheelRows) {
      const distance = middle - center;
      if (Math.abs(distance) > radius + height) continue;
      const angle = Math.asin(Math.max(-1, Math.min(1, distance / curveRadius)));
      const inset = (Math.cos(angle) - 1) * curveRadius;
      item.style.setProperty('--wheel-inset', inset + 'px');
      item.style.setProperty('--wheel-angle', angle + 'rad');
      if (Math.abs(distance) < nearestDistance) {
        nearest = item;
        nearestDistance = Math.abs(distance);
      }
    }
    if (nearest !== centeredProject) {
      centeredProject?.removeAttribute('data-centered');
      nearest?.setAttribute('data-centered', '');
      centeredProject = nearest;
    }
    const artwork = artworks.find(image => image.dataset.artwork === nearest?.dataset.artwork);
    if (desktopCube.matches && artwork && !centeringProject && artwork.dataset.artwork !== activeArtwork) {
      presentProject(artwork, Boolean(activeArtwork));
    }
  }

  const editions = { '01': 'Smoke Study', '03': 'Label Detail', '05': 'Studio Light', '06': 'Label Study', '07': 'Bottle Study' };

  function artworkDetail(artwork) {
    const id = artwork.dataset.artwork;
    const [name, description] = projects[id];
    const label = editions[id] ? name + ' · ' + editions[id] : name;
    return { src: artwork.getAttribute('src'), label, description };
  }

  function presentProject(artwork, shuffle) {
    selectProject(artwork.dataset.artwork);
    ideaBoard.dispatchEvent(new CustomEvent('idea-artwork-select', {
      detail: { ...artworkDetail(artwork), shuffle },
    }));
  }

  function centerProject(item, artwork) {
    centeringProject = true;
    wheelTarget = null;
    projectWheel.scrollTo({
      top: item.offsetTop + (item.offsetHeight - projectWheel.clientHeight) / 2,
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
    });
    if (activeArtwork !== artwork.dataset.artwork) presentProject(artwork, true);
  }

  let mobileProjectIndex = 0;
  ideaBoard.addEventListener('idea-artwork-step', ({ detail: direction }) => {
    if (desktopCube.matches) {
      const index = artworks.findIndex(artwork => artwork.dataset.artwork === activeArtwork);
      const artwork = artworks[(index + direction + artworks.length) % artworks.length];
      const center = projectWheel.scrollTop + projectWheel.clientHeight / 2;
      const row = wheelRows.reduce((closest, candidate) => {
        if (candidate.item.dataset.artwork !== artwork.dataset.artwork) return closest;
        return !closest || Math.abs(candidate.middle - center) < Math.abs(closest.middle - center)
          ? candidate : closest;
      }, undefined);
      if (row) centerProject(row.item, artwork);
      return;
    }
    mobileProjectIndex = (mobileProjectIndex + direction + artworks.length) % artworks.length;
    ideaBoard.dispatchEvent(new CustomEvent('idea-artwork-select', {
      detail: { ...artworkDetail(artworks[mobileProjectIndex]), shuffle: direction !== 0 },
    }));
  });

  const cycleCount = 5;
  const middleCycle = Math.floor(cycleCount / 2);
  const loopArtworks = Array.from({ length: cycleCount }, () => artworks).flat();
  const wheelItems = document.createDocumentFragment();
  loopArtworks.forEach((artwork, index) => {
    const isMiddleCycle = Math.floor(index / artworks.length) === middleCycle;
    const id = artwork.dataset.artwork;
    const [name] = projects[id];
    const item = document.createElement('li');
    item.dataset.artwork = id;
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    button.textContent = name;
    if (!artworkButtons.has(id)) artworkButtons.set(id, []);
    artworkButtons.get(id).push(button);
    if (!isMiddleCycle) {
      item.setAttribute('aria-hidden', 'true');
      button.tabIndex = -1;
    }
    if (editions[id]) {
      const edition = document.createElement('small');
      edition.textContent = editions[id];
      button.prepend(edition, ' ');
    }
    item.append(button);
    wheelItems.append(item);

    button.addEventListener('click', () => centerProject(item, artwork));
  });
  projectList.append(wheelItems);

  const firstMiddleItem = projectList.children[middleCycle * artworks.length];
  const firstNextItem = projectList.children[(middleCycle + 1) * artworks.length];
  const openingIndex = desktopCube.matches ? 5 % artworks.length : 0;
  const openingItem = projectList.children[middleCycle * artworks.length + openingIndex];
  function measureProjectWheel() {
    if (!projectWheel.clientHeight) return;
    const previousAnchor = wheelRows.find(row => row.item === centeredProject);
    const oldScrollTop = projectWheel.scrollTop;
    const heightChange = projectWheel.clientHeight - measuredWheelHeight;
    measuredWheelHeight = projectWheel.clientHeight;
    wheelRows = Array.from(projectList.children, item => {
      const height = item.offsetHeight;
      return { item, height, middle: item.offsetTop + height / 2 };
    });
    wheelCycleStart = firstMiddleItem.offsetTop;
    wheelCycleHeight = firstNextItem.offsetTop - wheelCycleStart;
    const nextAnchor = wheelRows.find(row => row.item === (centeredProject ?? openingItem));
    if (nextAnchor) {
      projectWheel.scrollTop = previousAnchor
        ? oldScrollTop + nextAnchor.middle - previousAnchor.middle - heightChange / 2
        : nextAnchor.middle - measuredWheelHeight / 2;
      if (wheelTarget !== null) {
        const shift = projectWheel.scrollTop - oldScrollTop;
        wheelPosition += shift;
        wheelTarget += shift;
      }
    }
    updateProjectWheel();
    projectWheel.setAttribute('data-wheel-ready', '');
  }

  function glideProjectWheel(now) {
    wheelFrame = 0;
    if (wheelTarget === null) return;
    const elapsed = lastWheelFrameTime ? Math.min(now - lastWheelFrameTime, 50) : 1000 / 60;
    lastWheelFrameTime = now;
    const easing = 1 - Math.exp(-elapsed / 105);
    const remaining = wheelTarget - wheelPosition;
    const settled = Math.abs(remaining) < .5;
    const maxStep = projectWheel.clientHeight * .45;
    wheelPosition = settled ? wheelTarget : wheelPosition + Math.max(-maxStep, Math.min(maxStep, remaining * easing));
    projectWheel.scrollTop = wheelPosition;
    updateProjectWheel();
    if (!settled) wheelFrame = requestAnimationFrame(glideProjectWheel);
    else wheelTarget = null;
  }

  document.addEventListener('wheel', event => {
    if (event.ctrlKey || !projectWheel.clientHeight || reducedMotion.matches || wheelDrag?.moved) return;
    const raw = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (!raw) return;
    centeringProject = false;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? projectWheel.clientHeight : 1;
    moveProjectWheel(raw * unit);
  }, { passive: false });

  function moveProjectWheel(pixels) {
    const delta = Math.max(-projectWheel.clientHeight, Math.min(projectWheel.clientHeight, pixels));
    if (wheelTarget === null) wheelPosition = projectWheel.scrollTop;
    wheelTarget = (wheelTarget ?? wheelPosition) + delta;
    if (!wheelFrame) {
      lastWheelFrameTime = 0;
      wheelFrame = requestAnimationFrame(glideProjectWheel);
    }
  }

  projectWheel.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    centeringProject = false;
    cancelAnimationFrame(wheelFrame);
    wheelFrame = 0;
    wheelTarget = null;
    if (event.pointerType !== 'mouse') return;
    suppressWheelClick = false;
    wheelDrag = { id: event.pointerId, y: event.clientY, time: event.timeStamp, velocity: 0, moved: false };
  });

  projectWheel.addEventListener('pointermove', event => {
    if (!wheelDrag || wheelDrag.id !== event.pointerId) return;
    const delta = wheelDrag.y - event.clientY;
    if (!wheelDrag.moved && Math.abs(delta) < 6) return;
    if (!wheelDrag.moved) projectWheel.setPointerCapture(event.pointerId);
    wheelDrag.moved = true;
    wheelDrag.velocity = delta / Math.max(event.timeStamp - wheelDrag.time, 8);
    wheelDrag.y = event.clientY;
    wheelDrag.time = event.timeStamp;
    projectWheel.scrollTop += delta;
    updateProjectWheel();
  });

  function finishWheelDrag(event) {
    if (!wheelDrag || wheelDrag.id !== event.pointerId) return;
    const { moved, time, velocity } = wheelDrag;
    wheelDrag = null;
    if (!moved) return;
    suppressWheelClick = true;
    if (event.type === 'pointerup' && event.timeStamp - time < 100 && !reducedMotion.matches) {
      moveProjectWheel(velocity * 180);
    }
    setTimeout(() => { suppressWheelClick = false; }, 0);
  }

  projectWheel.addEventListener('pointerup', finishWheelDrag);
  projectWheel.addEventListener('pointercancel', finishWheelDrag);
  projectWheel.addEventListener('lostpointercapture', finishWheelDrag);
  projectWheel.addEventListener('pointerleave', event => {
    if (wheelDrag?.id === event.pointerId && !wheelDrag.moved) wheelDrag = null;
  });
  projectWheel.addEventListener('click', event => {
    if (suppressWheelClick) event.stopPropagation();
  }, true);

  projectWheel.addEventListener('scroll', () => {
    if (!wheelFrame) updateProjectWheel();
  }, { passive: true });
  projectWheel.addEventListener('scrollend', () => { centeringProject = false; });
  projectWheel.addEventListener('keydown', () => { centeringProject = false; });
  desktopCube.addEventListener('change', ({ matches }) => {
    if (!matches) return;
    centeringProject = false;
    measureProjectWheel();
    const artwork = artworks.find(image => image.dataset.artwork === centeredProject?.dataset.artwork);
    if (artwork) presentProject(artwork, false);
  });
  if (typeof ResizeObserver === 'function') {
    const wheelResize = new ResizeObserver(measureProjectWheel);
    wheelResize.observe(projectWheel);
    wheelResize.observe(projectList);
  } else {
    window.addEventListener('resize', measureProjectWheel);
  }
  document.fonts?.ready.then(measureProjectWheel);
  reducedMotion.addEventListener('change', measureProjectWheel);
  measureProjectWheel();
}

const themeToggle = document.querySelector('[data-theme-toggle]');
const themeStorageKey = 'portfolio-theme';
function applyTheme(theme) {
  const dark = theme === 'dark';
  document.body.classList.toggle('theme-dark', dark);
  document.querySelectorAll('[data-theme-portrait]').forEach(portrait => {
    const source = dark ? portrait.dataset.darkSrc : portrait.dataset.lightSrc;
    if (portrait.getAttribute('src') !== source) portrait.setAttribute('src', source);
  });
  if (themeToggle) {
    themeToggle.setAttribute('aria-pressed', String(dark));
    themeToggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }
}
let savedTheme = 'light';
try { savedTheme = localStorage.getItem(themeStorageKey) || 'light'; } catch {}
applyTheme(savedTheme);
if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const theme = document.body.classList.contains('theme-dark') ? 'light' : 'dark';
    applyTheme(theme);
    try { localStorage.setItem(themeStorageKey, theme); } catch {}
  });
}
window.addEventListener('storage', (event) => {
  if (event.key === themeStorageKey) applyTheme(event.newValue || 'light');
});

(() => {
  const location = clock.closest('.header-location');
  const label = location?.querySelector('.location');
  if (!label) return;

  const globe = document.createElement('canvas');
  globe.className = 'header-globe';
  globe.width = globe.height = 96;
  globe.setAttribute('aria-hidden', 'true');
  const copy = document.createElement('div');
  copy.append(label, clock);
  location.append(globe, copy);

  const globeReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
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


  const globeContext = globe.getContext('2d');
  if (!globeContext) return;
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
    if (globeReducedMotion.matches || document.hidden) return;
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
      marker: '#FF4500',
    };
    if (globeFrame) cancelAnimationFrame(globeFrame);
    globeFrame = undefined;
    previousGlobeTime = undefined;
    drawGlobe(28 * degrees + globeElapsed / globeRotationPeriod * 2 * Math.PI);
    if (!globeReducedMotion.matches && !document.hidden) globeFrame = requestAnimationFrame(animateGlobe);
  }

  syncGlobe();
  globeReducedMotion.addEventListener('change', syncGlobe);
  document.addEventListener('visibilitychange', syncGlobe);
  new MutationObserver(syncGlobe).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
