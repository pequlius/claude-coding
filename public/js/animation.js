import { api, formatDate, buildSrcdoc } from './utils.js';

function escHtml(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

async function init() {
  const view = document.getElementById('animation-view');
  const parts = window.location.pathname.split('/').filter(Boolean);
  const id = parts[1] ?? null;

  if (!id) {
    view.innerHTML = '<p class="muted">invalid URL.</p>';
    return;
  }

  let anim;
  try {
    anim = await api('GET', `/api/animations/${id}`);
  } catch {
    view.innerHTML = '<p class="muted">animation not found. <a href="/gallery">browse gallery →</a></p>';
    return;
  }

  if (!anim.published) {
    view.innerHTML = `<p class="muted">this animation has not been published yet. <a href="/studio/${escHtml(id)}">continue working →</a></p>`;
    return;
  }

  document.title = `${anim.name} — 100 prompts`;

  const authorLine = anim.author_name ? `by ${escHtml(anim.author_name)} · ` : '';

  view.innerHTML = `
    <div class="animation-view-meta">
      <h1 class="animation-view-title">${escHtml(anim.name)}</h1>
      <p class="muted" style="font-size:0.9em;">${authorLine}${anim.prompt_count} prompts · ${formatDate(anim.published_at)}</p>
    </div>
    <iframe
      id="anim-frame"
      class="animation-view-canvas"
      sandbox="allow-scripts"
      srcdoc=""
      title="${escHtml(anim.name)}"
    ></iframe>
    <div class="animation-view-footer">
      <a href="/animation/${escHtml(id)}/history">prompt history →</a>
    </div>
  `;

  document.getElementById('anim-frame').srcdoc = buildSrcdoc(anim.current_code);
}

init();
