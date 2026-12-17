export type Scene = 'loading' | 'apology' | 'mansion' | 'garden' | 'final'
const ITEMS: [Scene, string][] = [['apology', 'Intro'], ['mansion', 'Mansion'], ['garden', 'Garden'], ['final', 'Message']]
export function Navigation({scene, max, onGo, music, onMusic}: {scene: Scene; max: number; onGo: (s: Scene) => void; music: boolean; onMusic: () => void}) {
  return (
    <>
      <nav className="nav" aria-label="Scenes">
        {ITEMS.map(([s, label], i) => <button key={s} className={scene === s ? 'on' : ''} disabled={i + 1 > max} onClick={() => onGo(s)}>{label}</button>)}
      </nav>
      <button className="music" aria-label={music ? 'Turn sound off' : 'Turn sound on'} aria-pressed={music} onClick={onMusic}>{music ? '🔊' : '🔇'}</button>
    </>
  )
}
