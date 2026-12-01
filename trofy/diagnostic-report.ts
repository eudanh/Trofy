import type { Snapshot } from "./startup.ts";

export type DiagnosticMemory = { heapCapacity:number; heapUsed:number; heapPeak:number; allocationFailures:number; pixelUsed:number; pixelPeak:number; pixelLimit:number };
const mib=(n:number)=>Number.isFinite(n)&&n>=0?(n/1048576).toFixed(1):"?";
// Exclude profile names, titles, capture filenames, paths and raw responses.
export function safeDiagnosticCode(value:string):string {
  if(typeof value!=="string")return "CODE:INVALID";
  if(/^[A-Z][A-Z0-9_]*(?::[A-Z0-9_.-]+)+$/.test(value)&&value.length<=96)return value;
  const art=/^(cover|background|trophy|mediaThumb|photo):([A-Z]{4}\d{5}(?:-\d{1,5})?)\s*\|\s*(ART:[A-Z0-9_:]+)$/.exec(value);
  if(art)return `${art[1]}:${art[2]} | ${art[3]}`;
  const privateArt=/^(cover|background|trophy|mediaThumb|photo):.*?\s*\|\s*(ART:[A-Z0-9_:]+)$/.exec(value);
  return privateArt?`${privateArt[1]}:ID_OCULTO | ${privateArt[2]}`:"CODE:REDACTED";
}
export function boundedCodes(values:string[],limit:number):string[] {
  const grouped=new Map<string,number>();
  for(const value of values){const code=safeDiagnosticCode(value);grouped.set(code,(grouped.get(code)??0)+1);}
  const all=[...grouped].flatMap(([code,count])=>{
    const line=count>1?`${code} (x${count})`:code;
    return line.match(/.{1,70}/g)??[];
  });
  if(all.length<=limit)return all;
  return [...all.slice(0,limit-1),`OUTROS:${all.length-limit+1} códigos; total:${values.length}`];
}
export function diagnosticReport(s:Snapshot,resource:string,memory:DiagnosticMemory|undefined,limit:number,errors:string[],history:string[]) {
  const status=/^ORIGINAL:OK:\d+:FAIL:\d+:PENDING:\d+:KiB:\d+$/.test(resource)?resource:resource?"STATUS:UNRECOGNIZED":"";
  return {
    session:[
      `MODE:${s.mode}  PARTIAL:${s.partial?1:0}  FROM_CACHE:${s.fromCache?1:0}`,
      `INDEX:${s.indexComplete===undefined?"?":s.indexComplete?"COMPLETE":"PARTIAL"}  DETAILS:${s.detailsDeferred?"DEFERRED":"INITIAL"}`,
      `GAMES:${s.games.length}  TROPHIES:${s.trophies.length}  MEDIA_INITIAL:${s.memories.length}`,
      `TIME_UNKNOWN:${s.games.filter(g=>g.timeKnown===false).length}  TROPHY_STATE_UNKNOWN:${s.games.filter(g=>g.trophiesKnown===false).length}`,
      `NO_TROPHY_LIST:${s.games.filter(g=>!g.total).length}`,
    ],
    collection:boundedCodes(s.diagnostics??["STARTUP:NO_CODES"],12),
    images:[...(status.match(/.{1,70}/g)??["ORIGINAL:NO_CODES"]),`CACHE_LIMIT:${limit} MiB  ORIGINAL_RESOLUTION:YES`,
      memory?`ARENA_USED:${mib(memory.heapUsed)} / ${mib(memory.heapCapacity)} MiB`:"ARENA:UNKNOWN",
      memory?`ARENA_PEAK:${mib(memory.heapPeak)} MiB  ALLOC_FAIL:${memory.allocationFailures}`:"ALLOCATIONS:UNKNOWN",
      memory?`PIXELS_USED:${mib(memory.pixelUsed)}  PEAK:${mib(memory.pixelPeak)} MiB`:"PIXELS:UNKNOWN",
      "Arena própria; não é a RAM total do processo/console."],
    errors:boundedCodes(errors,6),history:boundedCodes(history,6),
    errorCount:errors.length,historyCount:history.length,
  };
}
