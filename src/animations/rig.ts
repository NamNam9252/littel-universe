// A Rig drives an SVG element's transform from plain numbers, so GSAP can tween it around an exact local pivot.
export class Rig {
  constructor(public el: SVGElement, public x = 0, public y = 0, public r = 0, public sx = 1, public sy = 1) { this.render() }
  render = () => { this.el.setAttribute('transform', `translate(${this.x} ${this.y}) rotate(${this.r}) scale(${this.sx} ${this.sy})`) }
}
export type Pos = number | string
export const tw = (tl: gsap.core.Timeline, r: Rig, vars: gsap.TweenVars, at?: Pos) => tl.to(r, {...vars, onUpdate: r.render}, at)
