const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { authRequired } = require('../../security/middleware');
const env = require('../../config/env');
const { run } = require('../../db/database');

const router = express.Router();

const upload = multer({
  dest: env.tempWorkDir,
  limits: { fileSize: env.worldUploadMaxGb * 1024 * 1024 * 1024 }
});

function listWorlds() {
  if (!fs.existsSync(env.worldRootDir)) return [];
  return fs.readdirSync(env.worldRootDir)
    .map((name) => {
      const full = path.join(env.worldRootDir, name);
      if (!fs.statSync(full).isDirectory()) return null;
      return {
        name,
        path: full,
        size: 0,
        updatedAt: fs.statSync(full).mtime.toISOString()
      };
    })
    .filter(Boolean);
}

router.get('/', authRequired, (req, res) => {
  res.json({ worlds: listWorlds() });
});

router.post('/upload', authRequired, upload.single('world'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const finalName = req.body.name || `world-${Date.now()}`;
  const target = path.join(env.worldRootDir, finalName);
  fs.mkdirSync(target, { recursive: true });
  fs.copyFileSync(req.file.path, path.join(target, req.file.originalname));
  fs.unlinkSync(req.file.path);

  await run(
    'INSERT OR REPLACE INTO world_entries (name, path, size_bytes, is_active, updated_at) VALUES (?, ?, ?, COALESCE((SELECT is_active FROM world_entries WHERE name=?), 0), ?)',
    [finalName, target, req.file.size, finalName, new Date().toISOString()]
  );

  res.json({ ok: true, world: { name: finalName } });
});

router.post('/activate', authRequired, async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  await run('UPDATE world_entries SET is_active=0');
  await run('UPDATE world_entries SET is_active=1, updated_at=? WHERE name=?', [new Date().toISOString(), name]);
  res.json({ ok: true, active: name });
});

router.get('/download/:name', authRequired, (req, res) => {
  const target = path.join(env.worldRootDir, req.params.name);
  if (!fs.existsSync(target)) return res.status(404).json({ error: 'World not found' });
  return res.status(400).json({ error: 'Direct folder download is not supported yet. Use backup export for full world packages.' });
});

module.exports = router;
