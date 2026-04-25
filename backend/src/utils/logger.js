const fs = require('fs');
const path = require('path');
const env = require('../config/env');

const logFile = path.join(env.logDir, 'app.log');

function write(level, message, meta = {}) {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    message,
    ...meta
  });
  fs.appendFileSync(logFile, `${line}\n`);
  if (env.nodeEnv !== 'test') {
    console.log(line);
  }
}

module.exports = {
  info: (message, meta) => write('info', message, meta),
  warn: (message, meta) => write('warn', message, meta),
  error: (message, meta) => write('error', message, meta)
};
