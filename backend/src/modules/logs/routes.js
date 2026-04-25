const express = require('express');
const fs = require('fs');
const path = require('path');
const { authRequired } = require('../../security/middleware');
const env = require('../../config/env');

const router = express.Router();

router.get('/sources', authRequired, (req, res) => {
  res.json({ sources: ['app', 'bedrock', 'system'] });
});

router.get('/recent', authRequired, (req, res) => {
  const appLog = path.join(env.logDir, 'app.log');
  const lines = fs.existsSync(appLog) ? fs.readFileSync(appLog, 'utf8').trim().split('\n').slice(-200) : [];
  res.json({ lines });
});

module.exports = router;
