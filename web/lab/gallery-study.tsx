import {useState} from "react";
import {FocusScope,View,useFocus} from "@ps5-react/core";
import {Box,Button,Label,Artwork,MemoryTile,MemoryImage,palettes} from "../../trofy/ui";
import {ConsoleHeader} from "../../trofy/console-header";
import {art} from "../../trofy/art";
import {demoSnapshot} from "../../trofy/startup";
import type {Memory} from "../../trofy/model";
import {ExperienceProvider} from "../../trofy/experience";

// Layout study only: stock screenshots explicitly marked as illustrative.
// No console access, persistence or changes to the current native gallery.
export function GalleryStudy(){return <ExperienceProvider><Study/></ExperienceProvider>;}
function Study(){
 const p=palettes.blue,s=demoSnapshot;
 const [index,setIndex]=useState(0),[photo,setPhoto]=useState<Memory|null>(null),[start,setStart]=useState(0);
 const {focus}=useFocus();const games=s.games.slice(0,12),game=games[index];
 const sources=["gow_memory","ghost_memory","horizon_memory","elden_memory"];
 const memories:Memory[]=sources.map((key,i)=>({id:`study-${index}-${i}`,gameId:game.id,title:i===1?"Clipe de jogo":"Captura de tela",date:"2026-10-25T18:00:00Z",kind:i===1?"video":"image",artKey:key as keyof typeof art}));
 function choose(n:number){setIndex(n);focus(`study-game-${n}`);}
 return <FocusScope autoFocus onAction={(a:string)=>{if(a==="l2"||a==="r2"){const next=Math.max(0,Math.min(games.length-1,index+(a==="r2"?1:-1)));setStart(Math.floor(next/5)*5);choose(next);return true;}return false;}}>
 <Box w={1600} h={900} c={p.bg}>
  <ConsoleHeader p={p} s={s} page="gallery" home={false} go={()=>{location.href="/web-lab.html?library=squares";}} search={()=>{location.href="/web-lab.html?library=squares";}}/>
  <Box x={70} y={116} w={1460}><Label size={39} bold color={p.ink}>Sua galeria</Label><Label size={18} color={p.muted}>Escolha um jogo. Seus momentos aparecem ao lado.</Label></Box>
  <Box x={70} y={218} w={340} h={576} c={p.card} style={{borderRadius:18,padding:18}}>
   <Label size={14} color={p.muted}>JOGOS</Label><View style={{gap:10,marginTop:14}}>
    {games.slice(start,start+5).map((g,i)=><Button key={g.id} p={p} focusKey={`study-game-${start+i}`} onPress={()=>choose(start+i)} style={{width:304,height:88,backgroundColor:index===start+i?p.banner:p.bg,borderRadius:12}}>
     <Artwork game={g} width={62} height={62} fit="contain"/><View style={{width:210}}><Label size={18} bold={index===start+i} color={p.ink} lines={2}>{g.title}</Label></View>
    </Button>)}
   </View>
  </Box>
  <Box x={442} y={218} w={1088} h={576} c={p.card} style={{borderRadius:18,padding:24}}>
   <Label size={27} bold color={p.ink}>{game.title}</Label><Label size={14} color={p.muted}>ESTUDO VISUAL · Capturas ilustrativas</Label>
   <View style={{flexDirection:"row",flexWrap:"wrap",gap:16,marginTop:20}}>{memories.map(m=><MemoryTile key={m.id} memory={m} p={p} width={510} height={155} onPress={()=>setPhoto(m)}/>)}</View>
  </Box>
  <Box x={70} y={834} w={1460}><Label size={16} color={p.muted} style={{textAlign:"right"}}>L2 / R2 Escolher jogo    X Abrir captura    ○ Voltar</Label></Box>
  {photo?<Box w={1600} h={900} c="#0D1725" style={{zIndex:20}}><FocusScope autoFocus trap onBack={()=>{setPhoto(null);return true;}}><Box x={100} y={50}><MemoryImage memory={photo} width={1400} height={720}/><Button p={p} onPress={()=>setPhoto(null)}><Label color="#FFFFFF">Voltar</Label></Button></Box></FocusScope></Box>:null}
 </Box></FocusScope>;
}
