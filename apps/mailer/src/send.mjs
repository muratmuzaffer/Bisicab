// BisiCab toplu gönderim.
//
//   Kuru çalıştırma (varsayılan, hiçbir şey göndermez):
//     node src/send.mjs --template tanitim --range 23070002000-23070002097
//   Önce kendinize test:
//     node src/send.mjs --template tanitim --test siz@ornek.com
//   Gerçek gönderim:
//     node src/send.mjs --template tanitim --range 23070002000-23070002097 --live
//
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import nodemailer from 'nodemailer';
import { config, assertSendConfig, DATA_DIR } from './config.mjs';
import { parseRange, fromCsv, cleanList } from './recipients.mjs';
import { getTemplate } from './templates/index.mjs';
import { buildContext, unsubscribeHeaders, DEFAULT_REASON } from './context.mjs';

const { values: args } = parseArgs({
  options: {
    template: { type: 'string', short: 't' },
    range: { type: 'string', short: 'r' },
    domain: { type: 'string', short: 'd', default: 'stu.yasar.edu.tr' },
    csv: { type: 'string' },
    test: { type: 'string' },
    live: { type: 'boolean', default: false },
    yes: { type: 'boolean', short: 'y', default: false },
    limit: { type: 'string' },
    campaign: { type: 'string' },
    reason: { type: 'string', default: DEFAULT_REASON },
  },
});

const LOG_FILE = path.join(DATA_DIR, 'sent-log.jsonl');
const MAX_RETRIES = 3;
const MAX_CONSECUTIVE_FAILS = 5;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (min, max) => min + Math.random() * (max - min);
const today = () => new Date().toISOString().slice(0, 10);

function readLog() {
  if (!existsSync(LOG_FILE)) return [];
  return readFileSync(LOG_FILE, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}
const log = (entry) => appendFileSync(LOG_FILE, JSON.stringify({ ts: new Date().toISOString(), ...entry }) + '\n');

function createTransport() {
  return nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    requireTLS: !config.smtp.secure,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
    pool: false, // her mail ayrı, sıralı — ani patlama yok
  });
}

function buildMessage(template, recipient, campaign) {
  const ctx = buildContext(recipient, { reason: args.reason });
  const { subject, html, text, attachments = [] } = template.render(ctx);
  const fromDomain = config.fromEmail.split('@')[1];
  return {
    from: { name: config.fromName, address: config.fromEmail },
    to: recipient.email, // her alıcıya ayrı mail: BCC/CC yığını yok
    replyTo: config.replyTo,
    subject,
    text, // düz metin alternatifi (multipart/alternative) — spam skorunu ciddi düşürür
    html,
    attachments, // gömülü (cid:) görseller
    messageId: `<${randomUUID()}@${fromDomain}>`,
    headers: {
      ...unsubscribeHeaders(recipient.email),
      'X-Entity-Ref-ID': randomUUID(), // Gmail'in farklı alıcılara giden mailleri tek konuşmada birleştirmesini önler
      'X-Campaign-ID': campaign,
    },
  };
}

async function sendWithRetry(transport, msg) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await transport.sendMail(msg);
    } catch (err) {
      const code = err.responseCode ?? 0;
      const permanent = code >= 500 && code < 600;
      if (permanent || attempt >= MAX_RETRIES) throw err;
      const wait = 60_000 * attempt; // 4xx / ağ hatası: geri çekil ve tekrar dene
      console.warn(`   ↻ geçici hata (${code || err.code}), ${wait / 1000} sn sonra tekrar denenecek…`);
      await sleep(wait);
    }
  }
}

async function confirm(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ans = await rl.question(question);
  rl.close();
  return ans.trim().toUpperCase() === 'EVET';
}

async function main() {
  if (!args.template) throw new Error('--template gerekli (tanitim | ogrenci-indirimi | etkinlik)');
  const template = getTemplate(args.template);
  const campaign = args.campaign || `${template.meta.id}-${today()}`;

  // --- TEST modu: tek bir adrese gönder ---
  if (args.test) {
    assertSendConfig();
    const transport = createTransport();
    await transport.verify();
    const info = await transport.sendMail(buildMessage(template, { email: args.test, name: '' }, `${campaign}-test`));
    console.log(`✓ Test maili gönderildi → ${args.test} (${info.messageId})`);
    console.log('  Gelen kutusunda mı, spamda mı kontrol edin; Gmail\'de "Orijinali göster" ile SPF/DKIM/DMARC = PASS olmalı.');
    return;
  }

  // --- Alıcı listesi ---
  let list;
  if (args.csv) list = fromCsv(path.resolve(args.csv));
  else if (args.range) list = parseRange(args.range, args.domain);
  else throw new Error('--range 23070002000-23070002097 veya --csv dosya.csv gerekli');

  const { valid, skipped } = cleanList(list);
  const history = readLog();
  const alreadySent = new Set(history.filter((e) => e.campaign === campaign && e.status === 'sent').map((e) => e.email));
  let queue = valid.filter((r) => !alreadySent.has(r.email));

  const sentToday = history.filter((e) => e.status === 'sent' && e.ts.startsWith(today())).length;
  const remainingToday = Math.max(0, config.dailyLimit - sentToday);
  const cap = Math.min(remainingToday, args.limit ? Number(args.limit) : Infinity);
  const deferred = Math.max(0, queue.length - cap);
  queue = queue.slice(0, cap);

  const avg = (config.delayMinSec + config.delayMaxSec) / 2;
  console.log(`
Şablon     : ${template.meta.title}
Kampanya   : ${campaign}
Konu       : ${template.render(buildContext(valid[0] ?? { email: 'x@x.x' })).subject}
Alıcı      : ${list.length} adres  →  geçerli ${valid.length}, atlanan ${skipped.length}
Daha önce  : ${alreadySent.size} adrese bu kampanya zaten gitti (atlanacak)
Bu tur     : ${queue.length} mail${deferred ? `  (${deferred} adres günlük sınır/limit nedeniyle sonraki tura kaldı)` : ''}
İlk / son  : ${queue[0]?.email ?? '-'}  …  ${queue.at(-1)?.email ?? '-'}
Tahmini    : ~${Math.ceil((queue.length * avg) / 60)} dk (${config.delayMinSec}–${config.delayMaxSec} sn aralıkla)
`);
  for (const s of skipped.slice(0, 10)) console.log(`  – atlandı: ${s.email} (${s.reason})`);

  if (!args.live) {
    console.log('KURU ÇALIŞTIRMA — hiçbir mail gönderilmedi. Göndermek için --live ekleyin.');
    return;
  }
  if (!queue.length) return console.log('Gönderilecek kimse yok.');

  assertSendConfig();
  if (!args.yes && !(await confirm(`${queue.length} kişiye gerçekten gönderilsin mi? Onay için EVET yazın: `))) {
    return console.log('İptal edildi.');
  }

  const transport = createTransport();
  await transport.verify();
  console.log('SMTP bağlantısı doğrulandı.\n');

  let stop = false;
  process.on('SIGINT', () => {
    if (stop) process.exit(1);
    stop = true;
    console.log('\n⏸  Durduruluyor… (kaldığı yerden devam etmek için aynı komutu tekrar çalıştırın)');
  });

  let ok = 0;
  let fail = 0;
  let consecutiveFails = 0;
  for (const [i, r] of queue.entries()) {
    if (stop) break;
    const tag = `[${String(i + 1).padStart(3)}/${queue.length}]`;
    try {
      const info = await sendWithRetry(transport, buildMessage(template, r, campaign));
      log({ campaign, email: r.email, status: 'sent', messageId: info.messageId });
      console.log(`${tag} ✓ ${r.email}`);
      ok++;
      consecutiveFails = 0;
    } catch (err) {
      log({ campaign, email: r.email, status: 'failed', code: err.responseCode, error: String(err.message).slice(0, 300) });
      console.log(`${tag} ✗ ${r.email} — ${err.responseCode ?? ''} ${err.message.split('\n')[0]}`);
      fail++;
      if (++consecutiveFails >= MAX_CONSECUTIVE_FAILS) {
        console.error(`\n⛔ Art arda ${MAX_CONSECUTIVE_FAILS} hata: gönderen itibarını korumak için durduruldu. Logu inceleyin: ${LOG_FILE}`);
        break;
      }
    }
    if (i < queue.length - 1 && !stop) await sleep(rand(config.delayMinSec, config.delayMaxSec) * 1000);
  }
  transport.close();
  console.log(`\nBitti: ${ok} gönderildi, ${fail} hata. Log: ${LOG_FILE}`);
}

main().catch((err) => {
  console.error(`Hata: ${err.message}`);
  process.exit(1);
});
