import { Router } from 'express';
import sql from '../db.js';

const router = Router();

// GET /api/gallery — list published animations, newest first
router.get('/', async (req, res) => {
  try {
    const rows = await sql`
      SELECT id, name, author_name, prompt_count, published_at
      FROM animations
      WHERE published = true
      ORDER BY published_at DESC
    `;
    res.json(rows);
  } catch (err) {
    console.error('GET /api/gallery error:', err);
    res.status(500).json({ error: 'database error' });
  }
});

export default router;
