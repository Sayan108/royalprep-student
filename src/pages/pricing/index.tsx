import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../shared/api'
import { ErrorMessage } from '../../shared/ui/error-message'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout'
import { money, type Currency, type Plans } from './billing'

export function Pricing() {
  const [catalog, setCatalog] = useState<Plans>()
  const [currency, setCurrency] = useState<Currency>('INR')
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api<Plans>('/public/plans', { signal: controller.signal }).then(setCatalog).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [])
  return <ScreenLayout>
    <div className="workspace-heading"><h1>Plans &amp; pricing</h1><p>Start free or pick a study pass for your MRCS Part A sitting.</p></div>
    <div className="workspace-actions" role="group" aria-label="Display currency">
      {(['INR', 'GBP', 'USD'] as const).map(code => <button className={currency === code ? 'screen-button' : 'outline-button'} aria-pressed={currency === code} key={code} onClick={() => setCurrency(code)}>{code}</button>)}
    </div>
    <ErrorMessage text={error}/>
    {!catalog && !error && <LoadingState label="Loading plans…"/>}
    {catalog && <div className="workspace-grid workspace-section">{catalog.plans.map(plan => <section className={`screen-card pricing-card${plan.id === 'pro' ? ' tile-plan' : ''}`} key={plan.id}>
      <h2>{plan.name}</h2>
      <strong className="workspace-value">{plan.comingSoon ? 'Coming soon' : plan.months ? money(plan.prices[currency] * 100, currency) : 'Free'}</strong>
      {plan.months > 0 && <p>{plan.months} months</p>}
      <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
      {!plan.comingSoon && <Link className={plan.months ? 'gold-button' : 'outline-button'} to={plan.months ? `/app/billing?plan=${plan.id}` : '/signup'}>{plan.months ? 'Review plan' : 'Start free'}</Link>}
    </section>)}</div>}
    <p><Link to="/refunds">Refunds</Link> · <Link to="/delivery">Digital delivery</Link></p>
  </ScreenLayout>
}
