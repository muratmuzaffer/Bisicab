// Gönderen alan adının SPF / DKIM / DMARC kayıtlarını kontrol eder.
// Kullanım: node src/check-dns.mjs [alanadi.com] [--selector google]
import { resolveTxt, resolveMx } from 'node:dns/promises';
import { parseArgs } from 'node:util';
import { config } from './config.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { selector: { type: 'string', multiple: true } },
});
const domain = positionals[0] || config.fromEmail.split('@')[1];
if (!domain) {
  console.error('Alan adı verin: node src/check-dns.mjs bisicab.com');
  process.exit(1);
}
const selectors = values.selector ?? ['google', 'selector1', 'selector2', 'default', 'k1', 's1', 'mail', 'dkim'];

const txt = async (name) => {
  try {
    return (await resolveTxt(name)).map((r) => r.join(''));
  } catch {
    return [];
  }
};

const ok = (b, msg, fix) => console.log(`${b ? '✓' : '✗'} ${msg}${!b && fix ? `\n    → ${fix}` : ''}`);

console.log(`\nAlan adı: ${domain}\n`);

if (['gmail.com', 'outlook.com', 'hotmail.com', 'yahoo.com', 'icloud.com'].includes(domain)) {
  console.log('ℹ Ücretsiz bir posta sağlayıcısı kullanıyorsunuz; SPF/DKIM/DMARC sağlayıcı tarafından yönetilir.');
  console.log('  Yine de kendi alan adınızdan (ör. bisicab.com) göndermek teslim oranını belirgin şekilde artırır.\n');
}

const mx = await resolveMx(domain).catch(() => []);
ok(mx.length > 0, `MX kaydı (${mx.map((m) => m.exchange).join(', ') || 'yok'})`, 'Yanıtları alabilmek için MX kaydı ekleyin.');

const spf = (await txt(domain)).filter((r) => r.toLowerCase().startsWith('v=spf1'));
ok(spf.length === 1, `SPF: ${spf[0] ?? 'yok'}`, spf.length > 1
  ? 'Birden fazla SPF kaydı var; tek kayıtta birleştirin.'
  : 'Örn. Google Workspace: "v=spf1 include:_spf.google.com ~all"  ·  M365: "v=spf1 include:spf.protection.outlook.com -all"');

const found = [];
for (const s of selectors) {
  const r = (await txt(`${s}._domainkey.${domain}`)).find((x) => x.includes('p='));
  if (r) found.push(s);
}
ok(found.length > 0, `DKIM: ${found.length ? `bulundu (selector: ${found.join(', ')})` : 'bulunamadı'}`,
  'Posta sağlayıcınızın yönetim panelinden DKIM\'i etkinleştirin. Farklı selector kullanıyorsanız --selector ad ile deneyin.');

const dmarc = (await txt(`_dmarc.${domain}`)).find((r) => r.toLowerCase().startsWith('v=dmarc1'));
ok(Boolean(dmarc), `DMARC: ${dmarc ?? 'yok'}`, `_dmarc.${domain} için TXT: "v=DMARC1; p=none; rua=mailto:dmarc@${domain}" (sonra quarantine/reject'e yükseltin)`);

console.log('');
