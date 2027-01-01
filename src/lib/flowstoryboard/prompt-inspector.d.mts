export interface Finding {
  path:string
  value:unknown
  problem:string
  solution:string
  suggestion?:string
  safe:boolean
}
export function inspectPair(image:unknown,video:unknown):Finding[]
export function safePair<I,V>(image:I,video:V):{image:I,video:V}
export function editPair<P extends {image:unknown,video:unknown}>(pair:P,issue:Finding,input:string):P
