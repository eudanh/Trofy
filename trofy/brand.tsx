import {Image,Svg,Path,View,motion} from "@ps5-react/core";
import {Label} from "./ui";
import mark from "./assets/trofy-mark-white.png";

export function TrofyMark({size=128}:{size?:number}){
 return <Image source={mark} resizeMode="contain" style={{width:size,height:size}}/>;
}
function LoadingRay({side,index,enabled}:{side:number;index:number;enabled:boolean}){
 const angle=(index-1)*28*Math.PI/180;
 const x=side*Math.cos(angle),y=Math.sin(angle);
 const anchor=side<0?673:928;
 return <motion.View
  initial={enabled?{x:-12*x,y:-12*y,opacity:1}:false}
  animate={enabled?{x:84*x,y:84*y,opacity:0}:{x:0,y:0,opacity:.65}}
  transition={{type:"tween",duration:.57,ease:"easeOut"}}
  style={{position:"absolute",left:anchor-60,top:208+index*90,width:120,height:72}}>
   <Svg width={120} height={72} viewBox="0 0 120 72">
    <Path d={`M60 36L${60+52*x} ${36+52*y}`} fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round"/>
   </Svg>
 </motion.View>;
}
export function Opening({ready,motionEnabled,showSlogan=true}:{ready:boolean;motionEnabled:boolean;showSlogan?:boolean}){
 return <motion.View initial={{opacity:1}} animate={{opacity:ready?0:1}}
  transition={{type:"tween",duration:motionEnabled?.28:.08,delay:motionEnabled?.57:0}}
  style={{position:"absolute",left:0,top:0,width:1600,height:900,backgroundColor:"#0B2E82",zIndex:20}}>
  {/* Static while data is read. Mount the six one-shot rays only at ready. */}
  {ready&&motionEnabled?[-1,1].flatMap(side=>[0,1,2].map(index=><LoadingRay key={`${side}:${index}`} side={side} index={index} enabled/>)):null}
  <motion.View initial={{scale:1}} animate={{scale:ready&&motionEnabled?1.045:1}}
   transition={{type:"tween",duration:.3,ease:"easeOut"}}
   style={{position:"absolute",left:640,top:174,width:320,height:320}}>
   <TrofyMark size={320}/>
  </motion.View>
  <View style={{position:"absolute",left:0,top:530,width:1600,alignItems:"center",gap:12}}>
   <Label size={48} bold color="#FFFFFF">Trofy</Label>
   {showSlogan?<Label size={18} color="#BED0EE">Cada jogo, uma história.</Label>:null}
  </View>
 </motion.View>;
}
