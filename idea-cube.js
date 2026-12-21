(() => {
  const stage = document.querySelector('.idea-cube-stage');
  const scene = stage.querySelector('.idea-cube-scene');
  const cube = stage.querySelector('.idea-cube');
  if (typeof DOMMatrix !== 'function' || typeof DOMPoint !== 'function') return;
  const defaultLabel = scene.getAttribute('aria-label');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const cubeView = () => document.body.dataset.view === 'cube';
  const artworks = document.querySelector('.idea-artworks').content;
  const axes = ['X', 'Y', 'Z'];
  const signs = [-1, 1];
  const bevel = .06;
  const halfSide = .5;
  const inset = halfSide - bevel;
  const bevelWidth = bevel * Math.SQRT2;
  const triangleHeight = bevelWidth * Math.sqrt(3) / 2;
  const unit = axis => axes.map((_, index) => Number(index === axis));
  const scale = (vector, amount) => vector.map(value => value * amount);
  const add = (a, b) => a.map((value, index) => value + b[index]);
  const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
  const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
  const normalize = vector => scale(vector, 1 / Math.hypot(...vector));
  const lightDirection = normalize([-.55, -.85, .7]);
  const artworkSides = [
    { id: '03', normal: [-1, 0, 0], right: [0, 0, 1] },
    { id: '02', normal: [1, 0, 0], right: [0, 0, -1] },
    { id: '05', normal: [0, -1, 0], right: [1, 0, 0] },
    { id: '07', normal: [0, 1, 0], right: [1, 0, 0] },
    { id: '04', normal: [0, 0, -1], right: [-1, 0, 0] },
    { id: '01', normal: [0, 0, 1], right: [1, 0, 0] },
  ].map(side => ({
    ...side,
    down: cross(side.normal, side.right),
    image: artworks.querySelector(`[data-artwork="${side.id}"]`).getAttribute('src'),
  }));
  const openingArtwork = new Set(['01', '02', '05']);

  // Build one closed solid from six squares, twelve edge bevels and
  // eight corner triangles. All coordinates are fractions of a cubie side.
  const geometry = document.createDocumentFragment();
  const planes = [];
  function addPlane(center, right, normal, width, height, triangular = false) {
    const down = cross(normal, right);
    const face = document.createElement('div');
    face.className = triangular ? 'idea-cubie-face idea-cubie-corner' : 'idea-cubie-face';
    const orientation = new DOMMatrix([
      ...right, 0, ...down, 0, ...normal, 0, 0, 0, 0, 1,
    ]);
    const [x, y, z] = center;
    face.style.setProperty('--face-width', width);
    face.style.setProperty('--face-height', height);
    const light = dot(normal, lightDirection);
    const beveled = width < inset * 2 || height < inset * 2;
    face.style.setProperty('--shade', .07 + Math.max(0, -light) * .14);
    face.style.setProperty('--highlight', Math.max(0, light) * (beveled ? .22 : .07));
    if (beveled && !triangular) {
      // Sample a quarter-round profile from one artwork face to the next.
      const stops = [-1, -.5, 0, .5, 1].map(t => {
        const angle = t * Math.PI / 4;
        const intensity = light * Math.cos(angle) + dot(down, lightDirection) * Math.sin(angle);
        const gloss = .07 + .12 * (1 - t * t);
        return { shine: Math.max(0, intensity) * gloss, shade: .07 + Math.max(0, -intensity) * .14 };
      });
      const gradient = (rgb, key) =>
        `linear-gradient(${stops.map(stop => `rgb(${rgb} / ${stop[key]})`).join(', ')})`;
      face.style.setProperty('--cube-lighting',
        gradient('255 255 255', 'shine') + ', ' + gradient('0 0 0', 'shade'));
    }
    face.style.transform = `translate3d(calc(-50% + var(--piece) * ${x}), calc(-50% + var(--piece) * ${y}), calc(var(--piece) * ${z})) ${orientation} scale(1.004)`;
    geometry.append(face);
    const topLeft = add(center, add(scale(right, -width / 2), scale(down, -height / 2)));
    const outline = triangular ? [[.5, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]];
    const adjacent = artworkSides.filter(side => dot(normal, side.normal) > 0);
    planes.push({ topLeft, right, down, width, height, outline, adjacent });
  }

  for (const { normal, right } of artworkSides) {
    addPlane(scale(normal, halfSide), right, normal, inset * 2, inset * 2);
  }

  for (let axis = 0; axis < axes.length; axis++) {
    const right = unit((axis + 1) % axes.length);
    const alongEdge = unit(axis);
    for (const firstSign of signs) {
      for (const secondSign of signs) {
        const outward = add(scale(right, firstSign), scale(unit((axis + 2) % axes.length), secondSign));
        addPlane(scale(outward, halfSide - bevel / 2), alongEdge, normalize(outward), inset * 2, bevelWidth);
      }
    }
  }

  for (const x of signs) {
    for (const y of signs) {
      for (const z of signs) {
        const normal = normalize([x, y, z]);
        const tip = [x * inset, y * inset, z * halfSide];
        const base = [x * (halfSide - bevel / 2), y * (halfSide - bevel / 2), z * inset];
        const right = normalize([x, -y, 0]);
        const center = scale(add(tip, base), .5);
        // The tip must be above the base in the plane's local coordinates.
        const flip = dot(cross(normal, right), add(tip, scale(base, -1))) > 0;
        addPlane(center, scale(right, flip ? -1 : 1), normal, bevelWidth, triangleHeight, true);
      }
    }
  }

  function clipArtwork(outline, distance) {
    const clipped = [];
    for (let index = 0; index < outline.length; index++) {
      const start = outline[index];
      const end = outline[(index + 1) % outline.length];
      const from = distance(start);
      const to = distance(end);
      if (from >= 0) clipped.push(start);
      if ((from >= 0) !== (to >= 0)) {
        const fraction = from / (from - to);
        clipped.push(start.map((value, axis) => value + (end[axis] - value) * fraction));
      }
    }
    return clipped;
  }

  function wrapArtwork(face, plane, position) {
    const sides = plane.adjacent.filter(side => dot(position, side.normal) === 1);
    for (const [index, side] of sides.entries()) {
      // Neighboring artworks meet where their outward coordinates are equal.
      let outline = plane.outline;
      // The first image also backs the joins to prevent bright antialiasing seams.
      for (const neighbor of index ? sides : []) {
        if (neighbor === side) continue;
        const split = add(side.normal, scale(neighbor.normal, -1));
        outline = clipArtwork(outline, ([x, y]) => dot(split, add(plane.topLeft, add(
          scale(plane.right, x * plane.width), scale(plane.down, y * plane.height),
        ))));
      }

      // Invert the projection from this panel to the original artwork so
      // the bevel and flat face sample the same coordinates at their join.
      const a = dot(plane.right, side.right);
      const b = dot(plane.right, side.down);
      const c = dot(plane.down, side.right);
      const d = dot(plane.down, side.down);
      const determinant = a * d - b * c;
      const origin = add(position, plane.topLeft);
      const u = dot(origin, side.right) + 1.5;
      const v = dot(origin, side.down) + 1.5;
      const x = (c * v - d * u) / determinant;
      const y = (b * u - a * v) / determinant;

      const patch = document.createElement('div');
      patch.className = 'idea-cubie-art';
      if (index) {
        patch.style.clipPath = `polygon(${outline.map(([s, t]) => `${s * 100}% ${t * 100}%`).join(', ')})`;
      }
      const image = document.createElement('div');
      image.className = 'idea-cubie-texture';
      const source = openingArtwork.has(side.id)
        ? `url("${side.image}")`
        : `var(--cube-art-${side.id}, none)`;
      image.style.setProperty('--cube-art', side.normal[2] === 1 ? `var(--cube-front-art, ${source})` : source);
      image.style.transform = `translate(calc(var(--piece) * ${x}), calc(var(--piece) * ${y}))
        matrix(${d / determinant}, ${-b / determinant}, ${-c / determinant}, ${a / determinant}, 0, 0)`;
      patch.append(image);
      face.append(patch);
    }
    if (sides.length) face.classList.add('idea-cubie-painted');
  }

  const cubies = [];
  const cubePieces = document.createDocumentFragment();
  for (const x of [-1, 0, 1]) {
    for (const y of [-1, 0, 1]) {
      for (const z of [-1, 0, 1]) {
        if (x === 0 && y === 0 && z === 0) continue;
        const position = [x, y, z];
        const element = document.createElement('div');
        element.className = 'idea-cubie';
        const faces = geometry.cloneNode(true);
        planes.forEach((plane, index) => wrapArtwork(faces.children[index], plane, position));
        element.append(faces);
        const piece = { element, initialPosition: position, position, orientation: new DOMMatrix() };
        placePiece(piece);
        cubies.push(piece);
        cubePieces.append(element);
      }
    }
  }

  function placePiece({ element, position, orientation }) {
    const coordinates = position.map(value => `calc(var(--step) * ${value})`);
    element.style.transform = `translate3d(${coordinates.join(', ')}) ${orientation}`;
  }

  // Reverse the layer turns in the second half so the next loop starts
  // with the same puzzle state.
  const openingTurns = [
    [0, 1, 1], [0, -1, 1], [1, 0, -1], [0, -1, 1], [2, 1, -1], [0, 1, -1],
    [1, -1, 1], [2, -1, 1], [0, 0, -1], [2, -1, -1], [2, 1, 1],
  ];
  const closingTurns = openingTurns.slice().reverse().map(([axis, slice, direction]) => [axis, slice, -direction]);
  // Opposite layers on the same axis commute. Swap these pairs to avoid
  // an immediate reversal at either join while preserving loop closure.
  const turns = [
    ...openingTurns, closingTurns[1], closingTurns[0],
    ...closingTurns.slice(2, -2), closingTurns.at(-1), closingTurns.at(-2),
  ];
  const turnInterval = 750;
  const cycleDuration = turns.length * turnInterval;
  let turnIndex = -1;
  let moving = [];

  function turnAt(index) {
    return turns[((index % turns.length) + turns.length) % turns.length];
  }

  function layerAt(index) {
    const [axis, slice] = turnAt(index);
    return cubies.filter(piece => piece.position[axis] === slice);
  }

  function finishTurn(sign = 1) {
    if (!moving.length) return;
    const [axis, , direction] = turnAt(turnIndex);
    const angle = axes.map((_, index) => index === axis ? sign * direction * 90 : 0);
    const rotation = new DOMMatrix().rotateSelf(...angle);
    for (const piece of moving) {
      const point = rotation.transformPoint(new DOMPoint(...piece.position));
      piece.position = [point.x, point.y, point.z].map(Math.round);
      // Quarter turns have integer rotation matrices. Snap after each move
      // to avoid accumulating floating-point error over repeated loops.
      const orientation = rotation.multiply(piece.orientation);
      piece.orientation = new DOMMatrix(Array.from(orientation.toFloat64Array(), Math.round));
      placePiece(piece);
      piece.element.style.rotate = '';
    }
    moving = [];
  }

  function pose(time) {
    const phase = time / cycleDuration * 2 * Math.PI;
    const x = -8 - 14 * Math.sin(phase * 2);
    const y = -10 + 360 * time / cycleDuration;
    const z = -12 * Math.sin(phase);
    cube.style.transform = `rotateZ(${z}deg) rotateX(${x}deg) rotateY(${y}deg)`;

    const index = Math.floor(time / turnInterval);
    while (turnIndex < index) {
      finishTurn();
      turnIndex++;
      moving = layerAt(turnIndex);
    }
    while (turnIndex > index) {
      for (const piece of moving) piece.element.style.rotate = '';
      turnIndex--;
      moving = layerAt(turnIndex);
      finishTurn(-1);
      moving = layerAt(turnIndex);
    }
    const [axis, , direction] = turnAt(index);
    const progress = time / turnInterval - index;
    const turnProgress = progress + .25 * progress * (1 - progress);
    const eased = (1 - Math.cos(turnProgress * Math.PI)) / 2;
    const rotation = `${axes[axis].toLowerCase()} ${direction * eased * 90}deg`;
    for (const piece of moving) piece.element.style.rotate = rotation;
  }

  let elapsed = 0;
  let selectedTravel = 0;
  let selected = false;
  let presentation;
  let resumeAt = 0;
  let blendBack = false;
  const board = stage.closest('.idea-board');
  let remainingArtworkLoaded = false;
  function loadRemainingArtwork() {
    if (remainingArtworkLoaded) return;
    remainingArtworkLoaded = true;
    for (const side of artworkSides) {
      if (!openingArtwork.has(side.id)) {
        cube.style.setProperty(`--cube-art-${side.id}`, `url("${side.image}")`);
      }
    }
  }
  function scheduleRemainingArtwork() {
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(loadRemainingArtwork, { timeout: 1200 });
    } else {
      setTimeout(loadRemainingArtwork, 250);
    }
  }
  if (document.readyState === 'complete') scheduleRemainingArtwork();
  else window.addEventListener('load', scheduleRemainingArtwork, { once: true });

  let drag;
  let frontArtwork = '01';
  function reportFace(matrix) {
    const facing = side => dot(side.normal, [matrix.m13, matrix.m23, matrix.m33]);
    const face = artworkSides.reduce((best, side) => facing(side) > facing(best) ? side : best);
    const id = face.id === '01' ? frontArtwork : face.id;
    board.dispatchEvent(new CustomEvent('idea-face', { detail: id }));
  }
  function rotateCube(x, y) {
    resumeAt = performance.now() + 1800;
    blendBack = true;
    loadRemainingArtwork();
    presentation?.cancel();
    const current = new DOMMatrix(cube.style.transform);
    const rotation = new DOMMatrix().rotateSelf(x, y).multiplySelf(current);
    cube.style.transform = rotation.toString();
    reportFace(rotation);
  }

  stage.addEventListener('pointerdown', event => {
    if (!cubeView() || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    stage.setPointerCapture(event.pointerId);
    stage.setAttribute('data-dragging', '');
  });

  stage.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    rotateCube((drag.y - event.clientY) * .55, (event.clientX - drag.x) * .55);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });

  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    stage.removeAttribute('data-dragging');
  }

  stage.addEventListener('pointerup', finishDrag);
  stage.addEventListener('pointercancel', finishDrag);
  stage.addEventListener('lostpointercapture', finishDrag);

  stage.addEventListener('keydown', event => {
    if (!cubeView() || event.altKey || event.ctrlKey || event.metaKey) return;
    const rotation = { ArrowUp: [15, 0], ArrowDown: [-15, 0], ArrowLeft: [0, -15], ArrowRight: [0, 15] }[event.key];
    if (!rotation) return;
    event.preventDefault();
    rotateCube(...rotation);
  });

  function updateCubeControls() {
    if (cubeView()) {
      stage.tabIndex = 0;
      stage.setAttribute('aria-description', 'Drag or use the arrow keys to rotate the artwork cube.');
    } else {
      if (drag && stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id);
      drag = undefined;
      stage.removeAttribute('data-dragging');
      stage.removeAttribute('tabindex');
      stage.removeAttribute('aria-description');
    }
  }

  board.addEventListener('idea-view-change', updateCubeControls);
  updateCubeControls();

  board.addEventListener('idea-wheel-move', ({ detail }) => {
    if (reducedMotion.matches) return;
    loadRemainingArtwork();
    if (selected) {
      resumeAt = performance.now() + 1200;
      blendBack = true;
      presentation?.cancel();
      selectedTravel += detail;
      cube.style.transform = `rotateX(${-8 + 8 * Math.sin(selectedTravel * 3)}deg) rotateY(${-10 + 16 * Math.sin(selectedTravel * 3)}deg)`;
    } else {
      elapsed += detail * turnInterval * 3;
      pose(elapsed);
    }
  });

  board.addEventListener('idea-artwork-select', ({ detail }) => {
    const wasSelected = selected;
    const from = getComputedStyle(cube).transform;
    presentation?.cancel();
    selected = Boolean(detail);
    frontArtwork = detail?.id || '01';
    board.dispatchEvent(new CustomEvent('idea-face', { detail: frontArtwork }));
    selectedTravel = 0;
    cube.toggleAttribute('data-artwork-selected', selected);
    if (!selected) {
      cube.style.removeProperty('--cube-front-art');
      scene.setAttribute('aria-label', defaultLabel);
      pose(0);
      return;
    }

    resumeAt = performance.now() + 1800;
    blendBack = true;
    if (!wasSelected || elapsed !== 0) {
      for (const piece of cubies) {
        piece.position = piece.initialPosition;
        piece.orientation = new DOMMatrix();
        placePiece(piece);
        piece.element.style.rotate = '';
      }
      elapsed = 0;
      turnIndex = -1;
      moving = [];
    }
    cube.style.setProperty('--cube-front-art', `url("${detail.src}")`);
    scene.setAttribute('aria-label', `${detail.label}. ${detail.description}`);
    const to = 'rotateX(-8deg) rotateY(-10deg)';
    cube.style.transform = to;
    if (!wasSelected && !reducedMotion.matches) {
      presentation = cube.animate([{ transform: from }, { transform: to }], {
        duration: 450,
        easing: 'ease-out',
      });
    }
  });

  pose(0);
  cube.append(cubePieces);
  board.dispatchEvent(new Event('idea-cube-ready'));

  const mobile = matchMedia('(max-width:800px)');
  let previous = performance.now();
  function revolve(now) {
    requestAnimationFrame(revolve);
    const delta = Math.min(50, now - previous);
    previous = now;
    if (reducedMotion.matches || document.hidden || drag || now < resumeAt ||
        (mobile.matches && !cubeView())) return;
    const from = blendBack && getComputedStyle(cube).transform;
    elapsed += delta * .75;
    pose(elapsed);
    if (blendBack) {
      blendBack = false;
      presentation = cube.animate([{ transform: from }, { transform: cube.style.transform }],
        { duration: 450, easing: 'ease-out' });
    }
    if (cubeView()) reportFace(new DOMMatrix(cube.style.transform));
  }
  requestAnimationFrame(revolve);
})();
