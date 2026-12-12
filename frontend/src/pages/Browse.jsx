import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, RefreshCcw, ShieldCheck, Sparkles, Ticket } from 'lucide-react'

import { api } from '../api/client'
import BookingModal from '../components/BookingModal'
import EventRow from '../components/EventRow'
import Footer from '../components/Footer'
import Hero from '../components/Hero'
import { HeroSkeleton, RowSkeleton } from '../components/Skeletons'

const CATEGORY_ROWS = [
  { key: 'concert', title: 'Concerts & live music', subtitle: 'Arenas, festivals and intimate stages.' },
  { key: 'sports', title: 'Sports', subtitle: 'Derbies, finals and nights that go to extra time.' },
  { key: 'conference', title: 'Conferences', subtitle: 'Ideas, builders and rooms full of possibility.' },
  { key: 'theatre', title: 'Theatre & comedy', subtitle: 'The lights go down, the story begins.' },
]

function pickFeatured(events) {
  if (!events.length) return null
  return (
    events.find((event) => event.code === 'NX-2049') ??
    [...events].sort((a, b) => b.seats_available - a.seats_available)[0]
  )
}

export default function Browse() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const data = await api.events.list()
      setEvents(data.events)
      // Keep an open booking modal in sync without unmounting it (which would
      // throw away the success confirmation panel).
      setSelected((current) =>
        current ? (data.events.find((event) => event.id === current.id) ?? current) : current,
      )
    } catch (err) {
      setError(err.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const featured = useMemo(() => pickFeatured(events), [events])
  const affordable = useMemo(() => events.filter((event) => event.price < 100), [events])

  if (loading) {
    return (
      <div>
        <HeroSkeleton />
        <div className="mx-auto -mt-10 max-w-[1600px]">
          <RowSkeleton />
          <RowSkeleton />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center px-6">
        <div className="max-w-md text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-brand/10 text-brand">
            <RefreshCcw className="size-6" />
          </div>
          <h1 className="mt-5 text-2xl font-bold text-white">The curtain is stuck</h1>
          <p className="mt-2 text-sm text-smoke">{error}</p>
          <p className="mt-2 text-xs text-white/40">
            Start the API with <code className="rounded bg-white/10 px-1.5 py-0.5">uvicorn app.main:app --reload</code> and seed it with{' '}
            <code className="rounded bg-white/10 px-1.5 py-0.5">python -m app.seed</code>.
          </p>
          <button
            type="button"
            onClick={() => load()}
            className="mt-6 rounded-md bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink transition hover:bg-brand-bright"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Hero event={featured} onBook={setSelected} onDetails={setSelected} />

      <div className="relative z-20 -mt-8 bg-gradient-to-b from-transparent via-ink/60 to-ink pb-2 sm:-mt-12">
        {events.length === 0 ? (
          <div className="mx-auto max-w-2xl px-6 py-24 text-center">
            <Ticket className="mx-auto size-10 text-brand" />
            <h2 className="mt-4 text-2xl font-bold text-white">No upcoming events yet</h2>
            <p className="mt-2 text-sm text-smoke">
              The catalogue is being prepared. Check back soon or ask an admin to add the first
              event.
            </p>
          </div>
        ) : (
          <>
            <EventRow
              title="Trending now"
              subtitle="What everyone is booking this week"
              events={events.slice(0, 10)}
              onSelect={setSelected}
              ranked
            />
            {CATEGORY_ROWS.map((row) => (
              <EventRow
                key={row.key}
                title={row.title}
                subtitle={row.subtitle}
                events={events.filter((event) => event.category === row.key)}
                onSelect={setSelected}
                moreTo={`/search?category=${row.key}`}
              />
            ))}
            {affordable.length > 0 && (
              <EventRow
                title="Easy on the wallet"
                subtitle="Great nights for under $100"
                events={affordable}
                onSelect={setSelected}
                moreTo="/search"
              />
            )}
          </>
        )}
      </div>

      <section className="mx-auto mt-14 max-w-[1500px] px-4 sm:px-6 lg:px-10">
        <div className="grid gap-4 rounded-2xl border border-white/5 bg-gradient-to-br from-ink-raised to-ink p-6 sm:grid-cols-3 sm:p-8">
          {[
            {
              icon: Ticket,
              title: 'Seats in seconds',
              text: 'Pick a quantity, confirm, done. No queues, no refresh wars.',
            },
            {
              icon: ShieldCheck,
              title: 'Secure by design',
              text: 'JWT-protected bookings and server-side seat checks on every order.',
            },
            {
              icon: RefreshCcw,
              title: 'Free cancellation',
              text: 'Changed your mind? Cancel before the event starts and seats return instantly.',
            },
          ].map((item) => (
            <div key={item.title} className="flex gap-4">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand/12 text-brand ring-1 ring-brand/20">
                <item.icon className="size-5" />
              </div>
              <div>
                <h3 className="font-semibold text-white">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-smoke">{item.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-5 overflow-hidden rounded-2xl border border-brand/15 bg-gradient-to-r from-brand/15 via-ink-raised to-ink px-6 py-7 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-start gap-4">
            <div className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-brand-ink">
              <Sparkles className="size-5" />
            </div>
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-white">
                Never miss a drop <BadgeCheck className="size-4 text-brand" />
              </p>
              <p className="mt-1 max-w-lg text-xs leading-relaxed text-smoke">
                Browse by category, search by venue, date or price — then lock your seats before
                they disappear.
              </p>
            </div>
          </div>
          <Link
            to="/search"
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/10 transition hover:bg-brand hover:text-brand-ink"
          >
            Explore events <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <Footer />

      <BookingModal
        event={selected}
        onClose={() => setSelected(null)}
        onBooked={() => load(true)}
      />
    </div>
  )
}
