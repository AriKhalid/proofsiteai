// stamp.js — brennt Zeit/Adresse/GPS als Banner ins Foto (Canvas-Overlay)
// stampImage(file, lines) -> Promise<Blob> (JPEG mit eingebranntem Text)

function stampImage(file, lines) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      const pad = Math.round(canvas.width * 0.02);
      const fontSize = Math.max(16, Math.round(canvas.width * 0.028));
      ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.textBaseline = 'bottom';

      const lineH = fontSize * 1.35;
      const bannerH = lineH * lines.length + pad;

      // halbtransparenter Balken unten
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, canvas.height - bannerH, canvas.width, bannerH);

      // Text-Zeilen
      ctx.fillStyle = '#fff';
      lines.forEach((text, i) => {
        const y = canvas.height - pad / 2 - (lines.length - 1 - i) * lineH;
        ctx.fillText(text, pad, y);
      });

      URL.revokeObjectURL(img.src);
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9);
    };
    img.src = URL.createObjectURL(file);
  });
}
