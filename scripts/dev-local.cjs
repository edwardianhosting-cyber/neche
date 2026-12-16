const { spawn } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const projects = [
  { name: 'backend', cwd: path.resolve(__dirname, '..', 'backend') },
  { name: 'frontend', cwd: path.resolve(__dirname, '..', 'frontend') },
];

function lanAddress() {
  for (const interfaces of Object.values(os.networkInterfaces())) {
    for (const address of interfaces || []) {
      if (address.family === 'IPv4' && !address.internal) return address.address;
    }
  }
  return 'localhost';
}

const children = projects.map(({ name, cwd }) => {
  const child = spawn(npm, ['run', 'dev'], {
    cwd,
    stdio: 'inherit',
    env: process.env,
  });
  child.on('exit', (code) => {
    if (code !== 0) console.error(`[${name}] exited with code ${code}`);
  });
  return child;
});

const host = lanAddress();
console.log(`Neche's Kitchen local site: http://${host}:5173`);
console.log(`Neche's Kitchen API: http://${host}:4001`);

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
