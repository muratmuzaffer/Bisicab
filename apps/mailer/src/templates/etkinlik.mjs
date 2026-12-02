import { C, FONT, esc, button, layout, textFooter } from './layout.mjs';

export const meta = {
  id: 'etkinlik',
  title: 'Etkinlik — Kordon gün batımı turu',
};

// Etkinlik ayarları — göndermeden önce düzenleyin.
const EVENT = {
  title: 'Kordon Gün Batımı Turu',
  day: '13',
  month: 'ARA',
  weekday: 'Cumartesi',
  time: '16:30 – 18:00',
  meet: 'Alsancak Limanı girişi',
  price: 'Öğrencilere 100 TL',
  seats: '24 kişilik kontenjan',
};

export function render(ctx) {
  const subject = `Davetlisiniz: ${EVENT.title} · ${EVENT.day} Aralık`;
  const preheader = `${EVENT.weekday} ${EVENT.time}, buluşma ${EVENT.meet}. Kontenjan sınırlı, yerinizi yanıtlayarak ayırın.`;
  const hi = ctx.name ? `Merhaba ${esc(ctx.name)},` : 'Merhaba,';
  const rsvp = `mailto:${ctx.replyTo}?subject=${encodeURIComponent(`${EVENT.title} – Katılıyorum`)}`;

  const row = (label, value, last = false) => `
              <tr>
                <td class="t-muted bd" style="padding:12px 0;font-family:${FONT};font-size:13px;color:${C.muted};${last ? '' : `border-bottom:1px solid ${C.line};`}">${label}</td>
                <td class="t-main bd" align="right" style="padding:12px 0;font-family:${FONT};font-size:14px;font-weight:700;color:${C.ink};${last ? '' : `border-bottom:1px solid ${C.line};`}">${value}</td>
              </tr>`;

  const body = `
      <!-- Hero: gün batımı -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td bgcolor="${C.ink}" class="px" style="background:${C.ink};background-image:linear-gradient(180deg,#2B1D0E 0%,#8A4B12 55%,#F5C518 100%);padding:46px 40px 0 40px;font-family:${FONT};border-radius:20px 20px 0 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td valign="top">
              <div style="font-size:12px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:${C.yellow};">Etkinlik daveti</div>
              <h1 class="h1" style="margin:12px 0 0 0;font-size:34px;line-height:40px;font-weight:800;letter-spacing:-1px;color:${C.white};">${EVENT.title}</h1>
            </td>
            <td width="86" valign="top" align="right">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:76px;">
                <tr><td bgcolor="${C.yellow}" style="background:${C.yellow};border-radius:12px 12px 0 0;padding:5px 0;text-align:center;font-size:11px;font-weight:800;letter-spacing:1px;color:${C.ink};">${EVENT.month}</td></tr>
                <tr><td bgcolor="${C.white}" style="background:${C.white};border-radius:0 0 12px 12px;padding:6px 0 8px 0;text-align:center;font-size:32px;font-weight:800;color:${C.ink};line-height:36px;">${EVENT.day}</td></tr>
              </table>
            </td>
          </tr></table>
          <!-- Güneş + deniz -->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;"><tr>
            <td align="center" style="height:60px;vertical-align:bottom;">
              <div style="width:120px;height:60px;border-radius:120px 120px 0 0;background:#FFE566;margin:0 auto;"></div>
            </td>
          </tr></table>
        </td></tr>
        <tr><td bgcolor="#123A4A" style="background:#123A4A;height:18px;line-height:18px;font-size:0;">&nbsp;</td></tr>
        <tr><td bgcolor="#0D2C39" style="background:#0D2C39;height:10px;line-height:10px;font-size:0;">&nbsp;</td></tr>
      </table>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:34px 40px 6px 40px;font-family:${FONT};font-size:16px;line-height:26px;color:${C.text};">
          <p class="t-main" style="margin:0 0 14px 0;color:${C.text};">${hi}</p>
          <p class="t-main" style="margin:0;color:${C.text};">Dönem bitmeden Kordon'da güneşi birlikte batıralım. Elektrikli fayton bisikletlerle Alsancak'tan Konak'a yavaş bir tur, Saat Kulesi'nde kısa bir mola ve bol fotoğraf.</p>
        </td></tr>
      </table>

      <!-- Detaylar -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:22px 40px 8px 40px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            ${row('Tarih', `${EVENT.day} Aralık ${EVENT.weekday}`)}
            ${row('Saat', EVENT.time)}
            ${row('Buluşma', EVENT.meet)}
            ${row('Ücret', EVENT.price)}
            ${row('Kontenjan', EVENT.seats, true)}
          </table>
        </td></tr>
      </table>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:26px 40px 40px 40px;text-align:center;">
          ${button('Yerimi ayır', rsvp)}
          <p class="t-muted" style="margin:16px 0 0 0;font-family:${FONT};font-size:13px;color:${C.muted};">Ya da bu e-postayı “Katılıyorum” diye yanıtlayın.</p>
        </td></tr>
      </table>`;

  const text = [
    ctx.name ? `Merhaba ${ctx.name},` : 'Merhaba,',
    '',
    `Davetlisiniz: ${EVENT.title}`,
    "Dönem bitmeden Kordon'da güneşi birlikte batıralım.",
    '',
    `Tarih:     ${EVENT.day} Aralık ${EVENT.weekday}`,
    `Saat:      ${EVENT.time}`,
    `Buluşma:   ${EVENT.meet}`,
    `Ücret:     ${EVENT.price}`,
    `Kontenjan: ${EVENT.seats}`,
    '',
    'Yerinizi ayırmak için bu e-postayı "Katılıyorum" diye yanıtlayın.',
    textFooter(ctx),
  ].join('\n');

  return { subject, preheader, html: layout({ subject, preheader, body, ctx }), text };
}
