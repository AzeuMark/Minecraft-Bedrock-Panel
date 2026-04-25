const { spawn } = require('child_process');
const EventEmitter = require('events');
const path = require('path');
const fs = require('fs');
const env = require('../../config/env');

class BedrockService extends EventEmitter {
  constructor() {
    super();
    this.process = null;
    this.status = 'offline';
  }

  version() {
    const p = path.join(env.bedrockRoot, 'version.txt');
    if (fs.existsSync(p)) {
      return fs.readFileSync(p, 'utf8').trim() || 'unknown';
    }
    return env.bedrockVersionSource || 'unknown';
  }

  getState() {
    return {
      status: this.status,
      ip: env.bedrockIp,
      port: env.bedrockPort,
      portV6: env.bedrockPortV6,
      version: this.version()
    };
  }

  start() {
    if (this.process || this.status === 'starting') return this.getState();
    this.status = 'starting';
    this.emit('status', this.getState());

    const executable = path.join(env.bedrockRoot, env.bedrockExecutable);
    const command = fs.existsSync(executable) ? executable : env.bedrockExecutable;

    this.process = spawn(command, [], {
      cwd: env.bedrockRoot,
      stdio: ['pipe', 'pipe', 'pipe']
    });

    this.process.stdout.on('data', (chunk) => this.emit('line', chunk.toString()));
    this.process.stderr.on('data', (chunk) => this.emit('line', `[stderr] ${chunk.toString()}`));
    this.process.on('spawn', () => {
      this.status = 'online';
      this.emit('status', this.getState());
    });
    this.process.on('exit', () => {
      this.process = null;
      this.status = 'offline';
      this.emit('status', this.getState());
    });

    return this.getState();
  }

  stop() {
    if (!this.process) {
      this.status = 'offline';
      return this.getState();
    }

    this.status = 'stopping';
    this.emit('status', this.getState());
    this.process.stdin.write('stop\n');
    setTimeout(() => {
      if (this.process) this.process.kill('SIGTERM');
    }, 7000);

    return this.getState();
  }

  restart() {
    if (!this.process) return this.start();

    this.status = 'restarting';
    this.emit('status', this.getState());
    this.stop();
    setTimeout(() => this.start(), 3000);
    return this.getState();
  }

  sendCommand(command) {
    if (!this.process) {
      return { ok: false, error: 'Server is offline' };
    }
    this.process.stdin.write(`${command.trim()}\n`);
    return { ok: true };
  }
}

module.exports = new BedrockService();
