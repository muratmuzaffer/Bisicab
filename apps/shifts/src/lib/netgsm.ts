/**
 * Netgsm SMS gönderimi.
 * Docs: https://www.netgsm.com.tr/dokuman/#http-get-sms-g%C3%B6nderme
 */

export interface NetgsmSendResult {
  ok: boolean;
  code: string;
  jobId?: string;
  raw: string;
}

function getConfig() {
  const usercode = process.env.NETGSM_USERCODE?.trim();
  const password = process.env.NETGSM_PASSWORD?.trim();
  const msgheader = process.env.NETGSM_MSGHEADER?.trim();
  if (!usercode || !password || !msgheader) {
    throw new Error(
      'Netgsm ayarları eksik. NETGSM_USERCODE, NETGSM_PASSWORD, NETGSM_MSGHEADER gerekli.'
    );
  }
  return { usercode, password, msgheader };
}

/** Netgsm başarı kodları genelde 00 / 01 / 02 ile başlar (bulk id). */
function parseNetgsmResponse(raw: string): NetgsmSendResult {
  const text = raw.trim();
  const code = text.split(/\s+/)[0] ?? text;
  const ok = /^(00|01|02)/.test(code) || /^\d{5,}$/.test(code);
  return {
    ok,
    code,
    jobId: ok ? text : undefined,
    raw: text,
  };
}

export async function sendNetgsmSms(phone: string, message: string): Promise<NetgsmSendResult> {
  const { usercode, password, msgheader } = getConfig();

  const url = new URL('https://api.netgsm.com.tr/sms/send/get');
  url.searchParams.set('usercode', usercode);
  url.searchParams.set('password', password);
  url.searchParams.set('gsmno', phone);
  url.searchParams.set('message', message);
  url.searchParams.set('msgheader', msgheader);
  url.searchParams.set('dil', 'TR');

  const res = await fetch(url.toString(), { method: 'GET', cache: 'no-store' });
  const raw = await res.text();
  const parsed = parseNetgsmResponse(raw);

  if (!parsed.ok) {
    console.error('Netgsm SMS hatası:', parsed.raw);
  }
  return parsed;
}

export function buildOtpSms(code: string): string {
  return `BisiCab Vardiya onay kodunuz: ${code}. 10 dakika gecerlidir. Kimseyle paylasmayin.`;
}
