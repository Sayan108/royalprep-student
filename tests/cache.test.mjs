import assert from 'node:assert/strict'
import { test } from 'node:test'
import axios from 'axios'
import { createServer } from 'vite'

test('persisted API cache is bounded by session, freshness and mutations', async t => {
  const original = {
    adapter: axios.defaults.adapter, window: globalThis.window,
    sessionStorage: globalThis.sessionStorage, localStorage: globalThis.localStorage, now: Date.now,
  }
  const session = new Map([['rp-student', 'secret-token'], ['rp-student-email', 'student@example.test']])
  const persisted = new Map()
  const storage = values => ({
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  })
  globalThis.sessionStorage = storage(session)
  globalThis.localStorage = storage(persisted)
  globalThis.window = new EventTarget()
  let now = original.now()
  Date.now = () => now
  const servers = []
  const persistors = []
  t.after(async () => {
    for (const persistor of persistors) { persistor.pause(); await persistor.flush() }
    for (const server of servers) await server.close()
    axios.defaults.adapter = original.adapter
    globalThis.window = original.window
    globalThis.sessionStorage = original.sessionStorage
    globalThis.localStorage = original.localStorage
    Date.now = original.now
  })

  async function loadApp() {
    const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' })
    servers.push(server)
    const apiModule = await server.ssrLoadModule('/src/shared/api/index.ts')
    const { store, persistor } = await server.ssrLoadModule('/src/app/store.ts')
    persistors.push(persistor)
    if (!persistor.getState().bootstrapped) await new Promise(resolve => {
      const unsubscribe = persistor.subscribe(() => {
        if (persistor.getState().bootstrapped) { unsubscribe(); resolve() }
      })
    })
    return { ...apiModule, store, persistor }
  }

  let { api, ApiError, hasOfflineStudentSession, store, persistor } = await loadApp()
  let requests = 0
  axios.defaults.adapter = async config => {
    requests++
    const data = config.url.endsWith('/auth/session') ? { user: { email: 'student@example.test' } } : [{ id: 'chapter-1' }]
    return { data, status: 200, statusText: 'OK', headers: {}, config }
  }
  await api('/auth/session', {}, false, true)
  assert.equal(await hasOfflineStudentSession(), true)
  const result = await api('/student/chapters', {}, false, true)
  result[0].id = 'changed locally'
  assert.deepEqual(await api('/student/chapters', {}, false, true), [{ id: 'chapter-1' }])
  assert.equal(requests, 2)

  await persistor.flush()
  assert.match(persisted.get('persist:royalprep'), /chapter-1/)
  assert.doesNotMatch(persisted.get('persist:royalprep'), /secret-token/)
  persistor.pause()
  ;({ api, ApiError, hasOfflineStudentSession, store, persistor } = await loadApp())
  assert.equal(await hasOfflineStudentSession(), true)
  now += 61_000
  axios.defaults.adapter = async config => { throw new axios.AxiosError('Network Error', 'ERR_NETWORK', config) }
  assert.deepEqual(await api('/student/chapters', {}, false, true), [{ id: 'chapter-1' }])
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(api('/student/chapters', { signal: controller.signal }, false, true), axios.isCancel)
  now += 7 * 24 * 60 * 60 * 1000
  assert.equal(await hasOfflineStudentSession(), false)
  await assert.rejects(api('/student/chapters', {}, false, true), error => error instanceof ApiError && error.status === 0)
  now -= 7 * 24 * 60 * 60 * 1000
  axios.defaults.adapter = async config => {
    throw new axios.AxiosError('Server Error', 'ERR_BAD_RESPONSE', config, undefined, { data: {}, status: 500, statusText: 'Error', headers: {}, config })
  }
  await assert.rejects(api('/student/chapters', {}, false, true), error => error instanceof ApiError && error.status === 500)

  session.set('rp-student', 'another-token')
  session.set('rp-student-email', 'another@example.test')
  assert.equal(await hasOfflineStudentSession(), false)
  axios.defaults.adapter = async config => { throw new axios.AxiosError('Network Error', 'ERR_NETWORK', config) }
  await assert.rejects(api('/student/chapters', {}, false, true), error => error instanceof ApiError && error.status === 0)
  session.set('rp-student', 'secret-token')
  session.set('rp-student-email', 'student@example.test')

  let finishRead
  let readStarted
  const started = new Promise(resolve => { readStarted = resolve })
  axios.defaults.adapter = config => {
    if (config.method === 'get') {
      readStarted()
      return new Promise(resolve => { finishRead = () => resolve({ data: [{ id: 'old' }], status: 200, statusText: 'OK', headers: {}, config }) })
    }
    return Promise.resolve({ data: {}, status: 200, statusText: 'OK', headers: {}, config })
  }
  const read = api('/student/chapters', {}, false, true)
  await started
  await api('/student/study-plan', { method: 'PUT', body: '{}' }, false, true)
  finishRead()
  await read
  assert.equal(Object.values(store.getState().cache.entries).filter(entry => entry.student).length, 0)

  axios.defaults.adapter = async config => ({ data: [{ id: 'chapter-1' }], status: 200, statusText: 'OK', headers: {}, config })
  await api('/student/chapters', {}, false, true)
  now += 61_000
  axios.defaults.adapter = async config => {
    throw new axios.AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, { data: { error: 'Session expired.' }, status: 401, statusText: 'Unauthorized', headers: {}, config })
  }
  await assert.rejects(api('/student/chapters', {}, false, true), error => error instanceof ApiError && error.status === 401)
  assert.equal(await hasOfflineStudentSession(), false)
  assert.equal(Object.values(store.getState().cache.entries).filter(entry => entry.student).length, 0)
  assert.doesNotMatch(persisted.get('persist:royalprep'), /chapter-1/)

  session.set('rp-student', 'secret-token')
  session.set('rp-student-email', 'student@example.test')
  axios.defaults.adapter = async config => ({
    data: config.url.endsWith('/auth/session') ? { user: { email: 'student@example.test' } } : [{ id: 'chapter-1' }],
    status: 200, statusText: 'OK', headers: {}, config,
  })
  await api('/auth/session', {}, false, true)
  await api('/student/chapters', {}, false, true)
  await api('/auth/logout', { method: 'POST' }, false, true)
  assert.equal(await hasOfflineStudentSession(), false)
  assert.doesNotMatch(persisted.get('persist:royalprep'), /chapter-1/)
})
