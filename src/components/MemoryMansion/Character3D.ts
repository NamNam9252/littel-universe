import * as THREE from 'three'
import {faceTexture, type FaceMood3D} from './proceduralTextures'

export interface CharacterRig {
  kind: 'boy' | 'girl'
  root: THREE.Group
  bob: THREE.Group
  upper: THREE.Group
  head: THREE.Group
  legL: THREE.Group
  legR: THREE.Group
  armL: THREE.Group
  armR: THREE.Group
  setMood: (mood: FaceMood3D) => void
  updateWalk: (phase: number, walkWeight: number) => void
  updateReact: (lookSide: -1 | 0 | 1, pointSide: -1 | 0 | 1, dt: number) => void
  setSitting: (seated: boolean) => void
  dispose: () => void
}

const SKIN = 0xffd5b0
const INK = 0x23304f

function toonMat(color: number) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.72,
    metalness: 0.04,
  })
}

export function createCharacter3D(
  kind: 'boy' | 'girl',
  faceTextures: Record<FaceMood3D, THREE.CanvasTexture>
): CharacterRig {
  const isGirl = kind === 'girl'
  const hairCol = isGirl ? 0x5a3426 : 0x2b2140
  const topCol = isGirl ? 0xff8a6b : 0xffd23f
  const shoeCol = isGirl ? 0xffffff : 0xe63946

  const skinMat = toonMat(SKIN)
  const hairMat = toonMat(hairCol)
  const topMat = toonMat(topCol)
  const shoeMat = toonMat(shoeCol)
  const yellowMat = toonMat(0xffd23f)
  const blueMat = toonMat(0x2f6fdd)
  const inkMat = toonMat(INK)

  const root = new THREE.Group()
  const bob = new THREE.Group()
  root.add(bob)

  // Soft ground shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 20),
    new THREE.MeshBasicMaterial({ color: 0x0b0807, transparent: true, opacity: 0.35, depthWrite: false })
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.015
  root.add(shadow)

  // Legs (hip at y = 0.56)
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, 0.56, 0)
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 6, 12), skinMat)
    limb.position.y = -0.24
    limb.castShadow = true
    pivot.add(limb)

    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), shoeMat)
    shoe.scale.set(0.9, 0.58, 1.35)
    shoe.position.set(0, -0.5, 0.03)
    shoe.castShadow = true
    pivot.add(shoe)
    return pivot
  }

  const legL = makeLeg(-0.11)
  const legR = makeLeg(0.11)
  bob.add(legL, legR)

  // Upper body
  const upper = new THREE.Group()
  upper.position.set(0, 0.56, 0)
  bob.add(upper)

  if (isGirl) {
    // Coral A-line dress + yellow collar band
    const dress = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.54, 18), topMat)
    dress.position.y = 0.22
    dress.castShadow = true
    upper.add(dress)

    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 20), yellowMat)
    stripe.rotation.x = Math.PI / 2
    stripe.position.y = 0.41
    upper.add(stripe)
  } else {
    // Yellow shirt + blue shorts
    const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.22, 16), blueMat)
    shorts.position.y = 0.06
    shorts.castShadow = true
    upper.add(shorts)

    const shirt = new THREE.Mesh(new THREE.CapsuleGeometry(0.185, 0.24, 8, 16), topMat)
    shirt.position.y = 0.31
    shirt.castShadow = true
    upper.add(shirt)
  }

  // Arms (shoulder pivot at y = 0.43)
  const makeArm = (x: number) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, 0.43, 0)
    const sleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.052, 0.24, 6, 10),
      isGirl ? skinMat : topMat
    )
    sleeve.position.y = -0.15
    sleeve.castShadow = true
    pivot.add(sleeve)

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), skinMat)
    hand.position.y = -0.31
    pivot.add(hand)
    return pivot
  }

  const armL = makeArm(-0.24)
  const armR = makeArm(0.24)
  upper.add(armL, armR)

  // Head (neck pivot at y = 0.54)
  const head = new THREE.Group()
  head.position.set(0, 0.54, 0)
  upper.add(head)

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.255, 22, 18), skinMat)
  headSphere.position.y = 0.23
  headSphere.castShadow = true
  head.add(headSphere)

  // Face decal plane on front (+Z)
  let currentMood: FaceMood3D = 'soft'
  const faceMat = new THREE.MeshBasicMaterial({
    map: faceTextures.soft,
    transparent: false,
  })
  // Curved front face patch so it wraps naturally around the cartoon head
  const facePatch = new THREE.Mesh(
    new THREE.SphereGeometry(0.258, 18, 14, -Math.PI * 0.28 + Math.PI / 2, Math.PI * 0.56, Math.PI * 0.24, Math.PI * 0.52),
    faceMat
  )
  facePatch.position.y = 0.23
  head.add(facePatch)

  // Hair
  if (isGirl) {
    // Back hair volume + twin side buns with yellow ties
    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.275, 18, 14), hairMat)
    backHair.scale.set(1.04, 1.05, 0.92)
    backHair.position.set(0, 0.24, -0.05)
    head.add(backHair)

    const bangs = new THREE.Mesh(
      new THREE.SphereGeometry(0.265, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
      hairMat
    )
    bangs.position.set(0, 0.25, 0.01)
    bangs.rotation.x = -0.18
    head.add(bangs)

    for (const sx of [-1, 1]) {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), hairMat)
      bun.position.set(sx * 0.29, 0.26, -0.02)
      head.add(bun)

      const tie = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), yellowMat)
      tie.position.set(sx * 0.26, 0.34, 0.02)
      head.add(tie)
    }
  } else {
    // Boy hair cap + cute spiky tufts
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.268, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hairMat
    )
    cap.position.set(0, 0.25, -0.02)
    cap.rotation.x = -0.22
    head.add(cap)

    const back = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), hairMat)
    back.position.set(0, 0.23, -0.06)
    head.add(back)

    for (const [tx, ty, tz, rz] of [
      [-0.08, 0.51, 0.06, 0.25],
      [0.06, 0.52, 0.04, -0.2],
      [0.16, 0.47, 0.02, -0.45],
    ]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 8), hairMat)
      spike.position.set(tx, ty, tz)
      spike.rotation.z = rz
      head.add(spike)
    }
  }

  // Subtle cartoon outline collar ring for ink consistency
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 6, 16), inkMat)
  collar.rotation.x = Math.PI / 2
  collar.position.y = 0.51
  upper.add(collar)

  let seatedMode = false
  let targetBodyYaw = 0
  let targetHeadYaw = 0
  let targetArmL = 0
  let targetArmR = 0

  const setMood = (mood: FaceMood3D) => {
    if (currentMood === mood) return
    currentMood = mood
    faceMat.map = faceTextures[mood]
    faceMat.needsUpdate = true
  }

  const updateWalk = (phase: number, walkWeight: number) => {
    if (seatedMode) return
    const swing = Math.sin(phase) * 0.52 * walkWeight
    legL.rotation.x = swing
    legR.rotation.x = -swing
    armL.rotation.x = -swing * 0.72 * (1 - Math.abs(targetArmL) * 0.5)
    armR.rotation.x = swing * 0.72 * (1 - Math.abs(targetArmR) * 0.5)
    bob.position.y = Math.abs(Math.sin(phase)) * 0.055 * walkWeight
    upper.rotation.z = Math.cos(phase) * 0.03 * walkWeight
  }

  const updateReact = (lookSide: -1 | 0 | 1, pointSide: -1 | 0 | 1, dt: number) => {
    if (seatedMode) return
    const k = Math.min(1, dt * 4.5)
    // Character default faces +Z; Math.PI faces -Z (down the mansion)
    targetBodyYaw = Math.PI + lookSide * -0.58
    targetHeadYaw = lookSide * -0.35

    root.rotation.y += (targetBodyYaw - root.rotation.y) * k
    head.rotation.y += (targetHeadYaw - head.rotation.y) * k

    // Pointing toward a wall photo
    targetArmL = pointSide === -1 ? -1.15 : 0
    targetArmR = pointSide === 1 ? -1.15 : 0
    armL.rotation.z += ((pointSide === -1 ? -0.35 : 0.08) - armL.rotation.z) * k
    armR.rotation.z += ((pointSide === 1 ? 0.35 : -0.08) - armR.rotation.z) * k
    if (pointSide === -1) armL.rotation.x += (-1.15 - armL.rotation.x) * k
    if (pointSide === 1) armR.rotation.x += (-1.15 - armR.rotation.x) * k
  }

  const setSitting = (seated: boolean) => {
    seatedMode = seated
    if (seated) {
      bob.position.y = -0.22
      legL.rotation.x = -1.35
      legR.rotation.x = -1.35
      armL.rotation.x = -0.25
      armR.rotation.x = -0.25
      armL.rotation.z = 0.08
      armR.rotation.z = -0.08
      head.rotation.y = 0
      upper.rotation.z = 0
    } else {
      bob.position.y = 0
      legL.rotation.x = 0
      legR.rotation.x = 0
    }
  }

  const dispose = () => {
    root.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      if (m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material]
        mats.forEach((mt) => mt.dispose())
      }
    })
  }

  root.rotation.y = Math.PI

  return {
    kind,
    root,
    bob,
    upper,
    head,
    legL,
    legR,
    armL,
    armR,
    setMood,
    updateWalk,
    updateReact,
    setSitting,
    dispose,
  }
}

export function createFaceTextureSet(): Record<FaceMood3D, THREE.CanvasTexture> {
  return {
    soft: faceTexture('soft'),
    curious: faceTexture('curious'),
    happy: faceTexture('happy'),
  }
}
