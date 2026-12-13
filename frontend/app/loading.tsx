export default function Loading() {
  return (
    <div className="space-y-6 py-4" role="status" aria-label="Loading page">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-transparent">
        <div className="animate-top-progress h-full w-1/3 rounded-full bg-brand" />
      </div>
      <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
        {Array.from({ length: 14 }).map((_, idx) => (
          <div key={idx} className="space-y-2">
            <div className="skeleton aspect-square rounded-xl" />
            <div className="skeleton h-3.5 w-3/4 rounded" />
            <div className="skeleton h-3 w-1/2 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
