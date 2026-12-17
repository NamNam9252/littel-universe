import {useEffect, useState} from 'react'
import {config} from '../../config/websiteConfig'
import {Butterflies, CloudsHtml, Petals} from '../Decor'

const C = 2 * Math.PI * 68
function FlowerLoader({p}: {p: number}) {
  return (
    <svg viewBox="-80 -80 160 160" className="floader">
      <circle r="68" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="9"/>
      <circle r="68" fill="none" stroke="#ffd23f" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - p)} transform="rotate(-90)" style={{transition: 'stroke-dashoffset .3s'}}/>
      <g className="spinf">{Array.from({length: 8}, (_, i) => (
        <ellipse key={i} cy="-30" rx="13" ry="22" transform={`rotate(${i * 45})`} fill={i / 8 <= p + 0.001 ? '#fff' : '#ffffff55'} stroke="#23304f" strokeWidth="3" style={{transition: 'fill .3s'}}/>
      ))}</g>
      <circle r="19" fill="#ffd23f" stroke="#23304f" strokeWidth="3"/>
      <g className="blink" fill="#23304f"><circle cx="-6" cy="-3" r="2.6"/><circle cx="6" cy="-3" r="2.6"/></g>
      <path d="M-6 5Q0 11 6 5" stroke="#23304f" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
    </svg>
  )
}

export function LoadingScreen({progress, onSkip}: {progress: number; onSkip: () => void}) {
  const [late, setLate] = useState(false)
  useEffect(() => { const t = setTimeout(() => setLate(true), 5000); return () => clearTimeout(t) }, [])
  return (
    <div className="loading">
      <CloudsHtml/><Petals count={24}/><Butterflies/>
      <div className="loader">
        <FlowerLoader p={progress}/>
        <p className="display">{config.loadingText}</p>
        <p className="pct">{Math.round(progress * 100)}%</p>
      </div>
      {late && <button className="btn white skip" onClick={onSkip}>{config.skipLabel} ›</button>}
    </div>
  )
}
