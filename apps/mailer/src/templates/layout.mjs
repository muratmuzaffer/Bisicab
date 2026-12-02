/**
 * E-posta istemcileriyle (Gmail, Outlook, Apple Mail, mobil) uyumlu ortak iskelet.
 * - Tablo tabanlı yerleşim + satır içi (inline) stiller
 * - Uzak görsel YOK: logo ve görseller HTML/CSS ile çizilir (görseller engellense de tasarım bozulmaz,
 *   metin/görsel oranı spam filtreleri için ideal kalır)
 * - Gizli ön izleme metni (preheader), koyu mod desteği, abonelikten çıkma bağlantısı
 */

export const C = {
  yellow: '#F5C518',
  yellowLight: '#FFF6CC',
  yellowDeep: '#D4A017',
  ink: '#0B0F0C',
  surface: '#141A16',
  text: '#1F2A22',
  muted: '#5C6B61',
  line: '#E3E8E4',
  canvas: '#F2F4F1',
  white: '#FFFFFF',
  green: '#22C55E',
};

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Outlook dahil her yerde çalışan "bulletproof" buton. */
export function button(label, href, { bg = C.yellow, color = C.ink } = {}) {
  const cls = bg === C.ink ? ' class="dk-invert"' : '';
  return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
  <tr><td align="center" bgcolor="${bg}"${cls} style="border-radius:999px;">
    <!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="${esc(href)}" style="height:50px;v-text-anchor:middle;width:260px;" arcsize="50%" stroke="f" fillcolor="${bg}"><center style="color:${color};font-family:Arial,sans-serif;font-size:16px;font-weight:bold;">${esc(label)}</center></v:roundrect><![endif]-->
    <!--[if !mso]><!-->
    <a href="${esc(href)}" target="_blank" style="display:inline-block;padding:15px 34px;font-family:${FONT};font-size:16px;font-weight:700;color:${color};text-decoration:none;border-radius:999px;">${esc(label)} &rarr;</a>
    <!--<![endif]-->
  </td></tr>
</table>`;
}

const DEFAULT_LOGO = `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td bgcolor="${C.yellow}" style="width:34px;height:34px;border-radius:10px;text-align:center;font-size:18px;line-height:34px;font-weight:800;color:${C.ink};">B</td>
        <td style="padding-left:10px;font-size:19px;font-weight:800;letter-spacing:-0.3px;color:${C.ink};" class="t-main">Bisi<span style="color:${C.yellowDeep};">Cab</span></td>
      </tr></table>`;

/**
 * brand: { logo?: html, org?: string, canvas?: renk } — başka bir kurum/topluluk adına gönderilen
 * şablonlar için üst logo ve altbilgideki adı değiştirir.
 */
export function layout({ subject, preheader, body, ctx, brand = {} }) {
  const unsub = ctx.unsubscribeHref;
  const logo = brand.logo ?? DEFAULT_LOGO;
  const org = brand.org ?? 'BisiCab';
  const address = brand.address ?? ctx.companyAddress;
  const website = brand.website ?? ctx.websiteUrl;
  return `<!DOCTYPE html>
<html lang="tr" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,address=no,email=no,date=no">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${esc(subject)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
  body{margin:0;padding:0;width:100%!important;-webkit-text-size-adjust:100%;}
  table{border-collapse:collapse;}
  a{color:${C.ink};}
  @media (max-width:620px){
    .container{width:100%!important;}
    .px{padding-left:22px!important;padding-right:22px!important;}
    .stack{display:block!important;width:100%!important;box-sizing:border-box;}
    .stack-gap{padding:0 0 12px 0!important;}
    .h1{font-size:30px!important;line-height:36px!important;}
  }
  @media (prefers-color-scheme:dark){
    .bg-canvas{background:#0E120F!important;}
    .bg-card{background:#171D19!important;}
    .t-main{color:#EEF2EF!important;}
    .t-muted{color:#A3B0A7!important;}
    .bd{border-color:#2A332D!important;}
    .bg-soft{background:#1F2621!important;}
    .dk-invert{background:#F5C518!important;color:#0B0F0C!important;}
    .dk-invert a{color:#0B0F0C!important;}
  }
</style>
</head>
<body class="bg-canvas" style="margin:0;padding:0;background:${C.canvas};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${C.canvas};opacity:0;">${esc(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg-canvas" style="background:${C.canvas};">
<tr><td align="center" style="padding:28px 12px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="container" style="width:600px;max-width:600px;">

    <!-- Logo -->
    <tr><td style="padding:0 4px 18px 4px;font-family:${FONT};">${logo}
    </td></tr>

    <!-- Kart -->
    <tr><td class="bg-card" style="background:${C.white};border-radius:20px;overflow:hidden;">
${body}
    </td></tr>

    <!-- Footer -->
    <tr><td class="px" style="padding:26px 30px 8px 30px;font-family:${FONT};font-size:12px;line-height:19px;color:${C.muted};text-align:center;">
      <p class="t-muted" style="margin:0 0 8px 0;color:${C.muted};">Bu e-postayı ${esc(ctx.reason)} aldınız.</p>
      <p class="t-muted" style="margin:0 0 8px 0;color:${C.muted};">${esc(org)} · ${esc(address)} · <a href="${esc(website)}" style="color:${C.muted};">${esc(website.replace(/^https?:\/\//, ''))}</a></p>
      <p style="margin:0;"><a href="${esc(unsub)}" style="color:${C.muted};text-decoration:underline;">Bu listeden çık</a></p>
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>`;
}

/** Ortak düz metin altbilgisi (text/plain parçası için). */
export function textFooter(ctx) {
  return [
    '',
    '—',
    `Bu e-postayı ${ctx.reason} aldınız.`,
    `BisiCab · ${ctx.companyAddress} · ${ctx.websiteUrl}`,
    `Listeden çıkmak için: ${ctx.unsubscribeHref}`,
  ].join('\n');
}

export { FONT };
