import {useEffect, useMemo, useRef, useState} from 'react'
import * as THREE from 'three'
import gsap from 'gsap'
import type {MansionRoom, Memory} from '../../config/memories'
import {config} from '../../config/websiteConfig'
import {setMusicPausedForVideo, sfx} from '../../audio'
import {MediaViewer} from '../PhotoViewer/MediaViewer'
import {createCharacter3D, createFaceTextureSet} from './Character3D'
import {buildMansionScene} from './MansionBuilder'
import {buildFrameSlots, JOURNEY_NODES, ROOMS} from './mansionLayout'

interface Props {
  memories: Memory[]
  onContinue: () => void
}

function getRoomAtZ(z: number): (typeof ROOMS)[number] {
  return ROOMS.find((r) => z <= r.zStart && z >= r.zEnd) ?? ROOMS[0]
}

export function MemoryMansion({memories, onContinue}: Props) {
  const host = useRef<HTMLDivElement>(null)
  const tip = useRef<HTMLDivElement>(null)

  const [view, setView] = useState<number | null>(null)
  const [paused, setPaused] = useState(false)
  const [explore, setExplore] = useState(false)
  const [activeRoom, setActiveRoom] = useState<MansionRoom>('main-gallery')
  const [inFinalRoom, setInFinalRoom] = useState(false)
  const [celebrated, setCelebrated] = useState(false)
  const [showHint, setShowHint] = useState(true)
  const [screenPaused, setScreenPaused] = useState(false)
  const [specialOpen, setSpecialOpen] = useState(false)
  const [missingSpecial, setMissingSpecial] = useState<Record<string, boolean>>({})

  const stateRef = useRef({
    paused: false,
    explore: false,
    viewOpen: false,
    celebrated: false,
    screenPaused: false,
  })
  stateRef.current.paused = paused
  stateRef.current.explore = explore
  stateRef.current.viewOpen = view !== null || specialOpen
  stateRef.current.celebrated = celebrated
  stateRef.current.screenPaused = screenPaused

  const openRef = useRef(setView)
  openRef.current = setView

  const apiRef = useRef({
    jumpToRoom: (_room: MansionRoom) => {},
    moveExplore: (_dz: number) => {},
    triggerCelebrate: () => {},
  })

  const slots = useMemo(() => buildFrameSlots(memories), [memories])

  useEffect(() => {
    const viewingVideo = specialOpen || (view !== null && memories[view]?.type === 'video')
    setMusicPausedForVideo(viewingVideo)
    return () => { if (viewingVideo) setMusicPausedForVideo(false) }
  }, [specialOpen, view, memories])

  useEffect(() => {
    const el = host.current
    if (!el) return

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) setPaused(true)

    const isMobile = innerWidth < 700
    const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0d0908)
    scene.fog = new THREE.FogExp2(0x120c0a, 0.018)

    const camera = new THREE.PerspectiveCamera(isMobile ? 62 : 52, 1, 0.1, 140)
    const size = () => {
      const w = el.clientWidth || 1
      const h = el.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.fov = w < h ? 64 : 52
      camera.updateProjectionMatrix()
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(el)

    // Build Mansion + Frames
    const mansion = buildMansionScene(scene, slots, memories)

    // Build 3D Cartoon Boy & Girl
    const faceTex = createFaceTextureSet()
    const boy = createCharacter3D('boy', faceTex)
    const girl = createCharacter3D('girl', faceTex)
    boy.root.position.set(-0.42, 0, JOURNEY_NODES[0].z)
    girl.root.position.set(0.42, 0, JOURNEY_NODES[0].z)
    scene.add(boy.root, girl.root)

    // Warm floating dust motes
    const moteCount = isMobile ? 90 : 180
    const moteGeo = new THREE.BufferGeometry()
    const motePos = new Float32Array(moteCount * 3)
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 9
      motePos[i * 3 + 1] = 0.5 + Math.random() * 5.2
      motePos[i * 3 + 2] = 4 - Math.random() * 118
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3))
    const moteMat = new THREE.PointsMaterial({
      color: 0xffe4a8,
      size: 0.07,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const motes = new THREE.Points(moteGeo, moteMat)
    scene.add(motes)

    // Journey state
    let nodeIdx = 0
    let nodePhase: 'walk' | 'pause' = 'pause'
    let phaseElapsed = 0
    let walkCycle = 0
    let charZ = JOURNEY_NODES[0].z
    let charX = JOURNEY_NODES[0].x
    let seated = false

    // Camera state
    const camPos = new THREE.Vector3(0, 2.35, 5.5)
    const camTarget = new THREE.Vector3(0, 1.85, -3.5)
    let savedCamPos: THREE.Vector3 | null = null
    let savedCamTarget: THREE.Vector3 | null = null
    let focusedFrame = false

    // Explore free-look state
    const explorePos = new THREE.Vector3(0, 1.75, 1.5)
    let exploreYaw = 0 // 0 looks toward -Z
    let explorePitch = 0
    const keys = new Set<string>()

    // Entrance glide
    let entranceAlpha = reduced ? 1 : 0

    const updateCharactersToNode = (idx: number) => {
      const n = JOURNEY_NODES[idx]
      charX = n.x
      charZ = n.z
      boy.root.position.set(charX - 0.42, 0, charZ)
      girl.root.position.set(charX + 0.42, 0, charZ)
      const isFinal = idx === JOURNEY_NODES.length - 1
      seated = isFinal
      boy.setSitting(isFinal)
      girl.setSitting(isFinal)
      boy.setMood('happy')
      girl.setMood(n.mood)
      setInFinalRoom(isFinal)
    }

    const focusOnFrame = (memoryIdx: number, slotId: number) => {
      const f = mansion.frames.find((fr) => fr.slot.slotId === slotId)
      if (!f) {
        openRef.current(memoryIdx)
        return
      }
      if (!focusedFrame) {
        savedCamPos = camPos.clone()
        savedCamTarget = camTarget.clone()
      }
      focusedFrame = true

      // Normal vector from wall into room
      const normalX = f.slot.x < 0 ? 1 : -1
      const targetPos = new THREE.Vector3(f.slot.x + normalX * 2.35, f.slot.y, f.slot.z)
      const targetLook = new THREE.Vector3(f.slot.x, f.slot.y, f.slot.z)

      gsap.to(camPos, {
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        duration: 0.65,
        ease: 'power2.out',
      })
      gsap.to(camTarget, {
        x: targetLook.x,
        y: targetLook.y,
        z: targetLook.z,
        duration: 0.65,
        ease: 'power2.out',
      })
      openRef.current(memoryIdx)
    }

    // Raycasting & Pointer interaction
    const ray = new THREE.Raycaster()
    const ptr = new THREE.Vector2()
    let hoverSlot = -1
    let dragStart: { x: number; y: number; t: number; yaw: number; pitch: number } | null = null

    const pickFrame = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect()
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ptr, camera)
      const hit = ray.intersectObjects(mansion.clickTargets, false)[0]
      if (!hit || hit.distance > 28) return null
      return hit.object.userData as { memoryIndex: number; slotId: number }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (dragStart && stateRef.current.explore) {
        const dx = e.clientX - dragStart.x
        const dy = e.clientY - dragStart.y
        exploreYaw = dragStart.yaw + dx * 0.0042
        explorePitch = Math.max(-0.65, Math.min(0.65, dragStart.pitch + dy * 0.0035))
        return
      }
      if (e.buttons) return
      const hit = pickFrame(e)
      hoverSlot = hit ? hit.slotId : -1
      renderer.domElement.style.cursor = hit ? 'pointer' : stateRef.current.explore ? 'grab' : 'default'
      if (tip.current) {
        const m = hit ? memories[hit.memoryIndex] : null
        const txt = m ? [m.date, m.caption, m.type === 'video' ? '▶ Video' : ''].filter(Boolean).join(' · ') : ''
        tip.current.textContent = txt
        tip.current.style.opacity = txt ? '1' : '0'
        tip.current.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 14}px)`
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      dragStart = { x: e.clientX, y: e.clientY, t: Date.now(), yaw: exploreYaw, pitch: explorePitch }
    }

    const onPointerUp = (e: PointerEvent) => {
      if (dragStart && Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) < 8 && Date.now() - dragStart.t < 500) {
        const hit = pickFrame(e)
        if (hit) focusOnFrame(hit.memoryIndex, hit.slotId)
      }
      dragStart = null
    }

    const onWheel = (e: WheelEvent) => {
      if (!stateRef.current.explore || stateRef.current.viewOpen) return
      e.preventDefault()
      const step = -Math.sign(e.deltaY) * 1.15
      explorePos.z = Math.max(-113, Math.min(4.5, explorePos.z - Math.cos(exploreYaw) * step))
      explorePos.x = Math.max(-2.4, Math.min(2.4, explorePos.x - Math.sin(exploreYaw) * step))
    }

    const onKeyDown = (e: KeyboardEvent) => {
      keys.add(e.key.toLowerCase())
    }
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase())
    }

    const cv = renderer.domElement
    cv.addEventListener('pointermove', onPointerMove)
    cv.addEventListener('pointerdown', onPointerDown)
    cv.addEventListener('pointerup', onPointerUp)
    cv.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    apiRef.current = {
      jumpToRoom: (roomId: MansionRoom) => {
        const targetIdx = JOURNEY_NODES.findIndex((n) => n.room === roomId)
        if (targetIdx >= 0) {
          nodeIdx = targetIdx
          nodePhase = 'walk'
          phaseElapsed = 0
          entranceAlpha = 1
          updateCharactersToNode(targetIdx)
          const r = ROOMS.find((rm) => rm.id === roomId)
          if (r) {
            explorePos.set(0, 1.75, r.zStart - 3)
            exploreYaw = 0
            explorePitch = 0
          }
          setActiveRoom(roomId)
        }
      },
      moveExplore: (dz: number) => {
        explorePos.z = Math.max(-113, Math.min(4.5, explorePos.z + dz))
      },
      triggerCelebrate: () => {
        sfx('sparkle')
        boy.setMood('happy')
        girl.setMood('happy')
        gsap.fromTo(
          [boy.bob.position, girl.bob.position],
          { y: -0.22 },
          { y: -0.04, duration: 0.24, yoyo: true, repeat: 5, ease: 'power1.out' }
        )
        gsap.to(boy.armR.rotation, { x: -1.4, z: 0.3, duration: 0.4 })
        gsap.to(girl.armL.rotation, { x: -1.4, z: -0.3, duration: 0.4 })
      },
    }

    // Main render loop
    const clock = new THREE.Clock()
    let raf = 0

    const tick = () => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, clock.getDelta())
      const elapsed = clock.getElapsedTime()

      // Restore camera when MediaViewer closes
      if (!stateRef.current.viewOpen && focusedFrame && savedCamPos && savedCamTarget) {
        focusedFrame = false
        gsap.to(camPos, {
          x: savedCamPos.x,
          y: savedCamPos.y,
          z: savedCamPos.z,
          duration: 0.6,
          ease: 'power2.inOut',
        })
        gsap.to(camTarget, {
          x: savedCamTarget.x,
          y: savedCamTarget.y,
          z: savedCamTarget.z,
          duration: 0.6,
          ease: 'power2.inOut',
        })
        savedCamPos = null
        savedCamTarget = null
      }

      // Guided character journey
      const curNode = JOURNEY_NODES[nodeIdx]
      if (!stateRef.current.paused && !stateRef.current.viewOpen && !stateRef.current.explore && !reduced) {
        if (entranceAlpha < 1) {
          entranceAlpha = Math.min(1, entranceAlpha + dt * 0.42)
        } else if (nodeIdx < JOURNEY_NODES.length - 1) {
          const nextNode = JOURNEY_NODES[nodeIdx + 1]
          phaseElapsed += dt

          if (nodePhase === 'pause') {
            boy.updateWalk(walkCycle, 0)
            girl.updateWalk(walkCycle, 0)
            boy.updateReact(curNode.lookSide, curNode.pointSide, dt)
            girl.updateReact(curNode.lookSide, 0, dt)

            if (phaseElapsed >= curNode.pauseSec) {
              nodePhase = 'walk'
              phaseElapsed = 0
            }
          } else {
            const dur = Math.max(0.1, nextNode.walkSec)
            const t = Math.min(1, phaseElapsed / dur)
            const easeT = t * t * (3 - 2 * t)
            charX = THREE.MathUtils.lerp(curNode.x, nextNode.x, easeT)
            charZ = THREE.MathUtils.lerp(curNode.z, nextNode.z, easeT)

            boy.root.position.set(charX - 0.42, 0, charZ)
            girl.root.position.set(charX + 0.42, 0, charZ)

            walkCycle += dt * 7.2
            boy.updateWalk(walkCycle, 1)
            girl.updateWalk(walkCycle + 0.35, 1)
            boy.updateReact(0, 0, dt)
            girl.updateReact(0, 0, dt)

            if (t >= 1) {
              nodeIdx++
              nodePhase = 'pause'
              phaseElapsed = 0
              const arrived = JOURNEY_NODES[nodeIdx]
              boy.setMood('happy')
              girl.setMood(arrived.mood)
              if (nodeIdx === JOURNEY_NODES.length - 1) {
                seated = true
                boy.setSitting(true)
                girl.setSitting(true)
                setInFinalRoom(true)
              }
            }
          }
        }
      } else if (!seated) {
        boy.updateWalk(walkCycle, 0)
        girl.updateWalk(walkCycle, 0)
      }

      // Camera positioning
      if (!focusedFrame) {
        if (stateRef.current.explore) {
          // Keyboard WASD / Arrow movement
          const moveSpeed = 5.4 * dt
          let fwd = 0
          let strafe = 0
          if (keys.has('w') || keys.has('arrowup')) fwd += 1
          if (keys.has('s') || keys.has('arrowdown')) fwd -= 1
          if (keys.has('a') || keys.has('arrowleft')) strafe -= 1
          if (keys.has('d') || keys.has('arrowright')) strafe += 1

          if (fwd !== 0 || strafe !== 0) {
            explorePos.z -= (Math.cos(exploreYaw) * fwd + Math.sin(exploreYaw) * strafe) * moveSpeed
            explorePos.x -= (Math.sin(exploreYaw) * fwd - Math.cos(exploreYaw) * strafe) * moveSpeed
            explorePos.z = Math.max(-113, Math.min(4.5, explorePos.z))
            const roomNow = getRoomAtZ(explorePos.z)
            const maxX = roomNow.width * 0.5 - 1.0
            explorePos.x = Math.max(-maxX, Math.min(maxX, explorePos.x))
          }

          camPos.lerp(explorePos, Math.min(1, dt * 8))
          const lookDist = 4
          const desiredTarget = new THREE.Vector3(
            camPos.x - Math.sin(exploreYaw) * lookDist,
            camPos.y + Math.sin(explorePitch) * lookDist,
            camPos.z - Math.cos(exploreYaw) * lookDist
          )
          camTarget.lerp(desiredTarget, Math.min(1, dt * 8))
        } else {
          // Cinematic 3rd-person follow camera
          const activeNode = JOURNEY_NODES[nodeIdx]
          let offX = 0
          let offY = isMobile ? 2.1 : 1.95
          let offZ = isMobile ? 4.8 : 4.1
          let lookY = 1.45
          let lookZ = charZ - 2.6

          if (seated) {
            offX = 0
            offY = 2.05
            offZ = 3.8
            lookY = 2.25
            lookZ = -115.4
          } else if (nodePhase === 'pause' && activeNode.camMode === 'side-right') {
            offX = 1.85
            offY = 1.65
            offZ = 2.6
            lookZ = charZ - 0.8
          } else if (nodePhase === 'pause' && activeNode.camMode === 'side-left') {
            offX = -1.85
            offY = 1.65
            offZ = 2.6
            lookZ = charZ - 0.8
          } else if (activeNode.camMode === 'wide') {
            offY = 2.4
            offZ = 5.0
          }

          const targetCamPos = new THREE.Vector3(charX + offX, offY, charZ + offZ)
          const targetCamLook = new THREE.Vector3(charX, lookY, lookZ)
          const smooth = Math.min(1, dt * 2.6)
          camPos.lerp(targetCamPos, smooth)
          camTarget.lerp(targetCamLook, smooth)
        }
      }

      camera.position.copy(camPos)
      camera.lookAt(camTarget)

      // Update active room indicator & lazy-load nearby frames
      const currentRoom = getRoomAtZ(camera.position.z)
      setActiveRoom((prev) => (prev === currentRoom.id ? prev : currentRoom.id))
      mansion.updateVisibleFrames(camera.position.z, elapsed, hoverSlot)
      mansion.updateVideoScreen(elapsed, camera.position.z < -66 && camera.position.z > -104 && !reduced)
      if (camera.position.z < -84) {
        mansion.updateTheaterScreen(elapsed, stateRef.current.screenPaused || reduced)
      }

      if (!reduced) {
        motes.position.y = Math.sin(elapsed * 0.4) * 0.12
      }

      renderer.render(scene, camera)
    }

    tick()
    const ht = setTimeout(() => setShowHint(false), 9500)

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(ht)
      ro.disconnect()
      gsap.killTweensOf(camPos)
      gsap.killTweensOf(camTarget)
      cv.removeEventListener('pointermove', onPointerMove)
      cv.removeEventListener('pointerdown', onPointerDown)
      cv.removeEventListener('pointerup', onPointerUp)
      cv.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)

      mansion.dispose()
      boy.dispose()
      girl.dispose()
      Object.values(faceTex).forEach((t) => t.dispose())
      moteGeo.dispose()
      moteMat.dispose()
      renderer.dispose()
      cv.remove()
    }
  }, [memories, slots])

  const currentRoomMeta = ROOMS.find((r) => r.id === activeRoom) ?? ROOMS[0]

  const handleCelebrate = () => {
    setCelebrated(true)
    apiRef.current.triggerCelebrate()
  }

  return (
    <div className="mansion">
      <div ref={host} className="mansion-canvas" />
      <div ref={tip} className="tip" />

      {/* Current Wing Banner (hidden in Final Hall so top stays clean) */}
      {!inFinalRoom && (
        <div className="mansion-room-badge" aria-live="polite">
          <span className="mansion-room-name">{currentRoomMeta.name}</span>
          <span className="mansion-room-sub">{currentRoomMeta.subtitle}</span>
        </div>
      )}

      {showHint && <p className="hint mansion-hint">{config.hint}</p>}
      {memories.length === 0 && <p className="hint empty">{config.emptyHint}</p>}

      {/* Mobile Explore D-pad when in Explore mode */}
      {explore && (
        <div className="explore-pad" aria-label="Move through mansion">
          <button className="btn white" onClick={() => apiRef.current.moveExplore(-2.5)}>
            ▲ Forward
          </button>
          <button className="btn white" onClick={() => apiRef.current.moveExplore(2.5)}>
            ▼ Back
          </button>
        </div>
      )}

      {/* Final Room Apology Sanctuary Card & TV Remote */}
      {inFinalRoom && !explore && view === null && !specialOpen && (
        <div className="mansion-final-overlay">
          <div className="card mansion-final-card">
            {config.mansionMessage.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
            {!celebrated ? (
              <button className="btn" onClick={handleCelebrate}>
                {config.mansionButton}
              </button>
            ) : (
              <div className="mansion-celebrated">
                <p className="after">{config.mansionAfterButton}</p>
                <button className="btn white" onClick={onContinue}>
                  Her Garden ›
                </button>
              </div>
            )}
          </div>

          <div className="mansion-remote" aria-label="Theater Remote Control">
            <span className="remote-label">Remote</span>
            <button className="remote-btn special" onClick={() => setSpecialOpen(true)}>
              🎬 Special Video
            </button>
            <button className="remote-btn" onClick={() => setScreenPaused((s) => !s)}>
              {screenPaused ? '▶ Roll Screen' : '❚❚ Pause Screen'}
            </button>
          </div>
        </div>
      )}

      {/* Single-Box Portrait Special Video Modal (triggered from Remote) */}
      {specialOpen && (() => {
        const sv = config.specialVideos[0]
        const base = import.meta.env.BASE_URL
        const src = base + sv.src.replace(/^\/+/, '')
        const isMissing = missingSpecial[sv.id]
        return (
          <div className="viewer" role="dialog" aria-modal="true" aria-label="Special Video" onClick={() => setSpecialOpen(false)}>
            <div className="special-single-box" onClick={(e) => e.stopPropagation()}>
              <button className="special-single-close" aria-label="Close" onClick={() => setSpecialOpen(false)}>
                ✕
              </button>
              {!isMissing ? (
                <video
                  src={src}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                  onError={() => setMissingSpecial((prev) => ({ ...prev, [sv.id]: true }))}
                />
              ) : (
                <div className="special-placeholder">
                  <span className="special-icon">🎬</span>
                  <strong>{sv.title}</strong>
                  <span>Portrait video slot (9:16)</span>
                  <code>public/{sv.src}</code>
                </div>
              )}
            </div>
          </div>
        )
      })()}

      {/* Bottom Controls & Room Quick-Jump */}
      <div className="mansion-hud">
        <div className="mansion-rooms" role="tablist" aria-label="Mansion wings">
          {ROOMS.map((r) => (
            <button
              key={r.id}
              className={activeRoom === r.id ? 'on' : ''}
              onClick={() => apiRef.current.jumpToRoom(r.id)}
            >
              {r.name.replace(/^The /, '')}
            </button>
          ))}
        </div>

        <div className="mansion-actions">
          {!explore && (
            <button className="btn white" onClick={() => setPaused((p) => !p)}>
              {paused ? '▶ Resume Walk' : '❚❚ Pause Walk'}
            </button>
          )}
          <button
            className="btn white"
            onClick={() => {
              setExplore((e) => !e)
              setShowHint(false)
            }}
          >
            {explore ? 'Follow Couple' : 'Explore Freely'}
          </button>
          <button className="btn" onClick={onContinue}>
            Her Garden ›
          </button>
        </div>
      </div>

      {view !== null && (
        <MediaViewer
          items={memories}
          index={view}
          onIndex={setView}
          onClose={() => setView(null)}
        />
      )}
    </div>
  )
}
