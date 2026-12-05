import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

const maxEntries = 40
const maxBytes = 2 * 1024 * 1024
export const maxOfflineAge = 7 * 24 * 60 * 60 * 1000
export const freshAge = 60 * 1000

type Verification = { email: string; tokenHash: string; verifiedAt: number }
type CacheEntry = { data: unknown; storedAt: number; bytes: number; student: boolean }
type CacheState = { entries: Record<string, CacheEntry>; verification: Verification | null; generation: number }

const initialState: CacheState = { entries: {}, verification: null, generation: 0 }

const cache = createSlice({
  name: 'cache',
  initialState,
  reducers: {
    verified(state, action: PayloadAction<Verification>) {
      if (state.verification && (state.verification.email !== action.payload.email || state.verification.tokenHash !== action.payload.tokenHash)) {
        state.entries = Object.fromEntries(Object.entries(state.entries).filter(([, entry]) => !entry.student))
        state.generation++
      }
      state.verification = action.payload
    },
    invalidate(state, action: PayloadAction<'student' | 'all'>) {
      state.entries = action.payload === 'all' ? {} : Object.fromEntries(Object.entries(state.entries).filter(([, entry]) => !entry.student))
      state.generation++
    },
    clearStudent(state) {
      state.entries = Object.fromEntries(Object.entries(state.entries).filter(([, entry]) => !entry.student))
      state.verification = null
      state.generation++
    },
    put(state, action: PayloadAction<{ key: string; entry: CacheEntry; generation: number }>) {
      if (action.payload.generation !== state.generation || action.payload.entry.bytes > maxBytes) return
      state.entries[action.payload.key] = action.payload.entry
      const sorted = Object.entries(state.entries).sort((a, b) => b[1].storedAt - a[1].storedAt)
      let total = 0
      state.entries = Object.fromEntries(sorted.filter(([, entry], index) => {
        total += entry.bytes
        return index < maxEntries && total <= maxBytes && Date.now() - entry.storedAt <= maxOfflineAge
      }))
    },
  },
})

export const cacheReducer = cache.reducer
export const cacheActions = cache.actions

export function cacheable(path: string, student: boolean): boolean {
  const pathname = path.split('?')[0]
  if (!student) return [
    '/public/chapters', '/public/course-catalog', '/public/learning-resources',
    '/public/orientation-guide', '/public/site/hero',
  ].includes(pathname) || /^\/public\/course-catalog\/[^/]+\/sample$/.test(pathname)
  return [
    '/student/chapters', '/student/handover/revision-packs', '/student/study-plan',
    '/student/attempts', '/student/practice-performance', '/student/attempt-analytics',
    '/student/mistakes', '/student/flashcard-decks', '/student/handover/recall-catalog',
  ].includes(pathname) || /^\/student\/chapters\/[^/]+$/.test(pathname) ||
    /^\/student\/handover\/revision-packs\/[^/]+$/.test(pathname)
}

export async function sessionIdentity(): Promise<{ email: string; tokenHash: string } | null> {
  const email = sessionStorage.getItem('rp-student-email')?.trim().toLowerCase()
  const token = sessionStorage.getItem('rp-student')
  if (!email || !token) return null
  if (!globalThis.crypto?.subtle) {
    console.warn('Student cache is unavailable: secure hashing is not supported.')
    return null
  }
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return { email, tokenHash: Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('') }
}

export function isVerified(verification: Verification | null, identity: { email: string; tokenHash: string } | null): boolean {
  return !!verification && !!identity && verification.email === identity.email &&
    verification.tokenHash === identity.tokenHash && Date.now() >= verification.verifiedAt &&
    Date.now() - verification.verifiedAt <= maxOfflineAge
}
