export type Match={status:'unavailable'|'off'|'uncertain'|'matched'|'demo'|'quiet';label?:string}
export type Category={categoryName:string;score:number}
export function identify(frames:Category[][]):Match{
  // Scores are model outputs, not probabilities of a dog's intent.
  const candidates=frames.flat().filter(c=>c.categoryName&&c.categoryName!=='Silence'&&Number.isFinite(c.score))
  const top=candidates.sort((a,b)=>b.score-a.score)[0]
  if(!top||top.score<.65)return {status:'uncertain'}
  return {status:'matched',label:top.categoryName}
}
