export function HeroSkeleton() {
  return (
    <div className="skeleton flex min-h-[82vh] w-full flex-col justify-end px-4 pb-20 pt-28 sm:px-6 lg:px-10">
      <div className="max-w-xl space-y-4">
        <div className="h-3 w-40 rounded bg-white/10" />
        <div className="h-16 w-full max-w-lg rounded-lg bg-white/10" />
        <div className="h-4 w-64 rounded bg-white/10" />
        <div className="h-4 w-full max-w-md rounded bg-white/10" />
        <div className="flex gap-3 pt-3">
          <div className="h-11 w-36 rounded-md bg-white/10" />
          <div className="h-11 w-32 rounded-md bg-white/10" />
        </div>
      </div>
    </div>
  )
}

export function RowSkeleton({ count = 5 }) {
  return (
    <div className="py-6">
      <div className="mb-4 flex items-center gap-3 px-4 sm:px-6 lg:px-10">
        <div className="h-5 w-1 rounded bg-brand/40" />
        <div className="h-4 w-40 rounded bg-white/10" />
      </div>
      <div className="flex gap-3.5 overflow-hidden px-4 sm:px-6 lg:px-10">
        {Array.from({ length: count }).map((_, index) => (
          <div
            key={index}
            className="skeleton aspect-video w-[248px] shrink-0 rounded-lg sm:w-[290px]"
          />
        ))}
      </div>
    </div>
  )
}

export function GridSkeleton({ count = 10 }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="skeleton aspect-video rounded-lg" />
      ))}
    </div>
  )
}
