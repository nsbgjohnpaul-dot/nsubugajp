(() => {
  const stage = document.querySelector('.idea-cube-stage');
  const scene = stage.querySelector('.idea-cube-scene');
  const cube = stage.querySelector('.idea-cube');
  const defaultLabel = scene.getAttribute('aria-label');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobileCube = matchMedia('(max-width: 800px)');
  const artworks = document.querySelector('.idea-artworks').content;
  const axes = ['X', 'Y', 'Z'];
  const signs = [-1, 1];
  const bevel = .05;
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
      const source = `url("${side.image}")`;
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
  const artworkOpeningTurns = [...openingTurns.slice(0, 6), openingTurns[7], openingTurns[10]];
  const artworkClosingTurns = artworkOpeningTurns.slice().reverse()
    .map(([axis, slice, direction]) => [axis, slice, -direction]);
  // The two opposite layers commute, so the first closing move can use the other layer.
  const artworkTurns = [
    ...artworkOpeningTurns, artworkClosingTurns[1], artworkClosingTurns[0], ...artworkClosingTurns.slice(2),
  ];
  const artworkCycleDuration = artworkTurns.length * turnInterval;
  const artworkShuffleDuration = 1800;
  let turnIndex = -1;
  let moving = [];

  function turnAt(index) {
    const sequence = pendingArtwork ? artworkTurns : turns;
    return sequence[((index % sequence.length) + sequence.length) % sequence.length];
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
    const duration = pendingArtwork ? artworkCycleDuration : cycleDuration;
    const phase = time / duration * 2 * Math.PI;
    const x = -24 + 7 * Math.sin(phase + .4);
    const y = -32 + 35 * Math.sin(phase);
    const z = -20 + 6 * Math.sin(phase + .9);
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
  let shuffleTarget = 0;
  let shuffleFrame = 0;
  let lastShuffleFrame = 0;
  let lastScrollTime = -Infinity;
  let scrollDistance = 0;
  let selected = false;
  let pendingArtwork;
  let presentation;
  const board = stage.closest('.idea-board');
  let drag;
  function rotateCube(x, y) {
    if (pendingArtwork) return;
    stopShuffle();
    presentation?.cancel();
    const current = new DOMMatrix(cube.style.transform);
    cube.style.transform = new DOMMatrix().rotateSelf(x, y).multiplySelf(current).toString();
  }

  stage.addEventListener('pointerdown', event => {
    if (!mobileCube.matches || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, touch: event.pointerType === 'touch' };
    stage.setPointerCapture(event.pointerId);
    stage.setAttribute('data-dragging', '');
  });

  stage.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const x = event.clientX - drag.x;
    const y = drag.y - event.clientY;
    if (drag.touch && Math.abs(y) >= Math.abs(x)) return;
    rotateCube(drag.touch ? 0 : y * .55, x * .55);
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
    if (!mobileCube.matches || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      stepArtwork(event.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    const rotation = { ArrowLeft: [0, -15], ArrowRight: [0, 15] }[event.key];
    if (!rotation) return;
    event.preventDefault();
    rotateCube(...rotation);
  });

  function updateCubeControls() {
    if (mobileCube.matches) {
      stage.tabIndex = 0;
      stage.setAttribute('aria-description', 'Swipe vertically or use the up and down arrow keys to browse projects. Drag sideways or use the left and right arrow keys to rotate the cube.');
    } else {
      if (drag && stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id);
      drag = undefined;
      stage.removeAttribute('data-dragging');
      stage.removeAttribute('tabindex');
      stage.removeAttribute('aria-description');
    }
  }

  function stopShuffle() {
    cancelAnimationFrame(shuffleFrame);
    shuffleFrame = 0;
    lastScrollTime = -Infinity;
  }

  function animateShuffle(now) {
    const step = Math.min(now - lastShuffleFrame, 50);
    const previousElapsed = elapsed;
    const speed = pendingArtwork ? artworkCycleDuration / artworkShuffleDuration : 2.5;
    elapsed = Math.min(shuffleTarget, elapsed + step * speed);
    lastShuffleFrame = now;
    pose(elapsed);
    const midpoint = shuffleTarget - artworkCycleDuration / 2;
    if (pendingArtwork && previousElapsed < midpoint && elapsed >= midpoint) {
      setFrontArtwork(pendingArtwork);
    }
    shuffleFrame = elapsed < shuffleTarget ? requestAnimationFrame(animateShuffle) : 0;
    if (!shuffleFrame && pendingArtwork) showArtwork(pendingArtwork);
  }

  function shuffleOnScroll(pixels) {
    if (!pixels || reducedMotion.matches || drag) return;
    const now = performance.now();
    if (now - lastScrollTime > 140) scrollDistance = 96;
    else scrollDistance += Math.abs(pixels);
    lastScrollTime = now;
    if (scrollDistance < 96) return;
    scrollDistance = 0;

    presentation?.cancel();
    const nextTurn = (Math.floor(elapsed / turnInterval) + 1) * turnInterval;
    shuffleTarget = shuffleFrame ? nextTurn + turnInterval : nextTurn;
    if (!shuffleFrame) {
      lastShuffleFrame = now;
      shuffleFrame = requestAnimationFrame(animateShuffle);
    }
  }

  board.addEventListener('idea-wheel-move', ({ detail }) => shuffleOnScroll(detail));

  function stepArtwork(direction) {
    board.dispatchEvent(new CustomEvent('idea-artwork-step', { detail: direction }));
  }

  let swipe;
  document.addEventListener('touchstart', event => {
    swipe = undefined;
    if (!mobileCube.matches || event.touches.length !== 1) return;
    const touch = event.touches[0];
    swipe = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
  }, { passive: true });

  function checkSwipe(event) {
    if (!swipe || !mobileCube.matches) return;
    const touch = Array.from(event.changedTouches).find(item => item.identifier === swipe.id);
    if (!touch) return;
    const x = touch.clientX - swipe.x;
    const y = swipe.y - touch.clientY;
    if (Math.abs(y) < 36 || Math.abs(y) <= Math.abs(x)) return;
    swipe = undefined;
    stepArtwork(Math.sign(y));
  }

  document.addEventListener('touchmove', checkSwipe, { passive: true });
  document.addEventListener('touchend', event => {
    checkSwipe(event);
    swipe = undefined;
  }, { passive: true });
  document.addEventListener('touchcancel', () => { swipe = undefined; }, { passive: true });

  let lastWheelTime = -Infinity;
  let lastWheelDirection = 0;
  document.addEventListener('wheel', event => {
    if (!mobileCube.matches || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const direction = Math.sign(event.deltaY);
    if (event.timeStamp - lastWheelTime > 140 || direction !== lastWheelDirection) stepArtwork(direction);
    lastWheelTime = event.timeStamp;
    lastWheelDirection = direction;
  }, { passive: true });

  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    if (pendingArtwork) showArtwork(pendingArtwork);
    else stopShuffle();
  });

  board.addEventListener('idea-artwork-select', ({ detail }) => {
    if (detail?.shuffle && !reducedMotion.matches) {
      presentation?.cancel();
      pendingArtwork = detail;
      if (!shuffleFrame) {
        // Finish a complete scramble and its inverse so the new image aligns.
        shuffleTarget = (Math.floor(elapsed / artworkCycleDuration) + 1) * artworkCycleDuration;
        lastShuffleFrame = performance.now();
        shuffleFrame = requestAnimationFrame(animateShuffle);
      }
      return;
    }
    showArtwork(detail);
  });

  function setFrontArtwork(detail) {
    cube.style.setProperty('--cube-front-art', `url("${detail.src}")`);
  }

  function showArtwork(detail) {
    const wasShuffling = Boolean(pendingArtwork);
    pendingArtwork = undefined;
    const wasSelected = selected;
    const from = getComputedStyle(cube).transform;
    presentation?.cancel();
    stopShuffle();
    selected = Boolean(detail);
    cube.toggleAttribute('data-artwork-selected', selected);
    if (!selected) {
      cube.style.removeProperty('--cube-front-art');
      scene.setAttribute('aria-label', defaultLabel);
      pose(elapsed);
      return;
    }

    if (!wasShuffling || elapsed !== shuffleTarget) {
      for (const piece of cubies) {
        piece.position = piece.initialPosition;
        piece.orientation = new DOMMatrix();
        placePiece(piece);
        piece.element.style.rotate = '';
      }
    }
    elapsed = 0;
    turnIndex = -1;
    moving = [];
    setFrontArtwork(detail);
    scene.setAttribute('aria-label', `${detail.label}. ${detail.description}`);
    const to = 'rotateX(-8deg) rotateY(-10deg)';
    cube.style.transform = to;
    if ((!wasSelected || wasShuffling) && !reducedMotion.matches) {
      presentation = cube.animate([{ transform: from }, { transform: to }], {
        duration: 450,
        easing: 'ease-out',
      });
    }
  }

  pose(0);
  cube.append(cubePieces);
  mobileCube.addEventListener('change', () => {
    updateCubeControls();
    if (mobileCube.matches) stepArtwork(0);
    else showArtwork(null);
  });
  updateCubeControls();
  if (mobileCube.matches) stepArtwork(0);
})();
