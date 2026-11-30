import { ArrowRight } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { HeroContent } from '../../entities/hero'

export function HomeHero({ content, children, preview = false }: { content: HeroContent; children?: ReactNode; preview?: boolean }) {
  return <section className="home-hero">
    <div className="home-wrap home-hero-inner">
      <div>
        {content.eyebrow && <p className="home-eyebrow">{content.eyebrow}</p>}
        <h1>{content.headline}{content.highlight && <> <em>{content.highlight}</em></>}</h1>
        <p className="home-description">{content.description}</p>
        <div className="home-actions">
          {preview ? <span className="home-button home-primary">{content.primaryLabel} <Icon icon={ArrowRight}/></span> : <Link className="home-button home-primary" to={content.primaryPath || '/'}>{content.primaryLabel} <Icon icon={ArrowRight}/></Link>}
          {preview ? <span className="home-text-link">{content.secondaryLabel} <Icon icon={ArrowRight}/></span> : <Link className="home-text-link" to={content.secondaryPath || '/'}>{content.secondaryLabel} <Icon icon={ArrowRight}/></Link>}
        </div>
      </div>
      {children && <div className="home-index">{children}</div>}
    </div>
  </section>
}
