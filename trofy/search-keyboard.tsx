import {Slide} from "./selection";
import {useState} from "react";
import {FocusScope,View,motion} from "@ps5-react/core";
import {Box,Label,Panel} from "./ui";
import type {Colors} from "./ui";
import {cue,playTone,useExperience} from "./experience";
import {translate} from "./i18n";

const rows=["1234567890","QWERTYUIOP","ASDFGHJKL","ZXCVBNM"];
const actionIds=["submit","delete","clear","case","cancel"];
const keyId=(letter:string)=>`search-key-${/[A-Z]/.test(letter)?letter.charCodeAt(0)-65:26+Number(letter)}`;
const clamp=(n:number,max:number)=>Math.max(0,Math.min(n,max));
const left=36,top=188,keyWidth=65,keyHeight=58,stepX=74,stepY=70,actionLeft=804,actionWidth=238,actionStep=70;

export function SearchKeyboard({p,initial,submit,close,shoulder}:{p:Colors;initial:string;submit:(text:string)=>void;close:()=>void;shoulder:(action:"l1"|"r1")=>void}){
 const [draft,setDraft]=useState(initial),[upper,setUpper]=useState(true);
 const [selected,setSelected]=useState(keyId("1"));
 const {preferences}=useExperience();

 function edit(value:string){
  const erase=value==="delete"||value==="clear";
  const next=value==="delete"?Array.from(draft).slice(0,-1).join(""):value==="clear"?"":Array.from(draft+value).slice(0,40).join("");
  if(next===draft)return;
  setDraft(next);
  playTone(erase?cue.erase:cue.key);
 }
 const actions=[
  {shortcut:"R2",title:"Buscar",activate:()=>submit(draft)},
  {shortcut:"□",title:"Apagar letra",activate:()=>edit("delete")},
  {shortcut:"L2",title:"Limpar tudo",activate:()=>edit("clear")},
  {shortcut:"",title:upper?"Minúsculas":"Maiúsculas",activate:()=>{setUpper(!upper);playTone(cue.key);}},
  {shortcut:"○",title:"Cancelar",activate:close},
 ];
 const actionKey=(row:number)=>`search-${actionIds[clamp(row,actionIds.length-1)]}`;
 const rowStart=(row:number)=>left+(10-rows[row].length)*stepX/2;
 function nearest(row:number,x:number){
  return keyId(rows[row][clamp(Math.round((x-rowStart(row))/stepX),rows[row].length-1)]);
 }
 const keys=rows.flatMap((letters,row)=>Array.from(letters,(letter,col)=>{
  const x=rowStart(row)+col*stepX,y=top+row*stepY;
  const title=upper?letter:letter.toLowerCase();
  return {id:keyId(letter),x,y,width:keyWidth,title,shortcut:"",activate:()=>edit(title),
   nextFocusLeft:keyId(letters[clamp(col-1,letters.length-1)]),
   nextFocusRight:col===letters.length-1?actionKey(Math.round((y-top)/actionStep)):keyId(letters[col+1]),
   nextFocusUp:nearest(clamp(row-1,rows.length-1),x),nextFocusDown:nearest(clamp(row+1,rows.length-1),x)};
 }));
 const space={id:"search-key-space",x:rowStart(2),y:top+rows.length*stepY,width:9*stepX-9,title:"Espaço",shortcut:"△",
  activate:()=>edit(" "),nextFocusLeft:"search-key-space",nextFocusRight:actionKey(4),
  nextFocusUp:nearest(rows.length-1,rowStart(2)+(9*stepX-9)/2),nextFocusDown:"search-key-space"};
 for(const key of keys)if(key.y===top+3*stepY)key.nextFocusDown=space.id;
 const cells=[...keys,space,...actions.map((action,row)=>{
  const targetRow=clamp(Math.round(row*actionStep/stepY),rows.length);
  return {...action,id:actionKey(row),x:actionLeft,y:top+row*actionStep,width:actionWidth,
   nextFocusLeft:targetRow===rows.length?space.id:keyId(rows[targetRow].slice(-1)),nextFocusRight:actionKey(row),
   nextFocusUp:actionKey(row-1),nextFocusDown:actionKey(row+1)};
 })];
 const target=cells.find(cell=>cell.id===selected)??cells[0];

 return <Box w={1600} h={900} c="#102037DF" style={{zIndex:10}}><FocusScope autoFocus trap onBack={()=>{close();return true;}} onAction={(a:string)=>{
  if(a==="square")edit("delete");else if(a==="triangle")edit(" ");else if(a==="l2")edit("clear");else if(a==="r2")submit(draft);
  else if(a==="l1"||a==="r1")shoulder(a);else if(a!=="touchpad")return false;
  return true;
 }}>
  <motion.View initial={preferences.motion?{opacity:0,y:12,scale:.985}:false} animate={{opacity:1,y:0,scale:1}}
   transition={{type:"tween",duration:preferences.motion ? .17 : 0,ease:"easeOut"}} style={{position:"absolute",left:260,top:140,width:1080,height:620}}>
   <Panel w={1080} h={620} p={p}>
    <Box x={left} y={28} w={1006}><Label size={32} bold color={p.ink}>Buscar na sua coleção</Label></Box>
    <Box x={left} y={94} w={1006} h={66} c={p.soft} style={{borderRadius:12,paddingLeft:18,paddingRight:18,justifyContent:"center"}}>
     <Label translate={false} size={25} color={draft?p.ink:p.muted} lines={1} style={{width:894}}>{draft||translate("Nome do jogo…")}</Label>
     <Box x={932} y={22} w={60}><Label size={15} color={p.muted} style={{textAlign:"right"}}>{Array.from(draft).length}/40</Label></Box>
    </Box>
    {cells.map(cell=><Box key={cell.id} x={cell.x} y={cell.y} w={cell.width} h={keyHeight} c={p.soft} style={{borderRadius:10}}/>)}
    <Slide rect={{x:target.x,y:target.y,width:target.width,height:keyHeight}} radius={10} color={p.accent}/>
    {cells.map(({id,x,y,width,title,shortcut,activate,...navigation})=><View key={id} focusable focusKey={id}
     accessibilityLabel={translate(title)} onPress={activate} onFocus={()=>setSelected(id)} {...navigation}
     style={({pressed}:{pressed:boolean})=>({position:"absolute",left:x,top:y,width,height:keyHeight,borderRadius:10,flexDirection:"row",alignItems:"center",
      justifyContent:width===actionWidth?"space-between":"center",paddingLeft:width===actionWidth?16:0,paddingRight:width===actionWidth?16:0,gap:10,
      transform:[{scale:pressed&&preferences.motion ? .95 : 1}],backgroundColor:pressed?"#10377444":"transparent"})}>
      <Label translate={width!==keyWidth} size={width===keyWidth?25:18} bold={id===selected||id==="search-submit"} color={id===selected?"#FFFFFF":p.ink}>{title}</Label>
      {shortcut?<Label translate={false} size={15} bold color={id===selected?"#FFFFFF":p.accent}>{shortcut}</Label>:null}
    </View>)}
   </Panel>
  </motion.View>
 </FocusScope></Box>;
}
