// Future-ready Reality-Shift hit-effect hook contract (no unfinished art imported).
// Keyed strictly to verified combat hits (fists, sword combos, enemies, bosses & finishers).
// Zero misses, anti-strobe cooldown >= 0.36s, smooth 0.30-0.60s hold/decay, zero gameplay blocking.
// Cosmic Anime (Thalos) & Neon Anime (Veyra) remain honestly gated pending creator approval.

export type RealityStyleSlot = 'classic' | 'cosmic' | 'neon'
export type ShiftTrigger = 'fists' | 'blade' | 'enemy' | 'boss' | 'finisher'

export interface RealityShiftHookSpec {
  slot: RealityStyleSlot
  approved: boolean
  fppOnly: boolean
  world: 'aven' | 'neris' | 'thalos' | 'veyra'
  palette: { primary: string; rim: string; accent: string }
  durationSec: Record<ShiftTrigger, number>
  maxFlashesPerSec: number
}

export interface RealityShiftEvent {
  slot: RealityStyleSlot
  trigger: ShiftTrigger
  atSec: number
  durationSec: number
  palette: { primary: string; rim: string; accent: string }
}

export const REALITY_SHIFT_COOLDOWN = 0.36 // <= 2.77/s anti-strobe guarantee

export const realityShiftSpecs: Record<RealityStyleSlot, RealityShiftHookSpec> = {
  classic: {
    slot: 'classic',
    approved: true,
    fppOnly: false,
    world: 'aven',
    palette: { primary: '#7efaf1', rim: '#b9a0ff', accent: '#fff3d6' },
    durationSec: { fists: 0.32, blade: 0.36, enemy: 0.34, boss: 0.44, finisher: 0.56 },
    maxFlashesPerSec: 2.77
  },
  cosmic: {
    slot: 'cosmic',
    approved: false, // Pending creator approval of isolated World 3 visual pack
    fppOnly: true,
    world: 'thalos',
    palette: { primary: '#8fd8ff', rim: '#5f6bff', accent: '#ffd985' },
    durationSec: { fists: 0.34, blade: 0.40, enemy: 0.36, boss: 0.48, finisher: 0.58 },
    maxFlashesPerSec: 2.77
  },
  neon: {
    slot: 'neon',
    approved: false, // Pending creator approval of isolated World 4 visual pack
    fppOnly: true,
    world: 'veyra',
    palette: { primary: '#ff52b8', rim: '#54f0ff', accent: '#d8ff66' },
    durationSec: { fists: 0.34, blade: 0.40, enemy: 0.36, boss: 0.48, finisher: 0.58 },
    maxFlashesPerSec: 2.77
  }
}

export function styleSlotForRegion(region: string): RealityStyleSlot {
  if (region === 'thalos' && realityShiftSpecs.cosmic.approved) return 'cosmic'
  if (region === 'veyra' && realityShiftSpecs.neon.approved) return 'neon'
  return 'classic'
}

export function buildRealityShiftEvent(
  slot: RealityStyleSlot,
  trigger: ShiftTrigger,
  atSec: number,
  lastAtSec: number
): RealityShiftEvent | null {
  if (atSec - lastAtSec < REALITY_SHIFT_COOLDOWN) return null
  const spec = realityShiftSpecs[slot]
  const resolved: RealityStyleSlot = spec.approved ? slot : 'classic'
  const used = realityShiftSpecs[resolved]
  return {
    slot: resolved,
    trigger,
    atSec,
    durationSec: used.durationSec[trigger],
    palette: { ...used.palette }
  }
}
