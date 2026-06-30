// signature.js — Unterschrift per Finger/Maus auf Canvas
// Exponiert window.clearSignature() und window.getSignature() (dataURL oder null).

(function () {
  const pad = document.querySelector('.sig__pad');
  if (!pad) return;

  const ctx = pad.getContext('2d');
  let drawing = false;
  let hasInk = false;

  function resize() {
    const rect = pad.getBoundingClientRect();
    pad.width = rect.width || 300;
    pad.height = 150;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111827';
  }
  resize();
  window.addEventListener('resize', resize);

  function pos(e) {
    const r = pad.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  pad.addEventListener('pointerdown', (e) => {
    drawing = true;
    hasInk = true;
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    pad.setPointerCapture(e.pointerId);
  });
  pad.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = pos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  });
  pad.addEventListener('pointerup', () => { drawing = false; });

  window.clearSignature = () => {
    ctx.clearRect(0, 0, pad.width, pad.height);
    hasInk = false;
  };

  window.getSignature = () => (hasInk ? pad.toDataURL('image/png') : null);

  document.querySelector('.sig__clear').addEventListener('click', window.clearSignature);
})();
