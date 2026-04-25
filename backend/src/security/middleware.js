const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const authLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  max: Number(process.env.RATE_LIMIT_MAX || 100),
  standardHeaders: true,
  legacyHeaders: false
});

function signAccessToken(payload) {
  return jwt.sign(payload, env.jwtAccessSecret, { expiresIn: '15m' });
}

function signRefreshToken(payload) {
  return jwt.sign(payload, env.jwtRefreshSecret, { expiresIn: `${env.sessionDays}d` });
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function authRequired(req, res, next) {
  const token = req.cookies.accessToken;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const data = jwt.verify(token, env.jwtAccessSecret);
    req.user = data;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function setAuthCookies(res, accessToken, refreshToken) {
  const common = { httpOnly: true, sameSite: 'lax', secure: env.nodeEnv === 'production' };
  res.cookie('accessToken', accessToken, { ...common, maxAge: 15 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, { ...common, maxAge: env.sessionDays * 24 * 60 * 60 * 1000 });
}

function clearAuthCookies(res) {
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
}

module.exports = {
  authLimiter,
  authRequired,
  signAccessToken,
  signRefreshToken,
  hashToken,
  setAuthCookies,
  clearAuthCookies
};
