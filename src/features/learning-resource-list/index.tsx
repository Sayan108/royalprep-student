import { useEffect, useState } from 'react'
import { api } from '../../shared/api'
import { ErrorMessage } from '../../shared/ui/error-message'
import { LoadingState } from '../../shared/ui/loading-state'

type Resource = { id: string; kind: string; title: string; summary: string; body: string }
const labels: Record<string, string> = {
  'revision-pack': 'Revision Packs', radio: 'RoyalPrep Radio', masterclass: 'Masterclass videos',
  'mixed-bag': 'Mixed Bag recalls', 'fawzia-sheet': 'Fawzia sheets', 'last-week': 'Last week', 'exam-eve': 'Exam eve',
}
const savedPath = '/student/saved-resources'

export function LearningResourceList({ kinds, savedOnly = false }: { kinds?: string; savedOnly?: boolean }) {
  const [resources, setResources] = useState<Resource[]>()
  const [saved, setSaved] = useState<string[]>([])
  const [busy, setBusy] = useState<string>()
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    const savedRequest = api<Resource[]>(savedPath, options, false, true)
    const resourcesRequest = savedOnly ? savedRequest : kinds && !kinds.includes(',')
      ? api<Resource[]>('/public/learning-resources?kind=' + encodeURIComponent(kinds), options)
      : api<Resource[]>('/public/learning-resources', options)
    Promise.all([resourcesRequest, savedRequest]).then(([items, savedItems]) => {
      const allowed = kinds?.split(',')
      setResources(allowed ? items.filter(item => allowed.includes(item.kind)) : items)
      setSaved(savedItems.map(item => item.id))
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [kinds, savedOnly])

  async function toggle(id: string) {
    const next = !saved.includes(id)
    setBusy(id); setError('')
    try {
      await api(`${savedPath}/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ saved: next }) }, false, true)
      setSaved(current => next ? [...current, id] : current.filter(item => item !== id))
      if (savedOnly) setResources(current => current?.filter(item => item.id !== id))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to update the saved resource.')
    } finally {
      setBusy(undefined)
    }
  }

  return <>
    <ErrorMessage text={error}/>
    {!resources && !error && <LoadingState label="Loading resources…"/>}
    {resources?.length ? <div className="workspace-grid">{resources.map(resource => <article className="screen-card" key={resource.id}>
      <span className="topic-badge">{labels[resource.kind] ?? resource.kind}</span>
      <h3>{resource.title}</h3><p>{resource.summary}</p>
      <details><summary>Read resource</summary><p style={{ whiteSpace: 'pre-wrap' }}>{resource.body}</p></details>
      <p><button className="outline-button" type="button" disabled={Boolean(busy)} onClick={() => void toggle(resource.id)}>{saved.includes(resource.id) ? 'Remove from saved' : 'Save resource'}</button></p>
    </article>)}</div> : resources && savedOnly && <p>You haven’t saved any learning resources yet.</p>}
  </>
}
