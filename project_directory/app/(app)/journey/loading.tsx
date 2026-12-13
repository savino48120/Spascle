/** Journey skeleton: banner and a few placeholder nodes (journey_page_ui_spec.md §8). */
export default function JourneyLoading() {
  const placeholderOffsets = ["translate-x-0", "translate-x-12", "translate-x-16", "translate-x-12", "translate-x-0"];

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-10 px-4 py-6" role="status" aria-label="Loading your journey">
      <div className="h-28 animate-pulse rounded-2xl bg-surface-secondary" />
      <ul className="flex flex-col items-center gap-8">
        {placeholderOffsets.map((offsetClass, placeholderIndex) => (
          <li key={placeholderIndex} className={`size-16 animate-pulse rounded-full bg-node-locked sm:size-18 ${offsetClass}`} />
        ))}
      </ul>
    </div>
  );
}
