import { spawn } from 'node:child_process';
import { resolveE2eUri, rootDir } from './env.js';

// Before the run: reset + seed ONLY biteway_e2e using the server seed script
// (clears Orders/Foods/Restaurants in that database and inserts the seed
// catalogue). The shared biteway database is never touched: resolveE2eUri
// asserts the database name is exactly biteway_e2e, and the seed script
// receives that URI through the environment (dotenv in the server does not
// override values already set in the environment).
export default async function globalSetup() {
  const e2eUri = resolveE2eUri();
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['server/src/seed/seed.js'], {
      cwd: rootDir,
      env: { ...process.env, MONGODB_URI: e2eUri },
      stdio: 'inherit',
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`e2e seed failed with exit code ${code}`));
    });
  });
}
