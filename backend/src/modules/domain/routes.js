const express = require('express');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const { authRequired } = require('../../security/middleware');
const env = require('../../config/env');
const { run, get } = require('../../db/database');

const router = express.Router();

router.patch('/config', authRequired, async (req, res) => {
  const { subdomain } = req.body;
  if (!subdomain) return res.status(400).json({ error: 'subdomain is required' });

  await run('INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)', [
    'panel_subdomain',
    subdomain,
    new Date().toISOString()
  ]);

  res.json({ ok: true, subdomain });
});

router.post('/validate-dns', authRequired, async (req, res) => {
  const row = await get('SELECT value FROM app_settings WHERE key=?', ['panel_subdomain']);
  const subdomain = row?.value || env.panelSubdomain;
  if (!subdomain) return res.status(400).json({ error: 'No subdomain configured' });

  // Keep this simple and deterministic for v1: DNS validation step is guided.
  res.json({ ok: true, message: `Create A record for ${subdomain} to your VPS public IP` });
});

router.post('/provision-ssl', authRequired, async (req, res) => {
  if (!env.enableSystemMutations) {
    return res.json({ ok: false, message: 'Set ENABLE_SYSTEM_MUTATIONS=true in production host to enable auto Nginx/SSL' });
  }

  const row = await get('SELECT value FROM app_settings WHERE key=?', ['panel_subdomain']);
  const subdomain = row?.value || env.panelSubdomain;
  if (!subdomain) return res.status(400).json({ error: 'No subdomain configured' });

  const confPath = path.join(env.nginxSitesPath, `${subdomain}.conf`);
  const serverBlock = `server {\n  listen 80;\n  server_name ${subdomain};\n  location / {\n    proxy_pass http://127.0.0.1:${env.appPort};\n    proxy_set_header Host $host;\n    proxy_set_header X-Real-IP $remote_addr;\n  }\n}\n`;
  fs.writeFileSync(confPath, serverBlock);

  exec(`sudo certbot --nginx -d ${subdomain} --non-interactive --agree-tos -m ${env.letsencryptEmail}`, (err, stdout, stderr) => {
    if (err) return res.status(500).json({ ok: false, error: stderr || err.message });
    return res.json({ ok: true, message: stdout });
  });
});

router.get('/status', authRequired, async (req, res) => {
  const sub = await get('SELECT value FROM app_settings WHERE key=?', ['panel_subdomain']);
  res.json({
    provider: env.domainProvider,
    subdomain: sub?.value || env.panelSubdomain || null,
    autoProvisionEnabled: env.enableSystemMutations
  });
});

module.exports = router;
