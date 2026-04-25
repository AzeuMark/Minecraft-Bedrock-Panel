import { useEffect, useState } from 'react';
import { api } from '../../shared/api/client';
import { openPanelSocket } from '../../shared/socket/socket';

export function DashboardPage() {
  const [meta, setMeta] = useState(null);

  useEffect(() => {
    api.get('/server/meta').then(setMeta).catch(() => null);
    let ws;
    openPanelSocket((msg) => {
      if (msg.type === 'status') setMeta(msg.payload);
    }).then((s) => {
      ws = s;
    });
    return () => ws?.close();
  }, []);

  async function action(type) {
    const next = await api.post(`/server/${type}`, {});
    setMeta(next);
  }

  return (
    <>
      <h1>Dashboard</h1>
      <div className="grid-3">
        <div className="card"><b>IP</b><div className="small">{meta?.ip || '-'}</div></div>
        <div className="card"><b>Port</b><div className="small">{meta?.port || '-'}</div></div>
        <div className="card"><b>Version</b><div className="small">{meta?.version || '-'}</div></div>
      </div>
      <div className="card">
        <p>Status: <b>{meta?.status || 'offline'}</b></p>
        <button className="btn" onClick={() => action('start')}>START</button>
        <button className="btn" onClick={() => action('restart')}>RESTART</button>
        <button className="btn btn-danger" onClick={() => action('stop')}>STOP</button>
      </div>
    </>
  );
}
