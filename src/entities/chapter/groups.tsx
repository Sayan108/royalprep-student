import type { ReactNode } from 'react'
import { Icon } from '../../shared/ui/icon'
import { chapterIcon, paperIcon } from './icons'
import { groupChapters, type ChapterPlacement } from './syllabus'

export function ChapterGroups<T extends ChapterPlacement>({ chapters, children }: {
  chapters: T[]
  children: (chapters: T[]) => ReactNode
}) {
  return <div className="chapter-papers">{groupChapters(chapters).map(paper => <section key={paper.paper} className="chapter-paper">
    <h2><Icon icon={paperIcon(paper.paper)}/> {paper.label}</h2>
    {paper.groups.map(group => <section key={group.id} className="chapter-subject">
      {(paper.paper !== 0 || group.id !== 'other') && <h3><Icon icon={chapterIcon(group.id)}/> {group.label} <small>{group.chapters.length}</small></h3>}
      {children(group.chapters)}
    </section>)}
  </section>)}</div>
}
