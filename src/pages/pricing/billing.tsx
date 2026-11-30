import { ArrowRight } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { studentProfile, type StudentProfileData } from '../../entities/student'
import { api } from '../../shared/api'
import { countries, dateLabel } from '../../shared/config/exams'
import { ErrorMessage } from '../../shared/ui/error-message'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout'

export type Currency = 'INR' | 'GBP' | 'USD'
export type Plan = { id: string; name: string; months: number; prices: Record<Currency, number>; comingSoon?: boolean; features: string[] }
export type Plans = { plans: Plan[]; enabled: Record<Currency, boolean>; demo: boolean }
type Quote = { planId: string; planName: string; currency: Currency; gateway: string; base: number; couponPct: number; credit: number; amount: number }
type Checkout = { id: string; planName: string; currency: Currency; amount: number; gateway: 'stripe' | 'razorpay' | 'demo'; checkoutUrl?: string; gatewayOrderId?: string; publicKey?: string }
type Order = { id: string; plan: string; status: string; currency: Currency; amount: number; gateway: string; paidAt: string | null }
type Razorpay = new (options: Record<string, unknown>) => { open: () => void }
export const money = (value: number, currency: Currency) => new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-GB', { style: 'currency', currency, minimumFractionDigits: value % 100 ? 2 : 0 }).format(value / 100)

let razorpayLoader: Promise<Razorpay> | undefined
function loadRazorpay() {
  const get = () => (window as Window & { Razorpay?: Razorpay }).Razorpay
  const existing = get()
  if (existing) return Promise.resolve(existing)
  return razorpayLoader ??= new Promise<Razorpay>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => { const constructor = get(); if (constructor) resolve(constructor); else reject(new Error('Checkout could not load.')) }
    script.onerror = () => reject(new Error('Checkout could not load.'))
    document.head.append(script)
  }).catch(error => { razorpayLoader = undefined; throw error })
}

function receipt(order: Order) {
  const text = [
    'RoyalPrep MRCS', order.gateway === 'demo' ? 'TEST PAYMENT RECEIPT' : 'Payment receipt',
    `Order reference: ${order.id}`, `Plan: ${order.plan}`, `Amount: ${money(order.amount, order.currency)}`,
    `Paid: ${order.paidAt ? new Date(order.paidAt).toLocaleString() : ''}`,
  ].join('\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  const link = document.createElement('a')
  link.href = url; link.download = `RoyalPrep-receipt-${order.id.slice(0, 8)}.txt`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Billing() {
  const [params] = useSearchParams()
  const [state, setState] = useState<{ catalog: Plans; student: StudentProfileData; orders: Order[] }>()
  const [plan, setPlan] = useState(params.get('plan') ?? 'sprint')
  const [country, setCountry] = useState('IN')
  const [coupon, setCoupon] = useState('')
  const [quote, setQuote] = useState<Quote>()
  const [testOrder, setTestOrder] = useState<Checkout>()
  const [processing, setProcessing] = useState(params.get('status') === 'processing')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const refresh = useCallback(async (signal?: AbortSignal, loadCountry = false) => {
    const [catalog, student, orders] = await Promise.all([
      api<Plans>('/public/plans', { signal }), studentProfile(signal), api<Order[]>('/student/billing', { signal }, false, true),
    ])
    setState({ catalog, student, orders })
    if (loadCountry) setCountry(countries.some(([code]) => student.country === code) ? student.country : 'IN')
    return { orders }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    refresh(controller.signal, true).catch((error: Error) => { if (!controller.signal.aborted) setError(error.message) })
    return () => controller.abort()
  }, [refresh])
  useEffect(() => {
    if (!processing) return
    const controller = new AbortController()
    let tries = 0
    const interval = window.setInterval(async () => {
      if (++tries > 10) { window.clearInterval(interval); return }
      try {
        const result = await refresh(controller.signal)
        if (result.orders[0]?.status === 'paid') setProcessing(false)
      } catch { /* The refresh button remains available. */ }
    }, 2500)
    return () => { window.clearInterval(interval); controller.abort() }
  }, [processing, refresh])
  const currency = country === 'IN' ? 'INR' : country === 'US' ? 'USD' : 'GBP'
  const input = { planId: plan, country, coupon: coupon.trim() || undefined }
  function resetQuote() { setQuote(undefined); setTestOrder(undefined); setError('') }
  async function getQuote(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('')
    try { setQuote(await api<Quote>('/student/billing/quote', { method: 'POST', body: JSON.stringify(input) }, false, true)) }
    catch (error) { setError(error instanceof Error ? error.message : 'Unable to quote this plan.') }
    finally { setBusy(false) }
  }
  async function pay() {
    if (!quote || !state) return
    setBusy(true); setError('')
    try {
      const order = await api<Checkout>('/student/billing/checkout', { method: 'POST', body: JSON.stringify({ ...input, expectedAmount: quote.amount }) }, false, true)
      if (order.gateway === 'demo') setTestOrder(order)
      else if (order.gateway === 'stripe') {
        if (!order.checkoutUrl || new URL(order.checkoutUrl).origin !== 'https://checkout.stripe.com') throw new Error('This checkout link is unavailable.')
        window.location.assign(order.checkoutUrl)
      } else {
        const Razorpay = await loadRazorpay()
        new Razorpay({
          key: order.publicKey, order_id: order.gatewayOrderId, amount: order.amount, currency: order.currency,
          name: 'RoyalPrep', description: order.planName,
          prefill: { email: state.student.email },
          handler: () => setProcessing(true),
        }).open()
      }
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to start checkout.') }
    finally { setBusy(false) }
  }
  async function testPay() {
    if (!testOrder) return
    setBusy(true); setError('')
    try {
      await api('/student/billing/demo/' + testOrder.id, { method: 'POST' }, false, true)
      setTestOrder(undefined); setQuote(undefined)
      await refresh()
    } catch (error) { setError(error instanceof Error ? error.message : 'Test payment failed.') }
    finally { setBusy(false) }
  }
  return <ScreenLayout>
    <div className="workspace-heading"><h1>Plan &amp; billing</h1><p>Choose a fixed-term plan and review your payments.</p></div>
    <ErrorMessage text={error}/>
    {!state && !error && <LoadingState label="Loading billing…"/>}
    {state && <>
      <div className="workspace-banner"><p>Current plan <strong>{state.catalog.plans.find(item => item.id === state.student.planId)?.name ?? 'Free'}</strong>{state.student.planExpiresAt && ` · Active until ${dateLabel(state.student.planExpiresAt.slice(0, 10))}`}</p><Link to="/pricing">Compare plans <Icon icon={ArrowRight}/></Link></div>
      {params.get('status') === 'cancelled' && <p role="status">Checkout was cancelled.</p>}
      {processing && <p role="status">Waiting for the payment provider to confirm your order.</p>}
      <form className="screen-card workspace-section" onSubmit={getQuote}>
        <h2>Choose a plan</h2>
        <div className="workspace-grid workspace-grid-three">
          <label>Plan<select value={plan} onChange={event => { setPlan(event.target.value); resetQuote() }}>{state.catalog.plans.filter(item => item.months && !item.comingSoon).map(item => <option value={item.id} key={item.id}>{item.name} · {money(item.prices[currency] * 100, currency)}</option>)}</select></label>
          <label>Billing country<select value={country} onChange={event => { setCountry(event.target.value); resetQuote() }}>{countries.map(([code, name]) => <option value={code} key={code}>{name}</option>)}</select></label>
          <label>Coupon code<input value={coupon} maxLength={32} onChange={event => { setCoupon(event.target.value); resetQuote() }}/></label>
        </div>
        {state.catalog.enabled[currency] ? <button className="gold-button" disabled={busy || Boolean(testOrder)}>Review price</button> : <p>Checkout is currently unavailable for this billing country.</p>}
      </form>
      {quote && <section className="screen-card workspace-section"><h2>{quote.planName}</h2>
        <p>Price {money(quote.base, quote.currency)}{quote.couponPct > 0 && ` · ${quote.couponPct}% coupon`}{quote.credit > 0 && ` · ${money(quote.credit, quote.currency)} upgrade credit`}</p>
        <p><strong>Total {money(quote.amount, quote.currency)}</strong></p>
        {testOrder ? <button className="gold-button" disabled={busy} onClick={() => void testPay()}>Complete test payment</button>
          : <button className="gold-button" disabled={busy} onClick={() => void pay()}>{quote.gateway === 'demo' ? 'Start test checkout' : 'Continue to payment'}</button>}
      </section>}
      <section className="workspace-section">
        <div className="workspace-row"><h2>Payment history</h2><button className="outline-button" type="button" onClick={() => void refresh().catch((error: Error) => setError(error.message))}>Refresh</button></div>
        {state.orders.length ? <ul className="workspace-list">{state.orders.map(order => <li className="screen-card workspace-row" key={order.id}>
          <div><strong>{order.plan} · {money(order.amount, order.currency)}</strong><p>{order.status}{order.gateway === 'demo' ? ' · Test payment' : ''}</p></div>
          {order.status === 'paid' && <button className="outline-button" onClick={() => receipt(order)}>Download receipt</button>}
        </li>)}</ul> : <p>Payments will appear here once you start checkout.</p>}
      </section>
    </>}
  </ScreenLayout>
}
