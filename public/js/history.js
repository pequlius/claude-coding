import { api, formatDate } from './utils.js';

function escHtml(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

async function init() {
  const view = document.getElementById('history-view');
  // URL: /animation/:id/history
  const parts = window.location.pathname.split('/').filter(Boolean);
  const id = parts[1] ?? null;

  if (!id) {
    view.innerHTML = '<p class="muted">invalid URL.</p>';
    return;
  }

  let data;
  try {
    data = await api('GET', `/api/animations/${id}/history`);
  } catch {
    view.innerHTML = '<p class="muted">not found. <a href="/gallery">browse gallery →</a></p>';
    return;
  }

  const { animation, prompts } = data;
  const title = animation.name ? escHtml(animation.name) : 'untitled';
  document.title = `history: ${animation.name ?? 'untitled'} — 100 prompts`;

  if (prompts.length === 0) {
    view.innerHTML = `
      <p class="muted" style="margin-bottom:1.5rem;">← <a href="/animation/${escHtml(id)}">${title}</a></p>
      <p class="muted">no prompts recorded yet.</p>
    `;
    return;
  }

  const entries = prompts.map(p => `
    <div class="history-entry">
      <div class="history-entry-num">#${p.prompt_number} · ${formatDate(p.created_at)}</div>
      <div class="history-entry-text">${escHtml(p.prompt_text)}</div>
    </div>
  `).join('');

  view.innerHTML = `
    <p class="muted" style="margin-bottom:0.3rem; font-size:0.85em;">prompt history</p>
    <h1 style="margin-bottom:0.3rem;">${title}</h1>
    <p class="muted" style="font-size:0.9em; margin-bottom:2rem;">
      ${animation.prompt_count} prompts ·
      <a href="/animation/${escHtml(id)}">view animation →</a>
    </p>
    ${entries}
  `;
}

init();
