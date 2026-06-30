// folders.js — Datei-Explorer (verschachtelt wie Windows)
// Ebene 0: Projekte  ->  Ebene 1: Projekt (vorher/nachher-Ordner + doku)
//                    ->  Ebene 2: Phasen-Ordner (Fotos)

(function () {
  const view = document.querySelector('.view[data-view="ordner"]');
  if (!view) return;

  const grid = view.querySelector('.explorer__grid');
  const title = view.querySelector('.explorer__title');
  const back = view.querySelector('.explorer__back');
  const search = view.querySelector('.explorer__search');

  let current = null;   // { slug, data }

  // Live-Filter: blendet Kacheln aus, deren Label nicht passt
  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    grid.querySelectorAll('.tile').forEach((t) => {
      const label = t.querySelector('.tile__label').textContent.toLowerCase();
      t.style.display = label.includes(q) ? '' : 'none';
    });
  });

  function tile({ icon, thumb, label, sub, href, onClick }) {
    const el = document.createElement(href ? 'a' : 'div');
    el.className = 'tile';
    if (href) { el.href = href; el.target = '_blank'; el.rel = 'noopener'; }
    if (onClick) el.addEventListener('click', onClick);
    const visual = thumb
      ? `<img class="tile__thumb" src="${thumb}" alt="">`
      : `<div class="tile__icon">${icon}</div>`;
    el.innerHTML = `${visual}<div class="tile__label">${label}${sub ? `<br><span class="tile__sub">${sub}</span>` : ''}</div>`;
    return el;
  }

  function setBar(text, showBack) {
    title.textContent = text;
    back.hidden = !showBack;
    if (search) search.value = '';   // Filter bei Navigation zurücksetzen
  }

  function loading() { grid.innerHTML = '<p class="explorer__empty">Lädt…</p>'; }
  function error() { grid.innerHTML = '<p class="explorer__empty">Fehler beim Laden.</p>'; }

  // Ebene 0: Projekte
  async function showProjects() {
    current = null;
    setBar('Ordner', false);
    loading();
    try {
      const { projects } = await (await fetch('/api/projects')).json();
      grid.innerHTML = '';
      if (!projects.length) {
        grid.innerHTML = '<p class="explorer__empty">Noch keine Projekte gespeichert.</p>';
        return;
      }
      projects.forEach((p) => {
        grid.appendChild(tile({
          icon: '📁', label: p.slug, sub: `${p.fotos} Foto(s)`,
          onClick: () => openProject(p.slug),
        }));
      });
    } catch (e) { error(); }
  }

  // Ebene 1: ein Projekt (Phasen-Ordner + Doku)
  async function openProject(slug) {
    loading();
    setBar(slug, true);
    try {
      const data = await (await fetch('/api/projects/' + encodeURIComponent(slug))).json();
      current = { slug, data };
      renderProject();
    } catch (e) { error(); }
  }

  function renderProject() {
    const { slug, data } = current;
    setBar(slug, true);
    grid.innerHTML = '';

    ['vorher', 'nachher'].forEach((phase) => {
      const count = (data.phases[phase] || []).length;
      grid.appendChild(tile({
        icon: '📁', label: phase, sub: `${count} Foto(s)`,
        onClick: () => showPhase(phase),
      }));
    });

    if (data.doku) {
      grid.appendChild(tile({
        icon: '📄', label: 'doku.json',
        onClick: () => alert(JSON.stringify(data.doku, null, 2)),
      }));
    }
    // PDF immer erzeugbar (on-demand, frisch aus aktuellen Fotos)
    grid.appendChild(tile({
      icon: '📕', label: 'doku.pdf',
      href: '/api/doku/' + encodeURIComponent(slug) + '/pdf',
    }));
  }

  // Ebene 2: Fotos einer Phase
  function showPhase(phase) {
    const urls = current.data.phases[phase] || [];
    setBar(`${current.slug} / ${phase}`, true);
    grid.innerHTML = '';
    if (!urls.length) {
      grid.innerHTML = '<p class="explorer__empty">Keine Fotos.</p>';
      return;
    }
    urls.forEach((url) => {
      grid.appendChild(tile({ thumb: url, label: url.split('/').pop(), href: url }));
    });
  }

  // Zurück: Phase -> Projekt -> Wurzel
  back.addEventListener('click', () => {
    if (title.textContent.includes(' / ')) renderProject();   // Phase -> Projekt
    else showProjects();                                      // Projekt -> Wurzel
  });

  document.querySelector('.nav-item[data-view="ordner"]').addEventListener('click', showProjects);
})();
