import { config } from '../config.js';
import { ClaudeAdapter } from './claude.js';
import { StubAdapter } from './stub.js';

const adapter = config.llmAdapter === 'claude'
  ? new ClaudeAdapter()
  : new StubAdapter();

/**
 * Generate new animation code from a prompt.
 * @param {string} userPrompt
 * @param {string} currentCode - existing JS, or '' for a new animation
 * @param {number} [promptNumber] - 1-based prompt count, passed for context
 * @returns {Promise<string>} raw JavaScript only
 */
export async function generateCode(userPrompt, currentCode, promptNumber) {
  return adapter.generate(userPrompt, currentCode, promptNumber);
}
