const homeDartModels = (() => {
  const faces = [];
  const sides = 12;
  const fullTurn = Math.PI * 2;
  const cameraTilt = 46 * Math.PI / 180;
  const tiltCos = Math.cos(cameraTilt);
  const tiltSin = Math.sin(cameraTilt);
  const cameraDistance = 2.15;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const models = new Set();
  const byCanvas = new WeakMap();
  let frame = 0;

  function addFace(points, material) {
    const [a, b, c] = points;
    const u = b.map((value, i) => value - a[i]);
    const v = c.map((value, i) => value - a[i]);
    const normal = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const length = Math.hypot(...normal);
    faces.push({ points, normal: normal.map(value => value / length), material });
  }

  function lathe(profile, material) {
    const rings = profile.map(([x, radius]) => Array.from({ length: sides }, (_, i) => {
      const angle = fullTurn * i / sides;
      return [x, radius * Math.cos(angle), radius * Math.sin(angle)];
    }));
    for (let ring = 0; ring < rings.length - 1; ring++) {
      for (let i = 0; i < sides; i++) {
        const next = (i + 1) % sides;
        addFace([rings[ring][i], rings[ring][next], rings[ring + 1][next], rings[ring + 1][i]], material);
      }
    }
  }

  lathe([[-.98, .0005], [-.98, .014], [-.65, .021], [-.54, .028]], 'graphite');
  lathe([
    [-.56, .022], [-.525, .042], [-.508, .049],
    [-.48, .052], [-.46, .054], [-.32, .054],
    [-.285, .05], [-.25, .037], [-.237, .018],
  ], 'metal');
  for (let i = 0; i < 6; i++) {
    const x = -.478 + i * .029;
    lathe([[x, .054], [x + .008, .057], [x + .014, .054]], 'groove');
  }
  lathe([[-.24, .017], [-.095, .007], [0, .0005]], 'metal');

  for (let fin = 0; fin < 4; fin++) {
    const angle = fin * fullTurn / 4;
    const vane = [[-.97, .012], [-.99, .082], [-.92, .145], [-.82, .138], [-.69, .019]];
    const edge = thickness => vane.map(([x, r]) => [
      x, r * Math.cos(angle) - thickness * Math.sin(angle),
      r * Math.sin(angle) + thickness * Math.cos(angle),
    ]);
    const front = edge(.005);
    const back = edge(-.005);
    addFace(front, 'graphite');
    addFace([...back].reverse(), 'graphite');
    for (let i = 0; i < vane.length; i++) {
      const j = (i + 1) % vane.length;
      addFace([front[j], front[i], back[i], back[j]], 'groove');
    }
  }

  function draw(model, angle) {
    const { ctx, canvas, tipX, tipY, heading } = model;
    const size = canvas.width;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const directionX = Math.cos(heading);
    const directionY = Math.sin(heading);
    const polygons = [];

    for (const face of faces) {
      const [nx, ny, nz] = face.normal;
      const side = ny * cos - nz * sin;
      const rollDepth = ny * sin + nz * cos;
      const along = nx * tiltCos + rollDepth * tiltSin;
      const depth = rollDepth * tiltCos - nx * tiltSin;

      const points = face.points.map(([x, y, z]) => {
        const across = y * cos - z * sin;
        const spunDepth = y * sin + z * cos;
        const forward = x * tiltCos + spunDepth * tiltSin;
        const front = spunDepth * tiltCos - x * tiltSin;
        return [
          forward * directionX - across * directionY,
          forward * directionY + across * directionX,
          front,
        ];
      });
      const normalX = along * directionX - side * directionY;
      const normalY = along * directionY + side * directionX;
      const [x, y, z] = points[0];
      if (depth * (cameraDistance - z) - normalX * x - normalY * y <= 0) continue;

      const light = Math.max(0, -.36 * normalX - .62 * normalY + .69 * depth);
      const shade = face.material === 'metal' ? 92 + 160 * light ** 1.5
        : face.material === 'groove' ? 55 + 131 * light
        : 25 + 72 * light;
      const gray = Math.round(shade);
      polygons.push({
        points: points.map(([x, y, z]) => {
          const scale = .84 / (1 - z / cameraDistance);
          return [(tipX + x * scale) * size, (tipY + y * scale) * size];
        }),
        color: `rgb(${gray}, ${gray}, ${Math.min(255, gray + 4)})`,
        depth: points.reduce((sum, point) => sum + point[2], 0) / points.length,
      });
    }

    polygons.sort((a, b) => a.depth - b.depth);
    ctx.clearRect(0, 0, size, size);
    ctx.lineJoin = 'round';
    ctx.lineWidth = .65;
    for (const { points, color } of polygons) {
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fillStyle = ctx.strokeStyle = color;
      ctx.fill();
      ctx.stroke();
    }
    model.angle = angle;
  }

  function animate(time) {
    frame = 0;
    for (const model of models) {
      if (!model.canvas.isConnected) {
        models.delete(model);
      } else if (model.canvas.style.visibility !== 'hidden' && time - model.lastDraw >= 32) {
        draw(model, (time / 2800 + model.phase) * fullTurn);
        model.lastDraw = time;
      }
    }
    if (models.size && !still.matches) frame = requestAnimationFrame(animate);
  }

  still.addEventListener('change', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!still.matches && models.size) frame = requestAnimationFrame(animate);
  });

  function addModel(canvas, details, angle) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    const model = { ...details, canvas, ctx, lastDraw: -Infinity };
    draw(model, angle);
    byCanvas.set(canvas, model);
    models.add(model);
    if (!still.matches && !frame) frame = requestAnimationFrame(animate);
    return true;
  }

  return {
    mount(image, rollIndex) {
      const [tipX, tipY, degrees] = image.dataset.dartTip.split(' ').map(Number);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 288;
      canvas.dataset.dartTip = image.dataset.dartTip;
      canvas.setAttribute('aria-hidden', 'true');
      const phase = .08 + rollIndex * .11;
      if (addModel(canvas, { tipX, tipY, heading: degrees * Math.PI / 180, phase }, phase * fullTurn)) {
        image.replaceWith(canvas);
      }
    },
    copy(source) {
      const copy = source.cloneNode();
      const model = byCanvas.get(source);
      if (model) addModel(copy, model, model.angle);
      return copy;
    },
  };
})();
