import type {Region} from './data.ts'

export type TimePhase='morning'|'day'|'evening'|'night'

export interface LightGrade {
  tint:[number,number,number,number]
  lampAlpha:number
  rayAlpha:number
  rayColor:string
  shadowTint:string
  starAlpha:number
}

// Restrained, matte, natural lighting grades — no hazy bloom or wide daylight shafts.
// Morning & daytime stay clear and unlit; evening & night keep readable paths/NPCs/enemies.
export const lightGrades:Record<TimePhase,LightGrade>={
  morning:{
    tint:[255,244,228,0.06],
    lampAlpha:0,
    rayAlpha:0,
    rayColor:'#ffe4a3',
    shadowTint:'#221c3834',
    starAlpha:0
  },
  day:{
    tint:[244,247,252,0.03],
    lampAlpha:0,
    rayAlpha:0,
    rayColor:'#dff8ff',
    shadowTint:'#1c223830',
    starAlpha:0
  },
  evening:{
    tint:[236,184,168,0.20],
    lampAlpha:0.20,
    rayAlpha:0,
    rayColor:'#ffa873',
    shadowTint:'#24133044',
    starAlpha:0.20
  },
  night:{
    tint:[92,108,154,0.44],
    lampAlpha:0.38,
    rayAlpha:0,
    rayColor:'#8292ff',
    shadowTint:'#0d0b2452',
    starAlpha:0.65
  }
}

const morningStages=new Set(['promise','rook'])
const dayStages=new Set(['range','trial','dispatch','circuit','hold'])
const eveningStages=new Set(['scout','ridge','trail','escort','arena'])

export function timeOfDay(region:Region,stageId:string,board=false):TimePhase{
  if(region!=='aven')return region==='veyra'?'evening':'night'
  if(board)return 'night'
  if(morningStages.has(stageId))return 'morning'
  if(dayStages.has(stageId))return 'day'
  if(eveningStages.has(stageId))return 'evening'
  return 'night'
}

export function lerpGrade(a:LightGrade,b:LightGrade,t:number):LightGrade{
  const k=Math.max(0,Math.min(1,t))
  const mix=(x:number,y:number)=>x+(y-x)*k
  return {
    tint:[
      mix(a.tint[0],b.tint[0]),
      mix(a.tint[1],b.tint[1]),
      mix(a.tint[2],b.tint[2]),
      mix(a.tint[3],b.tint[3])
    ],
    lampAlpha:mix(a.lampAlpha,b.lampAlpha),
    rayAlpha:mix(a.rayAlpha,b.rayAlpha),
    rayColor:k<.5?a.rayColor:b.rayColor,
    shadowTint:k<.5?a.shadowTint:b.shadowTint,
    starAlpha:mix(a.starAlpha,b.starAlpha)
  }
}