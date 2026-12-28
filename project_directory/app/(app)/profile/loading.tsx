/** Profile skeleton: header, two cards and the badges. */
export default function ProfileLoading() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6" role="status" aria-label="Loading your profile">
      <div className="h-28 animate-pulse rounded-2xl bg-surface-secondary" />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="h-64 animate-pulse rounded-xl bg-surface-secondary" />
        <div className="h-64 animate-pulse rounded-xl bg-surface-secondary" />
      </div>
      <div className="h-80 animate-pulse rounded-xl bg-surface-secondary" />
    </div>
  );
}
