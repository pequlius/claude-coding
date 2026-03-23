export const $ = id => document.getElementById(id);
export const $$ = sel => [...document.querySelectorAll(sel)];

export async function api(method, path, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(path, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

// Extract the :id segment from URL patterns like /studio/:id or /animation/:id
export function getIdFromPath() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  // parts[0] = 'studio'|'animation'|'gallery'
  // parts[1] = the id
  return parts[1] ?? null;
}

export function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-GB', {
    year: 'numeric', month: 'short', day: 'numeric'
  });
}

export function truncate(str, len = 60) {
  if (!str) return '';
  return str.length > len ? str.slice(0, len) + '…' : str;
}

// Build a self-contained HTML document string that runs animation code in an iframe
export function buildSrcdoc(code) {
  const escaped = code
    .replace(/<\/script>/gi, '<\\/script>')
    .replace(/<!--/g, '<\\!--');
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#f5f4f0;overflow:hidden}
canvas{display:block;width:100%;height:100%}
#err{position:absolute;top:0;left:0;right:0;padding:8px 12px;font:11px/1.5 monospace;color:#8b2525;background:#f5f4f0;border-bottom:1px solid #e0b0b0;display:none}
</style>
</head>
<body>
<div id="err"></div>
<canvas id="canvas"></canvas>
<script>
(function(){
  var canvas=document.getElementById('canvas');
  canvas.width=window.innerWidth;
  canvas.height=window.innerHeight;
  try{
    ${escaped}
  }catch(e){
    document.getElementById('err').style.display='block';
    document.getElementById('err').textContent='error: '+e.message;
  }
})();
<\/script>
</body>
</html>`;
}
