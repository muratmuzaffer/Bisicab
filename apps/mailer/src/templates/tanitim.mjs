import { C, FONT, esc, button, layout, textFooter } from './layout.mjs';

export const meta = {
  id: 'tanitim',
  title: 'Tanıtım — BisiCab ile tanışın',
};

export function render(ctx) {
  const subject = "Kordon'da yeni bir yolculuk: BisiCab ile tanışın";
  const preheader = 'Alsancak Limanı – Konak Saat Kulesi arası sessiz, elektrikli ve keyifli. 150 TL\'den başlayan fiyatlarla.';
  const hi = ctx.name ? `Merhaba ${esc(ctx.name)},` : 'Merhaba,';

  const stat = (value, label) => `
        <td class="stack stack-gap" width="33%" valign="top" style="padding:0 6px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td class="bg-soft" style="background:${C.canvas};border-radius:14px;padding:18px 10px;text-align:center;font-family:${FONT};">
              <div class="t-main" style="font-size:24px;font-weight:800;color:${C.ink};letter-spacing:-0.5px;">${value}</div>
              <div class="t-muted" style="font-size:12px;color:${C.muted};margin-top:4px;">${label}</div>
            </td></tr></table>
        </td>`;

  const stop = (title, sub, dotColor, last = false) => `
          <tr>
            <td width="28" valign="top" style="padding-top:3px;">
              <div style="width:14px;height:14px;border-radius:50%;background:${dotColor};border:3px solid ${C.yellowLight};"></div>
              ${last ? '' : `<div style="width:2px;height:34px;background:${C.yellow};margin:2px 0 0 9px;"></div>`}
            </td>
            <td valign="top" style="font-family:${FONT};padding-bottom:${last ? 0 : 8}px;">
              <div class="t-main" style="font-size:15px;font-weight:700;color:${C.ink};">${title}</div>
              <div class="t-muted" style="font-size:13px;color:${C.muted};">${sub}</div>
            </td>
          </tr>`;

  const body = `
      <!-- Hero -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td bgcolor="${C.ink}" class="px" style="background:${C.ink};padding:44px 40px 40px 40px;font-family:${FONT};border-radius:20px 20px 0 0;">
          <div style="display:inline-block;background:${C.yellow};color:${C.ink};font-size:11px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;padding:6px 12px;border-radius:999px;">İzmir'de yeni</div>
          <h1 class="h1" style="margin:18px 0 12px 0;font-size:36px;line-height:42px;font-weight:800;letter-spacing:-1px;color:${C.white};">Kordon boyunca<br><span style="color:${C.yellow};">sessizce süzülün.</span></h1>
          <p style="margin:0;font-size:16px;line-height:25px;color:#C9D2CC;">Elektrikli fayton bisikletlerimizle Alsancak Limanı'ndan Konak Saat Kulesi'ne trafiğe takılmadan, deniz kenarında gidin.</p>
        </td></tr>
        <tr><td bgcolor="${C.yellow}" style="height:6px;line-height:6px;font-size:0;background:${C.yellow};">&nbsp;</td></tr>
      </table>

      <!-- Giriş -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:34px 40px 8px 40px;font-family:${FONT};font-size:16px;line-height:26px;color:${C.text};">
          <p class="t-main" style="margin:0 0 14px 0;color:${C.text};">${hi}</p>
          <p class="t-main" style="margin:0;color:${C.text};">BisiCab; derse, kampüs dışı buluşmaya ya da sadece Kordon'da bir tura çıkmak isteyenler için tasarlandı. Sürücülerimiz sizi kapıdan alır, mesafe GPS ile hassas ölçülür, ödeyeceğiniz tutar yolculuk başlamadan bellidir.</p>
        </td></tr>
      </table>

      <!-- İstatistikler -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:24px 34px 8px 34px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            ${stat('150 TL', 'ilk 2,5 km dahil')}
            ${stat('%100', 'elektrikli & sessiz')}
            ${stat('+45 TL', 'sonraki her km')}
          </tr></table>
        </td></tr>
      </table>

      <!-- Rota -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:26px 40px 10px 40px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bd" style="border:1px solid ${C.line};border-radius:16px;">
            <tr><td style="padding:22px 22px 20px 22px;">
              <div class="t-muted" style="font-family:${FONT};font-size:11px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:${C.muted};margin-bottom:14px;">Hat</div>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                ${stop('Alsancak Limanı', 'Kalkış noktası', C.yellow)}
                ${stop('Kordon', 'Deniz kenarı boyunca', C.ink)}
                ${stop('Konak Saat Kulesi', 'Varış noktası', C.yellow, true)}
              </table>
            </td></tr>
          </table>
        </td></tr>
      </table>

      <!-- CTA -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td class="px" style="padding:26px 40px 40px 40px;text-align:center;">
          ${button('BisiCab\'i keşfedin', ctx.websiteUrl)}
          <p class="t-muted" style="margin:16px 0 0 0;font-family:${FONT};font-size:13px;color:${C.muted};">Sorunuz mu var? Bu e-postayı yanıtlamanız yeterli.</p>
        </td></tr>
      </table>`;

  const text = [
    ctx.name ? `Merhaba ${ctx.name},` : 'Merhaba,',
    '',
    "Kordon boyunca sessizce süzülün. BisiCab'in elektrikli fayton bisikletleriyle Alsancak Limanı'ndan Konak Saat Kulesi'ne trafiğe takılmadan gidin.",
    '',
    '• 150 TL — ilk 2,5 km dahil',
    '• +45 TL — sonraki her km',
    '• %100 elektrikli ve sessiz',
    '',
    `Keşfedin: ${ctx.websiteUrl}`,
    'Sorunuz mu var? Bu e-postayı yanıtlamanız yeterli.',
    textFooter(ctx),
  ].join('\n');

  return { subject, preheader, html: layout({ subject, preheader, body, ctx }), text };
}
