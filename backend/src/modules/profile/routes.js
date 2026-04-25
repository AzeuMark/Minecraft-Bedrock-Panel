const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const mime = require('mime-types');
const { authRequired } = require('../../security/middleware');
const { get, run } = require('../../db/database');
const env = require('../../config/env');

const router = express.Router();

const upload = multer({
  dest: env.profilePicDir,
  limits: { fileSize: env.profilePicMaxMb * 1024 * 1024 }
});

router.get('/', authRequired, async (req, res) => {
  const user = await get('SELECT id, username, email FROM admin_users WHERE id=?', [req.user.id]);
  const avatar = await get('SELECT file_path FROM profile_assets WHERE user_id=? ORDER BY id DESC LIMIT 1', [req.user.id]);
  res.json({ user: { ...user, avatar: avatar?.file_path || null } });
});

router.patch('/', authRequired, async (req, res) => {
  const { username, email, password } = req.body;
  const user = await get('SELECT * FROM admin_users WHERE id=?', [req.user.id]);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const nextUsername = username || user.username;
  const nextEmail = email ?? user.email;
  const nextPasswordHash = password ? await bcrypt.hash(password, env.bcryptCost) : user.password_hash;

  await run('UPDATE admin_users SET username=?, email=?, password_hash=? WHERE id=?', [
    nextUsername,
    nextEmail,
    nextPasswordHash,
    req.user.id
  ]);

  res.json({ ok: true });
});

router.post('/avatar', authRequired, upload.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image uploaded' });

  const ext = mime.extension(req.file.mimetype);
  if (!ext || !['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'Only image uploads are allowed' });
  }

  const target = path.join(env.profilePicDir, `profile-pic.${ext}`);
  fs.renameSync(req.file.path, target);
  await run('INSERT INTO profile_assets (user_id, file_path, created_at) VALUES (?, ?, ?)', [
    req.user.id,
    target,
    new Date().toISOString()
  ]);

  res.json({ ok: true, file: target });
});

module.exports = router;
