export type FaceName = 'angry' | 'sad' | 'soft' | 'happy'
const INK = '#23304f', SKIN = '#ffd5b0'
const O = {stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const}
const BR: Record<FaceName, number[]> = {angry: [-29, -21, -8, -12], sad: [-29, -12, -8, -20], soft: [-28, -17, -8, -18], happy: [-28, -19, -8, -21]}
const MOUTH: Record<FaceName, string> = {angry: 'M-11 26Q0 18 11 26', sad: 'M-10 27Q-5 21 0 26T10 27', soft: 'M-9 21Q0 30 9 21', happy: 'M-14 17Q0 38 14 17Z'}
const FACES: FaceName[] = ['angry', 'sad', 'soft', 'happy']

function Face({n, look, show}: {n: FaceName; look: number; show: boolean}) {
  const [a, b, c, d] = BR[n]
  return (
    <g data-face={n} display={show ? 'inline' : 'none'}>
      <path d={`M${a} ${b}L${c} ${d}M${-c} ${d}L${-a} ${b}`} stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none"/>
      {n === 'happy'
        ? <path d="M-24 2Q-16-9-8 2M8 2Q16-9 24 2" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round"/>
        : <g fill={INK}><circle cx={-16 + look} cy="0" r="5.5"/><circle cx={16 + look} cy="0" r="5.5"/><circle cx={-14 + look} cy="-2" r="1.8" fill="#fff"/><circle cx={18 + look} cy="-2" r="1.8" fill="#fff"/></g>}
      {(n === 'sad' || n === 'happy') && <g fill="#ff9aa2" opacity=".7"><ellipse cx="-31" cy="14" rx="8" ry="5"/><ellipse cx="31" cy="14" rx="8" ry="5"/></g>}
      <path d={MOUTH[n]} stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill={n === 'happy' ? '#e8556d' : 'none'}/>
    </g>
  )
}

// Feet at (0,0). Parts carry data-p so animations can rig them (pivots: hip, shoulders, neck).
export function Person({kind, face = 'soft', look = 0, crossed = false}: {kind: 'boy' | 'girl'; face?: FaceName; look?: number; crossed?: boolean}) {
  const g = kind === 'girl'
  const hair = g ? '#5a3426' : '#2b2140', top = g ? '#ff8a6b' : '#ffd23f'
  const arm = (x: number, n: string) => (
    <g transform={`translate(${x} -70)`}><g data-p={n} display={crossed ? 'none' : 'inline'}>
      <rect x="-9" y="0" width="18" height="62" rx="9" fill={g ? SKIN : top} {...O}/><circle cy="64" r="11" fill={SKIN} {...O}/>
    </g></g>
  )
  const leg = (x: number, n: string) => (
    <g transform={`translate(${x} -98)`}><g data-p={n}>
      <rect x="-10" y="0" width="20" height="90" rx="10" fill={SKIN} {...O}/><ellipse cx="0" cy="92" rx="17" ry="9" fill={g ? '#ffffff' : '#e63946'} {...O}/>
    </g></g>
  )
  return (
    <g data-actor={kind}>
      <ellipse cx="0" cy="2" rx="50" ry="9" fill="rgba(20,40,70,.2)"/>
      <g data-p="bob">
        {leg(-16, 'legL')}{leg(16, 'legR')}
        <g transform="translate(0 -98)"><g data-p="upper">
          {g
            ? <><path d="M-30 -80Q-34 -10 -52 30L52 30Q34 -10 30 -80Z" fill={top} {...O}/><path d="M-32 -62H32" stroke="#ffd23f" strokeWidth="9"/></>
            : <><rect x="-32" y="-84" width="64" height="72" rx="24" fill={top} {...O}/><rect x="-35" y="-20" width="70" height="38" rx="14" fill="#2f6fdd" {...O}/></>}
          {crossed && <g data-p="cross"><rect x="-40" y="-58" width="80" height="20" rx="10" fill={SKIN} {...O}/><circle cx="-36" cy="-48" r="11" fill={SKIN} {...O}/><circle cx="36" cy="-48" r="11" fill={SKIN} {...O}/></g>}
          {arm(-34, 'armL')}{arm(34, 'armR')}
          <g transform="translate(0 -30)"><g data-p="head">
            {g && <><ellipse cx="0" cy="22" rx="54" ry="56" fill={hair} {...O}/><circle cx="-57" cy="14" r="18" fill={hair} {...O}/><circle cx="57" cy="14" r="18" fill={hair} {...O}/></>}
            <circle r="46" fill={SKIN} {...O}/>
            {g
              ? <path d="M-46 -6Q-44 -52 0 -50Q44 -52 46 -6Q20 -30 -10 -22Q-30 -14 -46 -6Z" fill={hair} {...O}/>
              : <path d="M-47 -8Q-54 -50 -14 -54L-6 -72L8 -54L26 -68L30 -50Q56 -42 47 -8Q30 -30 0 -26Q-28 -30 -47 -8Z" fill={hair} {...O}/>}
            {g && <><circle cx="-57" cy="0" r="7" fill="#ffd23f" {...O}/><circle cx="57" cy="0" r="7" fill="#ffd23f" {...O}/></>}
            {FACES.map((n) => <Face key={n} n={n} look={n === 'angry' ? look : 0} show={n === face}/>)}
          </g></g>
        </g></g>
      </g>
    </g>
  )
}
