import {Rig, tw} from './rig'
import type {FaceName} from '../components/Character/Person'

export function actor(svg: Element, kind: string, x: number, y: number) {
  const base = svg.querySelector(`[data-actor="${kind}"]`) as SVGElement
  const rg = (n: string) => new Rig(base.querySelector(`[data-p="${n}"]`) as SVGElement)
  const a = {
    kind, root: new Rig(base, x, y), bob: rg('bob'), upper: rg('upper'), head: rg('head'),
    legL: rg('legL'), legR: rg('legR'), armL: rg('armL'), armR: rg('armR'),
    cross: base.querySelector('[data-p="cross"]') as SVGElement | null,
    face(n: FaceName) { base.querySelectorAll<SVGElement>('[data-face]').forEach((f) => f.setAttribute('display', f.dataset.face === n ? 'inline' : 'none')) },
    uncross() { a.cross?.setAttribute('display', 'none'); a.armL.el.setAttribute('display', 'inline'); a.armR.el.setAttribute('display', 'inline') },
  }
  return a
}
export type Actor = ReturnType<typeof actor>

// Walking/running: alternating legs and arms plus a hop.
export function gait(tl: gsap.core.Timeline, a: Actor, at: number, dur: number, arms = true, p = 0.24) {
  const n = Math.max(1, Math.round(dur / p))
  const o = {duration: p / 2, yoyo: true, repeat: 2 * n - 1, ease: 'sine.inOut'}
  const sw = (r: Rig, f: number, t: number) => tl.fromTo(r, {r: f, immediateRender: false}, {r: t, ...o, onUpdate: r.render}, at)
  sw(a.legL, -30, 30); sw(a.legR, 30, -30)
  if (arms) { sw(a.armL, 24, -24); sw(a.armR, -24, 24) }
  tl.fromTo(a.bob, {y: 0, immediateRender: false}, {y: -12, ...o, ease: 'power1.out', onUpdate: a.bob.render}, at)
  const rs = [a.legL, a.legR, ...(arms ? [a.armL, a.armR] : [])]
  rs.forEach((r) => tw(tl, r, {r: 0, duration: 0.15}, at + dur))
}

// One funny, springy bow. Returns when the next one may start.
export function bow(tl: gsap.core.Timeline, a: Actor, at: number, deg: number, onStart: () => void) {
  tl.add(onStart, at)
  tw(tl, a.upper, {r: deg, duration: 0.32, ease: 'power2.in'}, at)
  tw(tl, a.head, {r: -deg * 0.25, duration: 0.32}, at)
  tw(tl, a.upper, {r: 0, duration: 0.34, ease: 'back.out(2.4)'}, at + 0.45)
  tw(tl, a.head, {r: 0, duration: 0.3}, at + 0.45)
  return at + 0.85
}

export function plead(tl: gsap.core.Timeline, a: Actor, at: number) {
  tw(tl, a.armL, {r: -34, duration: 0.25}, at); tw(tl, a.armR, {r: 34, duration: 0.25}, at); tw(tl, a.head, {r: 12, duration: 0.3}, at)
  tl.fromTo(a.bob, {y: 0, immediateRender: false}, {y: -14, duration: 0.16, yoyo: true, repeat: 5, ease: 'power1.out', onUpdate: a.bob.render}, at + 0.3)
}

export function sit(tl: gsap.core.Timeline, a: Actor, at: number, ground: number) {
  tw(tl, a.root, {y: ground - 14, duration: 0.18, ease: 'power1.out'}, at)
  tw(tl, a.root, {y: ground + 50, duration: 0.35, ease: 'bounce.out'}, at + 0.18)
  tw(tl, a.legL, {sy: 0.52, duration: 0.3}, at + 0.2); tw(tl, a.legR, {sy: 0.52, duration: 0.3}, at + 0.2)
}
