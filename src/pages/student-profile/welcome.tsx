import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { updateStudentProfile } from '../../entities/student'
import { countries, dateLabel, sittings } from '../../shared/config/exams'
import { ErrorMessage } from '../../shared/ui/error-message'
import { ScreenLayout } from '../../widgets/screen-layout'

export function Welcome() {
  const navigate = useNavigate()
  const upcoming = sittings.filter(item => Date.parse(item.date) > Date.now())
  const [name, setName] = useState('')
  const [date, setDate] = useState(upcoming[0]?.date ?? '')
  const [country, setCountry] = useState('IN')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      await updateStudentProfile({ name, country, examDate: date || null })
      navigate('/tools/planner' + (date ? '?date=' + encodeURIComponent(date) : ''))
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to start your study plan.') }
    finally { setBusy(false) }
  }
  return <ScreenLayout>
    <div className="workspace-heading"><h1>Let’s build your plan</h1><p>Choose your exam sitting before setting your weekly study hours.</p></div>
    <form className="screen-card" onSubmit={save}>
      <label>Name<input autoComplete="name" maxLength={80} value={name} onChange={event => setName(event.target.value)}/></label>
      <label>Target sitting<select value={date} onChange={event => setDate(event.target.value)}><option value="">I haven’t picked a sitting</option>{upcoming.map(sitting => <option key={sitting.date} value={sitting.date}>{dateLabel(sitting.date)}</option>)}</select></label>
      <label>Country<select value={country} onChange={event => setCountry(event.target.value)}>{countries.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label>
      <ErrorMessage text={error}/>
      <div className="workspace-actions"><button className="gold-button" disabled={busy}>Continue to study planner</button><Link className="outline-button" to="/app">Skip for now</Link></div>
    </form>
  </ScreenLayout>
}
