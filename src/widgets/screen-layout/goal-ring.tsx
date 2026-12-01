import { Activity, ArrowRight, Flame } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadStudyGoal, studyActivityEvent, type StudyGoal } from '../../entities/student/goal'
import { Icon } from '../../shared/ui/icon'

export function GoalRing() {
  const [goal, setGoal] = useState<StudyGoal>()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let request: AbortController | undefined
    function refresh() {
      request?.abort()
      request = new AbortController()
      void loadStudyGoal(request.signal).then(setGoal).catch(() => {})
    }
    refresh()
    const interval = window.setInterval(refresh, 300_000)
    window.addEventListener(studyActivityEvent, refresh)
    return () => {
      request?.abort()
      window.clearInterval(interval)
      window.removeEventListener(studyActivityEvent, refresh)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      if (root.current?.contains(document.activeElement)) trigger.current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  if (!goal) return null
  const remaining = Math.max(0, goal.target - goal.done)
  const percent = 100 * (1 - remaining / goal.target)

  return <div className="goal-ring" ref={root}
    onPointerEnter={event => { if (event.pointerType === 'mouse') setOpen(true) }}
    onPointerLeave={event => { if (event.pointerType === 'mouse' && !root.current?.contains(document.activeElement)) setOpen(false) }}>
    <button className={`goal-ring-trigger${remaining ? '' : ' goal-ring-complete'}`} type="button" ref={trigger}
      aria-label={`Daily goal: ${goal.done} of ${goal.target} questions, ${goal.streak}-day streak`}
      aria-expanded={open} aria-controls="daily-goal-details"
      onClick={event => setOpen(current => event.detail > 0 && window.matchMedia('(hover: hover)').matches ? true : !current)}>
      <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">
        <circle cx="20" cy="20" r="16" className="goal-ring-track"/>
        <circle cx="20" cy="20" r="16" className="goal-ring-arc" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - percent} transform="rotate(-90 20 20)"/>
        {remaining ? <text x="20" y="24" textAnchor="middle">{goal.done}</text> : <path className="goal-ring-check" d="m13 20 5 5 9-10"/>}
      </svg>
      <span className="goal-ring-label"><strong>{goal.done} / {goal.target}</strong><small>MCQs today <Icon icon={Flame}/> {goal.streak}</small></span>
    </button>
    {open && <section className="goal-ring-popover" id="daily-goal-details" aria-labelledby="daily-goal-heading">
      <h2 id="daily-goal-heading"><Icon icon={Activity}/> Today so far</h2>
      {Object.keys(goal.bySource ?? {}).length === 0 && goal.done === 0 && <p>No questions yet today.</p>}
      <dl>
        {Object.entries(goal.bySource ?? {}).map(([source, count]) => <div key={source}><dt>{source}</dt><dd>{count}</dd></div>)}
        <div><dt>Total</dt><dd>{goal.done} / {goal.target}</dd></div>
      </dl>
      <p>{remaining ? `${remaining} to go` : 'Daily goal reached'}. <Icon icon={Flame}/> {goal.streak}-day streak. Resets at midnight local time.</p>
      {!!remaining && <Link className="gold-button" to="/app/mocks/custom?quick=10" onClick={() => setOpen(false)}>Practise 10 questions <Icon icon={ArrowRight}/></Link>}
    </section>}
  </div>
}
