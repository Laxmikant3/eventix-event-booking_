import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  Loader2,
  Pencil,
  Plus,
  PlusCircle,
  Search,
  Ticket,
  Trash2,
  X,
} from 'lucide-react'

import { api } from '../api/client'
import AdminEventModal from '../components/AdminEventModal'
import Footer from '../components/Footer'
import Poster from '../components/Poster'
import { useToast } from '../context/ToastContext'
import { categoryLabel, categoryTheme, eventDateTime, money } from '../utils/format'

function SeatsModal({ event, onClose, onSaved }) {
  const { push } = useToast()
  const [seats, setSeats] = useState(25)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.events.addSeats(event.id, Number(seats))
      push(`${seats} seat(s) added to ${event.name}.`, 'success')
      onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[95] grid place-items-center overflow-y-auto bg-black/80 px-4 py-8 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Add seats"
    >
      <form
        onSubmit={submit}
        className="animate-zoom-in w-full max-w-md rounded-2xl border border-white/10 bg-ink-soft p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Add seats</h2>
            <p className="mt-1 text-xs text-smoke">
              {event.name} · {event.seats_available} available now
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-full text-white/50 hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        {error && (
          <p className="mt-4 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}

        <label className="mt-5 block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/45">
            Seats to add
          </span>
          <input
            type="number"
            min="1"
            step="1"
            required
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            className="h-11 w-full rounded-lg border border-white/10 bg-ink px-3 text-lg font-semibold text-white outline-none focus:border-brand/50"
          />
        </label>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-4 py-2 text-sm text-white/60 transition hover:bg-white/5 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-brand px-5 py-2 text-sm font-bold text-brand-ink transition hover:bg-brand-bright disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <PlusCircle className="size-4" />}
            Add seats
          </button>
        </div>
      </form>
    </div>
  )
}

function ConfirmDelete({ event, onClose, onDeleted }) {
  const { push } = useToast()
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  const remove = async () => {
    setDeleting(true)
    setError('')
    try {
      await api.events.remove(event.id)
      push('Event deleted.', 'success')
      onDeleted()
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[95] grid place-items-center bg-black/80 px-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Confirm event deletion"
    >
      <div className="animate-zoom-in w-full max-w-md rounded-2xl border border-white/10 bg-ink-soft p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-red-500/10 text-red-400 ring-1 ring-red-500/25">
            <Trash2 className="size-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Delete this event?</h2>
            <p className="mt-1 text-sm leading-relaxed text-smoke">
              <span className="font-semibold text-white">{event.name}</span> ({event.code}) will be
              removed permanently. Events with active bookings are protected.
            </p>
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-4 py-2 text-sm text-white/60 transition hover:bg-white/5 hover:text-white"
          >
            Keep event
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={deleting}
            className="inline-flex items-center gap-2 rounded-md bg-red-500 px-5 py-2 text-sm font-bold text-white transition hover:bg-red-400 disabled:opacity-60"
          >
            {deleting && <Loader2 className="size-4 animate-spin" />}
            Delete event
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Admin() {
  const { push } = useToast()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [showPast, setShowPast] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [seatsTarget, setSeatsTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api.events.list({ includePast: true })
      setEvents(data.events)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const stats = useMemo(() => {
    const upcoming = events.filter((event) => !event.is_past)
    const soldOut = events.filter((event) => event.is_sold_out).length
    const seats = events.reduce((sum, event) => sum + event.seats_available, 0)
    return { total: events.length, upcoming: upcoming.length, soldOut, seats }
  }, [events])

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return events
      .filter((event) => (showPast ? true : !event.is_past))
      .filter((event) =>
        needle
          ? [event.name, event.code, event.venue, event.category]
              .join(' ')
              .toLowerCase()
              .includes(needle)
          : true,
      )
  }, [events, search, showPast])

  const openCreate = () => {
    setEditingEvent(null)
    setFormOpen(true)
  }

  const openEdit = (event) => {
    setEditingEvent(event)
    setFormOpen(true)
  }

  const afterSave = (message) => {
    setFormOpen(false)
    setEditingEvent(null)
    push(message, 'success')
    load()
  }

  return (
    <div className="min-h-screen pt-24 sm:pt-28">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-brand">
              Organiser tools
            </p>
            <h1 className="font-display mt-2 text-4xl uppercase tracking-wide text-white sm:text-5xl">
              Admin Studio
            </h1>
            <p className="mt-3 max-w-xl text-sm text-smoke">
              Create the next sold-out night, top up seats, or retire an event. Changes appear on
              the storefront instantly.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink shadow-lg shadow-brand/20 transition hover:bg-brand-bright"
          >
            <Plus className="size-4" /> Add event
          </button>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { icon: CalendarDays, label: 'Total events', value: stats.total },
            { icon: Ticket, label: 'Upcoming', value: stats.upcoming },
            { icon: PlusCircle, label: 'Seats on sale', value: stats.seats },
            { icon: Trash2, label: 'Sold out', value: stats.soldOut },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex items-center gap-3.5 rounded-xl border border-white/5 bg-ink-raised/70 p-4"
            >
              <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand ring-1 ring-brand/20">
                <stat.icon className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold leading-none text-white">{stat.value}</p>
                <p className="mt-1.5 truncate text-[10px] uppercase tracking-wider text-smoke">
                  {stat.label}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-col gap-3 rounded-xl border border-white/10 bg-ink-raised/50 p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/30" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name, code, venue or category..."
              className="h-10 w-full rounded-lg border border-white/10 bg-ink pl-9 pr-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-brand/50"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-ink px-3 py-2 text-xs text-white/65">
            <input
              type="checkbox"
              checked={showPast}
              onChange={(e) => setShowPast(e.target.checked)}
              className="size-3.5 accent-brand"
            />
            Show past events
          </label>
          <span className="text-xs text-white/35">
            {visible.length} of {events.length} shown
          </span>
        </div>

        <div className="pb-16 pt-5">
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="skeleton h-20 rounded-xl" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6">
              <p className="text-sm text-red-300">{error}</p>
              <button
                type="button"
                onClick={load}
                className="mt-3 text-xs font-semibold text-white underline"
              >
                Try again
              </button>
            </div>
          ) : visible.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-ink-raised/40 px-6 py-16 text-center">
              <CalendarDays className="mx-auto size-10 text-white/20" />
              <h2 className="mt-4 text-lg font-semibold text-white">No events match</h2>
              <p className="mt-1.5 text-sm text-smoke">
                Adjust the filter, show past events, or create something new.
              </p>
              <button
                type="button"
                onClick={openCreate}
                className="mt-6 rounded-md bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink transition hover:bg-brand-bright"
              >
                Add your first event
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-white/10">
              <div className="hidden grid-cols-[minmax(0,2.4fr)_0.9fr_1.2fr_0.7fr_0.8fr_auto] gap-4 border-b border-white/10 bg-ink-raised/80 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-white/35 lg:grid">
                <span>Event</span>
                <span>Category</span>
                <span>Date</span>
                <span>Price</span>
                <span>Seats</span>
                <span className="text-right">Actions</span>
              </div>

              <div className="divide-y divide-white/5">
                {visible.map((event) => {
                  const theme = categoryTheme(event.category)
                  return (
                    <div
                      key={event.id}
                      className="grid gap-3 bg-ink-soft/40 px-4 py-3 transition hover:bg-white/[0.025] lg:grid-cols-[minmax(0,2.4fr)_0.9fr_1.2fr_0.7fr_0.8fr_auto] lg:items-center lg:gap-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Poster
                          event={event}
                          className="aspect-video w-20 shrink-0 rounded-md ring-1 ring-white/10"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-white">{event.name}</p>
                            {event.is_past && (
                              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/45">
                                Past
                              </span>
                            )}
                            {!event.is_past && event.is_sold_out && (
                              <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-red-300">
                                Sold out
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-white/40">
                            {event.code} · {event.venue}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-smoke lg:hidden">
                            <CalendarDays className="size-3 text-brand" />
                            {eventDateTime(event.starts_at)} · {money(event.price)}
                          </p>
                        </div>
                      </div>

                      <div className="hidden lg:block">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-white/70 ring-1 ring-white/10">
                          <span
                            className="size-1.5 rounded-full"
                            style={{ background: theme.accent }}
                          />
                          {categoryLabel(event.category)}
                        </span>
                      </div>

                      <div className="hidden text-xs text-white/60 lg:block">
                        {eventDateTime(event.starts_at)}
                      </div>

                      <div className="hidden text-sm font-semibold text-white lg:block">
                        {money(event.price)}
                      </div>

                      <div className="hidden lg:block">
                        <span
                          className={`text-sm font-semibold ${
                            event.seats_available === 0 ? 'text-red-300' : 'text-white'
                          }`}
                        >
                          {event.seats_available}
                        </span>
                        {!event.is_past && event.seats_available > 0 && event.seats_available <= 20 && (
                          <span className="ml-1 text-[10px] text-brand">low</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 lg:justify-end">
                        <button
                          type="button"
                          onClick={() => setSeatsTarget(event)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-white/65 transition hover:border-brand/40 hover:bg-brand/10 hover:text-brand-bright"
                          title="Add seats"
                        >
                          <PlusCircle className="size-3.5" />
                          <span className="hidden sm:inline">Seats</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(event)}
                          className="grid size-8 place-items-center rounded-md border border-white/10 text-white/65 transition hover:border-white/25 hover:bg-white/10 hover:text-white"
                          title="Edit event"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(event)}
                          className="grid size-8 place-items-center rounded-md border border-white/10 text-white/65 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                          title="Delete event"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />

      {formOpen && (
        <AdminEventModal
          event={editingEvent}
          onClose={() => {
            setFormOpen(false)
            setEditingEvent(null)
          }}
          onSaved={afterSave}
        />
      )}
      {seatsTarget && (
        <SeatsModal
          event={seatsTarget}
          onClose={() => setSeatsTarget(null)}
          onSaved={() => {
            setSeatsTarget(null)
            load()
          }}
        />
      )}
      {deleteTarget && (
        <ConfirmDelete
          event={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={() => {
            setDeleteTarget(null)
            load()
          }}
        />
      )}
    </div>
  )
}
