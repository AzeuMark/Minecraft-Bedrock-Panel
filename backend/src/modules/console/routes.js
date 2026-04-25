const express = require('express');
const { authRequired } = require('../../security/middleware');
const { run } = require('../../db/database');
const bedrockService = require('../bedrock/service');

const router = express.Router();

const SAFE_CMD = /^[a-zA-Z0-9_\-\s:\/.]{1,200}$/;

router.post('/command', authRequired, async (req, res) => {
  const { command } = req.body;
  if (!command || !SAFE_CMD.test(command)) {
    return res.status(400).json({ error: 'Invalid command payload' });
  }

  const out = bedrockService.sendCommand(command);
  await run('INSERT INTO audit_logs (actor, action, detail, created_at) VALUES (?, ?, ?, ?)', [
    req.user.username,
    'console.command',
    command,
    new Date().toISOString()
  ]);

  return res.json(out);
});

module.exports = router;
