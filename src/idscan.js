// Reads a Jordanian national ID card in the browser (Tesseract.js). The photo never leaves the device;
// only the OCR language data is downloaded from the CDN.
//  - Back of the card: the machine-readable zone (MRZ, ICAO TD1: 3 lines × 30) gives the English name,
//    date of birth, sex, nationality and the national number (in the optional-data field).
//  - Front of the card: the Arabic name, national number and date of birth.

const MRZ_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<'

// ---------- image prep ----------
function loadImage(file) {
  return new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => res(img)
    img.onerror = rej
    img.src = URL.createObjectURL(file)
  })
}

// Grayscale + contrast stretch, scaled to a width Tesseract likes. `crop` = [y0, y1] fractions.
function prep(img, { width = 1800, crop = [0, 1] } = {}) {
  const sy = img.naturalHeight * crop[0], sh = img.naturalHeight * (crop[1] - crop[0])
  const scale = width / img.naturalWidth
  const c = document.createElement('canvas')
  c.width = width; c.height = Math.round(sh * scale)
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, sy, img.naturalWidth, sh, 0, 0, c.width, c.height)
  const d = ctx.getImageData(0, 0, c.width, c.height), p = d.data
  let lo = 255, hi = 0
  for (let i = 0; i < p.length; i += 4) {
    const g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]
    p[i] = g; if (g < lo) lo = g; if (g > hi) hi = g
  }
  const span = Math.max(1, hi - lo)
  for (let i = 0; i < p.length; i += 4) {
    const v = Math.min(255, Math.max(0, ((p[i] - lo) / span) * 255))
    p[i] = p[i + 1] = p[i + 2] = v
  }
  ctx.putImageData(d, 0, 0)
  return c
}

async function ocr(canvas, lang, params, onProgress) {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker(lang, 1, {
    logger: m => { if (m.status === 'recognizing text' && onProgress) onProgress(m.progress) },
  })
  if (params) await worker.setParameters(params)
  const { data } = await worker.recognize(canvas)
  await worker.terminate()
  if (import.meta.env.DEV) window.__ocr = [...(window.__ocr || []), data.text]
  return data.text || ''
}

// ---------- MRZ ----------
const toDigit = ch => ({ O: '0', Q: '0', D: '0', I: '1', L: '1', Z: '2', S: '5', B: '8', G: '6' }[ch] || ch)
const digits = s => s.split('').map(toDigit).join('')

function checkDigit(s) {
  const w = [7, 3, 1]
  let sum = 0
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    const v = ch === '<' ? 0 : /\d/.test(ch) ? +ch : ch.charCodeAt(0) - 55
    sum += v * w[i % 3]
  }
  return String(sum % 10)
}

function yymmdd(s) {
  if (!/^\d{6}$/.test(s)) return null
  const yy = +s.slice(0, 2), mm = s.slice(2, 4), dd = s.slice(4, 6)
  if (+mm < 1 || +mm > 12 || +dd < 1 || +dd > 31) return null
  const nowYY = new Date().getFullYear() % 100
  const year = yy > nowYY ? 1900 + yy : 2000 + yy
  return `${year}-${mm}-${dd}`
}

const titleCase = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())

export function parseMRZ(text) {
  const lines = text.toUpperCase()
    .replace(/[«‹]/g, '<').replace(/[ \t]/g, '')
    .split(/\n+/).map(l => l.replace(/[^A-Z0-9<]/g, '')
      // OCR often reads the '<' filler as K/L/C — runs of 3+ of those are filler
      .replace(/[<KLC]{3,}(?=[0-9OQD]?$)|[<KLC]{6,}/g, m => '<'.repeat(m.length))
      .replace(/^(.{27,})[KLCO0]$/, '$1<'))
    .filter(l => l.length >= 24 && (l.includes('<') || l.length >= 28))
  if (!lines.length) return null

  let l1 = lines.find(l => /^I[D<1]/.test(l) && /J[O0]R/.test(l.slice(2, 6)))
  let l2 = lines.find(l => /^[0-9OIDSBZ]{6}[0-9OIDSBZ][MF<]/.test(l))
  let l3 = lines.find(l => l !== l1 && l !== l2 && /^[A-Z<]+$/.test(l) && l.includes('<<'))
  if (!l2 && !l3) return null

  const out = { fields: {}, checks: {} }

  if (l2) {
    const dobRaw = digits(l2.slice(0, 6)), dobCheck = toDigit(l2[6])
    const dob = yymmdd(dobRaw)
    if (dob) { out.fields.dob = dob; out.checks.dob = checkDigit(dobRaw) === dobCheck }
    const sex = l2[7]
    if (sex === 'M') out.fields.gender = 'm'
    if (sex === 'F') out.fields.gender = 'f'
    if (/J[O0]R/.test(l2.slice(15, 18))) out.fields.jordanian = true
  }
  // Jordanian IDs carry the 10-digit national number in an optional-data field
  const pool = [l1 && l1.slice(15), l1, l2 && l2.slice(18)].filter(Boolean).map(digits)
  for (const s of pool) {
    const m = s.match(/(?<!\d)\d{10}(?!\d)/)
    if (m) { out.fields.nid = m[0]; break }
  }
  if (l1 && /J[O0]R/.test(l1.slice(2, 6))) out.fields.jordanian = true

  if (l3) {
    const [surname, given = ''] = l3.replace(/<+$/, '').split('<<')
    const name = `${given.replace(/<+/g, ' ')} ${surname.replace(/<+/g, ' ')}`.replace(/\s+/g, ' ').trim()
    if (name.split(' ').length >= 2) out.fields.nameEn = titleCase(name)
  }
  return Object.keys(out.fields).length ? out : null
}

// ---------- Front (Arabic) ----------
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const westernDigits = s => s.replace(/[٠-٩]/g, d => AR_DIGITS.indexOf(d))

export function parseFront(text) {
  const t = westernDigits(text)
  const out = { fields: {} }
  const nid = t.replace(/[ ]/g, '').match(/(?<!\d)\d{10}(?!\d)/)
  if (nid) out.fields.nid = nid[0]
  const date = t.match(/(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*((?:19|20)\d{2})/)
  if (date) out.fields.dob = `${date[3]}-${date[2].padStart(2, '0')}-${date[1].padStart(2, '0')}`
  if (/أنثى|انثى/.test(t)) out.fields.gender = 'f'
  else if (/ذكر/.test(t)) out.fields.gender = 'm'

  const lines = t.split(/\n+/).map(l => l.trim()).filter(Boolean)
  const i = lines.findIndex(l => /الاسم|الإسم/.test(l))
  if (i >= 0) {
    let name = lines[i].replace(/.*?(الاسم|الإسم)\s*[:：]?\s*/, '')
    if (name.replace(/[^؀-ۿ]/g, '').length < 4 && lines[i + 1]) name = lines[i + 1]
    name = name.replace(/[^؀-ۿ\s]/g, ' ').replace(/\s+/g, ' ').trim()
    if (name.split(' ').length >= 2) out.fields.nameAr = name
  }
  return Object.keys(out.fields).length ? out : null
}

// ---------- public ----------
export async function scanBack(file, onProgress) {
  const img = await loadImage(file)
  const params = { tessedit_char_whitelist: MRZ_CHARS, preserve_interword_spaces: '0' }
  // the MRZ sits at the bottom; try that first, then the whole card
  for (const [crop, from, to] of [[[0.45, 1], 0, 0.5], [[0, 1], 0.5, 1]]) {
    const text = await ocr(prep(img, { crop }), 'eng', params, p => onProgress?.(from + p * (to - from)))
    const r = parseMRZ(text)
    if (r && (r.fields.dob || r.fields.nameEn)) return r
  }
  return null
}

export async function scanFront(file, onProgress) {
  const img = await loadImage(file)
  const text = await ocr(prep(img, { width: 2000 }), 'ara+eng', null, onProgress)
  return parseFront(text)
}
