import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = path.join(ROOT, 'data');

const envFile = path.join(ROOT, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const env = (k, d = '') => (process.env[k] ?? d).trim();

export const config = {
  smtp: {
    host: env('SMTP_HOST'),
    port: Number(env('SMTP_PORT', '465')),
    secure: env('SMTP_SECURE', 'true') === 'true',
    user: env('SMTP_USER'),
    pass: env('SMTP_PASS'),
  },
  fromName: env('FROM_NAME', 'BisiCab'),
  fromEmail: env('FROM_EMAIL'),
  replyTo: env('REPLY_TO') || env('FROM_EMAIL'),
  unsubscribeEmail: env('UNSUBSCRIBE_EMAIL') || env('FROM_EMAIL'),
  unsubscribeUrl: env('UNSUBSCRIBE_URL'),
  companyAddress: env('COMPANY_ADDRESS', 'İzmir'),
  websiteUrl: env('WEBSITE_URL', 'https://bisicab.com'),
  delayMinSec: Number(env('DELAY_MIN_SEC', '20')),
  delayMaxSec: Number(env('DELAY_MAX_SEC', '45')),
  dailyLimit: Number(env('DAILY_LIMIT', '150')),
};

export function assertSendConfig() {
  const missing = [];
  for (const [k, v] of Object.entries({
    SMTP_HOST: config.smtp.host,
    SMTP_USER: config.smtp.user,
    SMTP_PASS: config.smtp.pass,
    FROM_EMAIL: config.fromEmail,
  })) if (!v) missing.push(k);
  if (missing.length) {
    throw new Error(`.env eksik: ${missing.join(', ')} (bkz. .env.example)`);
  }
  const fromDomain = config.fromEmail.split('@')[1]?.toLowerCase();
  const userDomain = config.smtp.user.split('@')[1]?.toLowerCase();
  if (userDomain && fromDomain !== userDomain) {
    console.warn(
      `⚠  FROM_EMAIL (${fromDomain}) ile SMTP_USER (${userDomain}) alan adı farklı. ` +
        'SPF/DKIM hizalaması bozulur ve mailler spama düşebilir.',
    );
  }
}
