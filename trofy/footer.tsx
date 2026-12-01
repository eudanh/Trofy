import type {ReactNode} from "react";
import {View} from "@ps5-react/core";
import {Box,Icon,Label} from "./ui";
export function ControlHint({control,label,color}:{control:string;label:string;color:string}){
 return <View style={{flexDirection:"row",alignItems:"center",gap:6}}>
  {control==="options"||control==="square"?<Icon name={control} size={18} color={color}/>:<Label translate={false} size={13} bold color={color}>{control}</Label>}
  <Label size={14} color={color}>{label}</Label>
 </View>;
}
// A single TV-safe baseline and symmetric padding for every screen.
export const FOOTER={left:180,top:872,width:1240,height:28};
export function Footer({children,right,background}:{children:ReactNode;right?:ReactNode;background:string}){
 return <Box y={FOOTER.top} w={1600} h={FOOTER.height} c={background}>
  <Box x={FOOTER.left} y={2} w={FOOTER.width} h={24}><View style={{height:24,flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:20}}><View style={{flexDirection:"row",alignItems:"center",gap:14}}>{children}</View>{right}</View></Box>
 </Box>;
}
