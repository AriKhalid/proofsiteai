# ProofSiteAI — Tamper-Proof Site Documentation

A mobile-first PWA for trades & construction: capture **before/after** photos, burn **GPS coordinates, address and timestamp directly into the image**, collect a customer **signature**, and export a revision-proof **evidence PDF**.

> Built in ~3 hours at a hackathon at the **University of Siegen**. No framework — vanilla JS, modular.

**🔗 Live demo:** [www.mundis.online](https://www.mundis.online) — a personal test domain I use for experimenting. Best viewed on a phone: the app is **mobile-first** and designed for on-site use.

---

## Why

A tradesperson needs to *prove* work was done — for billing, for the customer, for disputes. A normal photo can be backdated or faked. ProofSiteAI stamps the proof into the pixels and bundles it into a signed PDF.

## How it works

1. **Photo capture** — before/after phases, multiple photos each
2. **Canvas stamping** (`js/stamp.js`) — date, address and GPS burned into the photo at capture time
3. **Signature pad** (`js/signature.js`) — customer signs on the phone
4. **Image pipeline** — `sharp` applies EXIF rotation, resizes, converts to WebP (quality 80)
5. **Evidence PDF** (`pdfkit`) — project info, before/after photos, timestamps, note and signature in one A4 document, saved per project
6. **File explorer** — project → phase folders → photos

## Tech

**Frontend** — Vanilla JS (PWA, mobile-first, DE/EN i18n), HTML5 Canvas, no framework  
**Backend** — `Node.js` · `Express 5` · `sharp` (image processing) · `pdfkit` (PDF) · `multer` (uploads) · `helmet`

| File | Responsibility |
|---|---|
| `js/stamp.js` | Canvas — burn GPS / date / address into photo |
| `js/signature.js` | Canvas signature capture |
| `js/i18n.js` | DE/EN localization |
| `js/folders.js` / `js/sheet.js` | File explorer & bottom-sheet UI |
| `backend/server.js` | Upload → sharp → WebP, doku JSON, evidence-PDF generation |

## Run

```bash
cd backend
npm install
node server.js   # http://127.0.0.1:3040
```

Serve `frontend/` as static files (or behind nginx) and point its API base at the backend.

## Notes

Upload/write endpoints ship behind a `READ_ONLY` flag in `server.js` (set to `false` to enable saving). Stored photos and generated documents are git-ignored.

## Roadmap

S3 storage · role-based login (site manager / worker) · OTP · voice-note transcription (Whisper) · team task assignment
