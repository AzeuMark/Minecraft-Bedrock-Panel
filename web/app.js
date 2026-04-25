const API = '';
let socket = null;

function qs(id) {
  return document.getElementById(id);
}

async function request(path, method = 'GET', body) {
  const res = await fetch(`${API}${path}`, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function showPage(name) {
  document.querySelectorAll('.page').forEach((p) => p.classList.add('hidden'));
  qs(`${name}Page`).classList.remove('hidden');
}

async function checkAuth() {
  try {
    await request('/auth/me');
    showPage('dashboard');
    await loadAll();
    await connectWs();
  } catch {
    showPage('login');
  }
}

async function connectWs() {
  try {
    const { token } = await request('/auth/ws-token');
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    socket = new WebSocket(`${proto}://${location.host}/ws?token=${encodeURIComponent(token)}`);
    socket.onmessage = (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.type === 'status') setServerMeta(msg.payload);
      if (msg.type === 'console') {
        const el = qs('consoleLog');
        el.textContent += `${msg.payload.line}`;
        el.scrollTop = el.scrollHeight;
      }
      if (msg.type === 'metrics') {
        qs('cpuPct').textContent = `${msg.payload.cpu}%`;
        qs('ramPct').textContent = `${msg.payload.memoryPercent}%`;
        qs('metricTs').textContent = msg.payload.ts;
      }
    };
  } catch {
    // WebSocket is optional; pages still function with REST fallback.
  }
}

function setServerMeta(meta) {
  qs('serverIp').textContent = meta.ip || '-';
  qs('serverPort').textContent = meta.port || '-';
  qs('serverVersion').textContent = meta.version || '-';
  qs('serverStatus').textContent = meta.status || 'offline';
}

async function loadDashboard() {
  const meta = await request('/server/meta');
  setServerMeta(meta);
}

async function loadLogs() {
  const out = await request('/logs/recent');
  qs('fullLogs').textContent = (out.lines || []).join('\n');
}

async function loadWorlds() {
  const out = await request('/worlds');
  const list = qs('worldList');
  list.innerHTML = '';
  (out.worlds || []).forEach((w) => {
    const row = document.createElement('div');
    row.className = 'small';
    row.style.marginBottom = '6px';
    row.innerHTML = `${w.name} <button class="btn" data-world="${w.name}">Activate</button>`;
    list.appendChild(row);
  });

  list.querySelectorAll('button[data-world]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await request('/worlds/activate', 'POST', { name: btn.dataset.world });
      await loadWorlds();
    });
  });
}

async function loadBackups() {
  const out = await request('/backups/history');
  const box = qs('backupHistory');
  box.innerHTML = '<h3>Backup History</h3>';
  (out.jobs || []).forEach((j) => {
    const p = document.createElement('div');
    p.className = 'small';
    p.textContent = `#${j.id} - ${j.file_name} - ${j.status}`;
    box.appendChild(p);
  });
}

async function loadDomain() {
  const out = await request('/domain/status');
  qs('domainStatus').textContent = `Provider: ${out.provider} | Auto provision: ${out.autoProvisionEnabled}`;
  if (out.subdomain) qs('subdomain').value = out.subdomain;
}

async function loadProfile() {
  const out = await request('/profile');
  qs('profileUser').value = out.user.username || '';
  qs('profileEmail').value = out.user.email || '';
}

async function loadAll() {
  await Promise.all([loadDashboard(), loadLogs(), loadWorlds(), loadBackups(), loadDomain(), loadProfile()]);
}

function bindEvents() {
  document.querySelectorAll('.nav-btn[data-page]').forEach((btn) => {
    btn.addEventListener('click', () => showPage(btn.dataset.page));
  });

  qs('loginBtn').addEventListener('click', async () => {
    qs('loginError').textContent = '';
    try {
      await request('/auth/login', 'POST', {
        username: qs('loginUser').value,
        password: qs('loginPass').value
      });
      showPage('dashboard');
      await loadAll();
      await connectWs();
    } catch (e) {
      qs('loginError').textContent = e.message;
    }
  });

  qs('logoutBtn').addEventListener('click', async () => {
    await request('/auth/logout', 'POST', {});
    if (socket) socket.close();
    showPage('login');
  });

  qs('startBtn').addEventListener('click', async () => setServerMeta(await request('/server/start', 'POST', {})));
  qs('restartBtn').addEventListener('click', async () => setServerMeta(await request('/server/restart', 'POST', {})));
  qs('stopBtn').addEventListener('click', async () => setServerMeta(await request('/server/stop', 'POST', {})));

  qs('sendCmdBtn').addEventListener('click', async () => {
    await request('/console/command', 'POST', { command: qs('consoleInput').value });
    qs('consoleInput').value = '';
  });

  qs('uploadWorldBtn').addEventListener('click', async () => {
    const file = qs('worldFile').files[0];
    if (!file) return;

    const form = new FormData();
    form.append('world', file);
    form.append('name', qs('worldName').value || file.name.replace(/\.[^/.]+$/, ''));
    const res = await fetch('/worlds/upload', { method: 'POST', credentials: 'include', body: form });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || 'Upload failed');
      return;
    }
    qs('worldFile').value = '';
    qs('worldName').value = '';
    await loadWorlds();
  });

  qs('connectDriveBtn').addEventListener('click', async () => {
    const out = await request('/backups/connect-url');
    window.open(out.url, '_blank', 'noopener,noreferrer');
  });

  qs('saveFolderBtn').addEventListener('click', async () => {
    await request('/backups/destination', 'PATCH', { folderId: qs('driveFolderId').value });
  });

  qs('manualBackupBtn').addEventListener('click', async () => {
    await request('/backups/manual', 'POST', { note: qs('backupNote').value });
    qs('backupNote').value = '';
    await loadBackups();
  });

  qs('saveScheduleBtn').addEventListener('click', async () => {
    await request('/backups/schedule', 'PATCH', { mode: qs('scheduleMode').value });
  });

  qs('saveDomainBtn').addEventListener('click', async () => {
    await request('/domain/config', 'PATCH', { subdomain: qs('subdomain').value });
    await loadDomain();
  });

  qs('validateDnsBtn').addEventListener('click', async () => {
    const out = await request('/domain/validate-dns', 'POST', {});
    alert(out.message);
  });

  qs('sslBtn').addEventListener('click', async () => {
    const out = await request('/domain/provision-ssl', 'POST', {});
    alert(out.message || out.error || 'Done');
  });

  qs('saveProfileBtn').addEventListener('click', async () => {
    await request('/profile', 'PATCH', {
      username: qs('profileUser').value,
      email: qs('profileEmail').value,
      password: qs('profilePass').value || undefined
    });
    qs('profilePass').value = '';
  });

  qs('uploadAvatarBtn').addEventListener('click', async () => {
    const file = qs('avatarFile').files[0];
    if (!file) return;
    const form = new FormData();
    form.append('avatar', file);
    const res = await fetch('/profile/avatar', { method: 'POST', credentials: 'include', body: form });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || 'Avatar upload failed');
      return;
    }
    qs('avatarFile').value = '';
  });

  qs('deleteServerBtn').addEventListener('click', async () => {
    try {
      const out = await request('/settings/server', 'DELETE', { confirm: qs('deleteConfirm').value });
      qs('deleteResult').textContent = out.message;
    } catch (e) {
      qs('deleteResult').textContent = e.message;
    }
  });
}

bindEvents();
checkAuth();
