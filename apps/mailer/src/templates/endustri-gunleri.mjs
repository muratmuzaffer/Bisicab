import { FONT, esc, layout, textFooter } from './layout.mjs';
import { DEFAULT_REASON } from '../context.mjs';
import { ROOT } from '../config.mjs';
import path from 'node:path';

const PHOTO_DIR = path.join(ROOT, 'assets', 'endustri-gunleri');
// Fotoğraflar maile gömülü (CID) ek olarak gider: uzak sunucu gerekmez, görsel engellemeye takılmaz.
const photoCid = (slug) => `speaker-${slug}@endustri-gunleri`;

export const meta = {
  id: 'endustri-gunleri',
  title: 'Endüstri Günleri — UFUK (12–13 Aralık 2026)',
};

// ───────────── Etkinlik verisi — göndermeden önce bağlantıları doldurun ─────────────
const LINKS = {
  katilimci: 'https://forms.gle/KATILIMCI-BASVURU', // Katılımcı Başvurusu
  gorevli: 'https://forms.gle/GOREVLI-BASVURU', // Görevli Başvurusu
  profesyonel: 'https://forms.gle/PROFESYONEL-HAYATA-ILK-ADIM', // Profesyonel Hayata İlk Adım
  instagram: '', // ör. https://instagram.com/yasarendustri (boşsa gösterilmez)
};

const ORG = 'Yaşar Üniversitesi Endüstri Mühendisliği Topluluğu';
const LOCATION = 'Y010, Yaşar Üniversitesi';

const DAYS = [
  {
    label: '1. Gün',
    date: '12 Aralık',
    weekday: 'Cumartesi',
    hours: '11.00 – 16.00',
    sessions: [
      { time: '11.50 – 12.30', name: 'Emre Saylan', photo: 'emre-saylan', role: 'Finans ve Tedarikten Sorumlu Başkan Yardımcısı', company: 'TUSAŞ', talk: 'Kararların Anatomisi: Strateji, İnsan ve Operasyon' },
      { time: '12.40 – 13.20', name: 'Emel Karakoç', photo: 'emel-karakoc', role: 'Üretim Müdürü', company: 'HUBX', talk: 'Üretimde Dönüşüm: Süreç, İnsan ve Teknoloji' },
      { time: '14.20 – 15.00', name: 'Mustafa Karakuş', photo: 'mustafa-karakus', role: 'Satış ve İş Çözümleri Direktörü', company: 'İnnovile', talk: 'Pazarı Okumak, Geleceği Yakalamak' },
      { time: '16.00 – 17.00', special: true, name: 'Profesyonel Hayata İlk Adım', role: 'DYO & TOLON işbirliğiyle', talk: 'Kariyerinize ilk adımı sektör profesyonelleriyle birlikte atın.' },
    ],
  },
  {
    label: '2. Gün',
    date: '13 Aralık',
    weekday: 'Pazar',
    hours: '12.00 – 17.00',
    sessions: [
      { time: '12.00 – 12.40', name: 'Esra Onat', photo: 'esra-onat', role: 'Üretim Müdürü', company: 'HUBX', talk: 'Planlamadan Üretime: Süreçleri Yönetmek' },
      { time: '12.50 – 13.30', name: 'Berkcan Ünsal', photo: 'berkcan-unsal', role: 'Tedarik Zinciri Yöneticisi', company: 'Ball Corp.', talk: 'Görünmeyen Ağ: Tedarik Zincirinin Dinamikleri' },
      { time: '14.30 – 15.10', name: 'Abbas Erdenal', photo: 'abbas-erdenal', role: 'Operasyonel Mükemmellik Danışmanı', company: 'Fega Partner', talk: 'Mükemmelliğin Formülü: Süreç, İnsan ve Performans' },
      { time: '15.20 – 16.00', name: 'Furkan Çakmak', photo: 'furkan-cakmak', role: 'Satış ve İş Geliştirme Direktörü', company: 'Pionr', talk: 'Fırsatları Değere Dönüştürmek' },
      { time: '16.10 – 17.00', workshop: true, name: 'Karahan Yavuz Kara', photo: 'karahan-yavuz-kara', role: 'AI Generalist', company: 'Google', talk: 'Fikirden Ürüne: Yapay Zekâ ile Üretmek' },
    ],
  },
];

// ───────────── Renk paleti: gün batımı / ufuk ─────────────
const P = {
  night: '#0E1A33',
  navy: '#16264A',
  dusk: '#3A3466',
  coral: '#E5703D',
  amber: '#F2A541',
  gold: '#F7CF7E',
  sun: '#FFE3A3',
  cream: '#FFF7EA',
  ink: '#14182B',
  text: '#2A2F45',
  muted: '#6B7088',
  line: '#ECE6DA',
  soft: '#FBF6EE',
  white: '#FFFFFF',
};

const initials = (n) =>
  n.split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toLocaleUpperCase('tr-TR');

const calendarUrl = () => {
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: 'Endüstri Günleri – UFUK',
    dates: '20261212/20261214',
    details: `12 Aralık 11.00–16.00 · 13 Aralık 12.00–17.00\nKatılımcı başvurusu: ${LINKS.katilimci}`,
    location: LOCATION,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
};

function pillButton(label, href, { bg, color, border = bg, cls = '' }) {
  return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
  <tr><td align="center" bgcolor="${bg}"${cls ? ` class="${cls}"` : ''} style="border-radius:999px;">
    <a href="${esc(href)}" target="_blank" style="display:inline-block;padding:12px 28px;border:2px solid ${border};font-family:${FONT};font-size:15px;font-weight:700;color:${color};text-decoration:none;border-radius:999px;">${esc(label)}</a>
  </td></tr>
</table>`;
}

function session(s, last) {
  const border = last ? '' : `border-bottom:1px solid ${P.line};`;

  if (s.special) {
    return `
          <tr><td colspan="2" style="padding:14px 0 4px 0;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr><td bgcolor="${P.night}" style="background:${P.night};background-image:linear-gradient(120deg,${P.night} 0%,${P.dusk} 60%,${P.coral} 130%);border-radius:16px;padding:20px 22px;font-family:${FONT};">
                <div style="display:inline-block;background:${P.gold};color:${P.ink};font-size:11px;font-weight:800;letter-spacing:1px;padding:5px 10px;border-radius:999px;">${esc(s.time)}</div>
                <div style="font-size:19px;font-weight:800;color:${P.white};margin:10px 0 4px 0;letter-spacing:-0.3px;">${esc(s.name)}</div>
                <div style="font-size:13px;color:${P.gold};font-weight:700;">${esc(s.role)}</div>
                <div style="font-size:14px;line-height:21px;color:#D5D8E6;margin:8px 0 12px 0;">${esc(s.talk)}</div>
                <a href="${esc(LINKS.profesyonel)}" target="_blank" style="font-size:14px;font-weight:700;color:${P.gold};text-decoration:none;">Başvur &rarr;</a>
              </td></tr>
            </table>
          </td></tr>`;
  }

  const ring = s.workshop ? P.coral : P.amber;
  return `
          <tr>
            <td width="72" valign="top" class="bd" style="padding:18px 0;${border}">
              ${
                s.photo
                  ? `<img src="cid:${photoCid(s.photo)}" width="56" height="56" alt="${esc(s.name)}" style="display:block;width:56px;height:56px;border:0;border-radius:50%;">`
                  : `<div style="width:52px;height:52px;border-radius:50%;background:${P.navy};border:2px solid ${ring};text-align:center;font-family:${FONT};font-size:17px;font-weight:800;line-height:52px;color:${P.gold};">${initials(s.name)}</div>`
              }
            </td>
            <td valign="top" class="bd" style="padding:18px 0;${border}font-family:${FONT};">
              <div>
                <span class="ev-pill" style="display:inline-block;background:${P.soft};color:${P.ink};font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;">${esc(s.time)}</span>${
                  s.workshop
                    ? ` <span style="display:inline-block;background:${P.coral};color:${P.white};font-size:11px;font-weight:800;letter-spacing:1px;padding:4px 10px;border-radius:999px;">WORKSHOP</span>`
                    : ''
                }
              </div>
              <div class="t-main" style="font-size:17px;font-weight:800;color:${P.ink};margin:8px 0 2px 0;letter-spacing:-0.2px;">${esc(s.name)}</div>
              <div class="t-muted" style="font-size:13px;line-height:19px;color:${P.muted};">${esc(s.role)} <span style="color:${P.coral};font-weight:700;">@${esc(s.company)}</span></div>
              <div class="t-main" style="font-size:15px;line-height:22px;color:${P.text};margin-top:8px;font-style:italic;">“${esc(s.talk)}”</div>
            </td>
          </tr>`;
}

function day(d) {
  return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:30px 40px 0 40px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td valign="middle" style="font-family:${FONT};">
              <div style="font-size:11px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:${P.coral};">${esc(d.label)} · ${esc(d.hours)}</div>
              <div class="t-main" style="font-size:24px;font-weight:800;letter-spacing:-0.5px;color:${P.ink};margin-top:2px;">${esc(d.date)} <span class="t-muted" style="font-weight:500;color:${P.muted};">${esc(d.weekday)}</span></div>
            </td>
          </tr></table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:6px;">
            ${d.sessions.map((s, i) => session(s, i === d.sessions.length - 1)).join('')}
          </table>
        </td></tr>
      </table>`;
}

export function render(baseCtx) {
  const ctx = baseCtx.reason === DEFAULT_REASON
    ? { ...baseCtx, reason: 'Yaşar Üniversitesi öğrencisi olduğunuz için Endüstri Mühendisliği Topluluğu duyuruları kapsamında' }
    : baseCtx;
  const subject = 'Endüstri Günleri: UFUK · 12–13 Aralık, Y010';
  const preheader = "TUSAŞ, Google, HUBX, Ball Corp. ve daha fazlasından 8 konuşmacı ve bir workshop. Başvurular açık!";
  const hi = ctx.name ? `Merhaba ${esc(ctx.name)},` : 'Merhaba,';

  const logo = `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td bgcolor="${P.night}" style="width:34px;height:34px;border-radius:10px;background:${P.night};text-align:center;font-size:13px;line-height:34px;font-weight:800;color:${P.gold};letter-spacing:0.5px;">EM</td>
        <td style="padding-left:10px;font-family:${FONT};">
          <div class="t-main" style="font-size:14px;font-weight:800;color:${P.ink};line-height:17px;">Yaşar Üniversitesi</div>
          <div class="t-muted" style="font-size:12px;color:${P.muted};line-height:16px;">Endüstri Mühendisliği Topluluğu</div>
        </td>
      </tr></table>`;

  const info = (label, value) => `
            <td class="stack stack-gap" width="33%" valign="top" style="padding:0 5px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
                <td style="background:rgba(255,255,255,0.08);border:1px solid rgba(247,207,126,0.35);border-radius:14px;padding:14px 12px;text-align:center;font-family:${FONT};">
                  <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${P.gold};">${label}</div>
                  <div style="font-size:15px;font-weight:700;color:${P.white};margin-top:4px;line-height:20px;">${value}</div>
                </td></tr></table>
            </td>`;

  const body = `
      <!-- HERO: ufukta gün batımı -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td bgcolor="${P.night}" class="px" style="background:${P.night};background-image:linear-gradient(180deg,${P.night} 0%,${P.navy} 30%,${P.dusk} 55%,${P.coral} 82%,${P.amber} 100%);padding:44px 40px 0 40px;text-align:center;font-family:${FONT};border-radius:20px 20px 0 0;">
          <div style="font-size:12px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:${P.gold};">Endüstri Günleri · Industry Days</div>
          <div class="ev-title" style="font-family:Georgia,'Times New Roman',serif;font-size:76px;line-height:84px;font-weight:700;letter-spacing:10px;color:${P.sun};margin:10px 0 0 10px;">UFUK</div>
          <div style="font-size:13px;letter-spacing:6px;text-transform:uppercase;color:#E9D9C4;">Horizon</div>
          <!-- güneş -->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:30px;"><tr>
            <td align="center" style="height:70px;vertical-align:bottom;">
              <div style="width:140px;height:70px;border-radius:140px 140px 0 0;background:${P.sun};background-image:radial-gradient(circle at 50% 100%,#FFFFFF 0%,${P.sun} 45%,${P.gold} 100%);margin:0 auto;"></div>
            </td>
          </tr></table>
        </td></tr>
        <!-- deniz + yansıma -->
        <tr><td bgcolor="#1D2B52" style="background:#1D2B52;background-image:linear-gradient(180deg,#2A3460 0%,${P.night} 100%);padding:10px 40px 34px 40px;" class="px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr><td align="center" style="padding:0 0 6px 0;"><div style="width:120px;height:3px;border-radius:3px;background:${P.gold};opacity:0.85;"></div></td></tr>
            <tr><td align="center" style="padding:0 0 6px 0;"><div style="width:80px;height:3px;border-radius:3px;background:${P.amber};opacity:0.7;"></div></td></tr>
            <tr><td align="center" style="padding:0 0 6px 0;"><div style="width:46px;height:3px;border-radius:3px;background:${P.coral};opacity:0.6;"></div></td></tr>
            <tr><td align="center"><div style="width:20px;height:3px;border-radius:3px;background:${P.coral};opacity:0.4;"></div></td></tr>
          </table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:26px;"><tr>
            ${info('Tarih', '12–13 Aralık 2026')}
            ${info('Saat', '12 Ara 11.00–16.00<br>13 Ara 12.00–17.00')}
            ${info('Yer', 'Y010')}
          </tr></table>
        </td></tr>
      </table>

      <!-- Giriş -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:34px 40px 4px 40px;font-family:${FONT};font-size:16px;line-height:26px;color:${P.text};">
          <p class="t-main" style="margin:0 0 14px 0;color:${P.text};">${hi}</p>
          <p class="t-main" style="margin:0 0 14px 0;color:${P.text};">Sektörün ufkuna birlikte bakıyoruz. <strong>TUSAŞ, Google, HUBX, Ball Corp.</strong> ve daha birçok şirketten yöneticiler; strateji, üretim, tedarik zinciri ve yapay zekâ üzerine deneyimlerini paylaşıyor.</p>
          <p class="t-main" style="margin:0;color:${P.text};">İki gün, <strong>8 konuşma</strong>, bir <strong>yapay zekâ workshop'u</strong> ve DYO &amp; TOLON işbirliğiyle <strong>Profesyonel Hayata İlk Adım</strong> oturumu seni bekliyor.</p>
        </td></tr>
      </table>

      <!-- Ana CTA -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:26px 40px 6px 40px;text-align:center;">
          ${pillButton('Katılımcı başvurusu yap →', LINKS.katilimci, { bg: P.coral, color: P.white })}
          <p style="margin:12px 0 0 0;font-family:${FONT};font-size:13px;">
            <a href="${esc(calendarUrl())}" target="_blank" class="t-muted" style="color:${P.muted};text-decoration:underline;">Takvimime ekle</a>
          </p>
        </td></tr>
      </table>

      <!-- Program -->
      ${DAYS.map(day).join('')}

      <!-- Başvurular -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:30px 40px 8px 40px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr><td class="bg-soft" style="background:${P.cream};border-radius:18px;padding:26px 22px;text-align:center;font-family:${FONT};">
              <div class="t-main" style="font-size:20px;font-weight:800;color:${P.ink};letter-spacing:-0.3px;">Yerini şimdi ayırt</div>
              <div class="t-muted" style="font-size:14px;line-height:21px;color:${P.muted};margin:6px 0 20px 0;">Kontenjan sınırlı. Katılımcı ya da etkinlikte görevli olarak yer alabilirsin.</div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
                <td class="stack stack-gap" width="50%" style="padding:0 5px;">${pillButton('Katılımcı Başvurusu', LINKS.katilimci, { bg: P.night, color: P.gold, cls: 'dk-keep' })}</td>
                <td class="stack stack-gap" width="50%" style="padding:0 5px;">${pillButton('Görevli Başvurusu', LINKS.gorevli, { bg: P.white, color: P.night, border: P.night, cls: 'dk-keep' })}</td>
              </tr></table>
            </td></tr>
          </table>
        </td></tr>
      </table>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:18px 40px 36px 40px;text-align:center;font-family:${FONT};font-size:13px;line-height:20px;">
          <span class="t-muted" style="color:${P.muted};">Etkinlik dili Türkçedir · The event will be held in Turkish.</span>${
            LINKS.instagram
              ? `<br><a href="${esc(LINKS.instagram)}" target="_blank" style="color:${P.coral};font-weight:700;text-decoration:none;">Instagram'da takip et</a>`
              : ''
          }
        </td></tr>
      </table>`;

  const text = [
    ctx.name ? `Merhaba ${ctx.name},` : 'Merhaba,',
    '',
    'ENDÜSTRİ GÜNLERİ: UFUK (Industry Days: Horizon)',
    `12–13 Aralık 2026 · ${LOCATION}`,
    '12 Aralık 11.00–16.00 · 13 Aralık 12.00–17.00',
    '',
    ...DAYS.flatMap((d) => [
      `${d.label.toUpperCase()}: ${d.date} ${d.weekday}`,
      ...d.sessions.map((s) =>
        s.special
          ? `  ${s.time}  ${s.name} (${s.role})`
          : `  ${s.time}  ${s.name}, ${s.role} @${s.company}${s.workshop ? ' [WORKSHOP]' : ''}\n               "${s.talk}"`,
      ),
      '',
    ]),
    `Katılımcı başvurusu:        ${LINKS.katilimci}`,
    `Görevli başvurusu:          ${LINKS.gorevli}`,
    `Profesyonel Hayata İlk Adım: ${LINKS.profesyonel}`,
    '',
    'Etkinlik dili Türkçedir.',
    textFooter({ ...ctx, companyAddress: 'İzmir', websiteUrl: 'https://www.yasar.edu.tr' }).replace('BisiCab', ORG),
  ].join('\n');

  const html = layout({
    subject,
    preheader,
    body,
    ctx,
    brand: { logo, org: ORG, address: 'İzmir', website: 'https://www.yasar.edu.tr' },
  })
    // Bu şablona özel: mobilde başlık küçülsün, koyu modda zaman etiketleri okunur kalsın
    .replace(
      '</style>',
      `  @media (max-width:620px){ .ev-title{font-size:56px!important;line-height:62px!important;letter-spacing:6px!important;} }
  @media (prefers-color-scheme:dark){ .ev-pill{background:#2A2F45!important;color:#F7CF7E!important;} }
</style>`,
    );

  const attachments = DAYS.flatMap((d) => d.sessions)
    .filter((x) => x.photo)
    .map((x) => ({ filename: `${x.photo}.png`, path: path.join(PHOTO_DIR, `${x.photo}.png`), cid: photoCid(x.photo) }));

  return { subject, preheader, html, text, attachments };
}
