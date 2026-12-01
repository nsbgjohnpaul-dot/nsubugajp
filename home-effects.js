const homeMenu = document.querySelector('.home-menu');
const homeMenuToggle = document.querySelector('.home-menu-toggle');

if (homeMenu && homeMenuToggle) {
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
}
