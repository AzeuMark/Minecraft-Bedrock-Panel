const express = require('express');
const { authRequired } = require('../../security/middleware');
const { run } = require('../../db/database');
const bedrockService = require('./service');

const router = express.Router();

async function audit(actor, action, detail = '') {
  await run('INSERT INTO audit_logs (actor, action, detail, created_at) VALUES (?, ?, ?, ?)', [
    actor,
    action,
    detail,
    new Date().toISOString()
  ]);
}

router.get('/meta', authRequired, (req, res) => {
  res.json(bedrockService.getState());
});

router.get('/status', authRequired, (req, res) => {
  res.json({ status: bedrockService.getState().status });
});

router.post('/start', authRequired, async (req, res) => {
  const state = bedrockService.start();
  await audit(req.user.username, 'server.start');
  res.json(state);
});

router.post('/stop', authRequired, async (req, res) => {
  const state = bedrockService.stop();
  await audit(req.user.username, 'server.stop');
  res.json(state);
});

router.post('/restart', authRequired, async (req, res) => {
  const state = bedrockService.restart();
  await audit(req.user.username, 'server.restart');
  res.json(state);
});

module.exports = router;
