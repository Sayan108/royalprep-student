export type ChapterPlacement = {
  code?: string
  paper?: number
  group?: string
  groupLabel?: string
  groupOrder?: number
  chapterOrder?: number
}

export type PracticeChapter = ChapterPlacement & { name: string; questionCount: number }

export const paperLabels: Record<number, string> = {
  1: 'Paper 1 · Applied Basic Sciences',
  2: 'Paper 2 · Principles of Surgery in General',
  0: 'Other chapters',
}

export function groupChapters<T extends ChapterPlacement>(chapters: T[]) {
  const papers = [1, 2, 0]
  return papers.flatMap(paper => {
    const groups = new Map<string, { id: string; label: string; order: number; chapters: T[] }>()
    for (const chapter of chapters) {
      const chapterPaper = chapter.paper === 1 || chapter.paper === 2 ? chapter.paper : 0
      if (chapterPaper !== paper) continue
      const id = chapter.group ?? 'other'
      const group = groups.get(id) ?? { id, label: chapter.groupLabel ?? 'Other chapters', order: chapter.groupOrder ?? Infinity, chapters: [] }
      group.chapters.push(chapter)
      groups.set(id, group)
    }
    return groups.size ? [{
      paper, label: paperLabels[paper],
      groups: [...groups.values()].sort((a, b) => a.order - b.order).map(group => ({
        ...group, chapters: group.chapters.sort((a, b) => (a.chapterOrder ?? Infinity) - (b.chapterOrder ?? Infinity)),
      })),
    }] : []
  })
}
