import { useEffect, useState } from 'react';
import { api } from '../../shared/api/client';

export function LogsPage() {
  const [lines, setLines] = useState([]);

  useEffect(() => {
    api.get('/logs/recent').then((data) => setLines(data.lines || [])).catch(() => null);
  }, []);

  return (
    <>
      <h1>Full Server Logs</h1>
      <p className="small">This view shows backend and service-level logs.</p>
      <pre className="log">{lines.join('\n')}</pre>
    </>
  );
}
