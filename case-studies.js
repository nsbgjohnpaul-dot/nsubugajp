document.querySelectorAll('[data-case-artwork]').forEach(artwork => {
  const controls = artwork.querySelector('.case-artwork-controls');
  if (!controls) return;

  const picker = controls.querySelector('select');
  const figures = [...artwork.querySelectorAll('figure')];

  function showSelectedArtwork() {
    figures.forEach((figure, index) => {
      const active = index === picker.selectedIndex;
      const video = figure.querySelector('video');
      if (!active) video?.pause();
      figure.hidden = !active;
    });
  }

  picker.addEventListener('change', showSelectedArtwork);
  showSelectedArtwork();
  controls.hidden = false;
});
