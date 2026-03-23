import { api, formatDate, buildSrcdoc } from './utils.js';

function escHtml(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

async function init() {
  const container = document.getElementById('gallery-container');

  let items;
  try {
    items = await api('GET', '/api/gallery');
  } catch (err) {
    container.innerHTML = `<div class="page"><p class="muted">could not load gallery: ${escHtml(err.message)}</p></div>`;
    return;
  }

  if (items.length === 0) {
    container.innerHTML = `<div class="page"><p class="muted">no animations published yet. <a href="/">start one →</a></p></div>`;
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'gallery-grid';

  items.forEach(item => {
    const card = document.createElement('a');
    card.className = 'gallery-card';
    card.href = `/animation/${item.id}`;

    const iframe = document.createElement('iframe');
    iframe.className = 'gallery-card-preview';
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('title', escHtml(item.name));
    // srcdoc set lazily by IntersectionObserver

    const meta = document.createElement('div');
    meta.className = 'gallery-card-meta';
    meta.innerHTML = `
      <div class="gallery-card-name">${escHtml(item.name)}</div>
      <div class="gallery-card-detail">
        ${item.author_name ? escHtml(item.author_name) + ' · ' : ''}${item.prompt_count} prompts · ${formatDate(item.published_at)}
      </div>
    `;

    card.appendChild(iframe);
    card.appendChild(meta);
    grid.appendChild(card);

    // Store animation id on iframe for lazy loading
    iframe.dataset.animId = item.id;
  });

  container.innerHTML = '';
  container.appendChild(grid);

  // Lazy-load iframe content as cards scroll into view
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const iframe = entry.target;
        if (!iframe.dataset.loaded) {
          loadIframe(iframe);
          iframe.dataset.loaded = '1';
          observer.unobserve(iframe);
        }
      }
    });
  }, { rootMargin: '100px' });

  grid.querySelectorAll('iframe[data-anim-id]').forEach(iframe => {
    observer.observe(iframe);
  });
}

async function loadIframe(iframe) {
  try {
    const anim = await api('GET', `/api/animations/${iframe.dataset.animId}`);
    if (anim.current_code) {
      iframe.srcdoc = buildSrcdoc(anim.current_code);
    }
  } catch { /* leave blank */ }
}

init();
