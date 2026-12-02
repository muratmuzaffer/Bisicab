// Tüm şablonları preview/ klasörüne HTML + TXT olarak yazar. SMTP gerekmez.
// Kullanım: node src/preview.mjs [--name Ayşe]
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { ROOT } from './config.mjs';
import { templates } from './templates/index.mjs';
import { buildContext } from './context.mjs';

const { values } = parseArgs({ options: { name: { type: 'string', default: '' }, out: { type: 'string' } } });
const outDir = values.out ? path.resolve(values.out) : path.join(ROOT, 'preview');
mkdirSync(outDir, { recursive: true });

const ctx = buildContext({ email: '23070002000@stu.yasar.edu.tr', name: values.name });
const cards = [];
for (const t of Object.values(templates)) {
  const { subject, preheader, html: raw, text, attachments = [] } = t.render(ctx);
  // Tarayıcı önizlemesi için cid: referanslarını yerel dosyalara çevir
  let html = raw;
  for (const a of attachments) {
    const local = `${t.meta.id}-${a.filename}`;
    copyFileSync(a.path, path.join(outDir, local));
    html = html.replaceAll(`cid:${a.cid}`, local);
  }
  writeFileSync(path.join(outDir, `${t.meta.id}.html`), html);
  writeFileSync(path.join(outDir, `${t.meta.id}.txt`), `Konu: ${subject}\n\n${text}\n`);
  const kb = (Buffer.byteLength(html) / 1024).toFixed(1);
  console.log(`✓ ${t.meta.id.padEnd(18)} ${kb} KB  ·  ${subject}`);
  cards.push(`<li><a href="${t.meta.id}.html">${t.meta.title}</a><br><small>${subject} — ${preheader}</small></li>`);
}
writeFileSync(
  path.join(outDir, 'index.html'),
  `<!doctype html><meta charset="utf-8"><title>BisiCab şablonları</title><body style="font-family:sans-serif;padding:24px"><h1>BisiCab e-posta şablonları</h1><ul>${cards.join('')}</ul></body>`,
);
console.log(`\nÖnizleme: ${path.join(outDir, 'index.html')}`);
