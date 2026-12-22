import { API_URL as BASE_URL } from './apiUrl'

async function request(path, options = {}) {
  if (!BASE_URL) throw new Error('서버 없음')
  const res = await fetch(`${BASE_URL}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`API ${res.status} ${res.statusText} ${text}`)
  }
  return res.json()
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) }),
  del: (path) => request(path, { method: 'DELETE' })
}

export const authApi = {
  login: (body) => api.post('/api/auth/login', body),
  signup: (body) => api.post('/api/auth/signup', body)
}

export const reservationsApi = {
  create: (body) => api.post('/api/reservations', body),
  byUser: (userId) => api.get(`/api/reservations/${userId}`)
}

export const passApi = {
  me: () => api.get('/api/pass/me')
}

export const adminApi = {
  reservations: () => api.get('/api/admin/reservations'),
  summary: () => api.get('/api/admin/summary')
}
