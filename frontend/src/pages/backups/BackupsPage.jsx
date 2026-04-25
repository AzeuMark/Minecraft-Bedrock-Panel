import { useEffect, useState } from 'react';
import { api } from '../../shared/api/client';

export function BackupsPage() {
  const [note, setNote] = useState('');
  const [folderId, setFolderId] = useState('');
  const [schedule, setSchedule] = useState('daily');
  const [jobs, setJobs] = useState([]);

  async function load() {
    const hist = await api.get('/backups/history');
    setJobs(hist.jobs || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function connectDrive() {
    const data = await api.get('/backups/connect-url');
    window.open(data.url, '_blank', 'noopener,noreferrer');
  }

  async function setFolder() {
    await api.patch('/backups/destination', { folderId });
  }

  async function runNow() {
    await api.post('/backups/manual', { note });
    setNote('');
    await load();
  }

  async function updateSchedule() {
    await api.patch('/backups/schedule', { mode: schedule });
  }

  return (
    <>
      <h1>Backups</h1>
      <div className="card">
        <button className="btn" onClick={connectDrive}>Connect Google Drive</button>
        <input value={folderId} onChange={(e) => setFolderId(e.target.value)} placeholder="Google Drive Folder ID" />
        <button className="btn" onClick={setFolder}>Save Folder</button>
      </div>

      <div className="card">
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={50} placeholder="Manual backup note (max 50)" />
        <button className="btn" onClick={runNow}>Manual Backup Now</button>
      </div>

      <div className="card">
        <select value={schedule} onChange={(e) => setSchedule(e.target.value)}>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
        <button className="btn" onClick={updateSchedule}>Save Schedule</button>
      </div>

      <div className="card">
        <h3>Backup History</h3>
        {jobs.map((j) => (
          <div key={j.id} className="small">#{j.id} - {j.file_name} - {j.status}</div>
        ))}
      </div>
    </>
  );
}
