import { $, api, truncate, buildSrcdoc } from './utils.js';

const PUBLISH_THRESHOLD = 100;

// ── State ────────────────────────────────────────────────────────────────────

let animationId = null;
let currentCode = '';
let promptCount = 0;
let isPublished = false;
let previewMode = false;   // true when viewing a historical prompt
let historyItems = [];     // { promptNumber, promptText, code }

// ── Helpers ──────────────────────────────────────────────────────────────────

function escHtml(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function renderIframe(code) {
  $('sandbox').srcdoc = buildSrcdoc(code);
}

function renderEmpty() {
  $('sandbox').srcdoc = `<!DOCTYPE html><html><body style="margin:0;background:#eeecea;display:flex;align-items:center;justify-content:center;height:100vh;font:13px/1.5 'Courier New',monospace;color:#6b6b63;">submit a prompt to begin.</body></html>`;
}

function updateProgress() {
  const pct = Math.min(promptCount, PUBLISH_THRESHOLD);
  const fill = $('progress-fill');
  $('progress-label').textContent = `prompt ${promptCount} / ${PUBLISH_THRESHOLD}`;
  fill.style.width = `${pct}%`;

  if (promptCount >= PUBLISH_THRESHOLD) {
    fill.classList.add('complete');
    $('ready-msg').classList.add('visible');
    const btn = $('btn-publish');
    btn.disabled = false;
    btn.classList.add('unlocked');
  }
}

function prependHistory(promptNumber, promptText, code) {
  historyItems.unshift({ promptNumber, promptText, code });
  renderHistorySidebar();
}

function renderHistorySidebar() {
  if (historyItems.length === 0) {
    $('history-list').innerHTML = '<div class="empty" style="padding:0.5rem 0;font-size:0.85em;">no prompts yet.</div>';
    return;
  }
  $('history-list').innerHTML = historyItems.map((item, idx) => `
    <div class="history-item${previewMode && historyItems[0] !== item && idx === activePreviewIdx ? ' active' : ''}"
         data-idx="${idx}">
      <div class="history-item-num">#${item.promptNumber}</div>
      <div class="history-item-text">${escHtml(truncate(item.promptText, 55))}</div>
    </div>
  `).join('');

  $$('.history-item').forEach(el => {
    el.addEventListener('click', () => enterPreview(Number(el.dataset.idx)));
  });
}

let activePreviewIdx = -1;

function $$(...args) {
  return [...document.querySelectorAll(...args)];
}

function enterPreview(idx) {
  const item = historyItems[idx];
  if (!item) return;
  previewMode = true;
  activePreviewIdx = idx;

  renderIframe(item.code);
  $('preview-banner').classList.add('visible');
  $('preview-banner-text').textContent =
    `viewing prompt #${item.promptNumber} — "${truncate(item.promptText, 40)}"`;

  $('prompt-input').disabled = true;
  $('btn-submit').style.display = 'none';

  // Mark active in sidebar
  $$('.history-item').forEach((el, i) => {
    el.classList.toggle('active', i === idx);
  });
}

function exitPreview() {
  previewMode = false;
  activePreviewIdx = -1;

  if (currentCode) renderIframe(currentCode);
  else renderEmpty();

  $('preview-banner').classList.remove('visible');
  $('prompt-input').disabled = false;
  $('btn-submit').style.display = '';

  $$('.history-item').forEach(el => el.classList.remove('active'));
}

// ── Init ─────────────────────────────────────────────────────────────────────

async function init() {
  // Extract ID from URL: /studio/:id
  const parts = window.location.pathname.split('/').filter(Boolean);
  animationId = parts[1] ?? null;

  if (!animationId) {
    document.body.innerHTML = '<div class="page"><p class="muted">invalid session URL.</p></div>';
    return;
  }

  // Load existing state
  let animation;
  try {
    animation = await api('GET', `/api/animations/${animationId}`);
  } catch (err) {
    document.body.innerHTML = `<div class="page"><p class="muted">session not found. <a href="/">start a new one →</a></p></div>`;
    return;
  }

  currentCode = animation.current_code ?? '';
  promptCount = animation.prompt_count ?? 0;
  isPublished = animation.published;

  // Load history
  try {
    const hist = await api('GET', `/api/animations/${animationId}/history`);
    // Build history items newest-first
    historyItems = [...hist.prompts].reverse().map(p => ({
      promptNumber: p.prompt_number,
      promptText: p.prompt_text,
      code: p.resulting_code,
    }));
  } catch { /* non-critical */ }

  // Render initial state
  updateProgress();
  renderHistorySidebar();

  if (currentCode) renderIframe(currentCode);
  else renderEmpty();

  // If already published, lock the studio
  if (isPublished) {
    lockPublished(animation);
    return;
  }

  // Show save-link banner only on very first load (prompt 0)
  if (promptCount === 0) {
    $('save-banner').classList.remove('hidden');
  } else {
    $('save-banner').classList.add('hidden');
  }

  // Wire up events
  $('save-banner-close').addEventListener('click', () => {
    $('save-banner').classList.add('hidden');
  });

  $('btn-submit').addEventListener('click', submitPrompt);

  $('prompt-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      submitPrompt();
    }
  });

  $('btn-return-live').addEventListener('click', exitPreview);

  $('btn-publish').addEventListener('click', () => {
    if (promptCount < PUBLISH_THRESHOLD) return;
    $('modal-backdrop').classList.add('open');
    $('pub-name').focus();
  });

  $('btn-publish-cancel').addEventListener('click', closeModal);

  $('modal-backdrop').addEventListener('click', e => {
    if (e.target === $('modal-backdrop')) closeModal();
  });

  $('btn-publish-confirm').addEventListener('click', doPublish);

  $('pub-name').addEventListener('keydown', e => {
    if (e.key === 'Enter') doPublish();
  });
}

function lockPublished(animation) {
  $('prompt-input').disabled = true;
  $('btn-submit').disabled = true;
  $('submit-status').textContent = 'this animation has been published and is now frozen.';

  const publishBtn = $('btn-publish');
  publishBtn.textContent = 'view published';
  publishBtn.disabled = false;
  publishBtn.classList.add('unlocked');
  publishBtn.addEventListener('click', () => {
    window.location.href = `/animation/${animationId}`;
  });

  $('save-banner').classList.add('hidden');
}

// ── Prompt submission ─────────────────────────────────────────────────────────

async function submitPrompt() {
  const prompt = ($('prompt-input').value ?? '').trim();
  if (!prompt) return;
  if (previewMode) exitPreview();

  $('btn-submit').disabled = true;
  $('prompt-input').disabled = true;
  $('submit-status').textContent = 'thinking...';
  $('submit-status').className = 'status-msg';

  // Hide save banner once first prompt is submitted
  $('save-banner').classList.add('hidden');

  try {
    const result = await api('POST', `/api/animations/${animationId}/prompts`, { prompt });

    currentCode = result.code;
    promptCount = result.promptCount;

    renderIframe(currentCode);
    updateProgress();
    prependHistory(promptCount, prompt, currentCode);

    $('prompt-input').value = '';
    $('submit-status').textContent = '';

    if (result.reached100) {
      $('submit-status').textContent = '100 prompts reached — you may now publish.';
      $('submit-status').className = 'status-msg accent';
    }
  } catch (err) {
    $('submit-status').textContent = 'error: ' + err.message;
    $('submit-status').className = 'status-msg error';
  } finally {
    $('btn-submit').disabled = false;
    $('prompt-input').disabled = false;
    $('prompt-input').focus();
  }
}

// ── Publish flow ──────────────────────────────────────────────────────────────

function closeModal() {
  $('modal-backdrop').classList.remove('open');
  $('modal-status').textContent = '';
}

async function doPublish() {
  const name = ($('pub-name').value ?? '').trim();
  if (!name) {
    $('modal-status').textContent = 'a name is required.';
    $('modal-status').className = 'status-msg error';
    $('pub-name').focus();
    return;
  }

  const authorName = ($('pub-author').value ?? '').trim();

  $('btn-publish-confirm').disabled = true;
  $('modal-status').textContent = 'publishing...';
  $('modal-status').className = 'status-msg';

  try {
    await api('POST', `/api/animations/${animationId}/publish`, { name, authorName });
    window.location.href = `/animation/${animationId}`;
  } catch (err) {
    $('modal-status').textContent = 'error: ' + err.message;
    $('modal-status').className = 'status-msg error';
    $('btn-publish-confirm').disabled = false;
  }
}

init();
