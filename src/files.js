// Uploaded documents (CV, certificates) live in IndexedDB — localStorage is too small for files.
// No backend yet, so files stay on this device; the admin dashboard reads them from here.
const DB = 'nomu-files', STORE = 'files'

function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE)
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}

async function tx(mode, fn) {
  const db = await open()
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode), req = fn(t.objectStore(STORE))
    t.oncomplete = () => res(req?.result)
    t.onerror = () => rej(t.error)
  })
}

export const putFile = (key, blob) => tx('readwrite', s => s.put(blob, key))
export const getFile = key => tx('readonly', s => s.get(key))
export const delFile = key => tx('readwrite', s => s.delete(key))

// move draft uploads to keys owned by the submitted application
export async function claimFiles(keys, ref) {
  const out = {}
  for (const k of keys) {
    const blob = await getFile(k)
    if (!blob) continue
    const nk = `${ref}/${k.replace(/^draft\//, '')}`
    await putFile(nk, blob); await delFile(k)
    out[k] = nk
  }
  return out
}

// Files on the server have keys under an application reference (NOMU-26-XXXXX/…) or tmp/…;
// drafts still being filled in stay in this browser (draft/…).
import { api, getToken } from './api.js'
const onServer = key => !String(key).startsWith('draft/')
export async function fetchFile(key) {
  if (!onServer(key)) return getFile(key)
  const token = getToken('staff') || getToken('applicant')
  try { return await api(`/files/${key}`, { token }) } catch { return null }
}

export async function openFile(key) {
  const blob = await fetchFile(key)
  if (!blob) return false
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank', 'noopener')
  setTimeout(() => URL.revokeObjectURL(url), 60000)
  return true
}

export const fmtSize = b => b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`
