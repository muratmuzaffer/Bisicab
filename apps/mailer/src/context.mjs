import { config } from './config.mjs';

export const DEFAULT_REASON = 'Yaşar Üniversitesi öğrencisi olduğunuz için BisiCab öğrenci duyuruları kapsamında';

/** Şablonlara geçilen kişiye özel bağlam. */
export function buildContext(recipient, { reason = DEFAULT_REASON } = {}) {
  return {
    name: recipient.name || '',
    email: recipient.email,
    reason,
    companyAddress: config.companyAddress,
    websiteUrl: config.websiteUrl,
    replyTo: config.replyTo || 'iletisim@bisicab.com',
    unsubscribeHref: unsubscribeHref(recipient.email),
  };
}

export function unsubscribeHref(email) {
  if (config.unsubscribeUrl) {
    const u = new URL(config.unsubscribeUrl);
    u.searchParams.set('email', email);
    return u.toString();
  }
  const to = config.unsubscribeEmail || 'iletisim@bisicab.com';
  return `mailto:${to}?subject=${encodeURIComponent('Listeden çık')}&body=${encodeURIComponent(email)}`;
}

/** RFC 2369 / RFC 8058 başlıkları — Gmail ve Outlook "Abonelikten çık" düğmesini bunlarla gösterir. */
export function unsubscribeHeaders(email) {
  const to = config.unsubscribeEmail || config.fromEmail;
  const parts = [`<mailto:${to}?subject=${encodeURIComponent('unsubscribe')}&body=${encodeURIComponent(email)}>`];
  const headers = {};
  if (config.unsubscribeUrl) {
    const u = new URL(config.unsubscribeUrl);
    u.searchParams.set('email', email);
    parts.unshift(`<${u.toString()}>`);
    if (u.protocol === 'https:') headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
  }
  headers['List-Unsubscribe'] = parts.join(', ');
  return headers;
}
