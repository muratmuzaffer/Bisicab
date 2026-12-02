import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './config.mjs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Öğrenci numarası aralığından adres üretir.
 * rangeFromStudentNumbers('23070002000', '23070002097', 'stu.yasar.edu.tr')
 * → 23070002000@stu.yasar.edu.tr … 23070002097@stu.yasar.edu.tr (98 adres)
 */
export function rangeFromStudentNumbers(start, end, domain) {
  if (!/^\d+$/.test(start) || !/^\d+$/.test(end)) {
    throw new Error('Aralık yalnızca rakamlardan oluşmalı: 23070002000-23070002097');
  }
  const a = BigInt(start);
  const b = BigInt(end);
  if (b < a) throw new Error('Bitiş numarası başlangıçtan küçük olamaz.');
  if (b - a > 5000n) throw new Error('Tek seferde en fazla 5000 adres üretilebilir.');
  const width = start.length;
  const out = [];
  for (let n = a; n <= b; n++) {
    out.push({ email: `${n.toString().padStart(width, '0')}@${domain}`.toLowerCase(), name: '' });
  }
  return out;
}

/** "23070002000-23070002097" biçimini çözer. */
export function parseRange(spec, domain) {
  const m = /^(\d+)\s*-\s*(\d+)$/.exec(spec ?? '');
  if (!m) throw new Error('--range biçimi: 23070002000-23070002097');
  return rangeFromStudentNumbers(m[1], m[2], domain);
}

/** email[,name] sütunlu basit CSV. */
export function fromCsv(file) {
  const rows = readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim());
  const header = rows[0].toLowerCase().split(',').map((s) => s.trim());
  const hasHeader = header.includes('email');
  const ei = hasHeader ? header.indexOf('email') : 0;
  const ni = hasHeader ? header.indexOf('name') : 1;
  return rows.slice(hasHeader ? 1 : 0).map((line) => {
    const cols = line.split(',').map((s) => s.trim());
    return { email: (cols[ei] ?? '').toLowerCase(), name: ni >= 0 ? cols[ni] ?? '' : '' };
  });
}

export function loadSuppression() {
  const file = path.join(DATA_DIR, 'suppression.txt');
  if (!existsSync(file)) return new Set();
  return new Set(
    readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim().toLowerCase())
      .filter((l) => l && !l.startsWith('#')),
  );
}

/** Geçersizleri, tekrarları ve abonelikten çıkanları ayıklar. */
export function cleanList(list) {
  const suppressed = loadSuppression();
  const seen = new Set();
  const valid = [];
  const skipped = [];
  for (const r of list) {
    if (!EMAIL_RE.test(r.email)) skipped.push({ ...r, reason: 'geçersiz adres' });
    else if (seen.has(r.email)) skipped.push({ ...r, reason: 'tekrar' });
    else if (suppressed.has(r.email)) skipped.push({ ...r, reason: 'abonelikten çıkmış' });
    else {
      seen.add(r.email);
      valid.push(r);
    }
  }
  return { valid, skipped };
}
