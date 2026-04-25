const express = require('express');
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const dayjs = require('dayjs');
const cron = require('node-cron');
const { google } = require('googleapis');
const { authRequired } = require('../../security/middleware');
const env = require('../../config/env');
const { query, run, get } = require('../../db/database');

const router = express.Router();

const OAUTH_SCOPES = ['https://www.googleapis.com/auth/drive.file'];

function oauthClient() {
  return new google.auth.OAuth2(env.gdriveClientId, env.gdriveClientSecret, env.gdriveRedirectUri);
}

function sanitizeNote(note = '') {
  return String(note).slice(0, env.backupManualNoteMax).trim();
}

function backupName(note = '') {
  const d = dayjs().format('MMM-DD-YYYY');
  const n = sanitizeNote(note);
  return n ? `Backup (${d}) ${n}` : `Backup (${d})`;
}

async function packWorlds(name) {
  const target = path.join(env.tempWorkDir, `${name.replace(/[^a-zA-Z0-9()-_ ]/g, '_')}.zip`);
  await new Promise((resolve, reject) => {
    const output = fs.createWriteStream(target);
    const archive = archiver('zip', { zlib: { level: 9 } });
    output.on('close', resolve);
    archive.on('error', reject);
    archive.pipe(output);
    archive.directory(env.worldRootDir, false);
    archive.finalize();
  });
  return target;
}

async function getDriveAuth() {
  const row = await get('SELECT value FROM app_settings WHERE key=?', ['gdrive_tokens']);
  if (!row) return null;
  const client = oauthClient();
  client.setCredentials(JSON.parse(row.value));
  return client;
}

async function uploadToDrive(filePath, fileName) {
  const auth = await getDriveAuth();
  if (!auth) return { ok: false, error: 'Google Drive not connected' };

  const drive = google.drive({ version: 'v3', auth });
  const folderIdRow = await get('SELECT value FROM app_settings WHERE key=?', ['gdrive_folder']);
  const parents = [folderIdRow?.value || env.gdriveDefaultFolderId].filter(Boolean);

  const result = await drive.files.create({
    requestBody: { name: fileName, parents },
    media: { mimeType: 'application/zip', body: fs.createReadStream(filePath) }
  });

  return { ok: true, fileId: result.data.id };
}

async function runBackup(type = 'manual', note = '') {
  const now = new Date().toISOString();
  const title = backupName(note);
  const job = await run('INSERT INTO backup_jobs (type, note, status, file_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', [
    type,
    sanitizeNote(note),
    'running',
    title,
    now,
    now
  ]);

  try {
    const zipPath = await packWorlds(title);
    const upload = await uploadToDrive(zipPath, `${title}.zip`);
    await run('UPDATE backup_jobs SET status=?, updated_at=? WHERE id=?', [upload.ok ? 'done' : 'failed', new Date().toISOString(), job.id]);
  } catch (err) {
    await run('UPDATE backup_jobs SET status=?, updated_at=? WHERE id=?', ['failed', new Date().toISOString(), job.id]);
  }
}

router.get('/connect-url', authRequired, async (req, res) => {
  if (!env.gdriveClientId || !env.gdriveClientSecret || !env.gdriveRedirectUri) {
    return res.status(400).json({ error: 'Google OAuth env is not configured' });
  }

  const url = oauthClient().generateAuthUrl({ access_type: 'offline', scope: OAUTH_SCOPES, prompt: 'consent' });
  return res.json({ url });
});

router.get('/oauth/callback', async (req, res) => {
  const { code } = req.query;
  if (!code) return res.status(400).send('Missing code');

  const client = oauthClient();
  const { tokens } = await client.getToken(code);
  await run('INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)', [
    'gdrive_tokens',
    JSON.stringify(tokens),
    new Date().toISOString()
  ]);
  res.send('Google Drive connected. You can close this page.');
});

router.patch('/destination', authRequired, async (req, res) => {
  const { folderId } = req.body;
  if (!folderId) return res.status(400).json({ error: 'folderId is required' });

  await run('INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)', [
    'gdrive_folder',
    String(folderId),
    new Date().toISOString()
  ]);

  res.json({ ok: true });
});

router.post('/manual', authRequired, async (req, res) => {
  const { note } = req.body;
  runBackup('manual', note || '');
  res.json({ ok: true });
});

router.patch('/schedule', authRequired, async (req, res) => {
  const { mode } = req.body;
  const allowed = ['daily', 'weekly', 'monthly'];
  if (!allowed.includes(mode)) return res.status(400).json({ error: 'mode must be daily|weekly|monthly' });

  await run('INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)', [
    'backup_schedule_mode',
    mode,
    new Date().toISOString()
  ]);

  res.json({ ok: true, mode });
});

router.get('/history', authRequired, async (req, res) => {
  const jobs = await query('SELECT * FROM backup_jobs ORDER BY id DESC LIMIT 100');
  res.json({ jobs });
});

async function scheduledRunner() {
  const schedule = await get('SELECT value FROM app_settings WHERE key=?', ['backup_schedule_mode']);
  const mode = schedule?.value || env.backupMinSchedule;

  if (mode === 'daily') {
    cron.schedule('0 2 * * *', () => runBackup('scheduled'), { timezone: env.backupTimezone });
  } else if (mode === 'weekly') {
    cron.schedule('0 2 * * 0', () => runBackup('scheduled'), { timezone: env.backupTimezone });
  } else {
    cron.schedule('0 2 1 * *', () => runBackup('scheduled'), { timezone: env.backupTimezone });
  }
}

scheduledRunner();

module.exports = router;
