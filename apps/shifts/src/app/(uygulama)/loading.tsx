import { NightBackdrop } from '@/components/night-backdrop';

export default function Loading() {
  return (
    <div
      className="relative isolate mx-auto min-h-screen px-4 sm:px-6"
      aria-busy="true"
      aria-label="Yükleniyor"
    >
      <NightBackdrop compact />
      <div className="hero mx-auto max-w-6xl space-y-4">
        <div className="mt-14 h-6 w-40 animate-pulse rounded bg-muted" />
        <div className="h-12 w-64 animate-pulse rounded bg-muted" />
        <div className="h-20 animate-pulse rounded-2xl bg-raised" />
        <div className="h-96 animate-pulse rounded-2xl bg-raised" />
      </div>
    </div>
  );
}
