// i18n.js — einfache Sprachumschaltung (DE/EN)
// Texte mit data-i18n="key" im HTML werden hier ersetzt.

const I18N = {
  de: {
    'nav.ordner':    'Ordner',
    'nav.projekte':  'Projekte',
    'nav.roadmap':   'Ausblick',
    'ordner.title':  'Ordner',
    'ordner.body':   'Hier kommen die Ordner rein.',
    'projekte.title':'Projekte',
    'projekte.day':  'Heute · Mo, 26.06.2026',
    'card.kunde':    'Kunde:',
    'form.vorher':   'Vorher-Fotos',
    'form.nachher':  'Nachher-Fotos',
    'form.dz_hint':  'Tippen zum Aufnehmen oder Hochladen',
    'form.browse':   'Datei wählen',
    'form.notiz':    'Notiz',
    'form.sig':      'Unterschrift',
    'form.sig_clear':'Löschen',
    'form.share':    'In Fotos sichern',
    'form.save':     'Speichern',
    'search.ph':     'Suchen…',
    'roadmap.title': 'Was noch möglich ist',
    'roadmap.sub':   'Geplante Erweiterungen',
    'roadmap.stack': 'Technologie-Stack',
    'badge.planned': 'geplant',
    'badge.wip':     'in Arbeit',
    'badge.reco':    'empfohlen',
    'feat.otp.t':    'OTP-System',
    'feat.otp.d':    'Einmal-Code per SMS/E-Mail zur sicheren Verifizierung der Bauarbeiter.',
    'feat.login.t':  'Login-System',
    'feat.login.d':  'Benutzerkonten mit Rollen (Bauleiter / Arbeiter), persönliche Auftragslisten.',
    'feat.sp.t':     'SharePoint-API',
    'feat.sp.d':     'Doku automatisch ins Firmen-SharePoint / Microsoft 365 synchronisieren.',
    'feat.s3.t':     'Cloud-Speicher (AWS S3)',
    'feat.s3.d':     'Fotos in AWS S3 statt lokal — Cloud-Server haben begrenzten Speicher (GB). S3 skaliert praktisch unbegrenzt und ist günstiger pro GB.',
    'feat.pdf.t':    'Evidence-PDF',
    'feat.pdf.d':    'Beweissicheres PDF pro Projekt mit Fotos, Zeitstempel und Unterschrift.',
    'feat.whisper.t':'Sprach-Notizen (Whisper AI)',
    'feat.whisper.d':'Notiz einsprechen statt tippen — Open-Source Whisper transkribiert automatisch. Ideal mit Arbeitshandschuhen auf der Baustelle.',
    'feat.team.t':   'Team-Verwaltung',
    'feat.team.d':   'Aufträge Teams zuweisen, Termine planen, Status verfolgen.',
  },
  en: {
    'nav.ordner':    'Folders',
    'nav.projekte':  'Projects',
    'nav.roadmap':   'Roadmap',
    'ordner.title':  'Folders',
    'ordner.body':   'Folders will go here.',
    'projekte.title':'Projects',
    'projekte.day':  'Today · Mon, 06/26/2026',
    'card.kunde':    'Customer:',
    'form.vorher':   'Before photos',
    'form.nachher':  'After photos',
    'form.dz_hint':  'Tap to capture or upload',
    'form.browse':   'Browse file',
    'form.notiz':    'Note',
    'form.sig':      'Signature',
    'form.sig_clear':'Clear',
    'form.share':    'Save to Photos',
    'form.save':     'Save',
    'search.ph':     'Search…',
    'roadmap.title': "What's possible next",
    'roadmap.sub':   'Planned features',
    'roadmap.stack': 'Technology stack',
    'badge.planned': 'planned',
    'badge.wip':     'in progress',
    'badge.reco':    'recommended',
    'feat.otp.t':    'OTP system',
    'feat.otp.d':    'One-time code via SMS/email to securely verify workers.',
    'feat.login.t':  'Login system',
    'feat.login.d':  'User accounts with roles (site manager / worker), personal job lists.',
    'feat.sp.t':     'SharePoint API',
    'feat.sp.d':     'Automatically sync documentation to company SharePoint / Microsoft 365.',
    'feat.s3.t':     'Cloud storage (AWS S3)',
    'feat.s3.d':     'Photos in AWS S3 instead of local — cloud servers have limited storage (GB). S3 scales virtually unlimited and is cheaper per GB.',
    'feat.pdf.t':    'Evidence PDF',
    'feat.pdf.d':    'Tamper-evident PDF per project with photos, timestamp and signature.',
    'feat.whisper.t':'Voice notes (Whisper AI)',
    'feat.whisper.d':'Speak the note instead of typing — open-source Whisper transcribes automatically. Ideal with work gloves on site.',
    'feat.team.t':   'Team management',
    'feat.team.d':   'Assign jobs to teams, schedule appointments, track status.',
  },
};

function setLang(lang) {
  const dict = I18N[lang] || I18N.de;
  document.documentElement.lang = lang;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });

  // Platzhalter (z.B. Suchfeld)
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    const key = el.dataset.i18nPh;
    if (dict[key]) el.placeholder = dict[key];
  });

  document.querySelectorAll('.lang-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.lang === lang);
  });

  localStorage.setItem('lang', lang);
}

document.querySelectorAll('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => setLang(btn.dataset.lang));
});

// gemerkte Sprache laden (Default: de)
setLang(localStorage.getItem('lang') || 'de');
