import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const rootDir = path.resolve(here, '..', '..');

function readRootEnvValue(key) {
  const envPath = path.join(rootDir, '.env');
  if (!fs.existsSync(envPath)) return null;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([^#=\s]+)\s*=\s*(.*)$/);
    if (match && match[1] === key) return match[2].trim().replace(/^["']|["']$/g, '');
  }
  return null;
}

/**
 * The e2e database is biteway_e2e ONLY — never the shared biteway database.
 * Default: derive the URI from the shared MONGODB_URI in the repo-root .env
 * by replacing the database name. Override with E2E_MONGODB_URI (its database
 * name must still be exactly biteway_e2e, e.g. a local mongod when the shared
 * Atlas cluster is unreachable from the test machine).
 */
export function resolveE2eUri() {
  let uri = process.env.E2E_MONGODB_URI || null;
  if (!uri) {
    const shared = readRootEnvValue('MONGODB_URI');
    if (!shared) {
      throw new Error(
        'e2e: no MONGODB_URI in repo-root .env and E2E_MONGODB_URI is not set. ' +
          'Copy .env.example to .env (shared string from BACKEND) or set E2E_MONGODB_URI.',
      );
    }
    const url = new URL(shared);
    url.pathname = '/biteway_e2e';
    uri = url.toString();
  }
  const dbName = new URL(uri).pathname.replace(/^\//, '').split('/')[0];
  if (dbName !== 'biteway_e2e') {
    throw new Error(`e2e: refusing to run against database "${dbName || '(none)'}"; expected exactly "biteway_e2e".`);
  }
  return uri;
}
