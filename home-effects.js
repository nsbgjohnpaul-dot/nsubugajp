const homeMenu = document.querySelector('.home-menu');
const homeMenuToggle = document.querySelector('.home-menu-toggle[aria-controls="home-menu"]');

if (homeMenu && homeMenuToggle) {
  const desktop = matchMedia('(min-width: 801px)');
  homeMenuToggle.addEventListener('click', () => {
    homeMenu.showModal();
    homeMenuToggle.setAttribute('aria-expanded', 'true');
  });
  homeMenu.addEventListener('close', () => {
    homeMenuToggle.setAttribute('aria-expanded', 'false');
    const toggle = desktop.matches ? homeMenuToggle : document.querySelector('.home-menu-launch');
    toggle?.focus();
  });
  homeMenu.addEventListener('click', event => {
    if (event.target === homeMenu) homeMenu.close();
  });
  desktop.addEventListener('change', event => {
    if (!event.matches && homeMenu.open) homeMenu.close();
  });
}
