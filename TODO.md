# ProofSiteAI — To-do

Stand: 26.06.2026

## ✅ Fertig
- PWA-Frontend (SPA, mobile-first, DE/EN)
- Sidebar: Ordner · Projekte · Ausblick
- Bottom Sheet: Auftrag öffnen, Sticky-Kopf, X-Schließen
- Fotos: Vorher/Nachher getrennt, mehrere, Thumbnails, Einzel-Löschen
- Foto-Stempel (Canvas): Datum + Adresse + GPS eingebrannt
- Auto-Download aufs Handy (lokales Backup) + "In Fotos sichern"
- Unterschrift-Pad
- Erfolgs-/Fehler-Toast
- Backend (Express :3040, nginx /api, Cloudflare SSL, pm2)
- Upload → sharp → WebP → projects/<slug>/vorher|nachher/
- doku.json speichern
- Datei-Explorer (Projekt → Phasen-Ordner → Fotos)

## 🔴 Fehlt noch — als Nächstes
- [ ] **Evidence-PDF** (Kern!) — `GET /api/doku/:slug/pdf`
      JSON allein reicht nicht. PDF mit: Projekt/Kunde/Adresse, Vorher- & Nachher-Fotos,
      Zeitstempel, GPS, Unterschrift, Notiz → revisionssicher.
      Lib: pdfkit (kein Headless-Chrome). Landet als doku.pdf im Projektordner.
- [ ] PDF im Explorer als 📕 verlinken (Backend liefert pdf bereits, sobald Datei da)
- [ ] "PDF erstellen / herunterladen"-Button im Frontend

## 🟡 Danach / Roadmap
- [ ] AWS S3 statt lokal (Server-GB begrenzt) — sharp→S3 wie Havvas
- [ ] Login-System (Rollen Bauleiter/Arbeiter)
- [ ] OTP-Verifizierung
- [ ] SharePoint / M365-Sync
- [ ] Whisper AI: Sprach-Notiz → Transkript
- [ ] Team-Verwaltung (Aufträge zuweisen)
- [ ] EXIF-Rotation am Client prüfen (Hochkant-Fotos)
- [ ] Aufträge aus echten Daten statt hartem HTML
