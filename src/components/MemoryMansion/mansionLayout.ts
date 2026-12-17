import type {MansionRoom, Memory} from '../../config/memories'

export interface RoomDef {
  id: MansionRoom
  name: string
  subtitle: string
  zStart: number
  zEnd: number
  width: number
  height: number
  warmth: number // 0..1 lighting warmth
}

export const ROOMS: RoomDef[] = [
  {
    id: 'main-gallery',
    name: 'The Main Gallery',
    subtitle: 'Where our story begins',
    zStart: 2,
    zEnd: -24,
    width: 10.4,
    height: 6.6,
    warmth: 0.45,
  },
  {
    id: 'memory-corridor',
    name: 'The Memory Corridor',
    subtitle: 'Every little moment along the way',
    zStart: -24,
    zEnd: -58,
    width: 6.4,
    height: 5.2,
    warmth: 0.4,
  },
  {
    id: 'special-moments',
    name: 'Special Moments Room',
    subtitle: 'Favorites we hold closest',
    zStart: -58,
    zEnd: -78,
    width: 13.6,
    height: 7.2,
    warmth: 0.6,
  },
  {
    id: 'video-theatre',
    name: 'The Video Theatre',
    subtitle: 'Moving memories in motion',
    zStart: -78,
    zEnd: -96,
    width: 11.2,
    height: 6.4,
    warmth: 0.5,
  },
  {
    id: 'final-hall',
    name: 'The Final Hall',
    subtitle: 'A quiet place for us',
    zStart: -96,
    zEnd: -116,
    width: 12.0,
    height: 6.6,
    warmth: 1.0,
  },
]

export type FrameStyle = 'walnut' | 'gold' | 'ebony' | 'cream'

export interface FrameSlot {
  slotId: number
  room: MansionRoom
  x: number
  y: number
  z: number
  rotY: number
  maxW: number
  maxH: number
  style: FrameStyle
  isFeature: boolean
  memoryIndex: number
}

export interface JourneyNode {
  x: number
  z: number
  walkSec: number
  pauseSec: number
  lookSide: -1 | 0 | 1 // -1 = left wall, 1 = right wall, 0 = forward / each other
  pointSide: -1 | 0 | 1
  camMode: 'behind' | 'side-left' | 'side-right' | 'wide'
  mood: 'soft' | 'curious' | 'happy'
  room: MansionRoom
}

export const JOURNEY_NODES: JourneyNode[] = [
  // Grand Entrance glide -> Main Gallery
  { x: 0, z: 3.5, walkSec: 0, pauseSec: 0.4, lookSide: 0, pointSide: 0, camMode: 'behind', mood: 'soft', room: 'main-gallery' },
  { x: 0, z: -4.5, walkSec: 4.2, pauseSec: 2.2, lookSide: -1, pointSide: -1, camMode: 'side-right', mood: 'curious', room: 'main-gallery' },
  { x: 0, z: -13.5, walkSec: 4.4, pauseSec: 2.4, lookSide: 1, pointSide: 1, camMode: 'side-left', mood: 'curious', room: 'main-gallery' },
  { x: 0, z: -22.5, walkSec: 4.2, pauseSec: 0.6, lookSide: 0, pointSide: 0, camMode: 'behind', mood: 'soft', room: 'main-gallery' },

  // Memory Corridor (dense salon walls)
  { x: 0, z: -31.0, walkSec: 4.2, pauseSec: 2.2, lookSide: -1, pointSide: -1, camMode: 'side-right', mood: 'happy', room: 'memory-corridor' },
  { x: 0, z: -42.0, walkSec: 5.0, pauseSec: 2.4, lookSide: 1, pointSide: 1, camMode: 'behind', mood: 'happy', room: 'memory-corridor' },
  { x: 0, z: -53.5, walkSec: 5.2, pauseSec: 1.4, lookSide: 0, pointSide: 0, camMode: 'behind', mood: 'happy', room: 'memory-corridor' },

  // Special Moments Room
  { x: 0, z: -64.0, walkSec: 4.8, pauseSec: 2.8, lookSide: -1, pointSide: -1, camMode: 'wide', mood: 'happy', room: 'special-moments' },
  { x: 0, z: -72.5, walkSec: 4.0, pauseSec: 2.6, lookSide: 1, pointSide: 1, camMode: 'side-left', mood: 'happy', room: 'special-moments' },

  // Video Theatre
  { x: 0, z: -83.5, walkSec: 5.0, pauseSec: 2.8, lookSide: -1, pointSide: 0, camMode: 'wide', mood: 'happy', room: 'video-theatre' },
  { x: 0, z: -91.5, walkSec: 3.8, pauseSec: 1.5, lookSide: 1, pointSide: 1, camMode: 'behind', mood: 'happy', room: 'video-theatre' },

  // Final Hall -> Seating area
  { x: 0, z: -102.0, walkSec: 4.8, pauseSec: 1.2, lookSide: 0, pointSide: 0, camMode: 'behind', mood: 'happy', room: 'final-hall' },
  { x: 0, z: -109.6, walkSec: 3.8, pauseSec: 999, lookSide: 0, pointSide: 0, camMode: 'wide', mood: 'happy', room: 'final-hall' },
]

const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

const STYLES: FrameStyle[] = ['ebony', 'walnut', 'gold', 'ebony', 'cream']

/**
 * Generates dense, curated salon-style frame slots across all rooms,
 * matching the reference screenshot's rich multi-size wall coverage while
 * respecting pillars and doorways.
 */
export function buildFrameSlots(memories: Memory[]): FrameSlot[] {
  if (memories.length === 0) return []
  const rawSlots: Omit<FrameSlot, 'memoryIndex'>[] = []
  let slotId = 0

  const addSalonWall = (
    room: MansionRoom,
    wallX: number,
    rotY: number,
    zStart: number,
    zEnd: number,
    minY: number,
    maxY: number,
    density: 'dense' | 'dense-tall' | 'curated' | 'feature',
    pillarZs: number[] = []
  ) => {
    const stepZ =
      density === 'dense' ? 1.08 : density === 'dense-tall' ? 1.32 : density === 'curated' ? 1.65 : 2.6
    const rows =
      density === 'dense' || density === 'dense-tall' ? 4 : density === 'curated' ? 3 : 2
    const rowH = (maxY - minY) / rows

    for (let z = zStart - 1.1; z > zEnd + 1.1; z -= stepZ) {
      // Skip near pillars so frames never clip into architectural columns
      if (pillarZs.some((pz) => Math.abs(z - pz) < 0.85)) continue

      for (let r = 0; r < rows; r++) {
        const seed = slotId * 13 + r * 7 + Math.round(Math.abs(z) * 10)
        const jitterZ = (rnd(seed + 1) - 0.5) * (stepZ * 0.16)
        const jitterY = (rnd(seed + 2) - 0.5) * (rowH * 0.14)
        const y = minY + rowH * (r + 0.5) + jitterY

        // Vary sizes organically like the reference gallery without overlapping neighbors
        const sizeRoll = rnd(seed + 3)
        let maxW = stepZ * 0.84
        let maxH = rowH * 0.84
        let isFeature = false

        if (density === 'feature') {
          maxW = 2.1
          maxH = Math.min(1.6, rowH * 0.86)
          isFeature = true
        } else if (density === 'curated' || density === 'dense-tall') {
          if (sizeRoll > 0.76) {
            maxW = stepZ * 0.9; maxH = rowH * 0.88; isFeature = true
          } else if (sizeRoll > 0.34) {
            maxW = stepZ * 0.78; maxH = rowH * 0.78
          } else {
            maxW = stepZ * 0.62; maxH = rowH * 0.64
          }
        } else {
          // Dense corridor: mix of small, medium, and occasional larger anchor frames
          if (sizeRoll > 0.8) {
            maxW = stepZ * 0.9; maxH = rowH * 0.88; isFeature = true
          } else if (sizeRoll > 0.38) {
            maxW = stepZ * 0.78; maxH = rowH * 0.78
          } else {
            maxW = stepZ * 0.64; maxH = rowH * 0.64
          }
        }

        const style = isFeature
          ? (rnd(seed + 5) > 0.45 ? 'gold' : 'walnut')
          : STYLES[Math.floor(rnd(seed + 6) * STYLES.length)]

        rawSlots.push({
          slotId: slotId++,
          room,
          x: wallX,
          y,
          z: z + jitterZ,
          rotY,
          maxW,
          maxH,
          style,
          isFeature,
        })
      }
    }
  }

  // Area 1: Main Gallery (pillars at z = -3, -9, -15, -21)
  const mainPillars = [-3, -9, -15, -21]
  addSalonWall('main-gallery', -5.12, Math.PI / 2, 1.5, -23.5, 1.0, 5.4, 'dense-tall', mainPillars)
  addSalonWall('main-gallery', 5.12, -Math.PI / 2, 1.5, -23.5, 1.0, 5.4, 'dense-tall', mainPillars)

  // Area 2: Memory Corridor — densely packed salon walls like the reference image!
  addSalonWall('memory-corridor', -3.12, Math.PI / 2, -24.5, -57.5, 0.95, 4.65, 'dense')
  addSalonWall('memory-corridor', 3.12, -Math.PI / 2, -24.5, -57.5, 0.95, 4.65, 'dense')

  // Area 3: Special Moments Room — multi-row curated feature frames
  const specialPillars = [-61, -75]
  addSalonWall('special-moments', -6.72, Math.PI / 2, -58.5, -77.5, 1.05, 5.5, 'curated', specialPillars)
  addSalonWall('special-moments', 6.72, -Math.PI / 2, -58.5, -77.5, 1.05, 5.5, 'curated', specialPillars)

  // Area 4: Video Theatre — dense side gallery frames
  addSalonWall('video-theatre', -5.52, Math.PI / 2, -79.0, -95.0, 1.1, 4.9, 'curated')
  addSalonWall('video-theatre', 5.52, -Math.PI / 2, -79.0, -95.0, 1.1, 4.9, 'curated')

  // Area 5: Final Hall — intimate couple frames flanking the sanctuary
  addSalonWall('final-hall', -5.92, Math.PI / 2, -97.5, -112.5, 1.25, 4.8, 'curated')
  addSalonWall('final-hall', 5.92, -Math.PI / 2, -97.5, -112.5, 1.25, 4.8, 'curated')

  // Assign memories to slots:
  // 1. Place room-assigned memories in their room first
  // 2. Place remaining memories evenly across remaining slots
  // 3. Fill any leftover gallery slots by cycling memories so walls stay lush and full
  const assigned = new Array<number>(rawSlots.length).fill(-1)
  const usedMemories = new Set<number>()

  memories.forEach((m, mi) => {
    if (!m.room) return
    const candidate = rawSlots.findIndex((s, si) => assigned[si] === -1 && s.room === m.room && (!m.featured || s.isFeature))
    const fallback = candidate >= 0 ? candidate : rawSlots.findIndex((s, si) => assigned[si] === -1 && s.room === m.room)
    if (fallback >= 0) {
      assigned[fallback] = mi
      usedMemories.add(mi)
    }
  })

  // Prioritize videos in video-theatre if unassigned
  memories.forEach((m, mi) => {
    if (usedMemories.has(mi) || m.type !== 'video') return
    const idx = rawSlots.findIndex((s, si) => assigned[si] === -1 && s.room === 'video-theatre')
    if (idx >= 0) {
      assigned[idx] = mi
      usedMemories.add(mi)
    }
  })

  // Shuffle unassigned memories thoroughly and prevent same-event images sitting next to each other
  const eventNum = (mi: number) => {
    const src = memories[mi]?.src ?? ''
    const m = src.match(/(\d{3,6})(?=\.[^.]+$)/)
    return m ? parseInt(m[1], 10) : mi * 97
  }

  const pool: number[] = []
  memories.forEach((_, mi) => {
    if (!usedMemories.has(mi)) pool.push(mi)
  })

  // Deterministic Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd(i * 31 + 907) * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }

  // Place shuffled memories with anti-clumping against the 6 nearest neighbor slots
  let poolIdx = 0
  for (let si = 0; si < assigned.length && poolIdx < pool.length; si++) {
    if (assigned[si] !== -1) continue

    const recentEvents: number[] = []
    for (let k = Math.max(0, si - 6); k < si; k++) {
      if (assigned[k] >= 0) recentEvents.push(eventNum(assigned[k]))
    }

    let chosen = pool[poolIdx]
    const isTooClose = (candidate: number) => {
      const ev = eventNum(candidate)
      return recentEvents.some((rev) => Math.abs(ev - rev) < 25)
    }

    if (isTooClose(chosen)) {
      for (let look = poolIdx + 1; look < Math.min(pool.length, poolIdx + 40); look++) {
        if (!isTooClose(pool[look])) {
          ;[pool[poolIdx], pool[look]] = [pool[look], pool[poolIdx]]
          chosen = pool[poolIdx]
          break
        }
      }
    }

    assigned[si] = chosen
    usedMemories.add(chosen)
    poolIdx++
  }

  // Fill any remaining slots (if fewer memories than slots) using shuffled order
  let fill = 0
  return rawSlots.map((slot, i) => {
    let memIdx = assigned[i]
    if (memIdx === -1) {
      const fallbackPool = pool.length > 0 ? pool : memories.map((_, idx) => idx)
      memIdx = fallbackPool[(fill * 17 + i * 7) % fallbackPool.length]
      fill++
    }
    return { ...slot, memoryIndex: memIdx }
  })
}
