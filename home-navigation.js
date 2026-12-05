const scene = document.querySelector('.home-scene');
const navigation = scene.querySelector('.home-navigation');
const board = scene.querySelector('.home-board');
const bullseye = board.lastElementChild;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let activeThrow;

navigation.querySelectorAll('[data-dart-tip]').forEach(homeDartModels.mount);

function resetThrow() {
  if (!activeThrow) return;
  activeThrow.dart.remove();
  activeThrow.cover?.remove();
  activeThrow.expansion?.cancel();
  activeThrow.source.style.removeProperty('visibility');
  activeThrow.link.classList.remove('is-throwing');
  activeThrow = undefined;
}

window.addEventListener('pageshow', resetThrow);

navigation.addEventListener('click', async (event) => {
  const link = event.target.closest('.home-destination');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      reducedMotion.matches || typeof Element.prototype.animate !== 'function') return;

  const source = link.querySelector('[data-dart-tip]');
  const pose = getComputedStyle(source);
  const linkBounds = link.getBoundingClientRect();
  const start = {
    left: linkBounds.left + parseFloat(pose.left),
    top: linkBounds.top + parseFloat(pose.top),
    width: parseFloat(pose.width),
    height: parseFloat(pose.height),
  };
  const target = bullseye.getBoundingClientRect();
  if (!start.width || !start.height || !target.width || !target.height) return;

  event.preventDefault();
  if (activeThrow) return;

  const [tipX, tipY, heading] = source.dataset.dartTip.split(' ').map(Number);
  const frame = scene.getBoundingClientRect();
  const centerX = target.left + target.width / 2;
  const centerY = target.top + target.height / 2;
  const distanceX = centerX - (start.left + start.width * tipX);
  const distanceY = centerY - (start.top + start.height * tipY);
  const direction = Math.atan2(distanceY, distanceX) * 180 / Math.PI;
  const turn = (direction - heading + 540) % 360 - 180;

  const dart = homeDartModels.copy(source);
  dart.className = 'home-dart-flight';
  Object.assign(dart.style, {
    left: `${start.left - frame.left}px`,
    top: `${start.top - frame.top}px`,
    width: `${start.width}px`,
    height: `${start.height}px`,
    transformOrigin: `${tipX * 100}% ${tipY * 100}%`,
  });

  const currentThrow = { dart, source, link };
  activeThrow = currentThrow;
  scene.append(dart);
  source.style.visibility = 'hidden';
  link.classList.add('is-throwing');

  try {
    await dart.animate([
      { transform: 'translate(0px, 0px) rotate(0deg) scale(1)', offset: 0 },
      {
        transform: `translate(0px, 0px) rotate(${turn}deg) scale(1)`,
        offset: .16,
        easing: 'cubic-bezier(.55, 0, .8, .65)',
      },
      { transform: `translate(${distanceX}px, ${distanceY}px) rotate(${turn}deg) scale(.4)` },
    ], { duration: 420, fill: 'forwards' }).finished;

    if (activeThrow !== currentThrow) return;
    const cover = document.createElement('div');
    cover.className = 'home-transition-cover';
    cover.setAttribute('aria-hidden', 'true');
    document.body.append(cover);
    currentThrow.cover = cover;

    const zoomDuration = 560;
    cover.animate([
      { opacity: 0, offset: 0 },
      { opacity: 0, offset: .66 },
      { opacity: 1 },
    ], { duration: zoomDuration, fill: 'forwards' });
    currentThrow.expansion = board.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(8)' },
    ], { duration: zoomDuration, easing: 'cubic-bezier(.55, .05, .8, .55)', fill: 'forwards' });
    await currentThrow.expansion.finished;

    if (activeThrow !== currentThrow) return;
    sessionStorage.setItem('home-dart-transition', JSON.stringify({
      path: link.pathname,
      x: centerX / window.innerWidth * 100,
      y: centerY / window.innerHeight * 100,
      expires: Date.now() + 10000,
    }));
  } catch {
    // A canceled animation should still allow the link to open.
  }

  if (activeThrow === currentThrow) window.location.assign(link.href);
});
