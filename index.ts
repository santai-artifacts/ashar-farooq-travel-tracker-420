import { Hono } from 'hono';
import { serveStatic } from 'hono/bun';
import db from './db';

const app = new Hono();

// API routes
app.get('/api/trips', (c) => {
  const trips = db.query('SELECT * FROM trips ORDER BY start_date DESC').all();
  return c.json(trips);
});

app.post('/api/trips', async (c) => {
  const body = await c.req.json();
  const { destination, country, start_date, end_date, notes, status } = body;
  if (!destination || !country || !start_date || !end_date) {
    return c.json({ error: 'Missing required fields' }, 400);
  }
  const stmt = db.prepare(
    'INSERT INTO trips (destination, country, start_date, end_date, notes, status) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const result = stmt.run(destination, country, start_date, end_date, notes || '', status || 'planned');
  const trip = db.query('SELECT * FROM trips WHERE id = ?').get(result.lastInsertRowid);
  return c.json(trip, 201);
});

app.put('/api/trips/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const { destination, country, start_date, end_date, notes, status } = body;
  db.prepare(
    'UPDATE trips SET destination=?, country=?, start_date=?, end_date=?, notes=?, status=? WHERE id=?'
  ).run(destination, country, start_date, end_date, notes || '', status || 'planned', id);
  const trip = db.query('SELECT * FROM trips WHERE id = ?').get(id);
  return c.json(trip);
});

app.delete('/api/trips/:id', (c) => {
  const id = c.req.param('id');
  db.prepare('DELETE FROM trips WHERE id = ?').run(id);
  return c.json({ success: true });
});

// Serve static files
app.use('/*', serveStatic({ root: `${import.meta.dir}/public` }));

export default { port: process.env.PORT || 3000, fetch: app.fetch };
