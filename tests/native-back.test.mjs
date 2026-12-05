import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'

test('Android back navigates within the app and confirms exit on either home', async t => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' })
  t.after(() => server.close())
  const { nativeBackAction } = await server.ssrLoadModule('/src/app/native-back.tsx')

  assert.equal(nativeBackAction('/', true, 4, false), 'confirm-exit')
  assert.equal(nativeBackAction('/app/', true, 2, true), 'confirm-exit')
  assert.equal(nativeBackAction('/app/revise/P1', true, 2, true), 'back')
  assert.equal(nativeBackAction('/app/revise/P1', false, 2, true), '/app')
  assert.equal(nativeBackAction('/app/revise/P1', true, 0, true), '/app')
  assert.equal(nativeBackAction('/pricing', false, undefined, false), '/')
})
