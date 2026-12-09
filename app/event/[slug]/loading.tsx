export default function PublicEventLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 animate-pulse">
      <div className="aspect-[21/9] w-full rounded-2xl bg-muted" />
      <div className="space-y-3 rounded-2xl border bg-background p-6">
        <div className="h-5 w-28 rounded-full bg-muted" />
        <div className="h-9 w-2/3 rounded bg-muted" />
        <div className="h-4 w-1/2 rounded bg-muted" />
      </div>
      <div className="h-48 rounded-2xl border bg-background p-6">
        <div className="h-6 w-40 rounded bg-muted" />
        <div className="mt-4 space-y-2">
          <div className="h-4 w-full rounded bg-muted" />
          <div className="h-4 w-5/6 rounded bg-muted" />
        </div>
      </div>
      <div className="h-72 rounded-2xl border bg-background p-6" />
    </div>
  );
}
