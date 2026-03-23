import express from 'express';
import { join } from 'path';
import { config } from './config.js';
import animationsRouter from './routes/animations.js';
import galleryRouter from './routes/gallery.js';

const app = express();

app.use(express.json());
app.use(express.static(config.paths.public));

// API routes
app.use('/api/animations', animationsRouter);
app.use('/api/gallery', galleryRouter);

// Page routes — rewrite to static HTML files
// (client JS reads the ID from window.location.pathname)
app.get('/studio/:id', (req, res) => {
  res.sendFile(join(config.paths.public, 'studio.html'));
});

app.get('/animation/:id/history', (req, res) => {
  res.sendFile(join(config.paths.public, 'history.html'));
});

app.get('/animation/:id', (req, res) => {
  res.sendFile(join(config.paths.public, 'animation.html'));
});

app.get('/gallery', (req, res) => {
  res.sendFile(join(config.paths.public, 'gallery.html'));
});

app.get('/', (req, res) => {
  res.sendFile(join(config.paths.public, 'index.html'));
});

export default app;
