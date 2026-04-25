import { useEffect, useState } from 'react';
import { api } from '../../shared/api/client';
import { openPanelSocket } from '../../shared/socket/socket';

export function ConsolePage() {
  const [command, setCommand] = useState('say Hello from panel');
  const [lines, setLines] = useState([]);

  useEffect(() => {
    let ws;
    openPanelSocket((msg) => {
      if (msg.type === 'console') {
        setLines((prev) => [...prev.slice(-299), msg.payload.line.trimEnd()]);
      }
    }).then((s) => {
      ws = s;
    });

    return () => ws?.close();
  }, []);

  async function send() {
    await api.post('/console/command', { command });
    setCommand('');
  }

  return (
    <>
      <h1>Minecraft Console</h1>
      <div className="card">
        <input value={command} onChange={(e) => setCommand(e.target.value)} placeholder="Enter Minecraft command" />
        <button className="btn" onClick={send}>Send</button>
      </div>
      <pre className="log">{lines.join('\n')}</pre>
    </>
  );
}
