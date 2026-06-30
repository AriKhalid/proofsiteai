// sheet.js — Bottom Sheet öffnen/schließen
// Card-Klick füllt das Sheet mit den Auftragsdaten und fährt es hoch.
// Schließen NUR über das X (Bauarbeiter -> kein versehentliches Außen-Tippen).

const sheet = document.querySelector('.sheet');
const overlay = document.querySelector('.sheet-overlay');
const sTitle = sheet.querySelector('.sheet__title');
const sAddr = sheet.querySelector('.sheet__addr');
const sKunde = sheet.querySelector('.sheet__kunde');
const sForm = sheet.querySelector('.sheet__form');
const sClose = sheet.querySelector('.sheet__close');
const fileInputs = sheet.querySelectorAll('.sheet__form input[type="file"]');
const shareBtn = sheet.querySelector('.sheet__share');

let lastPos = null;       // letzte GPS-Position (best effort)
let currentAddr = '';     // Adresse des aktuellen Auftrags (für den Stempel)

function openSheet(data) {
  sTitle.textContent = data.name;
  sAddr.textContent = data.addr;
  sKunde.textContent = data.kunde;
  currentAddr = data.addr;
  sForm.reset();
  fileInputs.forEach(clearPhotos);
  if (window.clearSignature) window.clearSignature();
  requestGps();
  sheet.classList.add('is-open');
  overlay.classList.add('is-open');
  sheet.setAttribute('aria-hidden', 'false');
}

// GPS best-effort holen (blockt nicht; bei Ablehnung wird ohne GPS gestempelt)
function requestGps() {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(
    (p) => { lastPos = { lat: p.coords.latitude, lng: p.coords.longitude }; },
    () => {},
    { enableHighAccuracy: true, timeout: 8000 },
  );
}

function closeSheet() {
  sheet.classList.remove('is-open');
  overlay.classList.remove('is-open');
  sheet.setAttribute('aria-hidden', 'true');
}

// Card-Klicks
document.querySelectorAll('.card').forEach((card) => {
  card.addEventListener('click', () => {
    openSheet({
      name: card.querySelector('.card__name').textContent,
      addr: card.querySelector('.card__addr').textContent,
      kunde: card.querySelector('.card__kunde').textContent,
    });
  });
});

// --- Foto-Vorschau (lokal, ohne Backend) ---
// Pro Input halten wir eine Liste {file, url}. Thumbnails werden daraus gerendert,
// input.files wird synchron gehalten (DataTransfer) -> später direkt uploadbar.

function renderPreviews(input) {
  const box = input.closest('.mb-3').querySelector('.dz-previews');
  box.innerHTML = '';
  input._items.forEach((item, i) => {
    const thumb = document.createElement('div');
    thumb.className = 'dz-thumb';
    thumb.innerHTML = `<img src="${item.url}" alt=""><button type="button" class="dz-thumb__del" aria-label="Entfernen">&times;</button>`;
    thumb.querySelector('.dz-thumb__del').addEventListener('click', () => removePhoto(input, i));
    box.appendChild(thumb);
  });
}

function syncInputFiles(input) {
  const dt = new DataTransfer();
  input._items.forEach((item) => dt.items.add(item.file));
  input.files = dt.files;
}

function removePhoto(input, i) {
  URL.revokeObjectURL(input._items[i].url);
  input._items.splice(i, 1);
  syncInputFiles(input);
  renderPreviews(input);
}

function clearPhotos(input) {
  if (input._items) input._items.forEach((item) => URL.revokeObjectURL(item.url));
  input._items = [];
  input.closest('.mb-3').querySelector('.dz-previews').innerHTML = '';
}

// Stempel-Zeilen: Datum + Auftragsadresse + GPS (falls vorhanden)
function stampLines() {
  const now = new Date().toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
  const lines = [now];
  if (currentAddr) lines.push(currentAddr);
  if (lastPos) lines.push(`GPS ${lastPos.lat.toFixed(5)}, ${lastPos.lng.toFixed(5)}`);
  return lines;
}

// Auto-Download aufs Handy (lokales Backup — NICHT der Server)
function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

fileInputs.forEach((input) => {
  input._items = [];
  input.addEventListener('change', async () => {
    const picked = Array.from(input.files);   // Originale (vor dem Sync)
    for (const file of picked) {
      const blob = await stampImage(file, stampLines());
      const name = `baudoku_${Date.now()}.jpg`;
      input._items.push({ file: new File([blob], name, { type: 'image/jpeg' }), url: URL.createObjectURL(blob) });
      renderPreviews(input);
      downloadBlob(blob, name);   // ponytail: 1 Download/Foto -> bei vielen ggf. Browser-Nachfrage
    }
    syncInputFiles(input);
  });
});

// "In Fotos sichern" -> natives Teilen-Menü (Galerie)
if (!navigator.share) shareBtn.style.display = 'none';
shareBtn.addEventListener('click', async () => {
  const files = [];
  fileInputs.forEach((inp) => (inp._items || []).forEach((it) => files.push(it.file)));
  if (!files.length) return;
  try {
    if (navigator.canShare && !navigator.canShare({ files })) return;
    await navigator.share({ files, title: 'Baudoku Fotos' });
  } catch (e) { /* abgebrochen oder nicht unterstützt */ }
});

// Schließen nur per X
sClose.addEventListener('click', closeSheet);

// Kurze Toast-Meldung unten
function showToast(msg, isError = false) {
  const t = document.createElement('div');
  t.className = 'toast' + (isError ? ' toast--error' : '');
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('is-visible'));
  setTimeout(() => {
    t.classList.remove('is-visible');
    setTimeout(() => t.remove(), 300);
  }, 1800);
}

// Fotos einer Phase hochladen -> gibt die gespeicherten URLs zurück
async function uploadPhase(projekt, phase, input) {
  const items = input._items || [];
  if (!items.length) return [];
  const fd = new FormData();
  fd.append('projekt', projekt);
  fd.append('phase', phase);
  items.forEach((it) => fd.append('images', it.file));
  const res = await fetch('/api/upload', { method: 'POST', body: fd });
  const data = await res.json();
  if (!data.success) throw new Error('Upload fehlgeschlagen');
  return data.imageUrls;
}

// Speichern -> Fotos hochladen + Doku ablegen
sForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const saveBtn = sForm.querySelector('button[type="submit"]');
  const orig = saveBtn.textContent;
  saveBtn.disabled = true;
  saveBtn.textContent = 'Speichern…';
  try {
    const projekt = sTitle.textContent;
    // beide Phasen parallel hochladen (schneller)
    const entries = await Promise.all(
      Array.from(fileInputs).map(async (input) => {
        const phase = input.id.replace('foto-', '');   // vorher / nachher
        return [phase, await uploadPhase(projekt, phase, input)];
      }),
    );
    const fotos = Object.fromEntries(entries);
    const notiz = sForm.querySelector('textarea').value;
    const signatur = window.getSignature ? window.getSignature() : null;

    const res = await fetch('/api/doku', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projekt, notiz, signatur, fotos }),
    });
    const data = await res.json();
    if (!data.success) throw new Error('Doku konnte nicht gespeichert werden');

    showToast('✓ Gespeichert');
    closeSheet();
  } catch (err) {
    showToast('Fehler: ' + err.message, true);
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = orig;
  }
});
