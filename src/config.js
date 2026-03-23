import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
dotenv.config({ path: join(root, '.env') });

export const config = {
  apiKey:      process.env.ANTHROPIC_API_KEY,
  model:       process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6',
  port:        Number(process.env.PORT) || 3000,
  llmAdapter:  process.env.LLM_ADAPTER ?? 'stub',
  databaseUrl: process.env.DATABASE_URL,
  paths: {
    public: join(root, 'public'),
  },
};
