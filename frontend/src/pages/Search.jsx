import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarRange, Filter, MapPin, Search as SearchIcon, SlidersHorizontal, X } from 'lucide-react'

import { api } from '../api/client'
import BookingModal from '../components/BookingModal'
import EventCard from '../components/EventCard'
import Footer from '../components/Footer'
import { GridSkeleton } from '../components/Skeletons'
import { CATEGORY_LABELS, categoryLabel } from '../utils/format'

const EMPTY = {
  q: '',
  category: '',
  venue: '',
  date_from: '',
  date_to: '',
  min_price: '',
  max_price: '',
}

const CATEGORY_KEYS = Object.keys(CATEGORY_LABELS)

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState({
    ...EMPTY,
    q: searchParams.get('q') ?? '',
    category: searchParams.get('category') ?? '',
  })
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)

  const activeCount = useMemo(
    () => Object.entries(filters).filter(([, value]) => value !== '').length,
    [filters],
  )

  const runSearch = useCallback(async (nextFilters, silent = false) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const params = {}
      Object.entries(nextFilters).forEach(([key, value]) => {
        if (value !== '') {
          params[key] = key === 'date_to' && value ? `${value}T23:59:59` : value
        }
      })
      const data = await api.events.search(params)
      setEvents(data.events)
    } catch (err) {
      setError(err.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    runSearch(filters)
    // Run once with the query string values on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))

  const submit = (event) => {
    event.preventDefault()
    const params = {}
    if (filters.q) params.q = filters.q
    if (filters.category) params.category = filters.category
    setSearchParams(params)
    runSearch(filters)
  }

  const clear = () => {
    setFilters(EMPTY)
    setSearchParams({})
    runSearch(EMPTY)
  }

  const setCategory = (category) => {
    const next = { ...filters, category }
    setFilters(next)
    const params = {}
    if (next.q) params.q = next.q
    if (next.category) params.category = next.category
    setSearchParams(params)
    runSearch(next)
  }

  return (
    <div className="min-h-screen pt-24 sm:pt-28">
      <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-10">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-brand">
            Explore the catalogue
          </p>
          <h1 className="font-display mt-2 text-4xl uppercase tracking-wide text-white sm:text-5xl">
            Find your next great night
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-smoke">
            Search by name, venue, category, date or price. Every result is live and bookable
            until the seats run out.
          </p>
        </div>

        <form onSubmit={submit} className="mt-8">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-white/35" />
              <input
                value={filters.q}
                onChange={(event) => update('q', event.target.value)}
                placeholder="Search events, venues, categories..."
                className="h-12 w-full rounded-xl border border-white/10 bg-ink-raised pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-brand/60 focus:ring-2 focus:ring-brand/20"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-7 text-sm font-bold text-brand-ink shadow-lg shadow-brand/20 transition hover:bg-brand-bright"
            >
              <SearchIcon className="size-4" /> Search
            </button>
            <button
              type="button"
              onClick={() => setAdvancedOpen((open) => !open)}
              className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold ring-1 transition ${
                advancedOpen
                  ? 'bg-brand/15 text-brand-bright ring-brand/30'
                  : 'bg-ink-raised text-white/75 ring-white/10 hover:bg-white/5'
              }`}
            >
              <SlidersHorizontal className="size-4" /> Filters
              {activeCount > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-brand text-[10px] font-bold text-brand-ink">
                  {activeCount}
                </span>
              )}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/35">
              <Filter className="size-3.5" /> Category
            </span>
            <button
              type="button"
              onClick={() => setCategory('')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filters.category === ''
                  ? 'bg-brand text-brand-ink'
                  : 'bg-white/5 text-white/60 ring-1 ring-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              All
            </button>
            {CATEGORY_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  filters.category === key
                    ? 'bg-brand text-brand-ink'
                    : 'bg-white/5 text-white/60 ring-1 ring-white/10 hover:bg-white/10 hover:text-white'
                }`}
              >
                {categoryLabel(key)}
              </button>
            ))}
          </div>

          {advancedOpen && (
            <div className="animate-fade-in mt-4 grid gap-3 rounded-xl border border-white/10 bg-ink-raised/70 p-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                  <MapPin className="size-3.5" /> Venue
                </span>
                <input
                  value={filters.venue}
                  onChange={(event) => update('venue', event.target.value)}
                  placeholder="e.g. Madison Square Garden"
                  className="h-10 w-full rounded-lg border border-white/10 bg-ink px-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-brand/50"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                  <CalendarRange className="size-3.5" /> From date
                </span>
                <input
                  type="date"
                  value={filters.date_from}
                  onChange={(event) => update('date_from', event.target.value)}
                  className="h-10 w-full rounded-lg border border-white/10 bg-ink px-3 text-sm text-white outline-none [color-scheme:dark] focus:border-brand/50"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                  <CalendarRange className="size-3.5" /> To date
                </span>
                <input
                  type="date"
                  value={filters.date_to}
                  onChange={(event) => update('date_to', event.target.value)}
                  className="h-10 w-full rounded-lg border border-white/10 bg-ink px-3 text-sm text-white outline-none [color-scheme:dark] focus:border-brand/50"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/45">
                  Min price ($)
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={filters.min_price}
                  onChange={(event) => update('min_price', event.target.value)}
                  placeholder="0"
                  className="h-10 w-full rounded-lg border border-white/10 bg-ink px-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-brand/50"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/45">
                  Max price ($)
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={filters.max_price}
                  onChange={(event) => update('max_price', event.target.value)}
                  placeholder="500"
                  className="h-10 w-full rounded-lg border border-white/10 bg-ink px-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-brand/50"
                />
              </label>
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={clear}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-white/5 px-4 text-xs font-semibold text-white/70 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="size-3.5" /> Clear all
                </button>
              </div>
            </div>
          )}
        </form>

        <div className="mt-9 flex items-end justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">
              {loading ? 'Searching...' : `${events.length} event${events.length === 1 ? '' : 's'}`}
            </h2>
            <p className="mt-0.5 text-xs text-smoke">
              {filters.category ? categoryLabel(filters.category) : 'All categories'} · upcoming only
            </p>
          </div>
        </div>

        <div className="mt-5 pb-16">
          {error ? (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6 text-sm text-red-300">
              {error}
            </div>
          ) : loading ? (
            <GridSkeleton />
          ) : events.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-ink-raised/60 px-6 py-20 text-center">
              <SearchIcon className="mx-auto size-10 text-white/20" />
              <h3 className="mt-4 text-lg font-semibold text-white">Nothing matched that search</h3>
              <p className="mt-1.5 text-sm text-smoke">
                Try a different category, widen the price range or clear the filters.
              </p>
              <button
                type="button"
                onClick={clear}
                className="mt-6 rounded-md bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink transition hover:bg-brand-bright"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {events.map((event) => (
                <EventCard key={event.id} event={event} onSelect={setSelected} fluid />
              ))}
            </div>
          )}
        </div>
      </div>

      <Footer />
      <BookingModal
        event={selected}
        onClose={() => setSelected(null)}
        onBooked={() => runSearch(filters, true)}
      />
    </div>
  )
}
