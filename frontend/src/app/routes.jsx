import { Navigate, Route, Routes } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api } from '../shared/api/client';
import { AppShell } from './AppShell';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { ConsolePage } from '../pages/console/ConsolePage';
import { LogsPage } from '../pages/logs/LogsPage';
import { WorldsPage } from '../pages/worlds/WorldsPage';
import { BackupsPage } from '../pages/backups/BackupsPage';
import { DomainPage } from '../pages/domain/DomainPage';
import { MetricsPage } from '../pages/metrics/MetricsPage';
import { ProfilePage } from '../pages/profile/ProfilePage';
import { SettingsPage } from '../pages/settings/SettingsPage';

function LoginPage() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('ChangeMe123!');
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/auth/login', { username, password });
      window.location.href = '/';
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="main" style={{ maxWidth: 420, margin: '3rem auto' }}>
      <div className="card">
        <h2>Login</h2>
        <p className="small">Default first login: admin / ChangeMe123!</p>
        <form onSubmit={submit}>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" type="password" />
          <button className="btn" type="submit">Login</button>
          {error && <p className="small" style={{ color: '#f7a8a8' }}>{error}</p>}
        </form>
      </div>
    </div>
  );
}

function Protected() {
  const [state, setState] = useState({ loading: true, ok: false });

  useEffect(() => {
    api.get('/auth/me')
      .then(() => setState({ loading: false, ok: true }))
      .catch(() => setState({ loading: false, ok: false }));
  }, []);

  if (state.loading) return <div className="main">Loading...</div>;
  if (!state.ok) return <Navigate to="/login" replace />;

  return <AppShell />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<Protected />}>
        <Route index element={<DashboardPage />} />
        <Route path="console" element={<ConsolePage />} />
        <Route path="logs" element={<LogsPage />} />
        <Route path="worlds" element={<WorldsPage />} />
        <Route path="backups" element={<BackupsPage />} />
        <Route path="domain" element={<DomainPage />} />
        <Route path="metrics" element={<MetricsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}
