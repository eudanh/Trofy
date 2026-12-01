import {useEffect,useRef,useState} from "react";
import type {Capture} from "./catalog";
import {observedFetch} from "./diagnostics";

interface Album {game:string;captures:Capture[];next:string;status:"loading"|"ready"|"error";complete:boolean;at:number;seed:string}
const cache=new Map<string,Album>();
function save(album:Album){
 cache.delete(album.game);cache.set(album.game,album);
 let total=[...cache.values()].reduce((sum,entry)=>sum+entry.captures.length,0);
 while(cache.size>8||total>2048){const key=cache.keys().next().value!;total-=cache.get(key)!.captures.length;cache.delete(key);}
}
export function useAlbumMedia(game:string,captures:readonly Capture[],live:boolean,eager=false){
 const base=captures.filter(capture=>capture.gameId===game);
 const seed=base.map(capture=>capture.id).join("|");
 const [state,setState]=useState<Album>(),[request,setRequest]=useState({cursor:"",run:0,game});
 const handled=useRef<typeof request>();
 useEffect(()=>{
  if(!live||!game)return;
  const previous=cache.get(game),explicit=request.game===game&&request.run>0&&handled.current!==request;
  if(explicit)handled.current=request;
  if(!explicit&&previous?.status==="ready"&&previous.seed===seed&&Date.now()-previous.at<30_000&&(previous.complete||!eager)){
   setState({...previous,status:"ready"});return;
  }
  const controller=new AbortController();let active=true,timer:number|undefined;
  const changed=previous&&previous.seed!==seed;
  let cursor=explicit?request.cursor:!changed&&eager&&previous&&!previous.complete?previous.next:"";
  const found=new Map([...(previous?.captures??[]),...base].map(capture=>[capture.id,capture]));
  const start=performance.now(),seen=new Set<string>();
  function publish(status:Album["status"],complete=false){
   const value={game,captures:[...found.values()],next:cursor,status,complete,at:Date.now(),seed};
   if(active){save(value);setState(value);}
  }
  async function collect(){
   publish("loading");
   try{
    do{
     if(seen.has(cursor))throw new Error("Repeated cursor");seen.add(cursor);
     timer=window.setTimeout(()=>controller.abort("timeout"),Math.min(8_000,Math.max(1,15_000-(performance.now()-start))));
     const response=await observedFetch(`/api/game-media/${encodeURIComponent(game)}${cursor?`?after=${encodeURIComponent(cursor)}`:""}`,{signal:controller.signal},"album");
     if(!response.ok)throw new Error("Album unavailable");
     const page=await response.json();window.clearTimeout(timer);
     if(!active||controller.signal.aborted)return;
     if(!Array.isArray(page.captures)||typeof page.next!=="string")throw new Error("Invalid album");
     for(const capture of page.captures as Capture[])if(capture.gameId===game)found.set(capture.id,capture);
     if(page.next&&page.next===cursor)throw new Error("Repeated cursor");cursor=page.next;
     publish(cursor&&eager&&performance.now()-start<15_000?"loading":"ready",!cursor);
    }while(eager&&cursor&&performance.now()-start<15_000);
    publish("ready",!cursor);
   }catch{if(active)publish("error");}
   finally{window.clearTimeout(timer);}
  }
  void collect();
  return()=>{active=false;window.clearTimeout(timer);controller.abort("superseded");};
 },[game,live,eager,seed,request]);
 const current=state?.game===game?state:cache.get(game);
 const items=live?(current?.captures??base):base;
 const more=()=>setRequest(value=>({game,cursor:current?.next??"",run:value.run+1}));
 return {captures:items,status:live?(current?.status??"loading"):"ready",next:current?.next??"",retry:more,loadMore:more};
}
