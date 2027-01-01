import type { ShiftScheduleEntry } from './types';
import { durationDescription, foldNameKey } from './utils';

/** İstanbul 2016’dan beri yaz saati uygulamıyor: sabit UTC+3. */
const ISTANBUL_UTC_OFFSET_HOURS = 3;

export function calendarFeedPath(driverName: string): string {
  return `/api/calendar/${encodeURIComponent(driverName.trim())}.ics`;
}

export function calendarFeedLinks(origin: string, driverName: string) {
  const httpsUrl = `${origin}${calendarFeedPath(driverName)}`;
  const webcalUrl = httpsUrl.replace(/^https?:\/\//, 'webcal://');
  return {
    download: `${httpsUrl}?download=1`,
    apple: webcalUrl,
    google: `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcalUrl)}`,
  };
}

function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/** RFC 5545: satırlar 75 oktette katlanır. */
function foldLine(line: string): string {
  const bytes = new TextEncoder();
  if (bytes.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  for (const ch of line) {
    if (bytes.encode(current + ch).length > (parts.length === 0 ? 75 : 74)) {
      parts.push(current);
      current = ch;
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  return parts.join('\r\n ');
}

function utcStamp(isoDate: string, time: string, addDays = 0): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const date = new Date(
    Date.UTC(y!, m! - 1, d! + addDays, hh! - ISTANBUL_UTC_OFFSET_HOURS, mm ?? 0)
  );
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function compactDate(isoDate: string, addDays = 0): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! + addDays)).toISOString().slice(0, 10).replace(/-/g, '');
}

function slotCode(entry: ShiftScheduleEntry): string {
  return entry.slotLabel?.split(' ')[0] ?? `${entry.durationHours}s`;
}

export function buildShiftCalendar(driverName: string, entries: ShiftScheduleEntry[]): string {
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const nameKey = foldNameKey(driverName).replace(/[^a-z0-9]+/g, '-');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BisiCab//Vardiya//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(`BisiCab Vardiya · ${driverName}`)}`,
    'X-WR-TIMEZONE:Europe/Istanbul',
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
  ];

  for (const entry of entries) {
    const code = slotCode(entry);
    const uid = `${entry.shiftDate}-${code.replace(/[^A-Za-z0-9]/g, '')}-${
      entry.startTime?.replace(':', '') ?? 'gun'
    }-${nameKey}@bisicab-vardiya`;
    const description = [
      entry.slotLabel ?? code,
      durationDescription(entry.durationHours),
      'BisiCab vardiya çizelgesi',
    ].join('\n');

    lines.push('BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${now}`);
    if (entry.startTime) {
      const [sh, sm] = entry.startTime.split(':').map(Number);
      const end =
        entry.endTime ??
        `${String((sh! + entry.durationHours) % 24).padStart(2, '0')}:${String(sm ?? 0).padStart(2, '0')}`;
      const endsNextDay = end <= entry.startTime;
      lines.push(
        `DTSTART:${utcStamp(entry.shiftDate, entry.startTime)}`,
        `DTEND:${utcStamp(entry.shiftDate, end, endsNextDay ? 1 : 0)}`
      );
    } else {
      lines.push(
        `DTSTART;VALUE=DATE:${compactDate(entry.shiftDate)}`,
        `DTEND;VALUE=DATE:${compactDate(entry.shiftDate, 1)}`
      );
    }
    lines.push(
      `SUMMARY:${escapeText(`BisiCab · ${code} vardiyası`)}`,
      `DESCRIPTION:${escapeText(description)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT1H',
      `DESCRIPTION:${escapeText(`BisiCab ${code} vardiyası 1 saat sonra`)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}
