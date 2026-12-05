(() => {
  let arrival;
  try {
    const key = 'home-dart-transition';
    arrival = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
  } catch {
    return;
  }

  if (!arrival || arrival.path !== window.location.pathname || arrival.expires < Date.now() ||
      !Number.isFinite(arrival.x) || !Number.isFinite(arrival.y) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const root = document.documentElement;
  root.style.setProperty('--home-hit-x', `${arrival.x}%`);
  root.style.setProperty('--home-hit-y', `${arrival.y}%`);
  root.classList.add('home-transition-enter');
  root.addEventListener('animationend', (event) => {
    if (event.animationName === 'home-transition-reveal') {
      root.classList.remove('home-transition-enter');
    }
  });
})();
