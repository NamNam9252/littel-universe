import * as THREE from 'three'

function mkCanvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return { c, ctx: c.getContext('2d')! }
}

export function woodFloorTexture(): THREE.CanvasTexture {
  const { c, ctx } = mkCanvas(512, 512)
  ctx.fillStyle = '#3b2416'
  ctx.fillRect(0, 0, 512, 512)

  const planks = 8
  const pw = 512 / planks
  for (let i = 0; i < planks; i++) {
    const shade = (i % 3 === 0 ? 12 : i % 3 === 1 ? -8 : 3)
    const r = Math.min(255, Math.max(0, 62 + shade))
    const g = Math.min(255, Math.max(0, 38 + Math.round(shade * 0.6)))
    const b = Math.min(255, Math.max(0, 22 + Math.round(shade * 0.4)))
    ctx.fillStyle = `rgb(${r},${g},${b})`
    ctx.fillRect(i * pw + 1, 0, pw - 2, 512)

    // Wood grain lines
    ctx.strokeStyle = 'rgba(20, 10, 4, 0.22)'
    ctx.lineWidth = 1.5
    for (let k = 0; k < 6; k++) {
      const x = i * pw + 6 + k * (pw / 7)
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.bezierCurveTo(x + 4, 170, x - 4, 340, x + 2, 512)
      ctx.stroke()
    }

    // Horizontal plank joint
    const jointY = ((i * 173 + 90) % 440) + 30
    ctx.fillStyle = '#1b0f09'
    ctx.fillRect(i * pw, jointY, pw, 3)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.repeat.set(3, 10)
  return tex
}

export function darkWallTexture(): THREE.CanvasTexture {
  const { c, ctx } = mkCanvas(256, 256)
  ctx.fillStyle = '#1b1514'
  ctx.fillRect(0, 0, 256, 256)

  // Subtle vertical damask / fabric weave
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(255, 220, 180, 0.025)' : 'rgba(0, 0, 0, 0.14)'
    ctx.fillRect(x, 0, 8, 256)
  }
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = 'rgba(255, 230, 200, 0.015)'
    ctx.fillRect(0, y, 256, 2)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.repeat.set(4, 2)
  return tex
}

export function rugTexture(): THREE.CanvasTexture {
  const { c, ctx } = mkCanvas(512, 512)
  ctx.fillStyle = '#5c1f24'
  ctx.fillRect(0, 0, 512, 512)

  // Gold & cream ornate borders
  ctx.strokeStyle = '#d4a857'
  ctx.lineWidth = 14
  ctx.strokeRect(20, 20, 472, 472)

  ctx.strokeStyle = '#e8d5b5'
  ctx.lineWidth = 4
  ctx.strokeRect(40, 40, 432, 432)

  ctx.strokeStyle = '#8b343b'
  ctx.lineWidth = 18
  ctx.strokeRect(64, 64, 384, 384)

  // Center medallion
  ctx.fillStyle = '#3d1317'
  ctx.beginPath()
  ctx.ellipse(256, 256, 110, 150, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#d4a857'
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.fillStyle = '#d4a857'
  ctx.beginPath()
  ctx.arc(256, 256, 22, 0, Math.PI * 2)
  ctx.fill()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function playBadgeTexture(): THREE.CanvasTexture {
  const { c, ctx } = mkCanvas(128, 128)
  ctx.shadowColor = 'rgba(255, 210, 63, 0.7)'
  ctx.shadowBlur = 16
  ctx.fillStyle = 'rgba(20, 24, 38, 0.85)'
  ctx.beginPath()
  ctx.arc(64, 64, 46, 0, Math.PI * 2)
  ctx.fill()

  ctx.shadowBlur = 0
  ctx.strokeStyle = '#ffd23f'
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(50, 40)
  ctx.lineTo(90, 64)
  ctx.lineTo(50, 88)
  ctx.closePath()
  ctx.fill()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export type FaceMood3D = 'soft' | 'curious' | 'happy'

/**
 * Cartoon face texture matching Person.tsx (#23304f ink, #ffd5b0 skin, #ff9aa2 blush).
 */
export function faceTexture(mood: FaceMood3D): THREE.CanvasTexture {
  const { c, ctx } = mkCanvas(256, 256)
  ctx.fillStyle = '#ffd5b0'
  ctx.fillRect(0, 0, 256, 256)

  const INK = '#23304f'
  ctx.strokeStyle = INK
  ctx.fillStyle = INK
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // Eyebrows
  ctx.lineWidth = 8
  ctx.beginPath()
  if (mood === 'curious') {
    ctx.moveTo(64, 86); ctx.lineTo(100, 78)
    ctx.moveTo(156, 84); ctx.lineTo(192, 86)
  } else {
    ctx.moveTo(64, 88); ctx.lineTo(100, 84)
    ctx.moveTo(156, 84); ctx.lineTo(192, 88)
  }
  ctx.stroke()

  // Eyes
  if (mood === 'happy') {
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(68, 122); ctx.quadraticCurveTo(84, 102, 100, 122)
    ctx.moveTo(156, 122); ctx.quadraticCurveTo(172, 102, 188, 122)
    ctx.stroke()
  } else {
    for (const cx of [86, 170]) {
      ctx.fillStyle = INK
      ctx.beginPath()
      ctx.arc(cx, 118, 11, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(cx + 3, 114, 3.6, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Blush
  ctx.fillStyle = 'rgba(255, 154, 162, 0.72)'
  ctx.beginPath(); ctx.ellipse(58, 145, 16, 10, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(198, 145, 16, 10, 0, 0, Math.PI * 2); ctx.fill()

  // Mouth
  ctx.strokeStyle = INK
  ctx.lineWidth = 7
  if (mood === 'happy') {
    ctx.fillStyle = '#e8556d'
    ctx.beginPath()
    ctx.moveTo(100, 158)
    ctx.quadraticCurveTo(128, 198, 156, 158)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else if (mood === 'curious') {
    ctx.beginPath()
    ctx.arc(128, 166, 9, 0, Math.PI * 2)
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.moveTo(110, 162)
    ctx.quadraticCurveTo(128, 178, 146, 162)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function sunsetWindowTexture(): THREE.CanvasTexture {
  const { c, ctx } = mkCanvas(256, 512)
  const grad = ctx.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, '#ff8f5e')
  grad.addColorStop(0.38, '#ffbb6b')
  grad.addColorStop(0.75, '#ffe6a8')
  grad.addColorStop(1, '#fff5d6')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 512)

  // Warm glowing sun
  const sun = ctx.createRadialGradient(128, 250, 10, 128, 250, 110)
  sun.addColorStop(0, '#fffbe0')
  sun.addColorStop(0.45, 'rgba(255, 224, 120, 0.7)')
  sun.addColorStop(1, 'rgba(255, 200, 100, 0)')
  ctx.fillStyle = sun
  ctx.fillRect(0, 120, 256, 260)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
