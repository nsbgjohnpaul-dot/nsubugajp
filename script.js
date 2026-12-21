const siteHeader = document.querySelector('.site-header');
if (siteHeader && 'showPopover' in HTMLElement.prototype) {
  const desktopNav = siteHeader.querySelector(':scope > nav');
  if (desktopNav) {
    const menu = document.createElement('nav');
    menu.className = 'home-mobile-menu';
    menu.id = 'home-mobile-menu';
    menu.setAttribute('popover', 'auto');
    menu.setAttribute('aria-label', 'Main navigation');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'home-menu-launch';
    close.setAttribute('aria-label', 'Close menu');
    close.setAttribute('popovertarget', menu.id);
    close.setAttribute('popovertargetaction', 'hide');
    menu.append(close);
    const homeLink = document.createElement('a');
    homeLink.href = 'index.html';
    homeLink.textContent = 'Home';
    menu.append(homeLink);
    matchMedia('(max-width:1023px)').addEventListener('change', event => {
      if (!event.matches && menu.matches(':popover-open')) menu.hidePopover();
    });
    for (const link of desktopNav.querySelectorAll('a')) {
      menu.append(link.cloneNode(true));
    }

    const toggle = document.createElement('button');
    toggle.className = 'home-menu-launch';
    toggle.type = 'button';
    toggle.setAttribute('popovertarget', menu.id);
    toggle.setAttribute('aria-label', 'Toggle menu');
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    toggle.append(icon);
    siteHeader.append(toggle);
    siteHeader.after(menu);
  }
  siteHeader.classList.add('has-mobile-nav');
}

document.querySelectorAll('.site-header nav a, .home-menu nav a, .home-menu-details a, .home-menu-contact').forEach(link => {
  const labelNode = link.lastChild;
  if (labelNode?.nodeType !== Node.TEXT_NODE) return;
  const label = labelNode.textContent.trim();
  const viewport = document.createElement('span');
  viewport.className = 'menu-roll';
  const track = document.createElement('span');
  track.className = 'menu-roll-track';
  track.textContent = label;
  const copy = document.createElement('span');
  copy.className = 'menu-roll-copy';
  copy.setAttribute('aria-hidden', 'true');
  copy.dataset.label = label;
  track.append(copy);
  viewport.append(track);
  labelNode.replaceWith(viewport);
});

const clock = document.querySelector('[data-clock]');
const contactDate = document.querySelector('.contact-date');
const caseVideo = document.querySelector('.case-type-specimen[data-src]');
if (caseVideo) {
  function playCaseVideo() {
    if (!caseVideo.hasAttribute('src')) caseVideo.src = caseVideo.dataset.src;
    caseVideo.play()?.catch(error => {
      if (error.name === 'NotAllowedError') caseVideo.controls = true;
    });
  }

  if (typeof IntersectionObserver === 'function') {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) playCaseVideo();
      else caseVideo.pause();
    });
    observer.observe(caseVideo);
  } else {
    playCaseVideo();
  }
}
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
  let lastCubeScrollTop;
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
    activeArtwork = activeArtwork === id ? undefined : id;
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
    let cubeDelta = scrollTop - (lastCubeScrollTop ?? scrollTop);
    if (wheelCycleHeight && Math.abs(cubeDelta) > wheelCycleHeight / 2) {
      cubeDelta -= Math.round(cubeDelta / wheelCycleHeight) * wheelCycleHeight;
    }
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
    lastCubeScrollTop = projectWheel.scrollTop;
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
      if (nearest && document.body.dataset.view === 'wheel' && !smallIdea.matches) {
        displayArtwork(nearest.dataset.artwork);
      }
    }
    if (cubeDelta) {
      ideaBoard.dispatchEvent(new CustomEvent('idea-wheel-move', { detail: cubeDelta / (radius * 2) }));
    }
  }

  const editions = { '01': 'Smoke Study', '03': 'Label Detail', '05': 'Studio Light', '06': 'Label Study', '07': 'Bottle Study' };
  const caption = ideaBoard.querySelector('.idea-caption');
  const viewButtons = document.querySelectorAll('.idea-views button');
  const smallIdea = matchMedia('(max-width:800px)');
  let faceId = '01';
  function showCaption(id) {
    if (caption.dataset.artwork === id) return;
    caption.dataset.artwork = id;
    caption.textContent = projects[id][0];
    if (editions[id]) {
      const edition = document.createElement('small');
      edition.textContent = editions[id];
      caption.append(edition);
    }
  }
  ideaBoard.addEventListener('idea-face', event => {
    faceId = event.detail;
    showCaption(faceId);
  });
  function displayArtwork(id) {
    const [name, description] = projects[id];
    if (activeArtwork !== id) selectProject(id);
    ideaBoard.dispatchEvent(new CustomEvent('idea-artwork-select', {
      detail: { id, src: artworks.find(a => a.dataset.artwork === id).getAttribute('src'),
        label: editions[id] ? name + ' · ' + editions[id] : name, description }
    }));
  }
  function setIdeaView(view, chosenId) {
    if (document.body.dataset.view === view) return;
    cancelAnimationFrame(wheelFrame);
    wheelFrame = 0;
    wheelTarget = null;
    const previous = document.body.dataset.view;
    document.body.dataset.view = view;
    for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
    if (view === 'wheel') {
      const currentFace = faceId;
      measureProjectWheel();
      if (previous) {
        const row = wheelRows.find(r => r.item.dataset.artwork === currentFace && !r.item.hasAttribute('aria-hidden'));
        if (row) {
          projectWheel.scrollTop = row.middle - projectWheel.clientHeight / 2;
          lastCubeScrollTop = projectWheel.scrollTop;
          updateProjectWheel();
          if (!smallIdea.matches) displayArtwork(currentFace);
        }
      }
    } else if (previous) {
      displayArtwork(chosenId || centeredProject?.dataset.artwork || faceId);
    }
    ideaBoard.dispatchEvent(new Event('idea-view-change'));
  }
  viewButtons.forEach(button => button.addEventListener('click', () => setIdeaView(button.dataset.view)));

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

    button.addEventListener('click', () => {
      if (smallIdea.matches) {
        setIdeaView('cube', id);
        viewButtons[0].focus({preventScroll:true});
        return;
      }
      wheelTarget = null;
      projectWheel.scrollTo({
        top: item.offsetTop + (item.offsetHeight - projectWheel.clientHeight) / 2,
        behavior: reducedMotion.matches ? 'auto' : 'smooth',
      });
      displayArtwork(id);
    });
  });
  projectList.append(wheelItems);

  const firstMiddleItem = projectList.children[middleCycle * artworks.length];
  const firstNextItem = projectList.children[(middleCycle + 1) * artworks.length];
  const openingIndex = matchMedia('(min-width: 801px)').matches ? 5 % artworks.length : 0;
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
    lastCubeScrollTop = projectWheel.scrollTop;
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

  projectWheel.addEventListener('wheel', event => {
    if (event.ctrlKey || reducedMotion.matches || wheelDrag?.moved) return;
    const raw = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (!raw) return;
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
  if (typeof ResizeObserver === 'function') {
    const wheelResize = new ResizeObserver(measureProjectWheel);
    wheelResize.observe(projectWheel);
    wheelResize.observe(projectList);
  } else {
    window.addEventListener('resize', measureProjectWheel);
  }
  document.fonts?.ready.then(measureProjectWheel);
  reducedMotion.addEventListener('change', measureProjectWheel);
  ideaBoard.addEventListener('idea-cube-ready', () => {
    if (centeredProject) displayArtwork(centeredProject.dataset.artwork);
  });
  function syncIdeaLayout() {
    setIdeaView(smallIdea.matches ? 'cube' : 'wheel');
  }
  smallIdea.addEventListener('change', syncIdeaLayout);
  syncIdeaLayout();
  showCaption(faceId);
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
