// The "camera" is a transform on the whole illustrated world, always centred on the viewBox centre.
export class Cam {
  constructor(public el: SVGElement, public fx = 800, public fy = 450, public s = 1) { this.render() }
  render = () => { this.el.setAttribute('transform', `translate(800 450) scale(${this.s}) translate(${-this.fx} ${-this.fy})`) }
}
export const camTo = (tl: gsap.core.Timeline, c: Cam, v: {fx?: number; fy?: number; s?: number; duration: number; ease?: string}, at: number) =>
  tl.to(c, {...v, onUpdate: c.render}, at)
