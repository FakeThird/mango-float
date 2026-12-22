// File: start.js
// Purpose: One-file launcher: checks dependencies, then runs the API server and the web app together and stops both on Ctrl+C.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIR = path.join(ROOT, 'client');
const SERVER_ENTRY = path.join(ROOT, 'server', 'index.js');
const VITE_BIN = path.join(CLIENT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
const STOP_DELAY_MS = 300;

const args = new Set(process.argv.slice(2));
const watch = args.has('--watch');
const openBrowser = !args.has('--no-open');

const children = [];
let stopping = false;

function stop(code = 0) {
  if (stopping) return;

  stopping = true;
  children.forEach((child) => child.kill());
  setTimeout(() => process.exit(code), STOP_DELAY_MS);
}

function installIfMissing(dir, label) {
  if (existsSync(path.join(dir, 'node_modules'))) return;

  console.log(`[start] installing ${label} dependencies...`);
  const result = spawnSync('npm', ['install'], { cwd: dir, stdio: 'inherit', shell: true });

  if (result.status !== 0) {
    console.error(`[start] npm install failed for the ${label}`);
    process.exit(1);
  }
}

function prefixLines(stream, label, write) {
  readline.createInterface({ input: stream }).on('line', (line) => write(`[${label}] ${line}`));
}

function run(label, commandArgs, cwd) {
  const child = spawn(process.execPath, commandArgs, {
    cwd,
    env: { ...process.env, FORCE_COLOR: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  prefixLines(child.stdout, label, console.log);
  prefixLines(child.stderr, label, console.error);

  child.on('exit', (code) => {
    if (stopping) return;

    console.error(`[start] the ${label} stopped (code ${code}); shutting everything down`);
    stop(code || 1);
  });

  children.push(child);
}

installIfMissing(ROOT, 'server');
installIfMissing(CLIENT_DIR, 'client');

if (!existsSync(VITE_BIN)) {
  console.error('[start] Vite was not found in client/node_modules. Run: npm install --prefix client');
  process.exit(1);
}

if (!existsSync(path.join(ROOT, '.env'))) {
  console.warn('[start] no .env file found; add your keys to .env (see the README)');
}

run('server', [...(watch ? ['--watch'] : []), SERVER_ENTRY], ROOT);
run('app', [VITE_BIN, ...(openBrowser ? ['--open'] : [])], CLIENT_DIR);

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

console.log('[start] press Ctrl+C to stop everything');