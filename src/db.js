import postgres from 'postgres';
import { config } from './config.js';

if (!config.databaseUrl) {
  throw new Error('DATABASE_URL environment variable is not set');
}

const sql = postgres(config.databaseUrl, {
  ssl:     'require',
  prepare: false,  // required for Supabase PgBouncer transaction pooler (port 6543)
  max:     1,      // serverless: one connection per instance is enough
});

export default sql;
