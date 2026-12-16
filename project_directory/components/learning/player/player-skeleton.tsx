/** Placeholder shown while a lesson or exercise streams in. Mirrors the player's top bar and two panes. */
export function PlayerSkeleton() {
  return (
    <div role="status" aria-label="Loading lesson" className="flex flex-1 animate-pulse flex-col">
      <div className="flex h-16 items-center gap-4 border-b border-border bg-surface px-5">
        <div className="size-8 rounded-lg bg-surface-secondary" />
        <div className="h-5 w-48 rounded-sm bg-surface-secondary" />
        <div className="hidden h-2.5 flex-1 rounded-full bg-surface-secondary sm:block" />
      </div>
      <div className="grid flex-1 lg:grid-cols-2">
        <div className="flex flex-col gap-4 bg-surface px-6 py-8 lg:px-10">
          <div className="h-3 w-20 rounded-sm bg-secondary-subtle" />
          <div className="h-9 w-3/4 rounded-md bg-surface-secondary" />
          <div className="h-4 w-full rounded-sm bg-surface-secondary" />
          <div className="h-4 w-11/12 rounded-sm bg-surface-secondary" />
          <div className="h-32 rounded-lg bg-code-surface" />
        </div>
        <div className="hidden bg-surface-secondary px-10 py-8 lg:block">
          <div className="h-64 rounded-lg bg-code-surface" />
        </div>
      </div>
    </div>
  );
}
