function SkeletonLines() {
  return <div className="loading-skeleton-lines">
    <span className="loading-skeleton-block loading-skeleton-line-wide"/>
    <span className="loading-skeleton-block loading-skeleton-line"/>
    <span className="loading-skeleton-block loading-skeleton-line-short"/>
  </div>
}

export function LoadingState({ label, compact = false }: { label: string; compact?: boolean }) {
  return <div className={'loading-state' + (compact ? ' loading-state-compact' : '')} role="status" aria-label={label} aria-busy="true">
    <span className="sr-only">{label}</span>
    <div className="loading-skeleton-content" aria-hidden="true">
      {compact ? <span className="loading-skeleton-block loading-skeleton-compact-line"/> : <>
        <span className="loading-skeleton-block loading-skeleton-heading"/>
        <div className="loading-skeleton-grid">
          {[0, 1, 2].map(item => <div className="loading-skeleton-card" key={item}>
            <span className="loading-skeleton-block loading-skeleton-card-title"/>
            <SkeletonLines/>
          </div>)}
        </div>
      </>}
    </div>
  </div>
}

export function AppLoadingState({ label }: { label: string }) {
  return <div className="app-loading-state" role="status" aria-label={label} aria-busy="true">
    <span className="sr-only">{label}</span>
    <header className="app-loading-header" aria-hidden="true">
      <span className="loading-skeleton-block app-loading-brand"/>
      <span className="loading-skeleton-block app-loading-action"/>
    </header>
    <div className="app-loading-body" aria-hidden="true">
      <aside className="app-loading-sidebar">
        {[0, 1, 2, 3, 4, 5].map(item => <span className="loading-skeleton-block app-loading-nav-item" key={item}/>)}
      </aside>
      <main className="app-loading-content">
        <span className="loading-skeleton-block app-loading-title"/>
        <div className="app-loading-cards">
          {[0, 1, 2].map(item => <span className="loading-skeleton-block app-loading-card" key={item}/>)}
        </div>
        <span className="loading-skeleton-block app-loading-section"/>
        <div className="app-loading-panel"><SkeletonLines/><SkeletonLines/></div>
      </main>
    </div>
    <nav className="app-loading-tabbar">
      {[0, 1, 2, 3].map(item => <span className="loading-skeleton-block app-loading-tab" key={item}/>)}
    </nav>
  </div>
}
