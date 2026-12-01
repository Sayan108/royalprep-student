import { ArrowLeft, ArrowRight, BookOpen, ClipboardPenLine, KeyRound, Mail, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ErrorMessage } from '../../shared/ui/error-message/index'
import logo from '../../shared/assets/royalprep-logo-256.png'
import { Icon } from '../../shared/ui/icon'
import './login.css'
import { api } from '../../shared/api/index'
import { randomId } from '../../shared/id'

type OtpRequest = { message: string; expiresInSeconds: number }
type OtpVerification = { token: string; user: { email: string }; expiresAt: number; isNewAccount?: boolean }
type StudentSession = { user: { email: string } }

export function StudentLogin() {
  const [email, setEmail] = useState('')
  const [pendingEmail, setPendingEmail] = useState('')
  const [code, setCode] = useState('')
  const [codeMessage, setCodeMessage] = useState('')
  const [expiresInSeconds, setExpiresInSeconds] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null)
  const codeInput = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const destination: unknown = location.state?.from ?? params.get('next')
  const next = typeof destination === 'string' && /^\/(?![\/\\])[^\\]*$/.test(destination) ? destination : undefined

  useEffect(() => {
    if (!sessionStorage.getItem('rp-student')) return
    api<StudentSession>('/auth/session', {}, false, true)
      .then(result => setSignedInEmail(result.user.email))
      .catch(e => setError((e as Error).message))
  }, [])

  useEffect(() => {
    if (pendingEmail) codeInput.current?.focus()
  }, [pendingEmail])

  async function requestCode(address: string) {
    setBusy(true); setError('')
    try {
      const result = await api<OtpRequest>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ email: address }),
      })
      setPendingEmail(address.trim().toLowerCase())
      setCodeMessage(result.message)
      setExpiresInSeconds(result.expiresInSeconds)
      setCode('')
    } catch (e) { setError((e as Error).message) }
    finally { setBusy(false) }
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true); setError('')
    try {
      const deviceId = localStorage.getItem('rp-device-id') ?? randomId()
      localStorage.setItem('rp-device-id', deviceId)
      const result = await api<OtpVerification>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ email: pendingEmail, code, deviceId, referral: params.get('ref') ?? undefined }),
      })
      sessionStorage.setItem('rp-student', result.token)
      sessionStorage.setItem('rp-student-email', result.user.email)
      navigate(next ?? (result.isNewAccount ? '/app/welcome' : '/app'), { replace: true })
    } catch (e) { setError((e as Error).message) }
    finally { setBusy(false) }
  }

  async function signOut() {
    setBusy(true); setError('')
    try {
      await api('/auth/logout', { method: 'POST' }, false, true)
      sessionStorage.removeItem('rp-student')
      sessionStorage.removeItem('rp-student-email')
      setSignedInEmail(null)
    } catch (e) {
      setError((e as Error).message)
      if (!sessionStorage.getItem('rp-student')) setSignedInEmail(null)
    } finally { setBusy(false) }
  }

  return <div className="student-login">
    <header className="login-header">
      <Link className="login-brand" to="/" aria-label="RoyalPrep home"><img src={logo} alt=""/><span>Royal<span>Prep</span></span></Link>
      <Link className="login-back" to="/"><Icon icon={ArrowLeft}/> Back to home</Link>
    </header>
    <main className="login-main">
      <div className="login-panel">
        <div className="login-intro">
          <p className="login-eyebrow">MRCS PART A</p>
          <h2>Prepare for<br/>MRCS Part A.</h2>
          <p>Chapter notes, practice questions and timed mocks, all free with your RoyalPrep account.</p>
          <ul>
            <li><Icon icon={BookOpen}/> Read the syllabus by chapter</li>
            <li><Icon icon={ClipboardPenLine}/> Practise and track your progress</li>
          </ul>
        </div>
        <section className="login-form-panel" aria-labelledby="login-title">
          <span className="login-step-icon"><Icon icon={signedInEmail ? ShieldCheck : pendingEmail ? KeyRound : Mail} size={23}/></span>
          {signedInEmail ? <>
            <h1 id="login-title">You’re signed in</h1>
            <p>Continue as <strong>{signedInEmail}</strong>.</p>
            <ErrorMessage text={error}/>
            <Link className="login-primary" to={next ?? '/app'}>Continue to RoyalPrep <Icon icon={ArrowRight}/></Link>
            <button className="login-text-action" type="button" disabled={busy} onClick={() => void signOut()}>Sign out</button>
          </> : pendingEmail ? <>
            <h1 id="login-title">Enter your code</h1>
            <p>Enter the six-digit code for <strong>{pendingEmail}</strong>.</p>
            <form onSubmit={verifyCode}>
              <label htmlFor="login-code">Six-digit code</label>
              <input id="login-code" ref={codeInput} className="login-code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="000000" value={code} onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}/>
              {codeMessage && <p className="login-notice" role="status">{codeMessage} The code expires in {Math.ceil(expiresInSeconds / 60)} minutes.</p>}
              <ErrorMessage text={error}/>
              <button className="login-primary" disabled={busy || code.length !== 6}>{busy ? 'Please wait…' : 'Verify code'} <Icon icon={ArrowRight}/></button>
              <div className="login-code-actions">
                <button className="login-text-action" type="button" disabled={busy} onClick={() => { setPendingEmail(''); setCodeMessage(''); setError('') }}>Use a different email</button>
                <button className="login-text-action" type="button" disabled={busy} onClick={() => void requestCode(pendingEmail)}>Send a new code</button>
              </div>
            </form>
          </> : <>
            <h1 id="login-title">Continue with email</h1>
            <p>Use a one-time code to sign in or create your free account.</p>
            <form onSubmit={event => { event.preventDefault(); void requestCode(email) }}>
              <label htmlFor="login-email">Email address</label>
              <input id="login-email" required type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)}/>
              <ErrorMessage text={error}/>
              <button className="login-primary" disabled={busy}>{busy ? 'Sending code…' : 'Send sign-in code'} <Icon icon={ArrowRight}/></button>
            </form>
          </>}
        </section>
      </div>
    </main>
    <footer className="login-footer"><Link to="/privacy">Privacy</Link><Link to="/contact">Contact support</Link></footer>
  </div>
}
