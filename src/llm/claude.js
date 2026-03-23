import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';

const SYSTEM_PROMPT = `You are an expert JavaScript and HTML5 Canvas animator.

Your task is to write or modify a self-contained JavaScript animation.

STRICT OUTPUT RULES:
- Output ONLY raw JavaScript code. No markdown. No code fences. No explanation. No comments about what you changed.
- The code targets a <canvas> element with id="canvas" that already exists in the page and fills its container.
- Use requestAnimationFrame for the animation loop. Store the handle as: window.animHandle = requestAnimationFrame(...)
- Begin the script with: cancelAnimationFrame(window.animHandle);
- Set canvas.width and canvas.height at the start to match the element's display size.
- Do not use any external libraries or imports.
- Do not use alert(), confirm(), prompt(), or any blocking calls.
- Do not access localStorage, cookies, or the network.
- Do not use document.write() or manipulate the DOM outside the canvas.

CREATIVE RULES:
- When modifying existing code, preserve what works. Change only what the user's prompt requires.
- Make deliberate, considered changes. Prefer evolving the animation over rewriting it from scratch.
- Write clean, readable code with sensible variable names.`;

function stripMarkdown(text) {
  const fenced = text.match(/```(?:javascript|js)?\s*([\s\S]*?)\s*```/);
  return fenced ? fenced[1].trim() : text.trim();
}

export class ClaudeAdapter {
  constructor() {
    this.client = new Anthropic({ apiKey: config.apiKey });
  }

  async generate(userPrompt, currentCode, promptNumber) {
    const context = promptNumber
      ? `This is prompt ${promptNumber} of at least 100 — make a deliberate, considered change.`
      : '';

    const userMessage = currentCode
      ? `Current animation code:\n\`\`\`js\n${currentCode}\n\`\`\`\n\nUser instruction: ${userPrompt}\n\n${context}`
      : `User instruction: ${userPrompt}\n\nThis is a new animation — start from scratch. ${context}`;

    const response = await this.client.messages.create({
      model: config.model,
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    });

    const text = response.content.find(b => b.type === 'text')?.text ?? '';
    return stripMarkdown(text);
  }
}
