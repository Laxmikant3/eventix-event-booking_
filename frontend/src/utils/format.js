const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})

const dayFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})

const longDayFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
})

export function money(value) {
  return currency.format(Number(value) || 0)
}

export function eventDay(value) {
  if (!value) return ''
  return dayFormat.format(new Date(value))
}

export function eventLongDay(value) {
  if (!value) return ''
  return longDayFormat.format(new Date(value))
}

export function eventTime(value) {
  if (!value) return ''
  return timeFormat.format(new Date(value))
}

export function eventDateTime(value) {
  if (!value) return ''
  return `${eventDay(value)} · ${eventTime(value)}`
}

export function bookingDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

export const CATEGORY_LABELS = {
  concert: 'Concerts',
  sports: 'Sports',
  conference: 'Conferences',
  theatre: 'Theatre',
  comedy: 'Comedy',
}

export const CATEGORY_THEMES = {
  concert: {
    gradient: 'from-fuchsia-600 via-purple-700 to-indigo-900',
    accent: '#d946ef',
    emoji: '🎸',
  },
  sports: {
    gradient: 'from-emerald-500 via-teal-700 to-slate-900',
    accent: '#10b981',
    emoji: '🏟️',
  },
  conference: {
    gradient: 'from-sky-500 via-blue-700 to-slate-900',
    accent: '#0ea5e9',
    emoji: '🎤',
  },
  theatre: {
    gradient: 'from-amber-500 via-orange-700 to-stone-900',
    accent: '#f59e0b',
    emoji: '🎭',
  },
  comedy: {
    gradient: 'from-rose-500 via-pink-700 to-slate-900',
    accent: '#f43f5e',
    emoji: '🎙️',
  },
}

export function categoryLabel(category = '') {
  return CATEGORY_LABELS[category] ?? category.replace(/\b\w/g, (c) => c.toUpperCase())
}

export function categoryTheme(category = '') {
  return CATEGORY_THEMES[category] ?? CATEGORY_THEMES.concert
}

export function isBookable(event) {
  return Boolean(event) && !event.is_past && !event.is_sold_out
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`
}
