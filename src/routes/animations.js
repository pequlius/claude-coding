import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import sql from '../db.js';
import { generateCode } from '../llm/index.js';

const router = Router();

// POST /api/animations — create a new session
router.post('/', async (req, res) => {
  try {
    const id = uuidv4();
    const now = new Date().toISOString();
    await sql`
      INSERT INTO animations (id, current_code, prompt_count, published, created_at, updated_at)
      VALUES (${id}, '', 0, false, ${now}, ${now})
    `;
    res.json({ id });
  } catch (err) {
    console.error('POST /api/animations error:', err);
    res.status(500).json({ error: 'database error' });
  }
});

// GET /api/animations/:id — get current state
router.get('/:id', async (req, res) => {
  try {
    const [row] = await sql`SELECT * FROM animations WHERE id = ${req.params.id}`;
    if (!row) return res.status(404).json({ error: 'not found' });
    res.json({
      id:           row.id,
      name:         row.name,
      author_name:  row.author_name,
      current_code: row.current_code,
      prompt_count: row.prompt_count,
      published:    row.published,
      published_at: row.published_at,
      created_at:   row.created_at,
    });
  } catch (err) {
    console.error('GET /api/animations/:id error:', err);
    res.status(500).json({ error: 'database error' });
  }
});

// POST /api/animations/:id/prompts — submit a prompt
router.post('/:id/prompts', async (req, res) => {
  try {
    const [animation] = await sql`SELECT * FROM animations WHERE id = ${req.params.id}`;
    if (!animation) return res.status(404).json({ error: 'not found' });
    if (animation.published) return res.status(403).json({ error: 'animation is published and frozen' });

    const prompt = (req.body.prompt ?? '').trim();
    if (!prompt) return res.status(400).json({ error: 'prompt is required' });

    let code;
    try {
      const newPromptNumber = animation.prompt_count + 1;
      code = await generateCode(prompt, animation.current_code, newPromptNumber);
    } catch (err) {
      console.error('LLM error:', err);
      return res.status(502).json({ error: 'LLM request failed: ' + err.message });
    }

    const newCount = animation.prompt_count + 1;
    const now = new Date().toISOString();
    const promptId = uuidv4();

    await sql.begin(async tx => {
      await tx`
        INSERT INTO prompts (id, animation_id, prompt_text, resulting_code, prompt_number, created_at)
        VALUES (${promptId}, ${animation.id}, ${prompt}, ${code}, ${newCount}, ${now})
      `;
      await tx`
        UPDATE animations
        SET current_code = ${code}, prompt_count = ${newCount}, updated_at = ${now}
        WHERE id = ${animation.id}
      `;
    });

    res.json({
      code,
      promptCount: newCount,
      reached100:  newCount === 100,
    });
  } catch (err) {
    console.error('POST /api/animations/:id/prompts error:', err);
    res.status(500).json({ error: 'database error' });
  }
});

// POST /api/animations/:id/publish — publish the animation
router.post('/:id/publish', async (req, res) => {
  try {
    const [animation] = await sql`SELECT * FROM animations WHERE id = ${req.params.id}`;
    if (!animation) return res.status(404).json({ error: 'not found' });
    if (animation.published) return res.status(409).json({ error: 'already published' });
    if (animation.prompt_count < 100) {
      return res.status(403).json({
        error: `not enough prompts — ${animation.prompt_count}/100 submitted`
      });
    }

    const name = (req.body.name ?? '').trim();
    if (!name) return res.status(400).json({ error: 'name is required' });

    const authorName = (req.body.authorName ?? '').trim() || null;
    const now = new Date().toISOString();

    await sql`
      UPDATE animations
      SET published = true, published_at = ${now}, name = ${name},
          author_name = ${authorName}, updated_at = ${now}
      WHERE id = ${animation.id}
    `;

    res.json({ ok: true });
  } catch (err) {
    console.error('POST /api/animations/:id/publish error:', err);
    res.status(500).json({ error: 'database error' });
  }
});

// GET /api/animations/:id/history — all prompts for an animation
router.get('/:id/history', async (req, res) => {
  try {
    const [animation] = await sql`SELECT * FROM animations WHERE id = ${req.params.id}`;
    if (!animation) return res.status(404).json({ error: 'not found' });

    const prompts = await sql`
      SELECT id, prompt_text, resulting_code, prompt_number, created_at
      FROM prompts
      WHERE animation_id = ${animation.id}
      ORDER BY prompt_number ASC
    `;

    res.json({
      animation: {
        id:           animation.id,
        name:         animation.name,
        author_name:  animation.author_name,
        prompt_count: animation.prompt_count,
        published:    animation.published,
        published_at: animation.published_at,
      },
      prompts,
    });
  } catch (err) {
    console.error('GET /api/animations/:id/history error:', err);
    res.status(500).json({ error: 'database error' });
  }
});

export default router;
