const TOKEN_KEY = 'eventix_token'

// Local development uses the Vite proxy at /api. Deployments set
// VITE_API_URL to the full API prefix, e.g. https://eventix-api.onrender.com/api
const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const token = getToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Cannot reach the Eventix server. Is the API running?', 0)
  }

  if (response.status === 204) return null

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    let detail = payload?.detail ?? 'Something went wrong. Please try again.'
    if (Array.isArray(detail)) {
      detail = detail
        .map((item) => item.msg?.replace(/^Value error,\s*/i, '') ?? 'Invalid input')
        .join(' · ')
    }
    throw new ApiError(detail, response.status)
  }

  return payload
}

function query(params = {}) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, value)
    }
  })
  const text = search.toString()
  return text ? `?${text}` : ''
}

export const api = {
  auth: {
    register: (body) => request('/auth/register', { method: 'POST', body, auth: false }),
    login: (body) => request('/auth/login', { method: 'POST', body, auth: false }),
    me: () => request('/auth/me'),
  },
  events: {
    list: ({ includePast = false } = {}) =>
      request(`/events${query({ include_past: includePast })}`, { auth: false }),
    search: (params) => request(`/events/search${query(params)}`, { auth: false }),
    get: (id) => request(`/events/${id}`, { auth: false }),
    create: (body) => request('/events', { method: 'POST', body }),
    update: (id, body) => request(`/events/${id}`, { method: 'PUT', body }),
    remove: (id) => request(`/events/${id}`, { method: 'DELETE' }),
    addSeats: (id, seats) =>
      request(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),
    book: (id, tickets) =>
      request(`/events/${id}/book`, { method: 'POST', body: { tickets } }),
  },
  bookings: {
    mine: () => request('/bookings/me'),
    cancel: (id) => request(`/bookings/${id}/cancel`, { method: 'POST' }),
  },
}
