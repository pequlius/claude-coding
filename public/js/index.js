import { $, api, formatDate, truncate } from './utils.js';

async function init() {
  // Start button
  $('btn-start').addEventListener('click', async () => {
    $('btn-start').disabled = true;
    $('start-status').textContent = 'creating session...';
    $('start-status').className = 'status-msg';
    try {
      const { id } = await api('POST', '/api/animations');
      window.location.href = `/studio/${id}`;
    } catch (err) {
      $('start-status').textContent = 'error: ' + err.message;
      $('start-status').className = 'status-msg error';
      $('btn-start').disabled = false;
    }
  });

  // Recent published list
  try {
    const gallery = await api('GET', '/api/gallery');
    const list = $('recent-list');
    if (gallery.length === 0) {
      list.innerHTML = '<li class="empty">no animations published yet.</li>';
      return;
    }
    list.innerHTML = gallery.slice(0, 5).map(a => `
      <li class="recent-item">
        <span class="recent-item-name">${escHtml(a.name)}</span>
        <span class="recent-item-author">${a.author_name ? escHtml(a.author_name) : ''}</span>
        <a class="recent-item-link" href="/animation/${a.id}">view →</a>
      </li>
    `).join('');
  } catch {
    $('recent-list').innerHTML = '<li class="empty">could not load gallery.</li>';
  }
}

function escHtml(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

init();
