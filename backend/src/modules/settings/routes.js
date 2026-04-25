const express = require('express');
const fs = require('fs');
const env = require('../../config/env');
const { authRequired } = require('../../security/middleware');
const { run } = require('../../db/database');
const bedrockService = require('../bedrock/service');

const router = express.Router();

router.delete('/server', authRequired, async (req, res) => {
  const { confirm } = req.body;
  if (confirm !== 'DELETE_SERVER') {
    return res.status(400).json({ error: 'Confirmation phrase must be DELETE_SERVER' });
  }

  bedrockService.stop();
  if (fs.existsSync(env.worldRootDir)) {
    for (const entry of fs.readdirSync(env.worldRootDir)) {
      fs.rmSync(`${env.worldRootDir}/${entry}`, { recursive: true, force: true });
    }
  }

  await run('INSERT INTO audit_logs (actor, action, detail, created_at) VALUES (?, ?, ?, ?)', [
    req.user.username,
    'server.delete',
    'Deleted server runtime and world files. Backups preserved.',
    new Date().toISOString()
  ]);

  res.json({ ok: true, message: 'Server runtime removed. Backups were preserved.' });
});

module.exports = router;
