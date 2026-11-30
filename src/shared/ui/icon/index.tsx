import type { LucideIcon } from 'lucide-react'

export function Icon({ icon: Glyph, size = '1em' }: { icon: LucideIcon; size?: number | string }) {
  return <Glyph className="ui-icon" size={size} aria-hidden="true" focusable="false"/>
}
