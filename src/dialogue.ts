import script from '../docs/04-Demo-Dialogue-Script.md?raw'
import {dialogueHi,lineExpression} from './i18n_hi_dialogue.ts'
import type {Lang} from './save.ts'
import type {Expression} from './actors.ts'
export type Line = { id:string, name:string, words:string, expr:Expression }
const scenes:Record<string, Omit<Line,'expr'>[]> = {}
let scene = ''
for (const row of script.split(/\r?\n/)) {
  const title = row.match(/^S(\d\d) /)
  if(title){scene=title[1]; scenes[scene]=[];continue}
  const line=row.replace('After wave: ','').match(/^([A-Za-z ()]+): "(.+)"$/)
  if (line) {
    const name=line[1].replace(/ (after tutorial|on defeat|\(.+\))$/,'')
    const id=scene+'.'+(scenes[scene].length+1)
    scenes[scene].push({id,name,words:line[2]})
  }
}
export function lines(key?:string,lang:Lang='en'):Line[] {
  if(!key)return []
  const [id,first,last]=key.split('.')
  // "05" is an entire scene, "05.5" a single line and "05.6.9" an inclusive range.
  return (scenes[id]||[]).slice(Number(first||1)-1,first?Number(last||first):undefined).map(l=>({
    ...l,
    words:lang==='hi'?(dialogueHi[l.id]||l.words):l.words,
    expr:lineExpression[l.id]||'neutral'
  }))
}
