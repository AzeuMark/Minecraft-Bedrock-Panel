import { useState } from 'react';
import { api } from '../../shared/api/client';

export function SettingsPage() {
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');

  async function destroy() {
    const result = await api.del('/settings/server', { confirm });
    setMessage(result.message || 'Done');
  }

  return (
    <>
      <h1>Danger Zone</h1>
      <div className="card">
        <p className="small">This deletes server runtime and world files. Backups are preserved by default.</p>
        <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Type DELETE_SERVER" />
        <button className="btn btn-danger" onClick={destroy}>Delete Server Entirely</button>
        {message && <p className="small">{message}</p>}
      </div>
    </>
  );
}
