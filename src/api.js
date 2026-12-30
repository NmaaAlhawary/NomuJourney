// Client for the FastAPI backend (backend/). Set VITE_API_URL for a deployed API.
export const API = (import.meta.env.VITE_API_URL || 'http://localhost:8794').replace(/\/$/, '') + '/api'

const TOKEN = { staff: 'nomu-staff-token', amb: 'nomu-amb-token', applicant: 'nomu-applicant-token' }
export const getToken = kind => { try { return sessionStorage.getItem(TOKEN[kind]) || '' } catch { return '' } }
export const setToken = (kind, t) => { try { t ? sessionStorage.setItem(TOKEN[kind], t) : sessionStorage.removeItem(TOKEN[kind]) } catch { /* private mode */ } }

export class ApiError extends Error {
  constructor(status, msg) { super(msg); this.status = status }
}

export async function api(path, { method = 'GET', body, token, form } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined && !form) headers['Content-Type'] = 'application/json'
  let res
  try {
    res = await fetch(API + path, { method, headers, body: form || (body !== undefined ? JSON.stringify(body) : undefined) })
  } catch {
    throw new ApiError(0, 'The server is not reachable')
  }
  if (!res.ok) {
    let msg = res.statusText
    try { const j = await res.json(); msg = typeof j.detail === 'string' ? j.detail : msg } catch { /* not json */ }
    if (res.status === 401 && token) window.dispatchEvent(new CustomEvent('nomu-signed-out'))
    throw new ApiError(res.status, msg)
  }
  const type = res.headers.get('content-type') || ''
  return type.includes('json') ? res.json() : res.blob()
}

// Background writes from the dashboards: the screen updates at once; a failure is announced so nothing is lost silently.
export function send(path, opts) {
  return api(path, opts).catch(e => { window.dispatchEvent(new CustomEvent('nomu-api-error', { detail: e.message })); throw e })
}

export async function uploadFile(file) {
  const form = new FormData()
  form.append('file', file, file.name)
  return api('/uploads', { method: 'POST', form })
}
