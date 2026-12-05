import { useEffect, useMemo, useRef, useState } from 'react'

type Props = { title: string; documentHtml: string; allowScripts?: boolean; expandToContent?: boolean }

const passivePolicy = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; font-src data:; base-uri \'none\'; form-action \'none\'">'
const mobilePolicy = `<style>
html{box-sizing:border-box;-webkit-text-size-adjust:100%}*{box-sizing:border-box}body{max-width:100%;margin:0!important;padding:18px 16px 28px!important;font-family:Inter,system-ui,-apple-system,sans-serif!important;color:#17233d!important;line-height:1.55!important;overflow-wrap:anywhere}img,table,iframe,video{max-width:100%!important;height:auto!important}table{display:block!important;overflow-x:auto!important;border-collapse:collapse}h1,h2,h3,h4,h5,h6{line-height:1.18!important;overflow-wrap:anywhere}h1{font-size:1.75rem!important}h2{font-size:1.35rem!important}h3{font-size:1.12rem!important}p,li{line-height:1.65!important}a{overflow-wrap:anywhere}pre,code{white-space:pre-wrap!important;overflow-wrap:anywhere!important}
</style>`

// The hash must match this exact script so it can run under the pack's CSP.
const resizeScript = `(()=>{let last=0;const report=()=>{const body=document.body;if(!body)return;const height=Math.ceil(Math.max(body.getBoundingClientRect().bottom+window.scrollY,body.offsetHeight));if(height>0&&height!==last){last=height;parent.postMessage({type:"royalprep-document-height",height},"*")}};new ResizeObserver(report).observe(document.documentElement);addEventListener("load",()=>{new ResizeObserver(report).observe(document.body);report()});new MutationObserver(report).observe(document.documentElement,{childList:true,subtree:true,attributes:true,characterData:true});addEventListener("resize",report);report()})();`
const resizeScriptHash = 'Ks4D3I5yBXHe3htI00QWsPqObjolMIlXc/jpQ803Jhw='

function responsiveDocument(documentHtml: string, allowScripts: boolean, expandToContent: boolean) {
  let html = documentHtml
  if (expandToContent) {
    if (allowScripts) {
      html = html.replace(/<meta\b[^>]*http-equiv\s*=\s*["']content-security-policy["'][^>]*>/gi, meta =>
        meta.replace(/(script-src\s+)([^;"]*)/i, `$1$2 'sha256-${resizeScriptHash}'`))
    }
    const script = `<script>${resizeScript}</script>`
    html = /<\/body\s*>/i.test(html) ? html.replace(/<\/body\s*>/i, script + '</body>') : html + script
  }
  if (!allowScripts) {
    const policy = expandToContent
      ? passivePolicy.replace("default-src 'none';", `default-src 'none'; script-src 'sha256-${resizeScriptHash}';`)
      : passivePolicy
    return policy + mobilePolicy + html
  }
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, mobilePolicy + '</head>')
  if (/<body/i.test(html)) return html.replace(/<body([^>]*)>/i, `<body$1>${mobilePolicy}`)
  return mobilePolicy + html
}

export function SandboxedDocument({ title, documentHtml, allowScripts = false, expandToContent = false }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState<number>()
  const srcDoc = useMemo(() => responsiveDocument(documentHtml, allowScripts, expandToContent), [documentHtml, allowScripts, expandToContent])

  useEffect(() => {
    setHeight(undefined)
    if (!expandToContent) return
    function resize(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || event.data?.type !== 'royalprep-document-height') return
      const next = event.data.height
      if (typeof next === 'number' && Number.isFinite(next) && next > 0 && next <= 2_000_000) setHeight(Math.ceil(next))
    }
    window.addEventListener('message', resize)
    return () => window.removeEventListener('message', resize)
  }, [documentHtml, allowScripts, expandToContent])

  return <div className="sandboxed-document">
    <iframe ref={frame} className={expandToContent && height ? 'sandboxed-document-expanded' : undefined} title={title}
      scrolling={expandToContent && height ? 'no' : undefined}
      sandbox={allowScripts || expandToContent ? 'allow-scripts' : ''} style={{ width: '100%', height: height ?? '80vh', border: 0 }} srcDoc={srcDoc}/>
  </div>
}
