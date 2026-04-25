import { useEffect, useState } from 'react';
import { api } from '../../shared/api/client';

export function DomainPage() {
  const [subdomain, setSubdomain] = useState('');
  const [status, setStatus] = useState(null);

  async function refresh() {
    const s = await api.get('/domain/status');
    setStatus(s);
    if (s.subdomain) setSubdomain(s.subdomain);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function save() {
    await api.patch('/domain/config', { subdomain });
    await refresh();
  }

  async function dns() {
    const d = await api.post('/domain/validate-dns', {});
    alert(d.message);
  }

  async function ssl() {
    const s = await api.post('/domain/provision-ssl', {});
    alert(s.message || s.error || 'Done');
  }

  return (
    <>
      <h1>Domain & SSL</h1>
      <div className="card">
        <input value={subdomain} onChange={(e) => setSubdomain(e.target.value)} placeholder="panel.example.com" />
        <button className="btn" onClick={save}>Save Subdomain</button>
        <button className="btn" onClick={dns}>Validate DNS</button>
        <button className="btn" onClick={ssl}>Provision SSL</button>
        <p className="small">Provider: {status?.provider || 'namecom'} | Auto provision: {String(status?.autoProvisionEnabled)}</p>
      </div>
    </>
  );
}
