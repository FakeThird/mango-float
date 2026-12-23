// File: start.js
// Purpose: One-file launcher: checks dependencies, then runs the API server, the web app and (when configured) a local OmniRoute gateway together, and stops everything on Ctrl+C.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIR = path.join(ROOT, 'client');
const SERVER_ENTRY = path.join(ROOT, 'server', 'index.js');
const VITE_BIN = path.join(CLIENT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');

const STOP_TIMEOUT_MS = 5000;
const PROBE_TIMEOUT_MS = 800;
const DEFAULT_OMNIROUTE_URL = 'http://localhost:20128/v1';
const DEFAULT_OMNIROUTE_PORT = 20128;
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]', '::1'];
const OMNIROUTE_INSTALL = 'npm install -g --ignore-scripts --include=optional omniroute';

const args = new Set(process.argv.slice(2));
const watch = args.has('--watch');
const openBrowser = !args.has('--no-open');

const children = [];
let stopping = false;

async function stop(code = 0) {
  if (stopping) return;
  stopping = true;

  const exits = children.map(
    (child) =>
      new Promise((resolve) => {
        if (child.exitCode !== null || child.signalCode !== null) resolve();
        else child.once('exit', resolve);
      })
  );

  children.forEach((child) => child.kill());

  await Promise.race([
    Promise.all(exits),
    new Promise((resolve) => setTimeout(resolve, STOP_TIMEOUT_MS)),
  ]);

  process.exit(code);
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

function run(label, commandArgs, cwd, { required = true, env = {} } = {}) {
  const child = spawn(process.execPath, commandArgs, {
    cwd,
    env: { ...process.env, FORCE_COLOR: '1', ...env },
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  prefixLines(child.stdout, label, console.log);
  prefixLines(child.stderr, label, console.error);

  child.on('exit', (code) => {
    if (stopping) return;

    if (required) {
      console.error(`[start] the ${label} stopped (code ${code}); shutting everything down`);
      stop(code || 1);
    } else {
      console.warn(`[start] the ${label} stopped (code ${code}); continuing without it`);
    }
  });

  children.push(child);
}

function isPortOpen(host, port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const finish = (open) => {
      socket.destroy();
      resolve(open);
    };

    socket.setTimeout(PROBE_TIMEOUT_MS);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

function findOmnirouteEntry() {
  const globalRoot = spawnSync('npm', ['root', '-g'], { shell: true, encoding: 'utf8' }).stdout?.trim();
  const folders = [
    path.join(ROOT, 'node_modules', 'omniroute'),
    globalRoot ? path.join(globalRoot, 'omniroute') : '',
  ].filter(Boolean);

  for (const folder of folders) {
    const manifest = path.join(folder, 'package.json');
    if (!existsSync(manifest)) continue;

    const { bin } = JSON.parse(readFileSync(manifest, 'utf8'));
    const entry = typeof bin === 'string' ? bin : (bin?.omniroute ?? Object.values(bin ?? {})[0]);

    if (entry && existsSync(path.join(folder, entry))) return path.join(folder, entry);
  }

  return null;
}

async function startOmniroute(settings) {
  const url = new URL(settings.OMNIROUTE_BASE_URL || DEFAULT_OMNIROUTE_URL);
  const port = Number(url.port) || DEFAULT_OMNIROUTE_PORT;

  if (!LOCAL_HOSTS.includes(url.hostname)) {
    console.log('[start] OmniRoute is set to another host, so no local copy is started');
    return;
  }

  if (await isPortOpen(url.hostname.replace(/[[\]]/g, ''), port)) {
    console.log(`[start] OmniRoute is already running on port ${port}`);
    return;
  }

  const entry = findOmnirouteEntry();

  if (!entry) {
    console.warn(`[start] OmniRoute is not installed. Install it with: ${OMNIROUTE_INSTALL}`);
    return;
  }

  console.log(`[start] starting OmniRoute on port ${port}`);
  run('omniroute', [entry], os.homedir(), { required: false, env: { PORT: String(port) } });
}

installIfMissing(ROOT, 'server');
installIfMissing(CLIENT_DIR, 'client');

if (!existsSync(VITE_BIN)) {
  console.error('[start] Vite was not found in client/node_modules. Run: npm install --prefix client');
  process.exit(1);
}

const envFile = path.join(ROOT, '.env');
const { parse } = await import('dotenv');
const settings = existsSync(envFile) ? parse(readFileSync(envFile)) : {};

if (!existsSync(envFile)) {
  console.warn('[start] no .env file found; add your keys to .env (see the README)');
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

run('server', [...(watch ? ['--watch'] : []), SERVER_ENTRY], ROOT);
run('app', [VITE_BIN, ...(openBrowser ? ['--open'] : [])], CLIENT_DIR);

const wantsOmniroute =
  !args.has('--no-omniroute') && (args.has('--omniroute') || Boolean(settings.OMNIROUTE_API_KEY));

if (wantsOmniroute) await startOmniroute(settings);

console.log('[start] press Ctrl+C to stop everything');