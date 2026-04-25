const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

export async function openPanelSocket(onMessage) {
  const tokenRes = await fetch(`${API_BASE}/auth/ws-token`, { credentials: 'include' });
  if (!tokenRes.ok) throw new Error('Failed to get WebSocket token');
  const { token } = await tokenRes.json();

  const wsBase = API_BASE.replace('http', 'ws');
  const socket = new WebSocket(`${wsBase}/ws?token=${encodeURIComponent(token)}`);
  socket.onmessage = (event) => {
    try {
      onMessage(JSON.parse(event.data));
    } catch {
      // Ignore malformed payloads to keep socket robust.
    }
  };
  return socket;
}
