const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const path = require('path');
const env = require('./config/env');
require('./db/database');

const authRoutes = require('./modules/auth/routes');
const bedrockRoutes = require('./modules/bedrock/routes');
const consoleRoutes = require('./modules/console/routes');
const logsRoutes = require('./modules/logs/routes');
const worldsRoutes = require('./modules/worlds/routes');
const backupsRoutes = require('./modules/backups/routes');
const profileRoutes = require('./modules/profile/routes');
const metricsRoutes = require('./modules/metrics/routes');
const domainRoutes = require('./modules/domain/routes');
const settingsRoutes = require('./modules/settings/routes');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true
  })
);
app.use(express.json({ limit: '6gb' }));
app.use(cookieParser(env.cookieSecret));
app.use(express.static(path.resolve(process.cwd(), '..', 'web')));

app.get('/health', (req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));
app.use('/auth', authRoutes);
app.use('/server', bedrockRoutes);
app.use('/console', consoleRoutes);
app.use('/logs', logsRoutes);
app.use('/worlds', worldsRoutes);
app.use('/backups', backupsRoutes);
app.use('/profile', profileRoutes);
app.use('/metrics', metricsRoutes);
app.use('/domain', domainRoutes);
app.use('/settings', settingsRoutes);

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/auth') || req.path.startsWith('/server') || req.path.startsWith('/console') || req.path.startsWith('/logs') || req.path.startsWith('/worlds') || req.path.startsWith('/backups') || req.path.startsWith('/profile') || req.path.startsWith('/metrics') || req.path.startsWith('/domain') || req.path.startsWith('/settings') || req.path.startsWith('/health') || req.path.startsWith('/ws')) {
    return next();
  }
  return res.sendFile(path.resolve(process.cwd(), '..', 'web', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
