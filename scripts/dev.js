#!/usr/bin/env node
// Root `npm run dev`: starts the API server (server/, with --watch like
// `server`'s own dev script) and the Vite client (client/) together.
// Stdlib only — no concurrent-runner dependency (see docs/decisions.md).
// Requires dependencies installed in both packages (`npm --prefix server
// install` and `npm --prefix client install`).
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const viteBin = path.join(root, 'client', 'node_modules', 'vite', 'bin', 'vite.js');
const serverEntry = path.join(root, 'server', 'src', 'server.js');

if (!fs.existsSync(serverEntry)) {
  console.error('dev: server/src/server.js not found. Run `npm --prefix server install` first.');
  process.exit(1);
}
if (!fs.existsSync(viteBin)) {
  console.error('dev: Vite not found in client/node_modules. Run `npm --prefix client install` first.');
  process.exit(1);
}

const children = [];
function start(command, args, cwd, label) {
  const child = spawn(command, args, { cwd, stdio: 'inherit', env: process.env });
  children.push({ child, label });
  child.on('error', (err) => {
    console.error(`dev: failed to start ${label}: ${err.message}`);
    shutdown(1);
  });
  child.on('exit', (code, signal) => {
    if (shuttingDown) return;
    if (code !== 0) {
      console.error(`dev: ${label} exited (${signal || `code ${code}`}); stopping the other process.`);
      shutdown(code || 1);
    } else {
      shutdown(0);
    }
  });
  return child;
}

let shuttingDown = false;
function shutdown(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const { child } of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  // Give children a moment to exit before forcing; then exit with `code`.
  setTimeout(() => process.exit(code), 300).unref();
  // If both children are already gone the timeout above may not fire on an
  // empty event loop, so also exit on the next tick when nothing is alive.
  setImmediate(() => {
    if (children.every(({ child }) => child.exitCode !== null)) process.exit(code);
  });
}

process.on('SIGINT', () => shutdown(130));
process.on('SIGTERM', () => shutdown(143));

start(process.execPath, ['--watch', serverEntry], root, 'server');
start(process.execPath, [viteBin, '--port', '5173', '--strictPort'], path.join(root, 'client'), 'client');
