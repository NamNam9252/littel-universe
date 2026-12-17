import {useEffect, useRef} from 'react'
import gsap from 'gsap'
import type {Memory} from '../../config/memories'
import {PhotoViewer} from './index'
import {VideoViewer} from '../VideoViewer'

export function MediaViewer({items, index, onIndex, onClose}: {items: Memory[]; index: number; onIndex: (i: number) => void; onClose: () => void}) {
  const m = items[index]
  const box = useRef<HTMLDivElement>(null)
  const go = (d: number) => onIndex((index + d + items.length) % items.length)
  useEffect(() => {
    const t = gsap.fromTo(box.current, {scale: 0.6, opacity: 0, y: 30}, {scale: 1, opacity: 1, y: 0, duration: 0.5, ease: 'back.out(1.4)'})
    return () => { t.kill() }
  }, [index])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [index])
  const label = [m.date, m.caption].filter(Boolean).join(' · ')
  return (
    <div className="viewer" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="vbox" ref={box} onClick={(e) => e.stopPropagation()}>
        {m.type === 'video' ? <VideoViewer key={m.id} m={m}/> : <PhotoViewer key={m.id} m={m}/>}
        {label && <p className="vcap">{label}</p>}
      </div>
      {items.length > 1 && <><button className="arrow l" aria-label="Previous" onClick={(e) => { e.stopPropagation(); go(-1) }}>‹</button><button className="arrow r" aria-label="Next" onClick={(e) => { e.stopPropagation(); go(1) }}>›</button></>}
      <button className="arrow x" aria-label="Close" onClick={onClose}>✕</button>
    </div>
  )
}
