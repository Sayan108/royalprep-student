import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const key = 'rp-cookie-preferences'
export const cookiePreferencesEvent = 'royalprep-cookie-preferences'

export function CookiePreferences() {
  const [open, setOpen] = useState(() => {
    try { return !localStorage.getItem(key) } catch { return false }
  })
  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener(cookiePreferencesEvent, show)
    return () => window.removeEventListener(cookiePreferencesEvent, show)
  }, [])
  function save(optional: boolean) {
    try { localStorage.setItem(key, JSON.stringify({ necessary: true, analytics: optional, marketing: optional })) }
    finally { setOpen(false) }
  }
  return open ? <aside className="screen-card cookie-preferences" aria-label="Cookie choices">
    <h2>Cookie choices</h2><p>RoyalPrep uses browser storage for sign-in and study preferences. You can choose whether to allow optional analytics and marketing. <Link to="/privacy">Privacy policy</Link></p>
    <div className="workspace-actions"><button className="outline-button" onClick={() => save(false)}>Necessary only</button><button className="screen-button" onClick={() => save(true)}>Allow optional</button></div>
  </aside> : null
}
