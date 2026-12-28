import script from '../docs/04-Demo-Dialogue-Script.md?raw'
export type Line = { id:string, name:string, words:string }
const scenes:Record<string, Line[]> = {}
let scene = ''
for (const row of script.split(/\r?\n/)) {
  const title = row.match(/^S(\d\d) /)
  if(title){scene=title[1]; scenes[scene]=[];continue}
  const line=row.replace('After wave: ','').match(/^([A-Za-z ()]+): "(.+)"$/)
  if (line) {
    const name=line[1].replace(/ (after tutorial|on defeat|\(.+\))$/,'')
    scenes[scene].push({id:scene+'.'+(scenes[scene].length+1),name,words:line[2]})
  }
}
export function lines(key?:string):Line[] {
  if(!key)return []
  const [id,first,last]=key.split('.')
  // "05" is an entire scene, "05.5" a single line and "05.6.9" an inclusive range.
  return scenes[id].slice(Number(first||1)-1,first?Number(last||first):undefined)
}
