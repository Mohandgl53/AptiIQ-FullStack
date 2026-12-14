import { spawn } from 'node:child_process';
import { config } from 'dotenv';
config({ path: new URL('../.env', import.meta.url), quiet: true });

const sourceUrl = process.env.DATABASE_URL;
if (!sourceUrl) throw new Error('DATABASE_URL is required.');
const database = new URL(sourceUrl);
const databaseName = decodeURIComponent(database.pathname.slice(1));
const expectedName = 'aptiiq_curriculum_rehearsal_20261210_codex1';
if (!['localhost', '127.0.0.1', '::1'].includes(database.hostname)) {
  throw new Error('Refusing to run curriculum integration tests because DATABASE_URL does not point to a local PostgreSQL instance.');
}
database.pathname = `/${expectedName}`;
const testEnvironment = { ...process.env, DATABASE_URL: database.toString(), NODE_ENV: 'test' };

const child = spawn(process.execPath, ['--test', 'test/curriculum.integration.test.mjs'], { stdio: 'inherit', env: testEnvironment });
child.on('exit', (code) => process.exit(code ?? 1));
