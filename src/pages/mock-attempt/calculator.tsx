import { useState } from 'react'

type Operation = '+' | '−' | '×' | '÷'
const operations: Record<Operation, (left: number, right: number) => number> = {
  '+': (left, right) => left + right, '−': (left, right) => left - right,
  '×': (left, right) => left * right, '÷': (left, right) => left / right,
}
type State = { value: string; left: number | null; operation: Operation | null; next: boolean }
const reset: State = { value: '0', left: null, operation: null, next: true }
const keys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '=', '+']

export function ExamCalculator({ onClose }: { onClose: () => void }) {
  const [state, setState] = useState<State>(reset)
  function press(key: string) {
    setState(previous => {
      if (key === 'Clear') return reset
      if (key === '=' || key in operations) {
        const pending = previous.operation
        const result = previous.left !== null && pending && !previous.next
          ? operations[pending](previous.left, Number(previous.value))
          : Number(previous.value)
        if (!Number.isFinite(result)) return { ...reset, value: 'Error' }
        const value = String(Number(result.toPrecision(12)))
        return { value, left: key === '=' ? null : Number(value), operation: key === '=' ? null : key as Operation, next: true }
      }
      const current = previous.next ? '0' : previous.value
      if (current.length >= 13 || (key === '.' && current.includes('.'))) return previous
      const value = current === '0' && key !== '.' ? key : current + key
      return { ...previous, value, next: false }
    })
  }
  return <section className="screen-card exam-calculator" aria-label="Exam calculator">
    <div className="workspace-row"><h2>Calculator</h2><button className="outline-button" type="button" onClick={onClose}>Close</button></div>
    <output aria-live="polite">{state.value}</output>
    <div className="calculator-keys">{keys.map(key => <button type="button" className="outline-button" key={key} onClick={() => press(key)}>{key}</button>)}</div>
    <button type="button" className="outline-button" onClick={() => press('Clear')}>Clear</button>
  </section>
}
