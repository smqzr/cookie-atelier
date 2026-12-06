// COOKIE ATELIER — glaseado y dibujo
(() => {
  'use strict';
  const canvas = document.getElementById('cookieCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const asset = (file) => new URL('./' + file, document.baseURI).href;

  const cookieFiles = {
    circle: 'circle.png', heart: 'heart.png', star: 'star.png',
    gingerbread: 'gingerbread.png', snowman: 'snowman.png',
    tree: 'tree.png', candy: 'candy.png'
  };
  const state = {
    shape: 'circle', color: '#e9a8b6', brush: 12,
    strokes: [], activeStroke: null, undo: [], cookieRect: null
  };
  const images = {};
  const mask = document.createElement('canvas');
  mask.width = canvas.width;
  mask.height = canvas.height;
  const maskCtx = mask.getContext('2d');

  function showTip(message) {
    const tip = $('#tipText');
    if (tip) tip.textContent = message;
  }
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('No se pudo cargar: ' + src));
      image.src = src;
    });
  }
  function imageRect(image) {
    const scale = Math.min(540 / image.width, 540 / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    return { x: (canvas.width - width) / 2, y: (canvas.height - height) / 2, width, height };
  }
  function refreshMask() {
    maskCtx.clearRect(0, 0, mask.width, mask.height);
    const image = images[state.shape];
    if (!image) { state.cookieRect = null; return; }
    const rect = imageRect(image);
    state.cookieRect = rect;
    maskCtx.drawImage(image, rect.x, rect.y, rect.width, rect.height);
  }
  function isInsideCookie(x, y) {
    const r = state.cookieRect;
    return !!r && x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height;
  }
  function drawCookie() {
    const image = images[state.shape];
    if (!image) {
      ctx.save(); ctx.fillStyle = '#9b7563'; ctx.textAlign = 'center';
      ctx.font = '18px sans-serif'; ctx.fillText('Cargando galleta…', canvas.width / 2, canvas.height / 2); ctx.restore();
      return;
    }
    const r = imageRect(image);
    ctx.save(); ctx.shadowColor = 'rgba(75, 48, 31, .20)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
    ctx.drawImage(image, r.x, r.y, r.width, r.height); ctx.restore();
  }
  function drawIcing() {
    const layer = document.createElement('canvas');
    layer.width = canvas.width; layer.height = canvas.height;
    const paint = layer.getContext('2d');
    for (const stroke of state.strokes) {
      if (!stroke.points.length) continue;
      paint.beginPath(); paint.strokeStyle = stroke.color; paint.fillStyle = stroke.color;
      paint.lineWidth = stroke.size; paint.lineCap = 'round'; paint.lineJoin = 'round';
      paint.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) paint.lineTo(stroke.points[i].x, stroke.points[i].y);
      if (stroke.points.length === 1) {
        paint.arc(stroke.points[0].x, stroke.points[0].y, stroke.size / 2, 0, Math.PI * 2);
        paint.fill();
      } else paint.stroke();
    }
    paint.globalCompositeOperation = 'destination-in';
    paint.drawImage(mask, 0, 0);
    ctx.drawImage(layer, 0, 0);
  }
  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawCookie();
    if (images[state.shape]) drawIcing();
  }
  function snapshot() {
    state.undo.push(JSON.stringify(state.strokes));
    if (state.undo.length > 60) state.undo.shift();
  }
  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (!images[state.shape]) return;
    const point = pointerPosition(event);
    if (!isInsideCookie(point.x, point.y)) return;
    canvas.setPointerCapture(event.pointerId);
    snapshot();
    state.activeStroke = { color: state.color, size: state.brush, points: [point] };
    state.strokes.push(state.activeStroke);
    render();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!state.activeStroke) return;
    const point = pointerPosition(event);
    if (isInsideCookie(point.x, point.y)) {
      state.activeStroke.points.push(point);
      render();
    }
  });
  const finishStroke = () => { state.activeStroke = null; };
  canvas.addEventListener('pointerup', finishStroke);
  canvas.addEventListener('pointercancel', finishStroke);
  canvas.addEventListener('lostpointercapture', finishStroke);

  $$('.shape-choice').forEach((button) => button.addEventListener('click', () => {
    const shape = button.dataset.shape;
    if (!images[shape]) return;
    state.shape = shape; state.strokes = []; state.undo = [];
    $$('.shape-choice').forEach((item) => item.classList.toggle('active', item === button));
    refreshMask(); render();
    showTip('Tu galleta está lista. ¡A decorar!');
  }));
  $$('.swatch').forEach((button) => button.addEventListener('click', () => {
    state.color = button.dataset.color;
    $$('.swatch').forEach((item) => item.classList.toggle('active', item === button));
    if ($('#customColor')) $('#customColor').value = state.color;
  }));
  $('#customColor')?.addEventListener('input', (event) => {
    state.color = event.target.value;
    $$('.swatch').forEach((item) => item.classList.remove('active'));
  });
  $('#brushSize')?.addEventListener('input', (event) => {
    state.brush = Number(event.target.value);
    $('#brushValue').textContent = state.brush + ' px';
  });
  $('#undoButton')?.addEventListener('click', () => {
    if (!state.undo.length) return;
    state.strokes = JSON.parse(state.undo.pop());
    render();
  });
  $('#clearButton')?.addEventListener('click', () => {
    if (!state.strokes.length) return;
    snapshot(); state.strokes = []; render();
    showTip('Tu galleta está limpia. ¡Puedes empezar de nuevo!');
  });
  $('#saveButton')?.addEventListener('click', () => {
    if (!images[state.shape]) return;
    render();
    const link = document.createElement('a');
    link.download = 'mi-galleta-' + state.shape + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  });

  async function init() {
    showTip('Preparando las galletas…');
    const results = await Promise.all(Object.entries(cookieFiles).map(async ([key, file]) => {
      try { images[key] = await loadImage(asset(file)); return null; }
      catch (error) { console.error(error); return file; }
    }));
    refreshMask(); render();
    const missing = results.filter(Boolean);
    if (missing.length) showTip('No se pudieron cargar: ' + missing.join(', ') + '. Revisa que estén junto a index.html.');
    else showTip('¡Todo listo! Elige una galleta y decórala a tu gusto.');
  }
  render();
  init().catch((error) => { console.error(error); showTip('No se pudieron preparar las galletas. Revisa los archivos PNG.'); });
})();
