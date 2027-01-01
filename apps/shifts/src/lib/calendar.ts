import type { ShiftScheduleEntry } from './types';

const LOCATION = 'Alsancak Limanı – Konak Saat Kulesi, İzmir';

/** Türkiye saatini (sabit UTC+3) takvimlerin beklediği UTC biçimine çevirir: 20270104T070000Z */
function toUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

interface CalendarEvent {
  title: string;
  start: string;
  end: string;
}

function shiftToEvent(shift: ShiftScheduleEntry): CalendarEvent | null {
  if (!shift.startTime || !shift.endTime) return null;
  const startTime = shift.startTime.slice(0, 5);
  const endTime = shift.endTime.slice(0, 5);
  const start = new Date(`${shift.shiftDate}T${startTime}:00+03:00`);
  const end = new Date(`${shift.shiftDate}T${endTime}:00+03:00`);
  // Gece yarısını geçen vardiya (ör. 16:30–00:30) ertesi gün biter.
  if (end <= start) end.setUTCDate(end.getUTCDate() + 1);
  return {
    title: `BisiCab vardiyası (${shift.durationHours} saat)`,
    start: toUtcStamp(start),
    end: toUtcStamp(end),
  };
}

export function googleCalendarUrl(shift: ShiftScheduleEntry): string | null {
  const event = shiftToEvent(shift);
  if (!event) return null;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${event.start}/${event.end}`,
    ctz: 'Europe/Istanbul',
    location: LOCATION,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
