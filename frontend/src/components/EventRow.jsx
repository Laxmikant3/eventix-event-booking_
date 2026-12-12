import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import EventCard from './EventCard'

export default function EventRow({ title, subtitle, events, onSelect, ranked = false, moreTo }) {
  const scroller = useRef(null)
  const [canScroll, setCanScroll] = useState({ left: false, right: true })

  const update = () => {
    const node = scroller.current
    if (!node) return
    setCanScroll({
      left: node.scrollLeft > 12,
      right: node.scrollLeft + node.clientWidth < node.scrollWidth - 12,
    })
  }

  const scroll = (direction) => {
    const node = scroller.current
    if (!node) return
    node.scrollBy({ left: direction * Math.round(node.clientWidth * 0.8), behavior: 'smooth' })
  }

  if (!events?.length) return null

  return (
    <section className="group/row relative py-5">
      <div className="mb-3 flex items-end justify-between px-4 sm:px-6 lg:px-10">
        <div>
          <h2 className="flex items-center gap-2.5 text-lg font-bold text-white sm:text-xl">
            <span className="h-5 w-1 rounded-full bg-brand" />
            {title}
          </h2>
          {subtitle && <p className="mt-1 pl-3.5 text-xs text-smoke">{subtitle}</p>}
        </div>
        {moreTo && (
          <Link
            to={moreTo}
            className="text-xs font-semibold text-white/45 transition hover:text-brand-bright"
          >
            Explore all
          </Link>
        )}
      </div>

      <div className="relative">
        {canScroll.left && (
          <button
            type="button"
            onClick={() => scroll(-1)}
            className="absolute left-1 top-1/2 z-30 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-black/75 text-white opacity-0 ring-1 ring-white/15 backdrop-blur transition hover:bg-brand hover:text-brand-ink group-hover/row:opacity-100 sm:grid lg:left-3"
            aria-label="Scroll left"
          >
            <ChevronLeft className="size-5" />
          </button>
        )}
        {canScroll.right && (
          <button
            type="button"
            onClick={() => scroll(1)}
            className="absolute right-1 top-1/2 z-30 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-black/75 text-white opacity-0 ring-1 ring-white/15 backdrop-blur transition hover:bg-brand hover:text-brand-ink group-hover/row:opacity-100 sm:grid lg:right-3"
            aria-label="Scroll right"
          >
            <ChevronRight className="size-5" />
          </button>
        )}

        <div
          ref={scroller}
          onScroll={update}
          className="no-scrollbar flex gap-3.5 overflow-x-auto px-4 pb-4 pt-1 sm:px-6 lg:px-10"
        >
          {events.map((event, index) => (
            <EventCard
              key={event.id}
              event={event}
              onSelect={onSelect}
              rank={ranked ? index + 1 : undefined}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
