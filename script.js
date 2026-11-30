const clock = document.querySelector('[data-clock]');
const clockFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Kampala',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function updateClock() {
  const time = clockFormat.format(new Date());
  if (clock.dateTime === `${time}+03:00`) return;
  clock.textContent = `EAT ${time}`;
  clock.dateTime = `${time}+03:00`;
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
// Keep About on one screen while retaining the detailed process content.
const approachLink = document.querySelector('.about-main .approach-link');
const processSection = document.querySelector('.about-main .process');
const approachDialog = document.createElement('dialog');
if (approachLink && processSection && typeof approachDialog.showModal === 'function') {
  const dialog = approachDialog;
  dialog.className = 'approach-dialog';
  dialog.setAttribute('aria-label', 'Approach and process');
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'approach-close';
  closeButton.textContent = '\u00D7';
  closeButton.setAttribute('aria-label', 'Close');
  dialog.append(closeButton, processSection);
  const contactSection = document.querySelector('.about-main > .cta');
  if (contactSection) dialog.append(contactSection);
  const approachFooter = document.querySelector('.about-main > .case-footer');
  if (approachFooter) dialog.append(approachFooter);
  document.body.append(dialog);
  approachLink.setAttribute('aria-haspopup', 'dialog');
  approachLink.addEventListener('click', (event) => {
    event.preventDefault();
    dialog.showModal();
  });
  closeButton.addEventListener('click', () => dialog.close());
  if (location.hash === '#approach') dialog.showModal();
} else if (approachLink && processSection) {
  document.documentElement.classList.add('about-inline-process');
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
    }
    if (cubeDelta) {
      ideaBoard.dispatchEvent(new CustomEvent('idea-wheel-move', { detail: cubeDelta / (radius * 2) }));
    }
  }

  const editions = { '01': 'Smoke Study', '03': 'Label Detail', '05': 'Studio Light', '06': 'Label Study', '07': 'Bottle Study' };

  const cycleCount = 5;
  const middleCycle = Math.floor(cycleCount / 2);
  const loopArtworks = Array.from({ length: cycleCount }, () => artworks).flat();
  const wheelItems = document.createDocumentFragment();
  loopArtworks.forEach((artwork, index) => {
    const isMiddleCycle = Math.floor(index / artworks.length) === middleCycle;
    const id = artwork.dataset.artwork;
    const [name, description] = projects[id];
    const label = editions[id] ? name + ' · ' + editions[id] : name;
    const item = document.createElement('li');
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
      selectProject(id);
      wheelTarget = null;
      projectWheel.scrollTo({
        top: item.offsetTop + (item.offsetHeight - projectWheel.clientHeight) / 2,
        behavior: reducedMotion.matches ? 'auto' : 'smooth',
      });
      ideaBoard.dispatchEvent(new CustomEvent('idea-artwork-select', {
        detail: activeArtwork ? { src: artwork.getAttribute('src'), label, description } : null,
      }));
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

const homeProjects = document.querySelector('[data-home-projects]');
if (homeProjects) {
  const covers = [...homeProjects.querySelectorAll('.home-project-cover')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;

  setInterval(() => {
    if (reducedMotion.matches || document.hidden) return;

    const outgoing = covers[current];
    current = (current + 1) % covers.length;
    const incoming = covers[current];
    incoming.hidden = false;
    incoming.classList.add('is-entering');
    outgoing.animate(
      [{ filter: 'brightness(1)' }, { filter: 'brightness(.62)' }],
      { duration: 780, easing: 'ease-out' }
    );
    incoming.animate(
      [
        { clipPath: 'polygon(0 0, 100% 0, 100% 0, 0 0)', transform: 'scale(1.08)' },
        { clipPath: 'polygon(0 0, 100% 0, 100% 34%, 0 77%)', transform: 'scale(1.035)', offset: .55 },
        { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', transform: 'scale(1)' },
      ],
      { duration: 780, easing: 'cubic-bezier(.25,.75,.25,1)' }
    ).onfinish = () => {
      outgoing.hidden = true;
      incoming.classList.remove('is-entering');
    };
  }, 3600);
}
