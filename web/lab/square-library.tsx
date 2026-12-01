// PC-only candidate. Vite redirects only the browser App import here.
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import type {ComponentProps} from "react";
import {FocusScope,View,Svg,Path,useFocus} from "@ps5-react/core";
import {LibraryCarousel as CurrentLibrary} from "../../trofy/library-carousel";
import {ConsoleHeader} from "../../trofy/console-header";
import {Artwork,Box,Button,Empty,Icon,Label} from "../../trofy/ui";
import {complete,gameHours,normalized,percent} from "../../trofy/model";
import {perimeterPath} from "../../trofy/visual-geometry";
import type {Game} from "../../trofy/model";
import {PhotoMode} from "../../trofy/photo-mode";
import {playTone,pulsePad,useExperience} from "../../trofy/experience";

type Props=ComponentProps<typeof CurrentLibrary>;
export function LibraryCarousel(props:Props){
 return new URLSearchParams(location.search).get("library")==="squares"?<SquareLibrary {...props}/>:<CurrentLibrary {...props}/>;
}
function SquareLibrary({p,s,go,open,openTrophies,index,setIndex,query,search}:Props){
 const {focus}=useFocus();const {preferences,update}=useExperience();
 const [platinados,setPlatinados]=useState(false),[actions,setActions]=useState<Game|null>(null),[photo,setPhoto]=useState<Game|null>(null);
 const list=s.games.filter(g=>(!platinados||complete(g))&&normalized(g.title).includes(normalized(query)));
 const pos=Math.max(0,Math.min(index,list.length-1)),selected=list[pos];
 const start=Math.floor(pos/6)*6,visible=list.slice(start,start+6),pages=Math.max(1,Math.ceil(list.length/6));
 const focusCover=useRef(true);
 useLayoutEffect(()=>{if(focusCover.current&&selected&&!actions&&!photo){focus(`square-cover-${pos}`);focusCover.current=false;}},[pos,selected?.id,actions,photo,focus]);
 useEffect(()=>{setIndex(0);focusCover.current=true;},[platinados,query]);
 function move(next:number){if(!list.length)return;playTone(preferences.sound);pulsePad(preferences.haptic);focusCover.current=true;setIndex(Math.max(0,Math.min(next,list.length-1)));}
 function closeActions(){setActions(null);focusCover.current=true;}
 return <FocusScope autoFocus={false} onAction={(a:string)=>{
  if(actions||photo)return false;
  if(a==="square"&&selected){setActions(selected);return true;}
  if(a==="triangle"){search();return true;}
  if(a==="l2"||a==="r2"){move(pos+(a==="r2"?6:-6));return true;}
  if(a==="right"&&pos%3===2){move(pos+1);return true;}
  if(a==="left"&&pos%3===0&&pos>0){move(pos-1);return true;}
  if(a==="down"&&pos>=start+3&&pos+3<list.length){move(pos+3);return true;}
  if(a==="up"&&pos<start+3&&start>0){move(pos-3);return true;}
  return false;
 }}>
  <Box w={1600} h={900} c={p.card}>
   <ConsoleHeader p={p} s={s} page="games" home={false} go={go} search={search}/>
   <Box x={244} y={100} w={600}><Label size={39} bold color={p.ink}>Sua biblioteca</Label><Label size={18} color={p.muted} style={{marginTop:5}}>{list.length} jogos{query?` · “${query}”`:""}</Label></Box>
   <Box x={1044} y={129} w={380}><View style={{flexDirection:"row",gap:14}}>
    <Button p={p} focusKey="square-all" onPress={()=>setPlatinados(false)} style={{borderRadius:24,backgroundColor:!platinados?p.banner:p.soft}} label="Todos"><Label color={p.ink}>Todos</Label></Button>
    <Button p={p} focusKey="square-platinum" onPress={()=>setPlatinados(true)} style={{borderRadius:24,backgroundColor:platinados?p.banner:p.soft}} label="Platinados"><Label color={p.ink}>Platinados</Label></Button>
    <Button p={p} focusKey="square-search" label="Buscar jogo" onPress={search}><Icon name="search" color={p.ink}/></Button>
   </View></Box>
   {visible.map((game,i)=>{
    const n=start+i,col=i%3,row=Math.floor(i/3),active=n===pos;
    return <View key={game.id} focusable focusKey={`square-cover-${n}`} nextFocusUp={row?`square-cover-${n-3}`:"square-all"} nextFocusDown={i+3<visible.length?`square-cover-${n+3}`:undefined} nextFocusLeft={col?`square-cover-${n-1}`:undefined} nextFocusRight={col<2&&i+1<visible.length?`square-cover-${n+1}`:undefined} onFocus={()=>setIndex(n)} onPress={()=>open(game)} accessibilityLabel={`Abrir registro de ${game.title}`} style={{position:"absolute",left:258+col*406,top:192+row*324,width:310,height:329,padding:0,backgroundColor:"transparent",border:0,outline:"none"}}>
     <Box w={228} h={228}>
      <Box x={6} y={6}><Artwork game={game} width={216} height={216} fit="contain" radius={6}/></Box>
      <Svg width={228} height={228} viewBox="0 0 228 228" data-game-progress={game.id}>
       <Path d={perimeterPath(228,228,1)} fill="none" stroke={p.line} strokeWidth={2}/>
       {game.total>0&&game.earned>0?<Path d={perimeterPath(228,228,game.earned/game.total)} fill="none" stroke={p.accent} strokeWidth={3} strokeLinecap="round"/>:null}
      </Svg>
     </Box>
     {active?<Box x={-10} y={-10} w={248} h={248} style={{pointerEvents:"none"}}><Svg width={248} height={248} viewBox="0 0 248 248" data-selection-brackets="true"><Path d="M13 1H1V13 M235 1H247V13 M247 235V247H235 M13 247H1V235" fill="none" stroke={p.accent} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/></Svg></Box>:null}
     <Box x={6} y={238} w={216} h={80} style={{overflow:"hidden"}}>
      <Label size={18} bold color={p.ink} lines={1} style={{width:216}}>{game.title}</Label>
      <Box y={31} w={120}><View style={{flexDirection:"row",gap:8,alignItems:"center"}}><Icon name="clock" size={18} color={p.muted}/><Label size={16} color={p.muted}>{gameHours(game)}</Label></View></Box>
      <Box y={55} w={120}><View style={{flexDirection:"row",gap:6,alignItems:"center"}}><Icon name="trophy" size={18} color={p.muted}/><Label size={16} color={p.muted}>{game.total?`${game.earned} / ${game.total}`:"—"}</Label>{game.trophiesKnown===false?<Label size={11} color={p.muted}>parcial</Label>:null}</View></Box>
      <Box x={128} y={25} w={88}><Label size={30} bold color={p.accent} style={{textAlign:"right",lineHeight:37}}>{game.total?`${percent(game)}%`:"—"}</Label><Label size={12} color={p.muted} style={{textAlign:"right"}}>da coleção</Label></Box>
     </Box>
    </View>;
   })}
   {!list.length?<Box x={244} y={300}><Empty p={p} title="Nenhum jogo neste filtro" subtitle="Volte a Todos ou faça outra busca."/></Box>:null}
   <Box x={244} y={858} w={1160} h={32}><View style={{flexDirection:"row",alignItems:"center",gap:15}}>
    <Label size={14} color={p.muted}>L2 / R2 · Páginas</Label><Box w={18} style={{position:"relative"}}/>
    <Label size={14} color={p.muted}>X · Abrir registro</Label>
    <Button p={p} onPress={()=>selected&&setActions(selected)} label="Ações do jogo" style={{padding:0,height:28}}><Icon name="square" size={17} color={p.muted}/><Label size={14} color={p.muted}>Ações</Label></Button><Label size={14} color={p.muted}>○ · Voltar</Label>
    <View style={{flex:1}}/><Button p={p} label="Página anterior" onPress={()=>{if(start>0)move(start-6)}} style={{opacity:start===0?0.3:1}}><Icon name="left" size={20} color={p.muted}/></Button><Label size={15} color={p.muted}>{Math.floor(pos/6)+1} / {pages}</Label><Button p={p} label="Próxima página" onPress={()=>{if(start+6<list.length)move(start+6)}} style={{opacity:start+6>=list.length?0.3:1}}><Icon name="right" size={20} color={p.muted}/></Button>
   </View></Box>
   {actions?<Box w={1600} h={900} c="#07142699" style={{zIndex:40}}><FocusScope autoFocus trap onBack={()=>{closeActions();return true;}} onAction={(a:string)=>["l1","r1","l2","r2","square","triangle"].includes(a)}>
    <Box x={540} y={240} w={520} h={420} c={p.card} style={{padding:36,borderRadius:22}}><Label size={27} bold color={p.ink} lines={2}>{actions.title}</Label><Label size={16} color={p.muted} style={{marginTop:10,marginBottom:24}}>Ações do jogo</Label>
     <Button p={p} focusKey="square-action-trophies" onPress={()=>{const g=actions;setActions(null);openTrophies(g);}}><Icon name="trophy" color={p.accent}/><Label color={p.ink}>Ver troféus</Label></Button>
     <Button p={p} focusKey="square-action-photo" onPress={()=>{setPhoto(actions);setActions(null);}}><Icon name="image" color={p.accent}/><Label color={p.ink}>Modo foto</Label></Button>
     <Button p={p} focusKey="square-action-hide" onPress={()=>{update({hiddenGames:[...preferences.hiddenGames,actions.id]});setIndex(0);closeActions();}}><Icon name="close" color={p.muted}/><Label color={p.ink}>Ocultar este jogo</Label></Button>
     <Button p={p} onPress={closeActions}><Label color={p.muted}>Cancelar</Label></Button>
    </Box>
   </FocusScope></Box>:null}
   {photo?<PhotoMode game={photo} s={s} close={()=>{setPhoto(null);focusCover.current=true;}}/>:null}
  </Box>
 </FocusScope>;
}



