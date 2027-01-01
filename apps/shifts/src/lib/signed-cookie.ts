import { createHmac, timingSafeEqual } from 'crypto';

function signature(value: string): string {
  const secret =
    process.env.DRIVER_SESSION_SECRET?.trim() ||
    process.env.SHIFTS_ADMIN_PASSWORD?.trim() ||
    'bisicab-driver-dev-secret';
  return createHmac('sha256', secret).update(value).digest('base64url');
}

/** Süresi dolan, imzalı yetki çerezi. `scope` farklı yetkilerin birbirinin yerine geçmesini önler. */
export function createSignedGrant(scope: string, maxAgeSec: number): string {
  const exp = Math.floor(Date.now() / 1000) + maxAgeSec;
  return `${exp}.${signature(`${scope}:${exp}`)}`;
}

export function isValidSignedGrant(scope: string, raw: string | undefined): boolean {
  const [exp, sig] = (raw ?? '').split('.');
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) <= Date.now() / 1000) return false;
  const given = Buffer.from(sig);
  const expected = Buffer.from(signature(`${scope}:${exp}`));
  return given.length === expected.length && timingSafeEqual(given, expected);
}
