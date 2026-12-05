import axios from 'axios'
import { apiOrigin } from '../config'
import { persistor, store } from '../../app/store'
import { cacheActions, cacheable, freshAge, isVerified, maxOfflineAge, sessionIdentity } from './cache'

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

async function identity() {
  try { return await sessionIdentity() }
  catch (error) {
    console.warn('Unable to verify the student cache identity.', error)
    return null
  }
}

export async function hasOfflineStudentSession(): Promise<boolean> {
  return isVerified(store.getState().cache.verification, await identity())
}

export async function api<T>(path: string, init: RequestInit = {}, admin = false, student = false): Promise<T> {
  const headers = new Headers(init.headers)
  const customAuthorization = headers.has('Authorization')
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (!headers.has('Authorization') && (admin || student)) {
    headers.set('Authorization', 'Bearer ' + sessionStorage.getItem(admin ? 'rp-admin' : 'rp-student'))
  }

  const method = (init.method ?? 'GET').toUpperCase()
  const isRead = method === 'GET' && !init.body
  const invalidation = !isRead && (student || admin) ? (admin ? 'all' : 'student') : null
  const clearingSession = student && !isRead && (path === '/auth/logout' || path === '/auth/delete')
  if (invalidation) {
    if (clearingSession) store.dispatch(cacheActions.clearStudent())
    else store.dispatch(cacheActions.invalidate(invalidation))
  }
  const eligible = isRead && !admin && !customAuthorization && !init.headers && cacheable(path, student)
  const initialIdentity = student && (eligible || path === '/auth/session') ? await identity() : null
  const generation = store.getState().cache.generation
  const key = eligible && (!student || isVerified(store.getState().cache.verification, initialIdentity))
    ? JSON.stringify([apiOrigin, student ? initialIdentity : 'public', path])
    : null
  const cached = key ? store.getState().cache.entries[key] : undefined
  const cacheAge = cached ? Date.now() - cached.storedAt : -1
  if (init.signal?.aborted) throw new axios.CanceledError()
  if (cached && cacheAge >= 0 && cacheAge <= freshAge) return JSON.parse(JSON.stringify(cached.data)) as T

  try {
    const response = await axios.request<T>({
      url: apiOrigin + '/api' + path,
      method: init.method,
      data: init.body,
      headers: Object.fromEntries(headers.entries()),
      signal: init.signal ?? undefined,
    })
    if (student && path === '/auth/session' && initialIdentity) {
      const currentIdentity = await identity()
      const data: unknown = response.data
      const user = typeof data === 'object' && data !== null && 'user' in data ? data.user : null
      const email = typeof user === 'object' && user !== null && 'email' in user && typeof user.email === 'string' ? user.email.trim().toLowerCase() : ''
      if (currentIdentity?.tokenHash === initialIdentity.tokenHash && currentIdentity.email === initialIdentity.email && email === initialIdentity.email) {
        store.dispatch(cacheActions.verified({ ...initialIdentity, verifiedAt: Date.now() }))
      }
    }
    if (key && (!student || isVerified(store.getState().cache.verification, await identity()))) {
      const serialized = JSON.stringify(response.data)
      if (serialized !== undefined) store.dispatch(cacheActions.put({
        key,
        entry: { data: JSON.parse(serialized), storedAt: Date.now(), bytes: new TextEncoder().encode(serialized).length, student },
        generation,
      }))
    }
    return response.data
  } catch (error) {
    if (!axios.isAxiosError(error) || axios.isCancel(error)) throw error
    const status = error.response?.status
    if (!status && ['ERR_NETWORK', 'ECONNABORTED', 'ETIMEDOUT'].includes(error.code ?? '') &&
      cached && Date.now() >= cached.storedAt && Date.now() - cached.storedAt <= maxOfflineAge && !init.signal?.aborted &&
      generation === store.getState().cache.generation &&
      (!student || isVerified(store.getState().cache.verification, await identity()))) return JSON.parse(JSON.stringify(cached.data)) as T
    if (status === 401 && (admin || student)) {
      if (student) { store.dispatch(cacheActions.clearStudent()); await persistor.flush() }
      sessionStorage.removeItem(admin ? 'rp-admin' : 'rp-student')
      if (student) sessionStorage.removeItem('rp-student-email')
      window.dispatchEvent(new CustomEvent('royalprep-session-expired', { detail: admin ? 'admin' : 'student' }))
    }
    const body: unknown = error.response?.data
    const message = typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
      ? body.error
      : status ? 'Request failed.' : 'Unable to reach the server. Please check your connection and try again.'
    throw new ApiError(message, status ?? 0)
  } finally {
    if (invalidation) {
      if (clearingSession) { store.dispatch(cacheActions.clearStudent()); await persistor.flush() }
      else store.dispatch(cacheActions.invalidate(invalidation))
    }
  }
}
