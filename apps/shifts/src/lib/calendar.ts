import type { ShiftScheduleEntry } from './types';

const LOCATION = 'Alsancak Limanı – Konak Saat Kulesi, İzmir';

/** Türkiye saatini (sabit UTC+3) takvimlerin beklediği UTC biçimine çevirir: 20270104T070000Z */
function toUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

interface CalendarEvent {
  uid: string;
  title: string;
  start: string;
  end: string;
}

export function shiftToEvent(shift: ShiftScheduleEntry): CalendarEvent | null {
  if (!shift.startTime || !shift.endTime) return null;
  const startTime = shift.startTime.slice(0, 5);
  const endTime = shift.endTime.slice(0, 5);
  const start = new Date(`${shift.shiftDate}T${startTime}:00+03:00`);
  const end = new Date(`${shift.shiftDate}T${endTime}:00+03:00`);
  // Gece yarısını geçen vardiya (ör. 16:30–00:30) ertesi gün biter.
  if (end <= start) end.setUTCDate(end.getUTCDate() + 1);
  return {
    uid: `${shift.shiftDate}-${startTime.replace(':', '')}@bisicab-shifts`,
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

/** RFC 5545: satırlar en çok 75 bayt; UTF-8 karakterler bölünmez. */
function foldLine(line: string): string {
  const out: string[] = [];
  let current = '';
  for (const ch of line) {
    if (encoder.encode(current + ch).length > 74) {
      out.push(current);
      current = ' ';
    }
    current += ch;
  }
  out.push(current);
  return out.join('\r\n');
}

const encoder = new TextEncoder();
const escapeText = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

export function buildIcs(shifts: ShiftScheduleEntry[], now = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BisiCab//Vardiya//TR', 'METHOD:PUBLISH'];
  for (const shift of shifts) {
    const event = shiftToEvent(shift);
    if (!event) continue;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${event.uid}`,
      `DTSTAMP:${toUtcStamp(now)}`,
      `DTSTART:${event.start}`,
      `DTEND:${event.end}`,
      `SUMMARY:${escapeText(event.title)}`,
      `LOCATION:${escapeText(LOCATION)}`,
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}
