const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const dayjs = require('dayjs');
const env = require('../../config/env');
const { get, run } = require('../../db/database');
const {
  authLimiter,
  signAccessToken,
  signRefreshToken,
  hashToken,
  setAuthCookies,
  clearAuthCookies
} = require('../../security/middleware');

const router = express.Router();

function resetCode(length) {
  let out = '';
  for (let i = 0; i < length; i += 1) out += Math.floor(Math.random() * 10);
  return out;
}

async function checkLock(identifier) {
  const row = await get('SELECT * FROM auth_attempts WHERE identifier=?', [identifier]);
  if (!row || !row.locked_until) return false;
  return dayjs(row.locked_until).isAfter(dayjs());
}

async function registerAttempt(identifier, success) {
  const row = await get('SELECT * FROM auth_attempts WHERE identifier=?', [identifier]);
  const now = dayjs().toISOString();

  if (success) {
    if (row) {
      await run('UPDATE auth_attempts SET attempt_count=0, locked_until=NULL, updated_at=? WHERE identifier=?', [now, identifier]);
    }
    return;
  }

  const nextCount = (row?.attempt_count || 0) + 1;
  const lockedUntil = nextCount >= env.loginLockMaxAttempts ? dayjs().add(env.loginLockMinutes, 'minute').toISOString() : null;

  if (row) {
    await run(
      'UPDATE auth_attempts SET attempt_count=?, locked_until=?, updated_at=? WHERE identifier=?',
      [nextCount, lockedUntil, now, identifier]
    );
  } else {
    await run(
      'INSERT INTO auth_attempts (identifier, attempt_count, locked_until, updated_at) VALUES (?, ?, ?, ?)',
      [identifier, nextCount, lockedUntil, now]
    );
  }
}

async function ensureDefaultAdmin() {
  const existing = await get('SELECT id FROM admin_users LIMIT 1');
  if (existing) return;

  const hash = await bcrypt.hash('ChangeMe123!', env.bcryptCost);
  await run(
    'INSERT INTO admin_users (username, password_hash, email, created_at) VALUES (?, ?, ?, ?)',
    ['admin', hash, '', new Date().toISOString()]
  );
}

ensureDefaultAdmin().catch(() => null);

router.post('/login', authLimiter, async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password are required' });

  const identifier = `${req.ip}:${username}`;
  if (await checkLock(identifier)) {
    return res.status(429).json({ error: 'Too many attempts. Try later.' });
  }

  const user = await get('SELECT * FROM admin_users WHERE username=?', [username]);
  if (!user) {
    await registerAttempt(identifier, false);
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    await registerAttempt(identifier, false);
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  await registerAttempt(identifier, true);
  const payload = { id: user.id, username: user.username };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  await run('INSERT INTO refresh_tokens (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)', [
    user.id,
    hashToken(refreshToken),
    dayjs().add(env.sessionDays, 'day').toISOString(),
    dayjs().toISOString()
  ]);

  setAuthCookies(res, accessToken, refreshToken);
  return res.json({ ok: true, user: { id: user.id, username: user.username } });
});

router.post('/logout', async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (refreshToken) {
    await run('DELETE FROM refresh_tokens WHERE token_hash=?', [hashToken(refreshToken)]);
  }
  clearAuthCookies(res);
  return res.json({ ok: true });
});

router.get('/me', async (req, res) => {
  const token = req.cookies.accessToken;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const jwt = require('jsonwebtoken');
    const data = jwt.verify(token, env.jwtAccessSecret);
    return res.json({ user: data });
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
});

router.get('/ws-token', async (req, res) => {
  const token = req.cookies.accessToken;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const jwt = require('jsonwebtoken');
    const data = jwt.verify(token, env.jwtAccessSecret);
    const accessToken = signAccessToken({ id: data.id, username: data.username });
    return res.json({ token: accessToken });
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
});

router.post('/forgot', authLimiter, async (req, res) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ error: 'Username required' });

  const user = await get('SELECT * FROM admin_users WHERE username=?', [username]);
  if (!user || !user.email) return res.json({ ok: true });

  const code = resetCode(env.resetCodeLength);
  const codeHash = await bcrypt.hash(code, env.bcryptCost);
  await run('INSERT INTO password_reset_codes (user_id, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?)', [
    user.id,
    codeHash,
    dayjs().add(env.resetCodeExpireMinutes, 'minute').toISOString(),
    dayjs().toISOString()
  ]);

  if (env.smtpHost && env.smtpUser && env.smtpPass && env.emailFrom) {
    const transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: { user: env.smtpUser, pass: env.smtpPass }
    });

    await transporter.sendMail({
      from: env.emailFrom,
      to: user.email,
      subject: 'Password Reset Code',
      text: `Your password reset code is ${code}. It expires in ${env.resetCodeExpireMinutes} minutes.`
    });
  }

  return res.json({ ok: true, devCode: env.nodeEnv !== 'production' ? code : undefined });
});

router.post('/reset', authLimiter, async (req, res) => {
  const { username, code, newPassword } = req.body;
  if (!username || !code || !newPassword) {
    return res.status(400).json({ error: 'username, code and newPassword are required' });
  }

  const user = await get('SELECT * FROM admin_users WHERE username=?', [username]);
  if (!user) return res.status(400).json({ error: 'Invalid reset request' });

  const latest = await get(
    'SELECT * FROM password_reset_codes WHERE user_id=? AND used_at IS NULL ORDER BY id DESC LIMIT 1',
    [user.id]
  );

  if (!latest) return res.status(400).json({ error: 'No active reset code found' });
  if (dayjs(latest.expires_at).isBefore(dayjs())) return res.status(400).json({ error: 'Reset code expired' });

  const ok = await bcrypt.compare(code, latest.code_hash);
  if (!ok) return res.status(400).json({ error: 'Invalid reset code' });

  const hash = await bcrypt.hash(newPassword, env.bcryptCost);
  await run('UPDATE admin_users SET password_hash=? WHERE id=?', [hash, user.id]);
  await run('UPDATE password_reset_codes SET used_at=? WHERE id=?', [dayjs().toISOString(), latest.id]);

  return res.json({ ok: true });
});

module.exports = router;
