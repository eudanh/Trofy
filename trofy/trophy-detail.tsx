import { useLayoutEffect, useRef, useState } from "react";
import { FocusScope, View, useFocus } from "@ps5-react/core";
import { useCollectionPage } from "./collection-pages";
import type { Trophy, Memory } from "./model";
import type { Snapshot } from "./startup";
import { Box, Button, Icon, Label, MemoryTile, Panel, TrophyArtwork, tierColor, tierLabels } from "./ui";
import type { Colors } from "./ui";

export function TrophyDetail({trophy,snapshot,p,show,close}: {
  trophy:Trophy; snapshot:Snapshot; p:Colors; show:(memory:Memory, list?:Memory[])=>void; close:()=>void;
}) {
  const {focus}=useFocus();
  const focusPage=useRef(false);
  const [history,setHistory]=useState([{cursor:"",row:0}]);
  const {cursor,row}=history[history.length-1];
  const page=useCollectionPage(`trophy:${trophy.id.slice(-4)}`,trophy.gameId,cursor,
    snapshot.mode==="live"&&trophy.earned&&trophy.stateKnown!==false);
  const media=page.value?.memories??[];
  const game=snapshot.games.find(g=>g.id===trophy.gameId);
  const visible=media.slice(row*4,row*4+4);
  const previous=history.length>1;
  const nextCursor=page.value?.mediaMore?page.value.mediaCursor:undefined;
  const localNext=row*4+4<media.length;
  const cursorNext=nextCursor&&!history.some(position=>position.cursor===nextCursor)&&history.length<64?nextCursor:"";
  useLayoutEffect(()=>{
    if(!focusPage.current)return;
    if(visible[0]&&focus(`memory-${visible[0].id}`))focusPage.current=false;
    else if(page.error||page.value){focusPage.current=false;focus(previous?"trophy-media-previous":"trophy-detail-back");}
  },[cursor,row,visible[0]?.id,page.error,page.value,focus,previous]);
  const state=trophy.stateKnown===false?"Estado indisponível":trophy.earned?"Conquistado":"A conquistar";
  return <Box w={1600} h={900} c={p.bg} style={{zIndex:11}}>
    <FocusScope autoFocus trap onBack={()=>{close();return true;}}>
      <Box x={100} y={42} w={1400}>
        <Button p={p} focusKey="trophy-detail-back" onPress={close} label="Voltar ao jogo" style={{width:106,height:42,padding:6}}><Icon name="back" color={p.accent} size={20}/><Label size={16} color={p.accent}>Voltar</Label></Button>
        <Panel y={72} w={1400} h={230} p={p}><Box x={24} y={24} w={1352}><View style={{flexDirection:"row",gap:26,alignItems:"center"}}>
          <TrophyArtwork trophy={trophy} p={p} size={100}/>
          <View style={{flex:1,gap:8}}>
            <Label translate={false} size={16} color={p.accent} bold>{game?.title??trophy.gameId}</Label>
            <Label translate={false} size={36} color={p.ink} bold lines={2}>{trophy.title}</Label>
            <View style={{flexDirection:"row",alignItems:"center",gap:10}}>
              <Icon name="trophy" size={19} color={tierColor[trophy.tier]}/>
              <Label size={17} color={p.ink}>{tierLabels[trophy.tier]}</Label>
              <Label translate={false} size={17} color={p.muted}>·</Label>
              <Label size={17} color={trophy.earned?p.accent:p.muted}>{state}</Label>
            </View>
          </View>
        </View>
        <Label translate={false} size={20} color={p.muted} style={{marginTop:20}} lines={2}>{trophy.description}</Label></Box></Panel>
        <Box y={325} w={1400}>
        <Label size={25} color={p.ink} bold>Memórias desta conquista</Label>
        <View style={{flexDirection:"row",gap:20,marginTop:16}}>
          {visible.map(m=><MemoryTile key={m.id} memory={m} p={p} width={330} height={186} onPress={()=>show(m,visible)}/>)}
        </View>
        {!media.length&&(page.value||!trophy.earned||trophy.stateKnown===false||snapshot.mode!=="live")?<Label size={19} color={p.muted} style={{marginTop:24}}>Nenhuma captura acessível vinculada a este troféu.</Label>:null}
        {snapshot.mode==="live"&&trophy.earned&&trophy.stateKnown!==false&&!page.value&&!page.error?<Label size={19} color={p.muted} style={{marginTop:24}}>Carregando memórias da conquista…</Label>:null}
        {page.error?<Label size={19} color={p.muted} style={{marginTop:24}}>Não foi possível consultar as capturas desta conquista.</Label>:null}
        {previous||localNext||cursorNext?<View style={{flexDirection:"row",gap:20,marginTop:20}}>
          {previous?<Button p={p} focusKey="trophy-media-previous" onPress={()=>{focusPage.current=true;setHistory(history.slice(0,-1));}}><Icon name="left" color={p.accent}/><Label color={p.accent}>Anterior</Label></Button>:null}
          {localNext||cursorNext?<Button p={p} focusKey="trophy-media-next" onPress={()=>{
            focusPage.current=true;
            const target=localNext?{cursor,row:row+1}:{cursor:cursorNext,row:0};
            setHistory([...history,target]);
          }}><Label color={p.accent}>Próxima</Label><Icon name="right" color={p.accent}/></Button>:null}
        </View>:null}
        </Box>
      </Box>
    </FocusScope>
  </Box>;
}
