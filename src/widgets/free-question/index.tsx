import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../shared/api'
import { ErrorMessage } from '../../shared/ui/error-message'

type Question = { id: string; stem: string; chapter: string; options: string[] }
type Result = { correct: number; isCorrect: boolean }

export function FreeQuestion() {
  const [question, setQuestion] = useState<Question>()
  const [selected, setSelected] = useState<number>()
  const [result, setResult] = useState<Result>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api<Question | null>('/public/daily-question', { signal: controller.signal }).then(value => setQuestion(value ?? undefined)).catch(() => {})
    return () => controller.abort()
  }, [])
  if (!question) return null
  async function check(event: React.FormEvent) {
    event.preventDefault()
    if (!question || selected === undefined) return
    setBusy(true); setError('')
    try {
      setResult(await api<Result>('/public/daily-question/answer', { method: 'POST', body: JSON.stringify({ id: question.id, selected }) }))
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to check the answer.') }
    finally { setBusy(false) }
  }
  const practice = '/practice?' + new URLSearchParams({ chapter: question.chapter, question: question.id })
  return <section className="public-question">
    <h2>Try a practice question</h2>
    <form className="screen-card workspace-section" onSubmit={check}>
      <fieldset disabled={busy || Boolean(result)}><legend>{question.stem}</legend>
        {question.options.map((option, index) => <label className={`practice-option${selected === index ? ' chosen' : ''}${result?.correct === index ? ' correct' : ''}`} key={index}>
          <input type="radio" name="public-daily-answer" checked={selected === index} onChange={() => setSelected(index)}/>
          <span className="option-letter">{String.fromCharCode(65 + index)}</span><span>{option}</span>
        </label>)}
      </fieldset>
      <ErrorMessage text={error}/>
      {result ? <p role="status">{result.isCorrect ? 'Correct.' : `The answer is ${String.fromCharCode(65 + result.correct)}.`} <Link to={practice}>Open the explanation in practice</Link></p> :
        <button className="screen-button" disabled={selected === undefined || busy}>Check answer</button>}
    </form>
  </section>
}
