// app.js — SPA-Navigation
// Sidebar-Buttons schalten die Views um (kein Seitenwechsel).

const items = document.querySelectorAll('.nav-item');
const views = document.querySelectorAll('.view');

items.forEach((btn) => {
  btn.addEventListener('click', () => {
    const view = btn.dataset.view;
    items.forEach((i) => i.classList.toggle('is-active', i === btn));
    views.forEach((v) => v.classList.toggle('is-active', v.dataset.view === view));
  });
});
