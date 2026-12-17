import {useMemo} from 'react'
import type {CSSProperties} from 'react'

const COLS = ['#ffffff', '#ffd23f', '#ff9f5a', '#c9a7ff', '#bff0ff']
export const Petals = ({count = 20, warm = false}: {count?: number; warm?: boolean}) => {
  const items = useMemo(() => Array.from({length: count}, (_, i) => ({
    l: Math.random() * 100, d: Math.random() * -12, t: 8 + Math.random() * 8, s: 10 + Math.random() * 12,
    c: warm ? ['#fff1c9', '#ffd23f', '#ff9f5a', '#ffffff'][i % 4] : COLS[i % COLS.length], x: (Math.random() - 0.5) * 180,
  })), [count, warm])
  return <div className="petals" aria-hidden>{items.map((p, i) => (
    <i key={i} style={{left: p.l + '%', animationDelay: p.d + 's', animationDuration: p.t + 's', width: p.s, height: p.s * 0.7, background: p.c, ['--x' as string]: p.x + 'px'} as CSSProperties}/>
  ))}</div>
}

export const Motes = ({count = 16}: {count?: number}) => {
  const items = useMemo(() => Array.from({length: count}, () => ({l: Math.random() * 100, d: Math.random() * -10, t: 7 + Math.random() * 7, s: 3 + Math.random() * 5})), [count])
  return <div className="petals" aria-hidden>{items.map((p, i) => (
    <b key={i} className="mote" style={{left: p.l + '%', animationDelay: p.d + 's', animationDuration: p.t + 's', width: p.s, height: p.s}}/>
  ))}</div>
}

export const CloudsHtml = ({n = 4}: {n?: number}) => (
  <div className="petals" aria-hidden>{Array.from({length: n}, (_, i) => (
    <svg key={i} className="cl" viewBox="-160 -70 320 140" style={{top: 6 + i * 17 + '%', width: 170 + (i % 3) * 70, animationDuration: 50 + i * 17 + 's', animationDelay: -i * 13 + 's', opacity: 0.9}}>
      <g fill="#fff"><ellipse rx="90" ry="34"/><ellipse cx="-60" cy="12" rx="55" ry="26"/><ellipse cx="62" cy="10" rx="62" ry="28"/><ellipse cx="10" cy="-26" rx="52" ry="34"/></g>
    </svg>
  ))}</div>
)

export const ButterflyShape = ({c = '#ffd23f'}: {c?: string}) => (
  <g>
    <g className="wing wl"><path d="M0 0C-10-18-26-16-24-4C-22 6-8 4 0 0Z" fill={c} stroke="#23304f" strokeWidth="2"/></g>
    <g className="wing wr"><path d="M0 0C10-18 26-16 24-4C22 6 8 4 0 0Z" fill={c} stroke="#23304f" strokeWidth="2"/></g>
    <path d="M0-5V8" stroke="#23304f" strokeWidth="3" strokeLinecap="round"/>
  </g>
)

export const Butterflies = ({n = 4}: {n?: number}) => (
  <div className="petals" aria-hidden>{Array.from({length: n}, (_, i) => (
    <svg key={i} className="bf" viewBox="-30 -24 60 40" style={{left: 8 + i * 22 + '%', top: 30 + (i % 3) * 18 + '%', animationDelay: -i * 3.5 + 's'}}>
      <ButterflyShape c={['#ffd23f', '#ff9f5a', '#c9a7ff', '#ffffff'][i % 4]}/>
    </svg>
  ))}</div>
)
