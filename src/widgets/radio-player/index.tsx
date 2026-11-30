import { useRef, useState } from 'react'
import sample from '../../shared/assets/radio-ep01-sample.mp3'

const positionKey = 'rp-radio-sample-position'
const speeds = [1, 1.25, 1.5, 2]

export function RadioPlayer() {
  const audio = useRef<HTMLAudioElement>(null)
  const [rate, setRate] = useState(1)
  const [error, setError] = useState(false)

  function restorePosition(element: HTMLAudioElement) {
    try {
      const saved = Number(localStorage.getItem(positionKey))
      if (Number.isFinite(saved) && saved > 0 && saved < element.duration - 1) element.currentTime = saved
    } catch { /* Playback still works when browser storage is unavailable. */ }
  }

  function savePosition(position: number) {
    try { localStorage.setItem(positionKey, String(position)) }
    catch { /* Playback still works when browser storage is unavailable. */ }
  }

  return <article className="screen-card workspace-radio">
    <p className="screen-kicker">FREE AUDIO SAMPLE</p>
    <h2>Twelve Bleeps Till Morning</h2>
    <p>A night on call with Dr Hiya and a registrar who teaches through memory tricks.</p>
    <audio ref={audio} src={sample} controls preload="metadata" aria-label="Twelve Bleeps Till Morning sample"
      onLoadedMetadata={event => restorePosition(event.currentTarget)} onPause={event => savePosition(event.currentTarget.currentTime)}
      onSeeked={event => savePosition(event.currentTarget.currentTime)} onEnded={() => savePosition(0)} onError={() => setError(true)}/>
    <label>Playback speed<select value={rate} onChange={event => {
      const speed = Number(event.target.value)
      setRate(speed)
      if (audio.current) audio.current.playbackRate = speed
    }}>{speeds.map(speed => <option key={speed} value={speed}>{speed}×</option>)}</select></label>
    {error && <p role="alert">The sample could not be played in this browser.</p>}
  </article>
}
