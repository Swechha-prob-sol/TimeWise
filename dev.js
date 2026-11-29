import { spawn } from 'node:child_process';

console.log('\x1b[36m%s\x1b[0m', '================================================');
console.log('\x1b[36m%s\x1b[0m', ' 🚀 Starting TimeWise (API Server + Vite Client)');
console.log('\x1b[36m%s\x1b[0m', ' - Server: http://localhost:4000');
console.log('\x1b[36m%s\x1b[0m', ' - Client: http://localhost:5173');
console.log('\x1b[36m%s\x1b[0m', '================================================\n');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const server = spawn(npmCmd, ['run', 'dev', '--prefix', 'server'], {
  stdio: 'inherit',
  shell: isWin,
});

const client = spawn(npmCmd, ['run', 'dev', '--prefix', 'client'], {
  stdio: 'inherit',
  shell: isWin,
});

function cleanup() {
  console.log('\nShutting down TimeWise...');
  if (isWin) {
    if (server.pid) {
      try { spawn('taskkill', ['/pid', String(server.pid), '/T', '/F']); } catch {}
    }
    if (client.pid) {
      try { spawn('taskkill', ['/pid', String(client.pid), '/T', '/F']); } catch {}
    }
  } else {
    try { server.kill(); } catch {}
    try { client.kill(); } catch {}
  }
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
