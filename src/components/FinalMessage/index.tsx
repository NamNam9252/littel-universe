import {useLayoutEffect, useRef, useState} from 'react'
import gsap from 'gsap'
import {Person} from '../Character/Person'
import {Motes, Petals} from '../Decor'
import {actor} from '../../animations/characterAnimations'
import {tw} from '../../animations/rig'
import {config} from '../../config/websiteConfig'
import {sfx} from '../../audio'

type Acts = {g: ReturnType<typeof actor>; b: ReturnType<typeof actor>}
export function FinalMessage() {
  const root = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const acts = useRef<Acts | null>(null)
  const [smiled, setSmiled] = useState(false)

  useLayoutEffect(() => {
    const s = svg.current as SVGSVGElement
    const g = actor(s, 'girl', 285, 330), b = actor(s, 'boy', 445, 330)
    acts.current = {g, b}
    const ctx = gsap.context(() => {
      gsap.from('.fm', {y: 24, opacity: 0, duration: 1, stagger: 0.9, delay: 0.4, ease: 'power2.out'})
      gsap.to(g.bob, {y: -4, duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut', onUpdate: g.bob.render})
      gsap.to(b.bob, {y: -4, duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 0.5, onUpdate: b.bob.render})
    }, root)
    return () => ctx.revert()
  }, [])

  const smile = () => {
    if (smiled || !acts.current) return
    setSmiled(true); sfx('sparkle')
    const {g, b} = acts.current
    g.face('happy'); b.face('happy')
    const tl = gsap.timeline()
    tw(tl, g.root, {x: 330, duration: 0.8, ease: 'power2.inOut'}, 0); tw(tl, b.root, {x: 400, duration: 0.8, ease: 'power2.inOut'}, 0)
    tw(tl, g.head, {r: -8, duration: 0.5}, 0.6); tw(tl, b.head, {r: 8, duration: 0.5}, 0.6)
    tw(tl, g.armL, {r: 150, duration: 0.4}, 0.9); tw(tl, g.armR, {r: -150, duration: 0.4}, 0.9)
    tw(tl, b.armL, {r: 150, duration: 0.4}, 0.9); tw(tl, b.armR, {r: -150, duration: 0.4}, 0.9)
    ;[g, b].forEach((a) => tl.fromTo(a.bob, {y: 0, immediateRender: false}, {y: -26, duration: 0.2, yoyo: true, repeat: 5, ease: 'power1.out', onUpdate: a.bob.render}, 0.9))
    gsap.fromTo('.bu', {x: 365, y: 220, opacity: 1}, {x: () => 365 + (Math.random() - 0.5) * 560, y: () => 30 + Math.random() * 170, opacity: 0, duration: 2.2, ease: 'power2.out', stagger: 0.03, delay: 0.9})
  }

  return (
    <div className="final" ref={root}>
      <Petals count={26} warm/><Motes count={18}/>
      <div className="sun"/><div className="hill h1"/><div className="hill h2"/>
      <div className="fwrap">
        <div className="card">
          {config.message.map((p, i) => <p key={i} className="fm">{p}</p>)}
          {smiled ? <p className="after">{config.afterSmile}</p> : <button className="btn fm" onClick={smile}>{config.button}</button>}
          {config.fromName && <p className="sig fm">— {config.fromName}</p>}
        </div>
      </div>
      <svg ref={svg} className="finalart" viewBox="0 0 730 360" preserveAspectRatio="xMidYMax meet" aria-label="The two characters together">
        <Person kind="girl" face="soft"/>
        <Person kind="boy" face="soft"/>
        {Array.from({length: 18}, (_, i) => <circle key={i} className="bu" r="8" opacity="0" fill={['#fff', '#ffd23f', '#ff9f5a', '#c9a7ff'][i % 4]} stroke="#23304f" strokeWidth="2.5"/>)}
      </svg>
    </div>
  )
}
