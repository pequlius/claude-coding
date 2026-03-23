import app from './app.js';
import { config } from './config.js';

app.listen(config.port, () => {
  console.log(`100 prompts running at http://localhost:${config.port}`);
  console.log(`LLM adapter: ${config.llmAdapter}`);
});
