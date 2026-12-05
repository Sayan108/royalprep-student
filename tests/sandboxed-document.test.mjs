import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('expanded revision packs authorize only the resize script in their CSP', async t => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' })
  t.after(() => server.close())
  const { SandboxedDocument } = await server.ssrLoadModule('/src/shared/ui/sandboxed-document/index.tsx')
  const documentHtml = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-original'; style-src 'unsafe-inline'"><html><head></head><body><p>Pack</p></body></html>`
  const render = expandToContent => renderToStaticMarkup(React.createElement(SandboxedDocument, {
    title: 'Pack', documentHtml, allowScripts: true, expandToContent,
  })).match(/srcDoc="([^"]*)"/)[1].replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

  const expanded = render(true)
  const script = expanded.match(/<script>([\s\S]*?)<\/script>/)[1]
  const hash = createHash('sha256').update(script).digest('base64')
  assert.match(expanded, new RegExp(`script-src 'sha256-original' 'sha256-${hash.replace(/[+]/g, '\\+')}'`))
  assert.match(expanded, /default-src 'none'/)
  assert.doesNotMatch(render(false), /royalprep-document-height/)
})
