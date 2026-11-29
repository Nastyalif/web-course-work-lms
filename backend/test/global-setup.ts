import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadTestEnv } from './load-test-env.js';

export default function setup(): void {
  loadTestEnv();
  const backendRoot = fileURLToPath(new URL('..', import.meta.url));
  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    cwd: backendRoot,
    env: { ...process.env },
  });
}
