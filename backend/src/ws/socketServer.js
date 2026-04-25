const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const si = require('systeminformation');
const env = require('../config/env');
const bedrockService = require('../modules/bedrock/service');

function setupSocket(server) {
  const wss = new WebSocket.Server({ server, path: '/ws' });

  function broadcast(type, payload) {
    const msg = JSON.stringify({ type, payload });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN && client.authenticated) {
        client.send(msg);
      }
    });
  }

  bedrockService.on('status', (status) => broadcast('status', status));
  bedrockService.on('line', (line) => broadcast('console', { line, ts: new Date().toISOString() }));

  setInterval(async () => {
    try {
      const [cpu, mem] = await Promise.all([si.currentLoad(), si.mem()]);
      broadcast('metrics', {
        cpu: Number(cpu.currentLoad.toFixed(2)),
        memoryPercent: Number(((mem.used / mem.total) * 100).toFixed(2)),
        ts: new Date().toISOString()
      });
    } catch {
      // Keep websocket stream resilient during transient metric collector failures.
    }
  }, env.metricsPushIntervalMs);

  wss.on('connection', (socket, req) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const token = url.searchParams.get('token');
    if (!token) return socket.close(1008, 'Unauthorized');

    try {
      jwt.verify(token, env.jwtAccessSecret);
      socket.authenticated = true;
      socket.send(JSON.stringify({ type: 'status', payload: bedrockService.getState() }));
    } catch {
      socket.close(1008, 'Unauthorized');
    }
  });

  return { wss, broadcast };
}

module.exports = { setupSocket };
