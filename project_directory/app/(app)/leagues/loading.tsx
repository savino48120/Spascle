/** Leagues skeleton: header, leaderboard and tier ladder. */
export default function LeaguesLoading() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6" role="status" aria-label="Loading your league">
      <div className="h-28 animate-pulse rounded-2xl bg-surface-secondary" />
      <div className="h-96 animate-pulse rounded-xl bg-surface-secondary" />
      <div className="h-24 animate-pulse rounded-xl bg-surface-secondary" />
    </div>
  );
}
