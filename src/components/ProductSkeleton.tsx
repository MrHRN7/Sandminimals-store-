export function ProductSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-7">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="space-y-3">
          <div className="aspect-[3/4] w-full skeleton-shimmer" />
          <div className="space-y-2">
            <div className="h-3 w-1/3 skeleton-shimmer" />
            <div className="h-4 w-4/5 skeleton-shimmer" />
            <div className="h-4 w-2/5 skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}
