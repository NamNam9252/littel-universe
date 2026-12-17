import {useLayoutEffect, useMemo, useRef} from 'react'
import gsap from 'gsap'
import {Person} from '../Character/Person'
import {ButterflyShape} from '../Decor'
import {buildIntro} from '../../animations/introTimeline'
import {config} from '../../config/websiteConfig'

const INK = '#23304f'
const R = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const FLOWERS = Array.from({length: 50}, (_, i) => ({x: -300 + R(i) * 2300, y: 735 + R(i + 99) * 150, s: 0.7 + R(i + 5) * 0.8, c: ['#fff', '#ffd23f', '#ff9f5a', '#c9a7ff', '#bff0ff'][i % 5], d: R(i + 7) * 3}))
const Flower = ({f}: {f: typeof FLOWERS[number]}) => (
  <g transform={`translate(${f.x} ${f.y}) scale(${f.s})`}><g className="sway" style={{animationDelay: `-${f.d}s`}}>
    <path d="M0 0V-26" stroke="#1e8a3c" strokeWidth="4" fill="none"/>
    <g transform="translate(0 -30)" fill={f.c} stroke={INK} strokeWidth="2">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-8" rx="6" ry="9" transform={`rotate(${a})`}/>)}<circle r="5" fill="#ffd23f"/></g>
  </g></g>
)
const Cloud = ({y, s, t, d}: {y: number; s: number; t: number; d: number}) => (
  <g transform={`translate(0 ${y}) scale(${s})`}><g className="drift" style={{animationDuration: `${t}s`, animationDelay: `-${d}s`}}>
    <g fill="#fff"><ellipse rx="90" ry="34"/><ellipse cx="-60" cy="12" rx="55" ry="26"/><ellipse cx="62" cy="10" rx="62" ry="28"/><ellipse cx="10" cy="-26" rx="52" ry="34"/></g>
  </g></g>
)
const Bird = ({y, t, d}: {y: number; t: number; d: number}) => (
  <g transform={`translate(0 ${y})`}><g className="bird" style={{animationDuration: `${t}s`, animationDelay: `-${d}s`}}><g className="flap">
    <path d="M-16 0Q-8-12 0 0Q8-12 16 0" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round"/></g></g></g>
)
const wood = {fill: '#c98a4b', stroke: INK, strokeWidth: 5, strokeLinejoin: 'round' as const}

export function ApologyScene({onDone}: {onDone: () => void}) {
  const svg = useRef<SVGSVGElement>(null)
  const portal = useRef<HTMLDivElement>(null)
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  useLayoutEffect(() => {
    const ctx = gsap.context(() => { buildIntro(svg.current as SVGSVGElement, portal.current as HTMLElement, reduced ? () => {} : onDone, reduced) }, svg)
    return () => ctx.revert()
  }, [])
  return (
    <div className="scene">
      <svg ref={svg} className="stage" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A boy apologises to his girlfriend and they sit under a tree">
        <defs>
          <linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="0" y1="-200" x2="0" y2="760"><stop offset="0" stopColor="#17a0ff"/><stop offset=".6" stopColor="#6fd6ff"/><stop offset="1" stopColor="#d6f5ff"/></linearGradient>
          <linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b1412"/><stop offset=".55" stopColor="#2c1d16"/><stop offset="1" stopColor="#4e2e1b"/></linearGradient>
          <radialGradient id="archGlow" cx=".5" cy=".55" r=".55"><stop offset="0" stopColor="#ffe49e"/><stop offset=".55" stopColor="#d99a44"/><stop offset="1" stopColor="#1b1412" stopOpacity="0"/></radialGradient>
        </defs>
        <g id="cam">
          <rect x="-1200" y="-800" width="4000" height="2200" fill="url(#sky)"/>
          <circle cx="1380" cy="150" r="64" fill="#fff6b0" stroke="#fff" strokeOpacity=".5" strokeWidth="26"/>
          <Cloud y={110} s={1.2} t={110} d={20}/><Cloud y={230} s={0.8} t={150} d={90}/><Cloud y={60} s={0.7} t={130} d={55}/><Cloud y={330} s={1} t={170} d={140}/>
          <Bird y={170} t={26} d={8}/><Bird y={210} t={31} d={19}/><Bird y={120} t={38} d={2}/>
          <path d="M-1200 640Q-200 480 400 590T1500 560T2800 630V900H-1200Z" fill="#8be28a" stroke={INK} strokeWidth="5"/>
          <path d="M-1200 705Q200 650 800 710T2800 695V900H-1200Z" fill="#4cc56a" stroke={INK} strokeWidth="5"/>
          <path d="M1015 750Q1035 580 1005 430L1085 430Q1055 580 1085 750Z" fill="#a8683b" stroke={INK} strokeWidth="5" strokeLinejoin="round"/>
          <g className="sway tree" fill="#2fb350" stroke={INK} strokeWidth="5">
            <circle cx="930" cy="385" r="112"/><circle cx="1150" cy="390" r="106"/><circle cx="1040" cy="320" r="138"/><circle cx="1040" cy="425" r="112"/>
            <g fill="#4fd36c" stroke="none"><circle cx="990" cy="300" r="40"/><circle cx="1100" cy="340" r="26"/><circle cx="900" cy="350" r="24"/></g>
          </g>
          {FLOWERS.filter((f) => f.y < 785).map((f, i) => <Flower key={i} f={f}/>)}
          <g {...wood}><rect x="758" y="596" width="244" height="16" rx="8"/><rect x="758" y="626" width="244" height="16" rx="8"/><rect x="766" y="596" width="14" height="90" rx="6"/><rect x="980" y="596" width="14" height="90" rx="6"/></g>
          <Person kind="girl" face="angry" look={9} crossed/>
          <Person kind="boy" face="sad"/>
          <g {...wood}><rect x="750" y="672" width="260" height="24" rx="10" fill="#d28b4a"/><rect x="772" y="694" width="16" height="52" rx="6"/><rect x="972" y="694" width="16" height="52" rx="6"/></g>
          <path d="M-1200 800Q300 745 900 805T2800 785V900H-1200Z" fill="#2fae52" stroke={INK} strokeWidth="5"/>
          {FLOWERS.filter((f) => f.y >= 785).map((f, i) => <Flower key={i} f={f}/>)}
          {[[420, 560, 0], [1250, 520, 4]].map(([x, y, d]) => <g key={x} transform={`translate(${x} ${y}) scale(1.3)`}><g className="bfly" style={{animationDelay: `-${d}s`}}><ButterflyShape c={x < 800 ? '#ffd23f' : '#ffffff'}/></g></g>)}
          <g id="anger"><path d="M-14-22Q-4-10-22-8M14-22Q4-10 22-8M-14 22Q-4 10-22 8M14 22Q4 10 22 8" stroke="#e63946" strokeWidth="8" fill="none" strokeLinecap="round"/></g>
          <g id="bubble">
            <path d="M-110-44h220a26 26 0 0 1 26 26v36a26 26 0 0 1-26 26h-96l-22 30-4-30h-98a26 26 0 0 1-26-26v-36a26 26 0 0 1 26-26z" fill="#fff" stroke={INK} strokeWidth="5" strokeLinejoin="round"/>
            <text textAnchor="middle" y="10" fontSize="34" fontWeight="800" fill={INK} fontFamily="'Baloo 2',sans-serif">{config.speech}</text>
          </g>
          <g id="phone" opacity="0">
            <rect x="-31" y="-54" width="62" height="108" rx="12" fill="#1d2540" stroke={INK} strokeWidth="3"/>
            <rect x="-26" y="-47" width="52" height="94" rx="7" fill="url(#scr)"/>
            <circle cx="0" cy="4" r="24" fill="url(#archGlow)"/>
            <path d="M-16 32V-4a16 16 0 0 1 32 0V32Z" fill="#2a1b14" stroke="#ffd23f" strokeWidth="1.6"/>
            <path d="M-11 32V-2a11 11 0 0 1 22 0V32Z" fill="#ffd98a" opacity=".88"/>
            <rect x="-22" y="-38" width="11" height="8" rx="1" fill="#fff2d6" stroke="#c89b48" strokeWidth="1"/>
            <rect x="11" y="-38" width="11" height="8" rx="1" fill="#fff2d6" stroke="#c89b48" strokeWidth="1"/>
            <circle cx="-18" cy="-22" r="1.4" fill="#ffe6a8"/><circle cx="19" cy="24" r="1.3" fill="#ffe6a8"/>
          </g>
        </g>
      </svg>
      <div ref={portal} className="portal"/>
      {reduced && <button className="btn center-btn" onClick={onDone}>Open the phone ›</button>}
    </div>
  )
}
