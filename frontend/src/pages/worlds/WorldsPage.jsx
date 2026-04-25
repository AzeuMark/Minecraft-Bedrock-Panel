import { useEffect, useState } from 'react';
import { api } from '../../shared/api/client';

export function WorldsPage() {
  const [worlds, setWorlds] = useState([]);
  const [name, setName] = useState('');
  const [file, setFile] = useState(null);

  async function load() {
    const data = await api.get('/worlds');
    setWorlds(data.worlds || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function upload() {
    const form = new FormData();
    form.append('world', file);
    form.append('name', name || file.name.replace(/\.[^/.]+$/, ''));

    const base = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
    const response = await fetch(`${base}/worlds/upload`, { method: 'POST', credentials: 'include', body: form });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || 'Upload failed');
    }

    setFile(null);
    setName('');
    await load();
  }

  async function activate(worldName) {
    await api.post('/worlds/activate', { name: worldName });
    await load();
  }

  return (
    <>
      <h1>World Manager</h1>
      <div className="card">
        <input placeholder="Optional world name" value={name} onChange={(e) => setName(e.target.value)} />
        <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        <button className="btn" onClick={upload} disabled={!file}>Upload World</button>
      </div>

      <div className="card">
        {worlds.map((w) => (
          <div key={w.name} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span>{w.name}</span>
            <div>
              <button className="btn" onClick={() => activate(w.name)}>Activate</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
