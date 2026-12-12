import { useEffect, useState } from 'react'
import { CalendarDays, Image, Loader2, MapPin, X } from 'lucide-react'

import { api } from '../api/client'
import { CATEGORY_LABELS } from '../utils/format'

const DEFAULTS = {
  code: '',
  name: '',
  venue: '',
  category: 'concert',
  starts_at: '',
  price: '',
  seats_available: '',
  description: '',
  image_url: '',
}

function toLocalInput(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

function defaultStart() {
  const date = new Date()
  date.setDate(date.getDate() + 14)
  date.setHours(19, 30, 0, 0)
  return toLocalInput(date.toISOString())
}

export default function AdminEventModal({ event, onClose, onSaved }) {
  const editing = Boolean(event)
  const [form, setForm] = useState(DEFAULTS)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (event) {
      setForm({
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        starts_at: toLocalInput(event.starts_at),
        price: String(event.price),
        seats_available: String(event.seats_available),
        description: event.description ?? '',
        image_url: event.image_url ?? '',
      })
    } else {
      setForm({ ...DEFAULTS, starts_at: defaultStart() })
    }
    setError('')
  }, [event])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      starts_at: new Date(form.starts_at).toISOString(),
      price: Number(form.price),
      seats_available: Number(form.seats_available),
      description: form.description.trim(),
      image_url: form.image_url.trim(),
    }
    try {
      if (editing) {
        await api.events.update(event.id, payload)
      } else {
        await api.events.create(payload)
      }
      onSaved?.(editing ? 'Event updated.' : 'Event created.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const inputClass =
    'h-10 w-full rounded-lg border border-white/10 bg-ink px-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-brand/50 focus:ring-2 focus:ring-brand/15'
  const labelClass = 'mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/45'

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-black/75 px-3 py-8 backdrop-blur-sm sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={submit}
        className="animate-zoom-in w-full max-w-2xl rounded-2xl border border-white/10 bg-ink-soft shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              {editing ? 'Edit event' : 'Add a new event'}
            </h2>
            <p className="mt-0.5 text-xs text-smoke">
              {editing ? `Editing ${event.code}` : 'It goes live on the browse page immediately.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-4 overflow-y-auto px-5 py-5">
          {error && (
            <div className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={labelClass}>Event name</span>
              <input
                required
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="Neon Horizon: World Tour"
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className={labelClass}>Event code</span>
              <input
                required
                value={form.code}
                onChange={(e) => update('code', e.target.value)}
                placeholder="NX-2049"
                className={`${inputClass} uppercase`}
              />
            </label>
            <label className="block">
              <span className={labelClass}>Category</span>
              <select
                value={form.category}
                onChange={(e) => update('category', e.target.value)}
                className={inputClass}
              >
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key} className="bg-ink text-white">
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={labelClass}>
                <MapPin className="size-3.5" /> Venue
              </span>
              <input
                required
                value={form.venue}
                onChange={(e) => update('venue', e.target.value)}
                placeholder="Madison Square Garden, New York"
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className={labelClass}>
                <CalendarDays className="size-3.5" /> Starts at
              </span>
              <input
                required
                type="datetime-local"
                value={form.starts_at}
                onChange={(e) => update('starts_at', e.target.value)}
                className={`${inputClass} [color-scheme:dark]`}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className={labelClass}>Price ($)</span>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => update('price', e.target.value)}
                  placeholder="149"
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className={labelClass}>Seats</span>
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={form.seats_available}
                  onChange={(e) => update('seats_available', e.target.value)}
                  placeholder="240"
                  className={inputClass}
                />
              </label>
            </div>
          </div>

          <label className="block">
            <span className={labelClass}>
              <Image className="size-3.5" /> Poster image URL
            </span>
            <input
              value={form.image_url}
              onChange={(e) => update('image_url', e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className={labelClass}>Description</span>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="What makes this night unmissable?"
              className="w-full resize-none rounded-lg border border-white/10 bg-ink px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-brand/50 focus:ring-2 focus:ring-brand/15"
            />
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/10 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-4 py-2 text-sm font-medium text-white/60 transition hover:bg-white/5 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-brand px-5 py-2 text-sm font-bold text-brand-ink transition hover:bg-brand-bright disabled:opacity-60"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            {editing ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </div>
  )
}
