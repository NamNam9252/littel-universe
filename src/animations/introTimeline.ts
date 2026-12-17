import gsap from 'gsap'
import {Rig, tw} from './rig'
import {actor, gait, bow, plead, sit} from './characterAnimations'
import {Cam, camTo} from './cameraTransitions'
import {sfx} from '../audio'

export const GROUND = 725
export const ZOOM_AT = 17.4

export function buildIntro(svg: SVGSVGElement, portal: HTMLElement, done: () => void, reduced: boolean) {
  const q = (s: string) => svg.querySelector(s) as SVGElement
  const portrait = innerWidth < innerHeight
  const girl = actor(svg, 'girl', 600, GROUND), boy = actor(svg, 'boy', -170, GROUND)
  girl.head.r = 10; girl.head.render()
  const cam = new Cam(q('#cam'), portrait ? 610 : 800, 450, 1)
  const bubble = new Rig(q('#bubble'), 505, GROUND - 345, 0, 0, 0)
  const mark = new Rig(q('#anger'), 655, GROUND - 255)
  const phone = new Rig(q('#phone'), 880, 700, 0, 0.6, 0.6)

  const pulse = gsap.to(mark, {sx: 1.25, sy: 1.25, duration: 0.4, yoyo: true, repeat: -1, ease: 'sine.inOut', onUpdate: mark.render})
  const idle = gsap.to(girl.bob, {y: -3, duration: 1.2, yoyo: true, repeat: -1, ease: 'sine.inOut', onUpdate: girl.bob.render})

  const tl = gsap.timeline({onComplete: done})
  // 1. the boy runs in, 2. stops
  gait(tl, boy, 0, 2.1)
  tw(tl, boy.root, {x: 505, duration: 2.1, ease: 'power1.out'}, 0)
  tw(tl, boy.root, {sy: 0.88, sx: 1.08, duration: 0.1, yoyo: true, repeat: 1}, 2.15)
  // 3-4. bows
  let t = 2.7
  ;[58, 52, 64, 70].forEach((d) => { t = bow(tl, boy, t, d, () => sfx('boing')) })
  // 5. speech bubble
  tl.add(() => sfx('pop'), 6.2)
  tw(tl, bubble, {sx: 1, sy: 1, duration: 0.5, ease: 'back.out(2)'}, 6.2)
  // 6. she ignores him
  tl.add(() => sfx('hmph'), 6.7)
  tw(tl, girl.head, {r: 18, duration: 0.4, ease: 'power2.out'}, 6.7)
  tw(tl, girl.upper, {r: 4, duration: 0.4}, 6.7)
  tw(tl, bubble, {sx: 0, sy: 0, duration: 0.3, ease: 'back.in(2)'}, 8.4)
  // 7. another apologetic gesture
  tl.add(() => sfx('boing'), 8.7)
  plead(tl, boy, 8.7)
  // 8. she acknowledges
  tw(tl, girl.head, {r: -4, duration: 0.5}, 10.6)
  tl.add(() => { girl.face('soft'); boy.face('soft') }, 10.8)
  tl.add(() => { girl.uncross(); pulse.kill(); idle.kill(); girl.bob.y = 0; girl.bob.render() }, 11)
  tl.to('#anger', {attr: {opacity: 0}, duration: 0.3}, 11)
  tw(tl, girl.head, {r: 0, duration: 0.4}, 11); tw(tl, girl.upper, {r: 0, duration: 0.4}, 11)
  ;[boy.armL, boy.armR, boy.head].forEach((r) => tw(tl, r, {r: 0, duration: 0.3}, 10.9))
  // 9. walk to the tree
  tl.add(() => { boy.face('happy') }, 11.4)
  gait(tl, boy, 11.2, 2.5); tw(tl, boy.root, {x: 825, duration: 2.5, ease: 'power1.inOut'}, 11.2)
  gait(tl, girl, 11.6, 2.0); tw(tl, girl.root, {x: 935, duration: 2, ease: 'power1.inOut'}, 11.6)
  camTo(tl, cam, {fx: 880, fy: 450, s: 1.12, duration: 3, ease: 'sine.inOut'}, 11.2)
  // 10. sit on the bench
  sit(tl, boy, 14.0, GROUND); sit(tl, girl, 14.3, GROUND)
  // phone: held together, both lean in and smile
  tl.to('#phone', {attr: {opacity: 1}, duration: 0.3}, 15.3)
  tw(tl, phone, {y: 640, sx: 1, sy: 1, duration: 0.6, ease: 'back.out(1.6)'}, 15.3)
  tw(tl, boy.armR, {r: -20, duration: 0.5}, 15.3); tw(tl, girl.armL, {r: 20, duration: 0.5}, 15.3)
  tw(tl, boy.head, {r: 9, duration: 0.6}, 15.6); tw(tl, girl.head, {r: -9, duration: 0.6}, 15.6)
  tl.add(() => { girl.face('happy'); boy.face('happy'); sfx('sparkle') }, 16.3)
  // camera glides into the phone screen, then a circular portal opens into the globe
  camTo(tl, cam, {fx: 880, fy: 640, s: 9.6, duration: 3.3, ease: 'power3.inOut'}, ZOOM_AT)
  tl.to(portal, {clipPath: 'circle(150% at 50% 50%)', duration: 1, ease: 'power2.in'}, ZOOM_AT + 2.1)
  if (reduced) tl.seek(ZOOM_AT - 0.2, false).pause()
  return tl
}
