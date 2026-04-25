import { useEffect, useState } from 'react';
import { openPanelSocket } from '../../shared/socket/socket';

export function MetricsPage() {
  const [metrics, setMetrics] = useState({});

  useEffect(() => {
    let ws;
    openPanelSocket((msg) => {
      if (msg.type === 'metrics') setMetrics(msg.payload);
    }).then((s) => {
      ws = s;
    });
    return () => ws?.close();
  }, []);

  return (
    <>
      <h1>Realtime Metrics</h1>
      <div className="grid-3">
        <div className="card"><b>CPU</b><div>{metrics.cpu ?? '-'}%</div></div>
        <div className="card"><b>RAM</b><div>{metrics.memoryPercent ?? '-'}%</div></div>
        <div className="card"><b>Timestamp</b><div className="small">{metrics.ts ?? '-'}</div></div>
      </div>
    </>
  );
}
