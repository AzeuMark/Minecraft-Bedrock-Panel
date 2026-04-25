const http = require('http');
const app = require('./app');
const env = require('./config/env');
const { setupSocket } = require('./ws/socketServer');
const logger = require('./utils/logger');

const server = http.createServer(app);
setupSocket(server);

server.listen(env.appPort, () => {
  logger.info(`Backend listening on ${env.appPort}`);
});
