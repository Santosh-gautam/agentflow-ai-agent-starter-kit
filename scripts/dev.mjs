import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const services = [
  { name: 'server', cwd: 'server', color: '\x1b[36m' },
  { name: 'client', cwd: 'client', color: '\x1b[35m' },
];

const reset = '\x1b[0m';
const children = [];

const shutdown = (signal) => {
  for (const child of children) {
    if (!child.killed) {
      try {
        child.kill(signal);
      } catch {
        // Ignore already exited child
      }
    }
  }
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const svc of services) {
  const child = spawn(npmCmd, ['run', 'dev'], {
    cwd: svc.cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: isWindows,
  });

  const prefix = `${svc.color}[${svc.name}]${reset}`;
  child.stdout.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) console.log(`${prefix} ${line}`);
    }
  });
  child.stderr.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) console.error(`${prefix} ${line}`);
    }
  });
  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`${prefix} exited with code ${code}`);
    }
  });

  children.push(child);
}
