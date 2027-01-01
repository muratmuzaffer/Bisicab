/** Yayınlanmış aylar arasından varsayılan ay: en son yayınlanan (PDF yüklenince o görünsün). */
export function pickDefaultScheduleMonth(
  availableMonths: Array<{ year: number; month: number }>
): { year: number; month: number } {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  if (availableMonths.length === 0) {
    return { year: currentYear, month: currentMonth };
  }

  const sorted = [...availableMonths].sort(
    (a, b) => b.year - a.year || b.month - a.month
  );
  return { year: sorted[0]!.year, month: sorted[0]!.month };
}
