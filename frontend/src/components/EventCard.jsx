import { CalendarDays, MapPin, Ticket } from 'lucide-react'

import { categoryLabel, eventDateTime, money } from '../utils/format'
import Poster from './Poster'

export default function EventCard({ event, onSelect, rank, fluid = false }) {
  const soldOut = event.is_sold_out
  const started = event.is_past

  return (
    <button
      type="button"
      onClick={() => onSelect(event)}
      className={`group relative shrink-0 text-left outline-none ${
        fluid ? 'w-full' : 'w-[248px] sm:w-[290px]'
      } ${rank ? 'ml-12' : ''}`}
      aria-label={`View ${event.name}`}
    >
      <div className="relative">
        {rank ? (
          <span
            aria-hidden="true"
            className="font-display pointer-events-none absolute -left-11 bottom-7 z-0 select-none text-[86px] leading-none text-brand/20 [-webkit-text-stroke:1.5px_rgba(255,122,24,0.4)]"
          >
            {rank}
          </span>
        ) : null}

        <Poster
          event={event}
          className="relative z-10 aspect-video rounded-lg ring-1 ring-white/10 transition duration-[280ms] ease-out group-hover:-translate-y-1 group-hover:scale-[1.045] group-hover:shadow-[0_22px_55px_-18px_rgba(0,0,0,0.95)] group-hover:ring-brand/60"
        >
          <div className="card-mask absolute inset-0" />

          <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
            <span className="rounded bg-black/55 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur">
              {categoryLabel(event.category)}
            </span>
            {started ? (
              <span className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
                Ended
              </span>
            ) : soldOut ? (
              <span className="rounded bg-red-600/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Sold out
              </span>
            ) : event.seats_available <= 20 ? (
              <span className="rounded bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-ink">
                {event.seats_available} left
              </span>
            ) : null}
          </div>

          <div className="absolute inset-x-0 bottom-0 p-3">
            <h3 className="line-clamp-1 text-[15px] font-semibold text-white">{event.name}</h3>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-white/70">
              <CalendarDays className="size-3 shrink-0 text-brand" />
              <span className="line-clamp-1">{eventDateTime(event.starts_at)}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/50">
              <MapPin className="size-3 shrink-0" />
              <span className="line-clamp-1">{event.venue}</span>
            </div>

            <div className="mt-2 flex max-h-0 items-center justify-between overflow-hidden opacity-0 transition-all duration-300 group-hover:max-h-10 group-hover:opacity-100">
              <span className="text-sm font-bold text-white">{money(event.price)}</span>
              <span className="inline-flex items-center gap-1 rounded bg-brand px-2.5 py-1 text-[11px] font-bold text-brand-ink">
                <Ticket className="size-3" /> Book
              </span>
            </div>
          </div>
        </Poster>
      </div>
    </button>
  )
}
