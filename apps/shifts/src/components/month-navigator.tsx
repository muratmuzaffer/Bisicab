'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export function MonthNavigator({
  label,
  onPrev,
  onNext,
  className,
}: {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'inline-flex w-full max-w-[17rem] items-center border border-border p-1 sm:max-w-none',
        className
      )}
    >
      <button
        type="button"
        onClick={onPrev}
        className="flex h-9 w-9 shrink-0 items-center justify-center text-muted-foreground transition hover:bg-muted hover:text-foreground"
        aria-label="Önceki ay"
      >
        <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
      </button>
      <span className="min-w-0 flex-1 truncate px-2 text-center text-[11px] font-medium uppercase tracking-zara text-foreground">
        {label}
      </span>
      <button
        type="button"
        onClick={onNext}
        className="flex h-9 w-9 shrink-0 items-center justify-center text-muted-foreground transition hover:bg-muted hover:text-foreground"
        aria-label="Sonraki ay"
      >
        <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}
