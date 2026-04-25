import { useEffect, useState } from 'react';
import { api } from '../../shared/api/client';

export function ProfilePage() {
  const [profile, setProfile] = useState({ username: '', email: '' });
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState(null);

  async function load() {
    const p = await api.get('/profile');
    setProfile({ username: p.user.username || '', email: p.user.email || '' });
  }

  useEffect(() => {
    load();
  }, []);

  async function save() {
    await api.patch('/profile', { ...profile, password: password || undefined });
    setPassword('');
  }

  async function uploadAvatar() {
    if (!avatar) return;
    const form = new FormData();
    form.append('avatar', avatar);
    const base = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
    await fetch(`${base}/profile/avatar`, { method: 'POST', body: form, credentials: 'include' });
  }

  return (
    <>
      <h1>Profile</h1>
      <div className="card">
        <input value={profile.username} onChange={(e) => setProfile((p) => ({ ...p, username: e.target.value }))} placeholder="Username" />
        <input value={profile.email} onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))} placeholder="Email" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New Password" type="password" />
        <button className="btn" onClick={save}>Save Profile</button>
      </div>
      <div className="card">
        <input type="file" onChange={(e) => setAvatar(e.target.files?.[0] || null)} />
        <button className="btn" onClick={uploadAvatar}>Upload Avatar (max 3MB)</button>
      </div>
    </>
  );
}
