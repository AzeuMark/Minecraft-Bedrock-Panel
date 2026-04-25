const express = require('express');
const si = require('systeminformation');
const { authRequired } = require('../../security/middleware');

const router = express.Router();

router.get('/live', authRequired, async (req, res) => {
  const [cpu, mem, fsSize, net] = await Promise.all([
    si.currentLoad(),
    si.mem(),
    si.fsSize(),
    si.networkStats()
  ]);

  res.json({
    cpu: Number(cpu.currentLoad.toFixed(2)),
    memory: {
      used: mem.used,
      total: mem.total,
      percent: Number(((mem.used / mem.total) * 100).toFixed(2))
    },
    disk: fsSize[0]
      ? {
          used: fsSize[0].used,
          total: fsSize[0].size,
          percent: Number(fsSize[0].use.toFixed(2))
        }
      : null,
    network: net[0]
      ? {
          rx_sec: net[0].rx_sec,
          tx_sec: net[0].tx_sec
        }
      : null
  });
});

module.exports = router;
