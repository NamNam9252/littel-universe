import {useState} from 'react'
import type {Memory} from '../../config/memories'
export function PhotoViewer({m}: {m: Memory}) {
  const [src, setSrc] = useState(m.src)
  const [bad, setBad] = useState(false)
  if (bad) return <p className="vmiss">This memory couldn't be loaded.</p>
  return <img src={src} alt={m.caption ?? 'A memory'} decoding="async" onError={() => (src !== m.thumb && m.thumb ? setSrc(m.thumb) : setBad(true))}/>
}
