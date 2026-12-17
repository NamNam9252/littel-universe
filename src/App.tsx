import {useEffect, useMemo, useState} from 'react'
import {LoadingScreen} from './components/LoadingScreen'
import {ApologyScene} from './components/ApologyScene'
import {MemoryMansion} from './components/MemoryMansion'
import {FinalMessage} from './components/FinalMessage'
import {HerGarden} from './components/HerGarden'
import {Navigation, type Scene} from './components/Navigation'
import {usePreloader} from './hooks/usePreloader'
import {memories} from './config/memories'
import {config} from './config/websiteConfig'
import {toggleMusic} from './audio'

const ORDER: Scene[] = ['loading', 'apology', 'mansion', 'garden', 'final']

export default function App() {
  const [scene, setScene] = useState<Scene>('loading')
  const [veil, setVeil] = useState(false)
  const [max, setMax] = useState(0)
  const [run, setRun] = useState(0)
  const [music, setMusic] = useState(false)
  const urls = useMemo(() => memories.slice(0, 16).map((m) => m.thumb ?? m.poster ?? (m.type === 'photo' ? m.src : '')).filter(Boolean), [])
  const {progress, done} = usePreloader(urls)

  const swap = (s: Scene) => { setScene(s); setRun((r) => r + 1); setMax((m) => Math.max(m, ORDER.indexOf(s))) }
  const go = (s: Scene, instant = false) => {
    if (instant) return swap(s)
    setVeil(true); setTimeout(() => { swap(s); setVeil(false) }, 700)
  }
  useEffect(() => { document.title = config.title }, [])
  useEffect(() => {
    if (scene === 'loading' && done) { const t = setTimeout(() => go('apology'), 600); return () => clearTimeout(t) }
  }, [done, scene])

  return (
    <>
      {scene === 'loading' && <LoadingScreen progress={progress} onSkip={() => go('apology')}/>}
      {scene === 'apology' && <ApologyScene key={run} onDone={() => go('mansion', true)}/>}
      {scene === 'mansion' && <MemoryMansion key={run} memories={memories} onContinue={() => go('garden')}/>}
      {scene === 'garden' && <HerGarden key={run} onContinue={() => go('final')}/>}
      {scene === 'final' && <FinalMessage key={run}/>}
      {scene !== 'loading' && <Navigation scene={scene} max={max} onGo={(s) => go(s)} music={music} onMusic={() => setMusic(toggleMusic(config.musicSrc))}/>}
      {scene === 'apology' && <button className="btn white skip2" onClick={() => go('mansion')}>Skip intro ›</button>}
      <div className={'veil' + (veil ? ' on' : '')}/>
    </>
  )
}
