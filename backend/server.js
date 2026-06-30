// server.js — Baudoku Mini-Backend (Uni-Event)
// Läuft hinter nginx: mundis.online/api/ -> 127.0.0.1:3040/ (Cloudflare = SSL)
// Pro Projekt ein Ordner: projects/<slug>/fotos/*.webp + doku.json (+ doku.pdf später)

const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const multer = require('multer');
const sharp = require('sharp');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3040;
const PROJECTS_DIR = path.join(__dirname, 'projects');

// Schreibschutz: blockt Upload/Doku gegen Missbrauch. Zum Wieder-Aktivieren: false.
const READ_ONLY = true;
function blockWrites(req, res, next) {
  if (READ_ONLY) return res.status(403).json({ success: false, message: 'Speichern ist deaktiviert (Read-Only).' });
  next();
}

app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-origin' } }));
app.use(compression());
app.use(morgan('tiny'));
app.use(express.json({ limit: '2mb' }));

// Projekt-/Phasen-Namen -> sicherer Ordnername
function slugify(s) {
  return String(s || '')
    .toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'projekt';
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files allowed'), false);
  },
});

// Health-Check
app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'baudoku-api', time: new Date().toISOString() });
});

// Foto-Upload: Felder "projekt", "phase" + Dateien "images"
app.post('/upload', blockWrites, upload.array('images', 20), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0)
      return res.status(400).json({ success: false, message: 'No images uploaded' });

    const slug = slugify(req.body.projekt);
    const phase = slugify(req.body.phase) || 'foto';
    const dir = path.join(PROJECTS_DIR, slug, phase);   // eigener Unterordner pro Phase
    fs.mkdirSync(dir, { recursive: true });

    // alle Fotos parallel verarbeiten (schneller bei mehreren)
    const imageUrls = await Promise.all(req.files.map(async (file, i) => {
      const buf = await sharp(file.buffer)
        .rotate()                                   // EXIF-Drehung anwenden
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();

      const name = `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}.webp`;
      fs.writeFileSync(path.join(dir, name), buf);
      return `/api/files/${slug}/${phase}/${name}`;
    }));

    res.json({ success: true, projekt: slug, imageUrls });
  } catch (err) {
    console.error('Upload-Fehler:', err);
    res.status(500).json({ success: false, message: 'Image upload failed' });
  }
});

// Doku speichern: { projekt, notiz, signatur, fotos[] } -> projects/<slug>/doku.json
app.post('/doku', blockWrites, (req, res) => {
  try {
    const slug = slugify(req.body.projekt);
    const dir = path.join(PROJECTS_DIR, slug);
    fs.mkdirSync(dir, { recursive: true });

    const record = { ...req.body, projekt: slug, savedAt: new Date().toISOString() };
    fs.writeFileSync(path.join(dir, 'doku.json'), JSON.stringify(record, null, 2));

    res.json({ success: true, projekt: slug });
  } catch (err) {
    console.error('Doku-Fehler:', err);
    res.status(500).json({ success: false, message: 'Save failed' });
  }
});

// Alle Projekte auflisten (für die Ordner-Ansicht)
app.get('/projects', (req, res) => {
  try {
    if (!fs.existsSync(PROJECTS_DIR)) return res.json({ projects: [] });
    const projects = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => {
        const slug = d.name;
        const fotos = ['vorher', 'nachher'].reduce((sum, ph) => {
          const pd = path.join(PROJECTS_DIR, slug, ph);
          return sum + (fs.existsSync(pd)
            ? fs.readdirSync(pd).filter((f) => /\.webp$/i.test(f)).length : 0);
        }, 0);
        return {
          slug,
          fotos,
          hasDoku: fs.existsSync(path.join(PROJECTS_DIR, slug, 'doku.json')),
          hasPdf: fs.existsSync(path.join(PROJECTS_DIR, slug, 'doku.pdf')),
        };
      });
    res.json({ projects });
  } catch (err) {
    console.error('Projects-Fehler:', err);
    res.status(500).json({ projects: [] });
  }
});

// Inhalt eines Projekt-Ordners
app.get('/projects/:slug', (req, res) => {
  const slug = slugify(req.params.slug);
  const dir = path.join(PROJECTS_DIR, slug);
  if (!fs.existsSync(dir)) return res.status(404).json({ success: false });

  const listWebp = (phase) => {
    const pd = path.join(dir, phase);
    return fs.existsSync(pd)
      ? fs.readdirSync(pd).filter((f) => /\.webp$/i.test(f)).map((f) => `/api/files/${slug}/${phase}/${f}`)
      : [];
  };
  const phases = { vorher: listWebp('vorher'), nachher: listWebp('nachher') };

  let doku = null;
  const dokuPath = path.join(dir, 'doku.json');
  if (fs.existsSync(dokuPath)) {
    try { doku = JSON.parse(fs.readFileSync(dokuPath, 'utf8')); } catch (e) { /* ignore */ }
  }
  const pdf = fs.existsSync(path.join(dir, 'doku.pdf')) ? `/api/files/${slug}/doku.pdf` : null;

  res.json({ success: true, slug, phases, doku, pdf });
});

// Evidence-PDF erzeugen (on-demand) -> streamt + speichert doku.pdf im Projektordner
app.get('/doku/:slug/pdf', async (req, res) => {
  const slug = slugify(req.params.slug);
  const dir = path.join(PROJECTS_DIR, slug);
  if (!fs.existsSync(dir)) return res.status(404).send('Projekt nicht gefunden');

  let doku = {};
  const dp = path.join(dir, 'doku.json');
  if (fs.existsSync(dp)) { try { doku = JSON.parse(fs.readFileSync(dp, 'utf8')); } catch (e) { /* ignore */ } }

  const listWebp = (phase) => {
    const pd = path.join(dir, phase);
    return fs.existsSync(pd)
      ? fs.readdirSync(pd).filter((f) => /\.webp$/i.test(f)).map((f) => path.join(pd, f)) : [];
  };
  const vorher = listWebp('vorher');
  const nachher = listWebp('nachher');

  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  doc.pipe(fs.createWriteStream(path.join(dir, 'doku.pdf')));   // im Ordner sichern
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${slug}.pdf"`);
  doc.pipe(res);                                                // an Browser streamen

  const W = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const bottom = doc.page.height - doc.page.margins.bottom;

  // Kopf
  doc.fontSize(20).fillColor('#111').text('ProofSiteAI — Baudokumentation');
  doc.moveDown(0.3);
  doc.fontSize(11).fillColor('#555');
  doc.text(`Projekt: ${slug}`);
  doc.text(`PDF erstellt: ${new Date().toLocaleString('de-DE')}`);
  if (doku.savedAt) doc.text(`Doku gespeichert: ${new Date(doku.savedAt).toLocaleString('de-DE')}`);
  if (doku.notiz) {
    doc.moveDown(0.6).fillColor('#111').fontSize(12).text('Notiz:', { underline: true });
    doc.fontSize(11).fillColor('#333').text(doku.notiz);
  }

  // Fotos
  async function section(label, files) {
    if (!files.length) return;
    doc.moveDown(0.8).fillColor('#111').fontSize(14).text(label, { underline: true });
    doc.moveDown(0.3);
    for (const f of files) {
      const jpg = await sharp(f).jpeg({ quality: 85 }).toBuffer();
      if (doc.y + 320 > bottom) doc.addPage();
      doc.image(jpg, { fit: [W, 300], align: 'center' });
      doc.moveDown(0.5);
    }
  }
  await section('Vorher', vorher);
  await section('Nachher', nachher);

  // Unterschrift
  if (typeof doku.signatur === 'string' && doku.signatur.startsWith('data:image')) {
    try {
      const buf = Buffer.from(doku.signatur.split(',')[1], 'base64');
      if (doc.y + 140 > bottom) doc.addPage();
      doc.moveDown(0.8).fillColor('#111').fontSize(14).text('Unterschrift:', { underline: true });
      doc.image(buf, { fit: [220, 110] });
    } catch (e) { /* ignore */ }
  }

  doc.end();
});

// Gespeicherte Dateien ausliefern (WebPs + PDF)
app.use('/files', express.static(PROJECTS_DIR));

app.listen(PORT, '127.0.0.1', () => {
  console.log(`✅ baudoku-api läuft auf http://127.0.0.1:${PORT}`);
});
