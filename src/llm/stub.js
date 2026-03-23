export class StubAdapter {
  async generate(userPrompt, currentCode) {
    // Returns a simple bouncing-ball animation regardless of prompt.
    // Useful for development without spending API credits.
    await new Promise(r => setTimeout(r, 600)); // simulate latency
    return `cancelAnimationFrame(window.animHandle);
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
canvas.width = canvas.offsetWidth;
canvas.height = canvas.offsetHeight;
let x = canvas.width / 2, y = canvas.height / 2;
let vx = 2.5, vy = 1.8;
const r = 18;
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#1a1a18';
  ctx.fill();
  x += vx; y += vy;
  if (x < r || x > canvas.width - r) vx *= -1;
  if (y < r || y > canvas.height - r) vy *= -1;
  window.animHandle = requestAnimationFrame(draw);
}
draw();`;
  }
}
