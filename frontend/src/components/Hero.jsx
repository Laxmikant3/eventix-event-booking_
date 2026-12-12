import { CalendarDays, Info, MapPin, Play, Ticket } from 'lucide-react'

import { categoryLabel, eventLongDay, eventTime, money, pluralize } from '../utils/format'

export default function Hero({ event, onBook, onDetails }) {
  if (!event) return null

  const blocked = event.is_past || event.is_sold_out
  const blockLabel = event.is_past ? 'Event ended' : 'Sold out'

  return (
    <section className="relative min-h-[82vh] w-full overflow-hidden sm:min-h-[88vh]">
      <div className="absolute inset-0">
        {event.image_url ? (
          <img
            src={event.image_url}
            alt=""
            className="size-full scale-105 object-cover object-center"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
        ) : (
          <div className="size-full bg-gradient-to-br from-fuchsia-700 via-purple-900 to-ink" />
        )}
        <div className="hero-mask absolute inset-0" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[82vh] max-w-[1600px] flex-col justify-end px-4 pb-16 pt-28 sm:min-h-[88vh] sm:px-6 sm:pb-20 lg:px-10">
        <div className="animate-fade-up max-w-2xl">
          <p className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.28em] text-brand-bright">
            <span className="h-3.5 w-1 rounded-full bg-brand" />
            Eventix featured
          </p>

          <h1 className="font-display text-glow text-[clamp(2.7rem,6vw,5.4rem)] uppercase leading-[0.94] tracking-[0.01em] text-white">
            {event.name}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/85">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-4 text-brand" />
              {eventLongDay(event.starts_at)} · {eventTime(event.starts_at)}
            </span>
            <span className="hidden h-3 w-px bg-white/25 sm:block" />
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4 text-brand" />
              {event.venue}
            </span>
          </div>

          <p className="mt-4 line-clamp-3 max-w-xl text-sm leading-relaxed text-white/75 sm:text-[15px]">
            {event.description}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs">
            <span className="rounded-full bg-white/10 px-3 py-1 font-semibold uppercase tracking-wider text-white ring-1 ring-white/15 backdrop-blur">
              {categoryLabel(event.category)}
            </span>
            <span className="rounded-full bg-brand/15 px-3 py-1 font-semibold text-brand-bright ring-1 ring-brand/30">
              {money(event.price)} / ticket
            </span>
            <span className="rounded-full bg-white/5 px-3 py-1 text-white/70 ring-1 ring-white/10">
              {event.is_sold_out ? 'No seats left' : pluralize(event.seats_available, 'seat') + ' available'}
            </span>
            <span className="rounded border border-white/25 px-2 py-0.5 text-[10px] font-bold tracking-widest text-white/75">
              LIVE
            </span>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onBook(event)}
              disabled={blocked}
              className="inline-flex items-center gap-2 rounded-md bg-brand px-6 py-3 text-sm font-bold text-brand-ink shadow-xl shadow-brand/25 transition hover:bg-brand-bright disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/45 disabled:shadow-none"
            >
              {blocked ? <Info className="size-4" /> : <Ticket className="size-4" />}
              {blocked ? blockLabel : 'Book Tickets'}
            </button>
            <button
              type="button"
              onClick={() => onDetails(event)}
              className="inline-flex items-center gap-2 rounded-md bg-white/15 px-6 py-3 text-sm font-semibold text-white ring-1 ring-white/10 backdrop-blur transition hover:bg-white/25"
            >
              <Play className="size-4 fill-white" />
              More Info
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
