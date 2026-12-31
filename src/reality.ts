// Progressive Reality Evolution — single source of truth for canonical quest-gated render tiers.
// Tiers unlock strictly by completed canonical quests (never idle time or menu bypasses).
// Previously unlocked modes stay freely switchable; Ultra-realistic 3D remains honestly development-locked.
import {chapter} from './data.ts'
import type {Lang} from './save.ts'
import type {View} from './camera.ts'

export type RealityTier = 'classic2d' | 'cinematic25d' | 'voxel3d' | 'realistic3d' | 'ultra3d'

export interface RealityState {
  version: 1
  unlocked: RealityTier[]
}

export interface RealitySpec {
  id: RealityTier
  stageGate: string | null // null = unlocked at start; '__dev__' = prototype pending
  nameEn: string
  nameHi: string
  descEn: string
  descHi: string
  hintEn: string
  hintHi: string
}

export const realityOrder: RealityTier[] = ['classic2d', 'cinematic25d', 'voxel3d', 'realistic3d', 'ultra3d']

export const realitySpecs: Record<RealityTier, RealitySpec> = {
  classic2d: {
    id: 'classic2d',
    stageGate: null,
    nameEn: '2D Classic',
    nameHi: '2D क्लासिक',
    descEn: 'Overhead pixel-art perspective with crisp ground sightlines.',
    hintEn: 'Unlocked at start.',
    descHi: 'साफ़ ऊपर से पिक्सेल-आर्ट दृश्य।',
    hintHi: 'शुरुआत से अनलॉक।'
  },
  cinematic25d: {
    id: 'cinematic25d',
    stageGate: 'rook',
    nameEn: '2.5D Cinematic',
    nameHi: '2.5D सिनेमैटिक',
    descEn: 'Closer angled perspective with stronger height and framing.',
    hintEn: 'Complete the morning routine and speak with Lina.',
    descHi: 'अधिक ऊँचाई और गहराई वाला तिरछा दृश्य।',
    hintHi: 'सुबह के कार्य पूरे करें और लीना से मिलें।'
  },
  voxel3d: {
    id: 'voxel3d',
    stageGate: 'dispatch',
    nameEn: '3D Classic Voxel + FPP',
    nameHi: '3D क्लासिक वॉक्सेल + FPP',
    descEn: 'Retro pixel-textured 3D world with switchable Third-Person and First-Person (V) views.',
    hintEn: 'Complete Field Training and Close Defense in Aven.',
    descHi: 'तीसरा और प्रथम व्यक्ति (V) दृश्य वाला रेट्रो 3D वॉक्सेल विश्व।',
    hintHi: 'एवेन में फ़ील्ड प्रशिक्षण और निकट रक्षा पूरी करें।'
  },
  realistic3d: {
    id: 'realistic3d',
    stageGate: 'quay',
    nameEn: '3D Realistic Voxel',
    nameHi: '3D रियलिस्टिक वॉक्सेल',
    descEn: 'High-detail procedural PBR-inspired voxel textures, filtered shadows and water depth.',
    hintEn: 'Complete Commander Ivara’s briefing and depart Aven.',
    descHi: 'उन्नत टेक्सचर, फ़िल्टर की गई छायाएँ और पानी की गहराई वाला 3D पैक।',
    hintHi: 'कमांडर इवारा की ब्रीफ़िंग पूरी करें और एवेन से प्रस्थान करें।'
  },
  ultra3d: {
    id: 'ultra3d',
    stageGate: '__dev__',
    nameEn: 'Ultra-realistic 3D (In Development)',
    nameHi: 'अल्ट्रा-रियलिस्टिक 3D (विकास में)',
    descEn: 'Planned non-voxel human-proportioned 3D rendering tier (separate future milestone).',
    hintEn: 'In development — not yet unlocked in this checkpoint.',
    descHi: 'आगामी नॉन-वॉक्सेल मानव-अनुपात 3D चरण (अभी विकास में)।',
    hintHi: 'विकास में — इस चेकपॉइंट में उपलब्ध नहीं।'
  }
}

export function freshReality(): RealityState {
  return { version: 1, unlocked: ['classic2d'] }
}

export function allPlayableReality(): RealityState {
  return { version: 1, unlocked: ['classic2d', 'cinematic25d', 'voxel3d', 'realistic3d'] }
}

const stageIndex = (id: string) => chapter.findIndex(s => s.id === id)

export function earnedTiersForStage(stageId: string, done = false): RealityTier[] {
  const out: RealityTier[] = ['classic2d']
  const idx = done ? chapter.length : stageIndex(stageId)
  if (idx < 0) return out
  for (const id of realityOrder) {
    const gate = realitySpecs[id].stageGate
    if (!gate || gate === '__dev__') continue
    const gateIdx = stageIndex(gate)
    if (gateIdx >= 0 && idx >= gateIdx) out.push(id)
  }
  return out
}

export function migrateReality(raw: Partial<RealityState> | undefined, stageId: string, done = false): RealityState {
  const valid = Array.isArray(raw?.unlocked)
    ? raw.unlocked.filter((t): t is RealityTier => realityOrder.includes(t) && t !== 'ultra3d')
    : []
  const set = new Set<RealityTier>(['classic2d', ...valid, ...earnedTiersForStage(stageId, done)])
  return { version: 1, unlocked: realityOrder.filter(t => set.has(t)) }
}

// Advances unlock list strictly by canonical quest progress. Returns newly unlocked tiers (for toast/banner).
export function syncRealityUnlocks(state: RealityState, stageId: string, done = false): RealityTier[] {
  const earned = earnedTiersForStage(stageId, done)
  const fresh: RealityTier[] = []
  for (const t of earned) {
    if (!state.unlocked.includes(t)) {
      state.unlocked.push(t)
      fresh.push(t)
    }
  }
  state.unlocked.sort((a, b) => realityOrder.indexOf(a) - realityOrder.indexOf(b))
  return fresh
}

export function hasTier(state: RealityState | undefined, tier: RealityTier): boolean {
  if (tier === 'classic2d') return true
  if (tier === 'ultra3d') return false
  return Boolean(state?.unlocked?.includes(tier))
}

export function viewTier(view: View): RealityTier {
  return view === 'cinematic' ? 'cinematic25d' : view === 'retro3d' ? 'voxel3d' : 'classic2d'
}

export function unlockedViews(state: RealityState | undefined): View[] {
  const list: View[] = ['exploration']
  if (hasTier(state, 'cinematic25d')) list.push('cinematic')
  if (hasTier(state, 'voxel3d')) list.push('retro3d')
  return list
}

export function nextUnlockedView(current: View, state: RealityState | undefined): View {
  const list = unlockedViews(state)
  if (list.length <= 1) return 'exploration'
  const i = list.indexOf(current)
  return list[(i + 1) % list.length]
}

export function nextLockedViewHint(state: RealityState | undefined, lang: Lang): string | null {
  if (!hasTier(state, 'cinematic25d')) return (lang === 'hi' ? realitySpecs.cinematic25d.nameHi + ': ' + realitySpecs.cinematic25d.hintHi : realitySpecs.cinematic25d.nameEn + ': ' + realitySpecs.cinematic25d.hintEn)
  if (!hasTier(state, 'voxel3d')) return (lang === 'hi' ? realitySpecs.voxel3d.nameHi + ': ' + realitySpecs.voxel3d.hintHi : realitySpecs.voxel3d.nameEn + ': ' + realitySpecs.voxel3d.hintEn)
  return null
}

export function tierLabel(tier: RealityTier, lang: Lang): string {
  return lang === 'hi' ? realitySpecs[tier].nameHi : realitySpecs[tier].nameEn
}

export function tierHint(tier: RealityTier, lang: Lang): string {
  return lang === 'hi' ? realitySpecs[tier].hintHi : realitySpecs[tier].hintEn
}

export function tierDesc(tier: RealityTier, lang: Lang): string {
  return lang === 'hi' ? realitySpecs[tier].descHi : realitySpecs[tier].descEn
}
