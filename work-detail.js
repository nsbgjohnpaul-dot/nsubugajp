(() => {
  const projects = window.workCatalog.projects;
  const id = new URLSearchParams(location.search).get('project');
  const index = Math.max(0, projects.findIndex(item => item.id === id));
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];
  const main = document.querySelector('.project-detail');
  document.title = project.title + ' | Projects';
  main.querySelector('h1').textContent = project.title;
  main.querySelector('.project-client').textContent = project.client;
  main.querySelector('.back-projects').href = 'work.html#work-' + String(index + 1).padStart(2, '0');
  const credit = main.querySelector('.project-source');
  if (project.source) credit.href = project.source;
  else credit.remove();
  const forward = main.querySelector('.project-next');
  forward.href = next.href;
  forward.textContent = 'Next project — ' + next.title + ' ↗';
  const grid = main.querySelector('.project-media');
  const sources = window.workMedia[project.id] || project.images;
  const hero = sources.find(item => item.src) || project.hero || project.images[0];
  const items = [hero, ...sources.filter(item => item !== hero)];
  const seen = new Set();
  for (const item of items) {
    const src = item.src || item;
    const video = src.endsWith('.mp4');
    const key = video ? src.split('/').pop().slice(17) : src;
    if (seen.has(key)) continue;
    seen.add(key);
    const media = document.createElement(video ? 'video' : 'img');
    if (video) {
      media.controls = true;
      media.playsInline = true;
      media.preload = 'none';
      media.poster = project.images[0];
      media.setAttribute('aria-label', project.title + ' video');
    } else {
      media.alt = project.title + ' — ' + project.client;
      if (item === hero) media.className = 'case-hero';
      else media.loading = 'lazy';
      if (item.width && item.height) {
        media.width = item.width;
        media.height = item.height;
        if (item.width > item.height * 1.35) media.classList.add('wide');
      }
    }
    media.src = src;
    grid.append(media);
  }
})();
