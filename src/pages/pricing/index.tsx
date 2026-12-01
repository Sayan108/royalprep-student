import { ArrowRight, CircleCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Icon } from '../../shared/ui/icon'
import { ScreenLayout } from '../../widgets/screen-layout'

export function Pricing() {
  return <ScreenLayout>
    <div className="workspace-heading"><h1>Free study access</h1></div>
    <section className="screen-card tile-learn">
      <h2><Icon icon={CircleCheck}/> All study resources are free</h2>
      <p>Use your RoyalPrep account to read every chapter, practise questions, take mocks and review revision packs and flashcards.</p>
      <Link className="screen-button" to="/app">Open dashboard <Icon icon={ArrowRight}/></Link>
    </section>
  </ScreenLayout>
}
