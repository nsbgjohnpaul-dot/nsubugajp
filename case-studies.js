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

const caseStage = document.querySelector('.case-stage');

if (caseStage && typeof HTMLDialogElement.prototype.showModal === 'function') {
  const notes = caseStage.querySelectorAll('.case-note');
  const dialog = document.createElement('dialog');
  dialog.className = 'case-notes-dialog';
  dialog.setAttribute('aria-labelledby', 'case-notes-title');
  dialog.innerHTML = `
    <form class="case-notes-dialog-heading" method="dialog">
      <h2 id="case-notes-title">Project notes</h2>
      <button class="case-notes-close" autofocus>Close</button>
    </form>`;
  notes.forEach(note => dialog.append(note.cloneNode(true)));
  caseStage.after(dialog);

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'case-notes-toggle';
  trigger.textContent = 'Project notes';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.addEventListener('click', () => dialog.showModal());
  caseStage.append(trigger);
}
