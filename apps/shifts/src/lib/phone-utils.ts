/** TR cep telefonunu Netgsm / saklama formatına çevir: 905xxxxxxxxx */
export function normalizeTrPhone(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  let phone = digits;

  if (phone.startsWith('00')) phone = phone.slice(2);
  if (phone.startsWith('90') && phone.length === 12) {
    // ok
  } else if (phone.startsWith('0') && phone.length === 11) {
    phone = `90${phone.slice(1)}`;
  } else if (phone.length === 10 && phone.startsWith('5')) {
    phone = `90${phone}`;
  } else {
    return null;
  }

  if (!/^905\d{9}$/.test(phone)) return null;
  return phone;
}

export function formatPhoneDisplay(phone: string): string {
  const normalized = normalizeTrPhone(phone) ?? phone.replace(/\D/g, '');
  if (!/^905\d{9}$/.test(normalized)) return phone;
  return `0${normalized.slice(2, 5)} ${normalized.slice(5, 8)} ${normalized.slice(8, 10)} ${normalized.slice(10)}`;
}

export function maskPhone(phone: string): string {
  const normalized = normalizeTrPhone(phone);
  if (!normalized) return '****';
  return `0${normalized.slice(2, 5)} *** ** ${normalized.slice(10)}`;
}
