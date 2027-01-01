export default function Loading() {
  return (
    <div className="min-h-screen bg-white" aria-busy="true" aria-label="Yükleniyor">
      <div className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
          <div className="h-4 w-40 animate-pulse bg-muted" />
          <div className="mt-3 h-3 w-28 animate-pulse bg-muted/70" />
        </div>
      </div>
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
        <div className="h-28 animate-pulse border border-border bg-muted/40" />
        <div className="h-12 animate-pulse bg-muted/50" />
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 35 }, (_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-xl bg-muted/50" />
          ))}
        </div>
      </div>
    </div>
  );
}
