import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../../shared/api'
import { ErrorMessage } from '../../shared/ui/error-message'
import { ScreenLayout } from '../../widgets/screen-layout'

type Quota = { limit: number; remaining: number; mode: 'ai' | 'passage' }
type Answer = Quota & { text: string; sources: { id: string; title: string; section: string }[] }

export function Tutor() {
  const [params] = useSearchParams()
  const contextQuestionId = params.get('q') ?? undefined
  const [history, setHistory] = useState<{ question: string; reply: Answer }[]>([])
  const [quota, setQuota] = useState<Quota>()
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api<Quota>('/student/tutor', { signal: controller.signal }, false, true).then(setQuota).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [])
  async function ask(event: React.FormEvent) {
    event.preventDefault()
    setError(''); setBusy(true)
    try {
      const reply = await api<Answer>('/student/tutor', {
        method: 'POST', body: JSON.stringify({ question, contextQuestionId }),
      }, false, true)
      setHistory(current => [...current, { question: question.trim() || 'Explain my practice question', reply }])
      setQuota(reply); setQuestion('')
    } catch (error) { setError(error instanceof Error ? error.message : 'The tutor could not answer.') }
    finally { setBusy(false) }
  }
  return <ScreenLayout>
    <div className="workspace-heading"><h1>AI tutor</h1><p>Ask an MRCS study question and find the relevant RoyalPrep notes.</p>
      {quota && <p>{quota.remaining} of {quota.limit} questions left today. {quota.mode === 'passage' && 'Published passage mode.'}</p>}
    </div>
    <form className="screen-card" onSubmit={ask}>
      {contextQuestionId && <p>Using the practice question you answered.</p>}
      <label>Your study question<textarea value={question} maxLength={1000} required={!contextQuestionId} onChange={event => setQuestion(event.target.value)} placeholder="Ask about an MRCS topic"/></label>
      <button className="gold-button" disabled={busy || quota?.remaining === 0 || (!contextQuestionId && question.trim().length < 3)}>{busy ? 'Finding sources…' : contextQuestionId && !question.trim() ? 'Explain this question' : 'Ask the tutor'}</button>
      <small>For exam revision. Leave patient details out of your question.</small>
    </form>
    <ErrorMessage text={error}/>
    {quota?.remaining === 0 && <p><Link to="/app/billing">See plans with a higher daily allowance</Link></p>}
    <div aria-live="polite">
      {history.map(({ question, reply }, index) => <article className="screen-card workspace-section" key={index}>
        <h2>{question}</h2>
        <p className="tutor-answer">{reply.text}</p>
        {reply.sources.length > 0 && <ol>{reply.sources.map((source, i) => <li key={`${source.id}-${i}`}><Link to={`/app/chapters/${source.id}`}>{source.title} · {source.section}</Link></li>)}</ol>}
      </article>)}
    </div>
  </ScreenLayout>
}
