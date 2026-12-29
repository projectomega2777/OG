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

// Smooth, readable atmospheric lighting grades for Aven's progression (never forces waits!).
// Combat legibility stays high across every time of day.
export const lightGrades:Record<TimePhase,LightGrade>={
  morning:{
    tint:[255,214,146,0.13],
    lampAlpha:0.18,
    rayAlpha:0.14,
    rayColor:'#ffe4a3',
    shadowTint:'#221c3840',
    starAlpha:0
  },
  day:{
    tint:[166,226,245,0.06],
    lampAlpha:0.08,
    rayAlpha:0.07,
    rayColor:'#dff8ff',
    shadowTint:'#1c223836',
    starAlpha:0
  },
  evening:{
    tint:[242,132,102,0.16],
    lampAlpha:0.34,
    rayAlpha:0.11,
    rayColor:'#ffa873',
    shadowTint:'#24133052',
    starAlpha:0.25
  },
  night:{
    tint:[22,18,52,0.22],
    lampAlpha:0.52,
    rayAlpha:0,
    rayColor:'#8292ff',
    shadowTint:'#0d0b2466',
    starAlpha:0.85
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
