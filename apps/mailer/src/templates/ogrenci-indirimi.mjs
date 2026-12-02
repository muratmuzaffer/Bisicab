import { C, FONT, esc, button, layout, textFooter } from './layout.mjs';

export const meta = {
  id: 'ogrenci-indirimi',
  title: 'Kampanya — Öğrencilere özel indirim kodu',
};

// Kampanya ayarları — göndermeden önce düzenleyin.
const CODE = 'OGRENCI20';
const PERCENT = 20;
const VALID_UNTIL = '31 Aralık 2026';

export function render(ctx) {
  const subject = `Öğrencilere özel: ilk yolculuğunuzda %${PERCENT} indirim`;
  const preheader = `${CODE} koduyla ${VALID_UNTIL} tarihine kadar geçerli. Kordon'da elektrikli bisiklet keyfi.`;
  const hi = ctx.name ? `Merhaba ${esc(ctx.name)},` : 'Merhaba,';

  const step = (n, title, sub) => `
          <tr>
            <td width="44" valign="top" style="padding:0 0 16px 0;">
              <div class="dk-invert" style="width:32px;height:32px;border-radius:50%;background:${C.ink};color:${C.yellow};font-family:${FONT};font-size:14px;font-weight:800;line-height:32px;text-align:center;">${n}</div>
            </td>
            <td valign="top" style="padding:4px 0 16px 0;font-family:${FONT};">
              <div class="t-main" style="font-size:15px;font-weight:700;color:${C.ink};">${title}</div>
              <div class="t-muted" style="font-size:13px;line-height:20px;color:${C.muted};">${sub}</div>
            </td>
          </tr>`;

  const body = `
      <!-- Hero -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td bgcolor="${C.yellow}" class="px" style="background:${C.yellow};padding:44px 40px 38px 40px;font-family:${FONT};text-align:center;border-radius:20px 20px 0 0;">
          <div style="font-size:13px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:${C.ink};opacity:0.7;">Öğrencilere özel</div>
          <div style="font-size:84px;line-height:88px;font-weight:900;letter-spacing:-4px;color:${C.ink};margin:8px 0 2px 0;">%${PERCENT}</div>
          <div style="font-size:20px;font-weight:700;color:${C.ink};">ilk yolculuğunuzda indirim</div>
        </td></tr>
      </table>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:34px 40px 6px 40px;font-family:${FONT};font-size:16px;line-height:26px;color:${C.text};">
          <p class="t-main" style="margin:0 0 14px 0;color:${C.text};">${hi}</p>
          <p class="t-main" style="margin:0;color:${C.text};">Sınav haftası öncesi kafa dağıtmak ya da Konak'a hızlıca inmek için güzel bir fırsat: aşağıdaki kodu sürücünüze göstermeniz yeterli.</p>
        </td></tr>
      </table>

      <!-- Kod kutusu -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:24px 40px 8px 40px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr><td class="bg-soft" style="background:${C.yellowLight};border:2px dashed ${C.yellowDeep};border-radius:16px;padding:22px;text-align:center;font-family:${FONT};">
              <div class="t-muted" style="font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:${C.muted};">İndirim kodunuz</div>
              <div class="t-main" style="font-family:'SF Mono',Menlo,Consolas,monospace;font-size:32px;font-weight:800;letter-spacing:6px;color:${C.ink};margin:8px 0 6px 0;">${CODE}</div>
              <div class="t-muted" style="font-size:13px;color:${C.muted};">${VALID_UNTIL} tarihine kadar geçerli</div>
            </td></tr>
          </table>
        </td></tr>
      </table>

      <!-- Adımlar -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:28px 40px 4px 40px;">
          <div class="t-muted" style="font-family:${FONT};font-size:11px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:${C.muted};margin-bottom:16px;">Nasıl kullanılır?</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            ${step(1, 'Hattaki bir BisiCab\'e binin', 'Alsancak Limanı ile Konak Saat Kulesi arasında herhangi bir noktadan.')}
            ${step(2, 'Kodu sürücüye söyleyin', `${CODE} kodu yolculuk başlamadan tablete girilir.`)}
            ${step(3, 'İndirimli ödeyin', `Tutardan %${PERCENT} otomatik düşülür. Kişi başı bir kullanım.`)}
          </table>
        </td></tr>
      </table>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:12px 40px 40px 40px;text-align:center;">
          ${button('Detayları görün', ctx.websiteUrl, { bg: C.ink, color: C.yellow })}
        </td></tr>
      </table>`;

  const text = [
    ctx.name ? `Merhaba ${ctx.name},` : 'Merhaba,',
    '',
    `Öğrencilere özel: ilk BisiCab yolculuğunuzda %${PERCENT} indirim.`,
    '',
    `İndirim kodunuz: ${CODE}`,
    `Son geçerlilik: ${VALID_UNTIL}`,
    '',
    "1) Hattaki bir BisiCab'e binin (Alsancak Limanı – Konak Saat Kulesi).",
    '2) Kodu yolculuk başlamadan sürücüye söyleyin.',
    `3) Tutardan %${PERCENT} otomatik düşülür. Kişi başı bir kullanım.`,
    '',
    `Detaylar: ${ctx.websiteUrl}`,
    textFooter(ctx),
  ].join('\n');

  return { subject, preheader, html: layout({ subject, preheader, body, ctx }), text };
}
