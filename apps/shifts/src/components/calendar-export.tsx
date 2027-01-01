import { CalendarPlus, ChevronDown, ExternalLink } from 'lucide-react';
import { googleCalendarUrl } from '@/lib/calendar';
import type { ShiftScheduleEntry } from '@/lib/types';
import { formatDateTr, formatTime } from '@/lib/utils';

/** Sürücünün kendi vardiyalarını telefon takvimine ekleme seçenekleri. */
export function CalendarExport({
  shifts,
  year,
  month,
}: {
  shifts: ShiftScheduleEntry[];
  year: number;
  month: number;
}) {
  return (
    <div className="card mt-4 p-4 sm:p-5">
      <h3 className="font-bold">Vardiyalarımı takvime ekle</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Vardiyanız sonradan değişirse takviminiz kendiliğinden güncellenmez; yeniden ekleyin.
      </p>
      <div className="mt-3 grid items-start gap-2 sm:grid-cols-2">
        <a href={`/api/calendar?year=${year}&month=${month}`} className="btn-primary">
          <CalendarPlus className="h-4 w-4" />
          iPhone takvimi (hepsi)
        </a>
        <details className="group">
          <summary className="btn-secondary w-full cursor-pointer list-none py-3 [&::-webkit-details-marker]:hidden">
            <CalendarPlus className="h-4 w-4" />
            Google Takvim
            <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
          </summary>
          <p className="mt-3 text-sm text-muted-foreground">
            Google vardiyaları tek tek ekletiyor. Güne dokunun, açılan sayfada Kaydet’e basın.
          </p>
          <ul className="mt-1 divide-y divide-border">
            {shifts.map((shift) => {
              const url = googleCalendarUrl(shift);
              if (!url) return null;
              return (
                <li key={shift.id}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 py-3 text-sm font-semibold hover:underline"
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
      </div>
    </div>
  );
}
