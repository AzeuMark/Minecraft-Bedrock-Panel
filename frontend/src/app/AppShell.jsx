import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from '../shared/api/client';

export function AppShell() {
  const navigate = useNavigate();

  async function logout() {
    await api.post('/auth/logout', {});
    navigate('/login');
  }

  const links = [
    ['Dashboard', '/'],
    ['Console', '/console'],
    ['Logs', '/logs'],
    ['Worlds', '/worlds'],
    ['Backups', '/backups'],
    ['Domain', '/domain'],
    ['Metrics', '/metrics'],
    ['Profile', '/profile'],
    ['Settings', '/settings']
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">Bedrock Panel</div>
        {links.map(([name, to]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            {name}
          </NavLink>
        ))}
        <button className="btn btn-danger" onClick={logout}>Logout</button>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
