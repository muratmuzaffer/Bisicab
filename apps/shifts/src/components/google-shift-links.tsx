import { ExternalLink } from 'lucide-react';
import { googleCalendarUrl } from '@/lib/calendar';
import type { ShiftScheduleEntry } from '@/lib/types';
import { formatDateTr, formatTime } from '@/lib/utils';

/** Google'ın telefon uygulaması takvim aboneliğini açmadığında vardiyaları tek tek ekletir. */
export function GoogleShiftLinks({ shifts, ios }: { shifts: ShiftScheduleEntry[]; ios: boolean }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer py-2 text-muted-foreground underline">
        {ios
          ? 'Google Takvim kullanıyorsan vardiyaları tek tek ekle'
          : 'Google telefonda açılmadı mı? Vardiyaları tek tek ekle'}
      </summary>
      <ul className="divide-y divide-border">
        {shifts.map((shift) => {
          const url = googleCalendarUrl(shift);
          if (!url) return null;
          return (
            <li key={shift.id}>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 py-3 font-medium hover:underline"
              >
                <span>
                  {formatDateTr(shift.shiftDate)}
                  <span className="ml-2 font-normal text-muted-foreground">
                    {formatTime(shift.startTime)}–{formatTime(shift.endTime)}
                  </span>
                </span>
                <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
              </a>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
