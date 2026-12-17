import * as THREE from 'three'
import type {Memory} from '../../config/memories'
import {ROOMS, type FrameSlot, type FrameStyle} from './mansionLayout'
import {
  darkWallTexture,
  playBadgeTexture,
  rugTexture,
  sunsetWindowTexture,
  woodFloorTexture,
} from './proceduralTextures'

export interface FrameHandle {
  slot: FrameSlot
  memory: Memory
  group: THREE.Group
  photoMesh: THREE.Mesh
  photoMat: THREE.MeshStandardMaterial
  frameMesh: THREE.Mesh
  matMesh: THREE.Mesh
  badgeMesh?: THREE.Mesh
  badgeMat?: THREE.MeshBasicMaterial
  state: 'unloaded' | 'loading' | 'loaded' | 'error'
  aspect: number
  hover: number
}

const FRAME_COLORS: Record<FrameStyle, { color: number; metalness: number; roughness: number }> = {
  ebony: { color: 0x161210, metalness: 0.15, roughness: 0.55 },
  walnut: { color: 0x4d2e1b, metalness: 0.1, roughness: 0.45 },
  gold: { color: 0xc99c42, metalness: 0.72, roughness: 0.32 },
  cream: { color: 0xe6dcc8, metalness: 0.05, roughness: 0.65 },
}

export function buildMansionScene(
  scene: THREE.Scene,
  slots: FrameSlot[],
  memories: Memory[]
) {
  const mansionGroup = new THREE.Group()
  scene.add(mansionGroup)

  const disposables: Array<{ dispose: () => void }> = []
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item)
    return item
  }

  // Shared procedural textures
  const floorTex = track(woodFloorTexture())
  const wallTex = track(darkWallTexture())
  const rugTex = track(rugTexture())
  const badgeTex = track(playBadgeTexture())
  const windowTex = track(sunsetWindowTexture())

  // Shared architectural materials
  const floorMat = track(
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.38, metalness: 0.08 })
  )
  const wallMat = track(
    new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85, metalness: 0.04 })
  )
  const wainscotMat = track(
    new THREE.MeshStandardMaterial({ color: 0x261811, roughness: 0.6, metalness: 0.06 })
  )
  const ceilingMat = track(
    new THREE.MeshStandardMaterial({ color: 0x140f0e, roughness: 0.88, metalness: 0.04 })
  )
  const trimGoldMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc89b48, roughness: 0.35, metalness: 0.68 })
  )
  const pillarMat = track(
    new THREE.MeshStandardMaterial({ color: 0x35251c, roughness: 0.55, metalness: 0.08 })
  )
  const bulbMat = track(
    new THREE.MeshBasicMaterial({ color: 0xffe4a8 })
  )
  const velvetMat = track(
    new THREE.MeshStandardMaterial({ color: 0x6b1d28, roughness: 0.85, metalness: 0.02 })
  )
  const rugMat = track(
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.9, metalness: 0.02 })
  )

  // Shared unit geometries
  const boxGeo = track(new THREE.BoxGeometry(1, 1, 1))
  const planeGeo = track(new THREE.PlaneGeometry(1, 1))
  const cylGeo = track(new THREE.CylinderGeometry(1, 1, 1, 14))
  const sphereGeo = track(new THREE.SphereGeometry(1, 12, 10))

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    receiveShadow = false
  ) => {
    const m = new THREE.Mesh(boxGeo, mat)
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    m.receiveShadow = receiveShadow
    mansionGroup.add(m)
    return m
  }

  // Entrance Vestibule (z = 6 to z = 2) with grand double wooden doors at z = 6
  addBox(8.4, 0.2, 4.4, 0, -0.1, 4, floorMat, true)
  addBox(8.4, 0.2, 4.4, 0, 6.5, 4, ceilingMat)
  addBox(0.3, 6.6, 4.4, -4.2, 3.2, 4, wallMat)
  addBox(0.3, 6.6, 4.4, 4.2, 3.2, 4, wallMat)
  // Grand Entrance Doors (slightly ajar feel / ornate panels behind camera)
  addBox(8.4, 6.6, 0.4, 0, 3.2, 6.1, wainscotMat)
  addBox(1.8, 4.6, 0.14, -1.0, 2.3, 5.85, pillarMat)
  addBox(1.8, 4.6, 0.14, 1.0, 2.3, 5.85, pillarMat)
  addBox(0.12, 0.45, 0.18, -0.25, 2.2, 5.78, trimGoldMat)
  addBox(0.12, 0.45, 0.18, 0.25, 2.2, 5.78, trimGoldMat)

  // Helper: Build a chandelier
  const addChandelier = (x: number, y: number, z: number, scale = 1) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    g.scale.setScalar(scale)

    const rod = new THREE.Mesh(cylGeo, trimGoldMat)
    rod.scale.set(0.04, 1.1, 0.04)
    rod.position.y = -0.55
    g.add(rod)

    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.65, 0.035, 8, 24)), trimGoldMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = -1.05
    g.add(ring)

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const bulb = new THREE.Mesh(sphereGeo, bulbMat)
      bulb.scale.setScalar(0.075)
      bulb.position.set(Math.cos(a) * 0.65, -0.96, Math.sin(a) * 0.65)
      g.add(bulb)
    }
    mansionGroup.add(g)
  }

  // Helper: Build an arched doorway partition between rooms
  const addArchway = (z: number, outerW: number, outerH: number, openW: number, openH: number) => {
    const sideW = (outerW - openW) / 2
    if (sideW > 0.1) {
      addBox(sideW, outerH, 0.55, -(openW / 2 + sideW / 2), outerH / 2, z, wallMat)
      addBox(sideW, outerH, 0.55, openW / 2 + sideW / 2, outerH / 2, z, wallMat)
    }
    const topH = outerH - openH
    if (topH > 0.1) {
      addBox(openW + 0.4, topH, 0.55, 0, openH + topH / 2, z, wallMat)
    }
    // Ornate wood/gold door frame trim
    addBox(0.28, openH, 0.68, -openW / 2, openH / 2, z, pillarMat)
    addBox(0.28, openH, 0.68, openW / 2, openH / 2, z, pillarMat)
    addBox(openW + 0.56, 0.28, 0.72, 0, openH + 0.1, z, trimGoldMat)
  }

  // Build each of the 5 rooms
  ROOMS.forEach((room, idx) => {
    const len = room.zStart - room.zEnd
    const midZ = (room.zStart + room.zEnd) / 2
    const halfW = room.width / 2

    // Floor & Ceiling
    addBox(room.width + 0.4, 0.2, len, 0, -0.1, midZ, floorMat, true)
    addBox(room.width + 0.4, 0.25, len, 0, room.height + 0.12, midZ, ceilingMat)

    // Left & Right Walls
    addBox(0.24, room.height, len, -halfW - 0.12, room.height / 2, midZ, wallMat, true)
    addBox(0.24, room.height, len, halfW + 0.12, room.height / 2, midZ, wallMat, true)

    // Lower Wainscoting + Dado Rail + Crown Molding
    addBox(0.06, 0.85, len, -halfW + 0.02, 0.425, midZ, wainscotMat)
    addBox(0.06, 0.85, len, halfW - 0.02, 0.425, midZ, wainscotMat)
    addBox(0.09, 0.08, len, -halfW + 0.03, 0.88, midZ, trimGoldMat)
    addBox(0.09, 0.08, len, halfW - 0.03, 0.88, midZ, trimGoldMat)
    addBox(0.14, 0.18, len, -halfW + 0.05, room.height - 0.09, midZ, wainscotMat)
    addBox(0.14, 0.18, len, halfW - 0.05, room.height - 0.09, midZ, wainscotMat)

    // Ceiling Beams
    for (let bz = room.zStart - 3; bz > room.zEnd + 2; bz -= 5.5) {
      addBox(room.width, 0.22, 0.28, 0, room.height - 0.1, bz, wainscotMat)
    }

    // Chandeliers
    const chandStep = room.id === 'memory-corridor' ? 9 : 8.5
    for (let cz = room.zStart - 4.5; cz > room.zEnd + 3; cz -= chandStep) {
      addChandelier(0, room.height, cz, room.id === 'memory-corridor' ? 0.72 : 1.05)
    }

    // Connecting Archway at room entrance
    if (idx === 0) {
      addArchway(room.zStart, room.width + 0.6, room.height, 4.4, 4.8)
    } else {
      const prev = ROOMS[idx - 1]
      const maxW = Math.max(room.width, prev.width)
      const maxH = Math.max(room.height, prev.height)
      addArchway(room.zStart, maxW + 0.6, maxH + 0.4, 3.8, 4.3)
    }
  })

  // Decorative Pillars in Main Gallery & Special Moments Room
  const addPillar = (x: number, z: number, h: number) => {
    const shaft = new THREE.Mesh(cylGeo, pillarMat)
    shaft.scale.set(0.24, h, 0.24)
    shaft.position.set(x, h / 2, z)
    shaft.castShadow = true
    mansionGroup.add(shaft)
    addBox(0.66, 0.35, 0.66, x, 0.175, z, wainscotMat)
    addBox(0.66, 0.26, 0.66, x, h - 0.13, z, trimGoldMat)
  }

  for (const pz of [-3, -9, -15, -21]) {
    addPillar(-4.45, pz, 6.6)
    addPillar(4.45, pz, 6.6)
  }
  for (const pz of [-61, -75]) {
    addPillar(-5.7, pz, 7.2)
    addPillar(5.7, pz, 7.2)
  }

  // Runners & Rugs
  const mainRunner = new THREE.Mesh(planeGeo, rugMat)
  mainRunner.rotation.x = -Math.PI / 2
  mainRunner.scale.set(2.8, 22, 1)
  mainRunner.position.set(0, 0.008, -11)
  mainRunner.receiveShadow = true
  mansionGroup.add(mainRunner)

  const specialRug = new THREE.Mesh(planeGeo, rugMat)
  specialRug.rotation.x = -Math.PI / 2
  specialRug.scale.set(6.8, 13.5, 1)
  specialRug.position.set(0, 0.008, -68)
  specialRug.receiveShadow = true
  mansionGroup.add(specialRug)

  // Area 4: Video Theatre — Plush Velvet Seating & Feature Cinema Screen
  for (const sx of [-3.3, 3.3]) {
    for (const sz of [-82, -86.5, -91]) {
      addBox(1.8, 0.45, 0.85, sx, 0.225, sz, velvetMat)
      addBox(1.8, 0.72, 0.22, sx, 0.65, sz + 0.32, velvetMat)
    }
  }
  // Ornate Cinema Screen Frame on left alcove wall (z = -87)
  addBox(0.18, 3.2, 5.2, -5.45, 2.75, -87, trimGoldMat)
  addBox(0.22, 2.85, 4.8, -5.41, 2.75, -87, track(new THREE.MeshBasicMaterial({ color: 0x0b0d14 })))
  const videoScreenMat = track(new THREE.MeshBasicMaterial({ color: 0x101420 }))
  const videoScreenMesh = new THREE.Mesh(planeGeo, videoScreenMat)
  videoScreenMesh.rotation.y = Math.PI / 2
  videoScreenMesh.scale.set(4.6, 2.7, 1)
  videoScreenMesh.position.set(-5.28, 2.75, -87)
  mansionGroup.add(videoScreenMesh)

  // Area 5: Final Hall — Golden Window, Theater Screen, Loveseat, Flowers
  addBox(12.6, 6.8, 0.35, 0, 3.3, -116.1, wallMat)
  const winMesh = new THREE.Mesh(
    planeGeo,
    track(new THREE.MeshBasicMaterial({ map: windowTex }))
  )
  winMesh.scale.set(8.6, 5.4, 1)
  winMesh.position.set(0, 3.25, -115.88)
  mansionGroup.add(winMesh)

  // Grand Theater Screen in front of the Final Hall couch (z = -115.4)
  addBox(6.8, 4.1, 0.14, 0, 3.15, -115.52, wainscotMat)
  addBox(6.55, 3.85, 0.16, 0, 3.15, -115.48, trimGoldMat)
  const theaterScreenMat = track(
    new THREE.MeshBasicMaterial({ color: 0x161210 })
  )
  const theaterScreenMesh = new THREE.Mesh(planeGeo, theaterScreenMat)
  theaterScreenMesh.scale.set(6.2, 3.55, 1)
  theaterScreenMesh.position.set(0, 3.15, -115.38)
  mansionGroup.add(theaterScreenMesh)

  const finalRug = new THREE.Mesh(planeGeo, rugMat)
  finalRug.rotation.x = -Math.PI / 2
  finalRug.scale.set(6.2, 11, 1)
  finalRug.position.set(0, 0.008, -108)
  finalRug.receiveShadow = true
  mansionGroup.add(finalRug)

  // Comfortable Loveseat at z = -110.2
  addBox(2.4, 0.42, 0.95, 0, 0.26, -110.2, velvetMat)
  addBox(2.4, 0.75, 0.24, 0, 0.72, -110.58, velvetMat)
  addBox(0.24, 0.62, 0.95, -1.12, 0.48, -110.2, wainscotMat)
  addBox(0.24, 0.62, 0.95, 1.12, 0.48, -110.2, wainscotMat)

  // Decorative 3D Flower Planters flanking the Final Hall
  const potMat = track(new THREE.MeshStandardMaterial({ color: 0x8b5a3c, roughness: 0.65 }))
  const leafMat = track(new THREE.MeshStandardMaterial({ color: 0x2f8f46, roughness: 0.7 }))
  const flowerColors = [0xffd23f, 0xff8a6b, 0xfff0c2, 0xf7a8b8].map((c) =>
    track(new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }))
  )

  for (const [fx, fz] of [
    [-2.4, -110.5],
    [2.4, -110.5],
    [-3.6, -114.2],
    [3.6, -114.2],
    [-3.6, -99.5],
    [3.6, -99.5],
  ]) {
    const pot = new THREE.Mesh(cylGeo, potMat)
    pot.scale.set(0.32, 0.55, 0.32)
    pot.position.set(fx, 0.275, fz)
    mansionGroup.add(pot)

    const bush = new THREE.Mesh(sphereGeo, leafMat)
    bush.scale.set(0.42, 0.38, 0.42)
    bush.position.set(fx, 0.75, fz)
    mansionGroup.add(bush)

    for (let b = 0; b < 5; b++) {
      const a = (b / 5) * Math.PI * 2
      const bloom = new THREE.Mesh(sphereGeo, flowerColors[b % flowerColors.length])
      bloom.scale.setScalar(0.11)
      bloom.position.set(fx + Math.cos(a) * 0.26, 0.88 + (b % 2) * 0.1, fz + Math.sin(a) * 0.26)
      mansionGroup.add(bloom)
    }
  }

  // Lighting (warm, cinematic, performance-conscious)
  scene.add(new THREE.HemisphereLight(0xffe6c7, 0x241712, 0.75))
  const dirLight = new THREE.DirectionalLight(0xffdfb0, 0.65)
  dirLight.position.set(4, 10, 6)
  scene.add(dirLight)

  // Key warm chandelier point lights spaced along the mansion
  const lightPositions: Array<[number, number, number, number, number]> = [
    [0, 5.2, 1, 0xffd296, 18],
    [0, 5.2, -10, 0xffd296, 22],
    [0, 5.2, -21, 0xffd296, 20],
    [0, 4.3, -33, 0xffcb85, 18],
    [0, 4.3, -48, 0xffcb85, 18],
    [0, 5.8, -67, 0xffd89e, 26],
    [0, 5.2, -87, 0xffc980, 22],
    [0, 5.4, -106, 0xffe4a8, 28],
    [0, 3.6, -114, 0xffcf70, 26],
  ]
  lightPositions.forEach(([lx, ly, lz, col, intensity]) => {
    const pt = new THREE.PointLight(col, intensity, 28, 1.55)
    pt.position.set(lx, ly, lz)
    mansionGroup.add(pt)
  })

  // Build physical 3D photo/video frames from slots
  const frameMats: Record<FrameStyle, THREE.MeshStandardMaterial> = {
    ebony: track(new THREE.MeshStandardMaterial(FRAME_COLORS.ebony)),
    walnut: track(new THREE.MeshStandardMaterial(FRAME_COLORS.walnut)),
    gold: track(new THREE.MeshStandardMaterial(FRAME_COLORS.gold)),
    cream: track(new THREE.MeshStandardMaterial(FRAME_COLORS.cream)),
  }
  const matBoardMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf4ede1, roughness: 0.9 })
  )

  const frames: FrameHandle[] = []
  const clickTargets: THREE.Object3D[] = []

  slots.forEach((slot) => {
    const memory = memories[slot.memoryIndex]
    if (!memory) return

    const g = new THREE.Group()
    g.position.set(slot.x, slot.y, slot.z)
    g.rotation.y = slot.rotY
    g.userData = { memoryIndex: slot.memoryIndex, slotId: slot.slotId }

    const initW = slot.maxW
    const initH = slot.maxH

    const frameMesh = new THREE.Mesh(boxGeo, frameMats[slot.style])
    frameMesh.scale.set(initW + 0.14, initH + 0.14, 0.05)
    g.add(frameMesh)

    const matMesh = new THREE.Mesh(boxGeo, matBoardMat)
    matMesh.scale.set(initW + 0.06, initH + 0.06, 0.056)
    g.add(matMesh)

    const photoMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x2a201c,
        roughness: 0.42,
        metalness: 0.05,
      })
    )
    const photoMesh = new THREE.Mesh(planeGeo, photoMat)
    photoMesh.scale.set(initW, initH, 1)
    photoMesh.position.z = 0.032
    photoMesh.userData = { memoryIndex: slot.memoryIndex, slotId: slot.slotId }
    g.add(photoMesh)
    clickTargets.push(photoMesh)

    let badgeMesh: THREE.Mesh | undefined
    let badgeMat: THREE.MeshBasicMaterial | undefined
    if (memory.type === 'video') {
      badgeMat = track(
        new THREE.MeshBasicMaterial({
          map: badgeTex,
          transparent: true,
          opacity: 0.95,
        })
      )
      badgeMesh = new THREE.Mesh(planeGeo, badgeMat)
      badgeMesh.scale.set(0.36, 0.36, 1)
      badgeMesh.position.z = 0.042
      g.add(badgeMesh)
    }

    mansionGroup.add(g)
    frames.push({
      slot,
      memory,
      group: g,
      photoMesh,
      photoMat,
      frameMesh,
      matMesh,
      badgeMesh,
      badgeMat,
      state: 'unloaded',
      aspect: initW / initH,
      hover: 0,
    })
  })

  // Texture Cache & Lazy Loader (never loads all original photos at once)
  const loader = new THREE.TextureLoader()
  const texCache = new Map<string, THREE.Texture>()
  const loadingUrls = new Map<string, Array<(tex: THREE.Texture | null) => void>>()
  let activeLoads = 0

  const applyTextureToFrame = (f: FrameHandle, tex: THREE.Texture) => {
    const img = tex.image as { width?: number; height?: number } | undefined
    const aspect = img && img.width && img.height ? img.width / img.height : 1
    f.aspect = aspect

    // Preserve exact original aspect ratio without cropping
    let w = f.slot.maxW
    let h = w / aspect
    if (h > f.slot.maxH) {
      h = f.slot.maxH
      w = h * aspect
    }

    f.photoMesh.scale.set(w, h, 1)
    f.matMesh.scale.set(w + 0.055, h + 0.055, 0.056)
    f.frameMesh.scale.set(w + 0.13, h + 0.13, 0.05)

    f.photoMat.map = tex
    f.photoMat.color.setHex(0xffffff)
    f.photoMat.needsUpdate = true
    f.state = 'loaded'
  }

  const requestTexture = (f: FrameHandle) => {
    const url = f.memory.thumb ?? f.memory.poster ?? (f.memory.type === 'photo' ? f.memory.src : '')
    if (!url) {
      f.state = 'error'
      return
    }
    const cached = texCache.get(url)
    if (cached) {
      applyTextureToFrame(f, cached)
      return
    }
    f.state = 'loading'
    const cbs = loadingUrls.get(url)
    if (cbs) {
      cbs.push((tex) => {
        if (tex) applyTextureToFrame(f, tex)
        else f.state = 'error'
      })
      return
    }

    if (activeLoads >= 6) {
      f.state = 'unloaded'
      return
    }

    activeLoads++
    loadingUrls.set(url, [
      (tex) => {
        if (tex) applyTextureToFrame(f, tex)
        else f.state = 'error'
      },
    ])

    loader.load(
      url,
      (tex) => {
        activeLoads--
        tex.colorSpace = THREE.SRGBColorSpace
        tex.minFilter = THREE.LinearMipmapLinearFilter
        tex.generateMipmaps = true
        texCache.set(url, tex)
        const waiters = loadingUrls.get(url) ?? []
        loadingUrls.delete(url)
        waiters.forEach((fn) => fn(tex))
      },
      undefined,
      () => {
        activeLoads--
        const waiters = loadingUrls.get(url) ?? []
        loadingUrls.delete(url)
        waiters.forEach((fn) => fn(null))
      }
    )
  }

  const updateVisibleFrames = (focusZ: number, time: number, hoverSlotId: number) => {
    for (const f of frames) {
      const dist = Math.abs(f.slot.z - focusZ)
      if (dist < 34 && f.state === 'unloaded') {
        requestTexture(f)
      }
      // Subtle hover scale & video badge pulse
      const targetHover = f.slot.slotId === hoverSlotId ? 1 : 0
      f.hover += (targetHover - f.hover) * 0.16
      const s = 1 + f.hover * 0.06
      f.group.scale.setScalar(s)

      if (f.badgeMesh && f.badgeMat) {
        const pulse = 0.9 + Math.sin(time * 3.2 + f.slot.slotId) * 0.1
        f.badgeMesh.scale.setScalar(0.36 * pulse)
        f.badgeMat.opacity = 0.85 + Math.sin(time * 3.2 + f.slot.slotId) * 0.15
      }
    }
  }

  // Rolling Theater Screen state (cycles through ALL photos in a shuffled continuous loop)
  const photoMemories = memories.filter((m) => m.type === 'photo')
  for (let i = photoMemories.length - 1; i > 0; i--) {
    const x = Math.sin(i * 91.7 + 17.3) * 43758.5453
    const j = Math.floor((x - Math.floor(x)) * (i + 1))
    ;[photoMemories[i], photoMemories[j]] = [photoMemories[j], photoMemories[i]]
  }
  let theaterIdx = -1
  let lastTheaterSwitch = -99

  const updateTheaterScreen = (time: number, paused: boolean) => {
    if (paused || photoMemories.length === 0) return
    if (time - lastTheaterSwitch < 1.35 && theaterIdx >= 0) return
    lastTheaterSwitch = time
    theaterIdx = (theaterIdx + 1) % photoMemories.length
    const m = photoMemories[theaterIdx]
    const url = m.thumb ?? m.src
    const cached = texCache.get(url)
    const applyTheaterTex = (tex: THREE.Texture) => {
      const img = tex.image as { width?: number; height?: number } | undefined
      const aspect = img && img.width && img.height ? img.width / img.height : 1.5
      let w = 6.2
      let h = w / aspect
      if (h > 3.55) {
        h = 3.55
        w = h * aspect
      }
      theaterScreenMesh.scale.set(w, h, 1)
      theaterScreenMat.map = tex
      theaterScreenMat.color.setHex(0xffffff)
      theaterScreenMat.needsUpdate = true
    }

    if (cached) {
      applyTheaterTex(cached)
    } else {
      loader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace
          texCache.set(url, tex)
          applyTheaterTex(tex)
        },
        undefined,
        () => {}
      )
    }
  }

  // Video Theatre Big Screen: plays 2-second clips from random timestamps of videos
  const videoMemories = memories.filter((m) => m.type === 'video')
  for (let i = videoMemories.length - 1; i > 0; i--) {
    const x = Math.sin(i * 73.1 + 41.9) * 43758.5453
    const j = Math.floor((x - Math.floor(x)) * (i + 1))
    ;[videoMemories[i], videoMemories[j]] = [videoMemories[j], videoMemories[i]]
  }
  const theatreVid = document.createElement('video')
  theatreVid.muted = true
  theatreVid.playsInline = true
  theatreVid.preload = 'metadata'
  const videoTex = track(new THREE.VideoTexture(theatreVid))
  videoTex.colorSpace = THREE.SRGBColorSpace

  let vidIdx = -1
  let clipSwitchAt = -99
  let vidLoading = false

  const loadNextRandomClip = (time: number) => {
    if (videoMemories.length === 0 || vidLoading) return
    vidLoading = true
    vidIdx = (vidIdx + 1) % videoMemories.length
    const vm = videoMemories[vidIdx]
    clipSwitchAt = time

    theatreVid.onloadedmetadata = () => {
      vidLoading = false
      const dur = Number.isFinite(theatreVid.duration) ? theatreVid.duration : 0
      const startAt = dur > 2.4 ? Math.random() * (dur - 2.2) : 0
      theatreVid.currentTime = startAt

      const vw = theatreVid.videoWidth || 16
      const vh = theatreVid.videoHeight || 9
      const aspect = vw / vh
      let w = 4.6
      let h = w / aspect
      if (h > 2.7) {
        h = 2.7
        w = h * aspect
      }
      videoScreenMesh.scale.set(w, h, 1)
      videoScreenMat.map = videoTex
      videoScreenMat.color.setHex(0xffffff)
      videoScreenMat.needsUpdate = true
      clipSwitchAt = time
      void theatreVid.play().catch(() => {})
    }

    theatreVid.onerror = () => {
      vidLoading = false
      clipSwitchAt = time - 1.7 // advance quickly on error
    }

    theatreVid.src = vm.src
    theatreVid.load()
  }

  const updateVideoScreen = (time: number, active: boolean) => {
    if (!active || videoMemories.length === 0) {
      if (!theatreVid.paused) theatreVid.pause()
      return
    }
    if (vidIdx === -1 || (!vidLoading && time - clipSwitchAt >= 2.0)) {
      loadNextRandomClip(time)
    }
  }

  const dispose = () => {
    theatreVid.pause()
    theatreVid.removeAttribute('src')
    theatreVid.load()
    texCache.forEach((t) => t.dispose())
    texCache.clear()
    disposables.forEach((d) => d.dispose())
    mansionGroup.clear()
  }

  return {
    mansionGroup,
    frames,
    clickTargets,
    updateVisibleFrames,
    updateTheaterScreen,
    updateVideoScreen,
    dispose,
  }
}
