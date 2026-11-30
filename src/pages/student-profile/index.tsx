import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorMessage } from '../../shared/ui/error-message/index'
import { ScreenLayout } from '../../widgets/screen-layout/index'
import { api } from '../../shared/api/index'
import { studentProfile, updateStudentProfile, type StudentProfileData } from '../../entities/student'
import { countries } from '../../shared/config/exams'
import { randomId } from '../../shared/id'

type Device = { id: string; label: string; lastSeen: string; current: boolean }

export function StudentProfile() {
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const [error, setError] = useState('')
  const [profile, setProfile] = useState<StudentProfileData>()
  const [devices, setDevices] = useState<Device[]>([])
  const [message, setMessage] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    studentProfile(controller.signal).then(setProfile).catch((error: Error) => { if (!controller.signal.aborted) setError(error.message) })
    api<Device[]>('/student/devices', { signal: controller.signal }, false, true).then(setDevices).catch((error: Error) => { if (!controller.signal.aborted) setError(error.message) })
    return () => controller.abort()
  }, [])

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault()
    if (!profile) return
    const { name, nickname, country, examDate, showRealName, marketingOptIn } = profile
    setBusy(true); setError(''); setMessage('')
    try { setProfile(await updateStudentProfile({ name, nickname, country, examDate, showRealName, marketingOptIn })); setMessage('Profile saved.') }
    catch (error) { setError(error instanceof Error ? error.message : 'Unable to save your profile.') }
    finally { setBusy(false) }
  }

  async function revoke(id: string) {
    setBusy(true); setError('')
    try {
      await api('/student/devices/' + encodeURIComponent(id), { method: 'DELETE' }, false, true)
      setDevices(current => current.filter(device => device.id !== id)); setMessage('Device signed out.')
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to sign out that device.') }
    finally { setBusy(false) }
  }

  async function exportData() {
    setBusy(true); setError('')
    try {
      const value = await api('/student/profile/export', {}, false, true)
      const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }))
      const download = document.createElement('a')
      download.href = url; download.download = 'royalprep-study-data.json'; download.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to download your data.') }
    finally { setBusy(false) }
  }

  async function deactivate(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true); setError('')
    try {
      await api('/auth/delete', { method: 'POST', body: JSON.stringify({ confirmation }) }, false, true)
      sessionStorage.removeItem('rp-student')
      sessionStorage.removeItem('rp-student-email')
      setDeleted(true)
    } catch (e) { setError(e instanceof Error ? e.message : 'Account deactivation failed.') }
    finally { setBusy(false) }
  }

  return <ScreenLayout navigation={!deleted}>
    <p className="screen-kicker">STUDENT ACCOUNT</p>
    <h1>Profile and privacy</h1>
    <ErrorMessage text={error}/>{message && <p className="screen-message" role="status">{message}</p>}
    {deleted ? <section className="screen-card">
      <h2>Account deactivated</h2>
      <p>Your account cannot sign in, and your records are retained. Automatic restoration is not available.</p>
      <Link className="outline-button" to="/">Return to home</Link>
    </section> : <>
    {profile && <form className="screen-card workspace-section" onSubmit={saveProfile}>
      <h2>Your account</h2>
      <label>Email<input value={profile.email} readOnly/></label>
      <div className="workspace-grid workspace-grid-two">
        <label>Name<input value={profile.name} maxLength={80} onChange={event => setProfile({ ...profile, name: event.target.value })}/></label>
        <label>Exam date<input type="date" value={profile.examDate ?? ''} onChange={event => setProfile({ ...profile, examDate: event.target.value || null })}/></label>
        <label>Country<select value={profile.country} onChange={event => setProfile({ ...profile, country: event.target.value })}>
          {!countries.some(([code]) => code === profile.country) && <option>{profile.country}</option>}{countries.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select></label>
        <label>Grand Mock nickname<input minLength={3} maxLength={32} required value={profile.nickname} onChange={event => setProfile({ ...profile, nickname: event.target.value })}/></label>
      </div>
      <button className="outline-button" type="button" onClick={() => setProfile({ ...profile, nickname: 'Surgeon ' + randomId().slice(0, 6).toUpperCase() })}>Generate nickname</button>
      <label className="check"><input type="checkbox" checked={profile.showRealName} onChange={event => setProfile({ ...profile, showRealName: event.target.checked })}/>Show my name in the Grand Mock ranking</label>
      <label className="check"><input type="checkbox" checked={profile.marketingOptIn} onChange={event => setProfile({ ...profile, marketingOptIn: event.target.checked })}/>Opt in to study tips and reminders</label>
      <button className="gold-button" disabled={busy}>Save profile</button>
    </form>}
    <section className="screen-card workspace-section">
      <h2>My devices</h2>
      {devices.length ? <ul className="workspace-list">{devices.map((device, index) => <li className="workspace-row" key={device.id ?? index}>
        <span>{device.label}{device.current ? ' · This device' : ''}<small>{new Date(device.lastSeen).toLocaleString()}</small></span>
        {!device.current && device.id && <button type="button" className="outline-button" onClick={() => void revoke(device.id)} disabled={busy}>Sign out device</button>}
      </li>)}</ul> : <p>No active devices found.</p>}
    </section>
    <section className="screen-card workspace-section">
      <h2>Your data</h2>
      <div className="workspace-actions"><button className="outline-button" type="button" disabled={busy} onClick={() => void exportData()}>Download my study data</button><Link className="outline-button" to="/privacy">Privacy policy</Link></div>
    </section>
    <section className="screen-card workspace-section">
      <h2>Deactivate account</h2>
      <p>This immediately prevents sign-in and signs out your sessions. Your account and all records are retained; they are not erased. Automatic restoration is not available.</p>
      <form onSubmit={deactivate}>
        <label>Type DELETE to confirm<input value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="off" disabled={busy}/></label>
        <button className="outline-button" disabled={busy || confirmation !== 'DELETE'}>{busy ? 'Deactivating...' : 'Deactivate account'}</button>
      </form>
    </section></>}
  </ScreenLayout>
}
