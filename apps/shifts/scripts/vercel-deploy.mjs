import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const shiftsRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(shiftsRoot, '../..');
const envPath = path.join(shiftsRoot, '.env.local');

function loadEnv(filePath) {
  return Object.fromEntries(
    readFileSync(filePath, 'utf8')
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith('#'))
      .map((line) => {
        const index = line.indexOf('=');
        const key = line.slice(0, index);
        let value = line.slice(index + 1).trim();
        if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
        return [key, value];
      })
  );
}

const env = loadEnv(envPath);
const requiredKeys = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SHIFTS_ADMIN_PASSWORD',
];
const optionalKeys = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'NETGSM_USERCODE',
  'NETGSM_PASSWORD',
  'NETGSM_MSGHEADER',
  'DRIVER_SESSION_SECRET',
  'NETGSM_SKIP',
];

for (const key of requiredKeys) {
  if (!env[key]) {
    console.error(`Missing ${key} in apps/shifts/.env.local`);
    process.exit(1);
  }
}

const keys = [...requiredKeys, ...optionalKeys.filter((key) => Boolean(env[key]))];
if (!env.NETGSM_USERCODE || !env.NETGSM_PASSWORD || !env.NETGSM_MSGHEADER) {
  console.warn(
    'Warning: Netgsm env eksik (NETGSM_USERCODE / NETGSM_PASSWORD / NETGSM_MSGHEADER). OTP SMS prod’da çalışmaz.'
  );
}

for (const key of keys) {
  for (const target of ['production', 'preview', 'development']) {
    const isPublic = key.startsWith('NEXT_PUBLIC_');
    // Vercel: NEXT_PUBLIC_* secret visibility Production/Preview'da reddediliyor
    const args = [
      'vercel',
      'env',
      'add',
      key,
      target,
      '--force',
      '--yes',
      '--project',
      'bisicab-shifts',
    ];
    if (isPublic) {
      args.push('--visibility', 'config');
    }
    const result = spawnSync('npx', args, {
      cwd: repoRoot,
      input: `${env[key]}\n`,
      stdio: ['pipe', 'inherit', 'inherit'],
      shell: true,
    });
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
}

const deploy = spawnSync(
  'npx',
  [
    'vercel',
    'deploy',
    '--prod',
    '--yes',
    '--project',
    'bisicab-shifts',
    '--local-config',
    'apps/shifts/vercel.json',
  ],
  {
    cwd: repoRoot,
    stdio: 'inherit',
    shell: true,
  }
);

process.exit(deploy.status ?? 1);
