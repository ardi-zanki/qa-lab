// Starts the app on a spare port with an in-memory database, runs the Postman
// collection with Newman against it, then stops the app.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const port = process.env.POSTMAN_PORT ?? '4175';
const baseUrl = `http://127.0.0.1:${port}`;
const root = fileURLToPath(new URL('..', import.meta.url));

const server = spawn(process.execPath, ['app/server.js'], {
  cwd: root,
  env: { ...process.env, PORT: port, APPROVAL_DB: ':memory:', APPROVAL_LEGACY_BUG: '0' },
  stdio: ['ignore', 'inherit', 'inherit'],
});
let serverExited = false;
server.on('exit', () => { serverExited = true; });

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (serverExited) throw new Error('The app exited before it became ready.');
    try {
      await fetch(`${baseUrl}/`);
      return;
    } catch {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  throw new Error(`The app did not respond at ${baseUrl}.`);
}

function runNewman() {
  const args = [
    'newman', 'run', 'postman/Document-Approval-QA.postman_collection.json',
    '--env-var', `baseUrl=${baseUrl}`,
    '--reporters', 'cli,junit',
    '--reporter-junit-export', 'newman-report/junit.xml',
  ];
  return new Promise(resolve => {
    const child = spawn('npx', ['--no-install', ...args], { cwd: root, stdio: 'inherit' });
    child.on('exit', code => resolve(code ?? 1));
  });
}

let exitCode = 1;
try {
  await waitForServer();
  exitCode = await runNewman();
} catch (error) {
  console.error(error.message);
} finally {
  server.kill();
}
process.exit(exitCode);
