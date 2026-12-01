export type PhotoFraming={x:number;y:number;zoom:number};
export const initialPhotoFraming:PhotoFraming={x:0,y:0,zoom:1};
export function adjustPhotoFrame(value:PhotoFraming,action:string):PhotoFraming{
 const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
 return {x:clamp(value.x+(action==="right"?.08:action==="left"?-.08:0),-1,1),
  y:clamp(value.y+(action==="down"?.08:action==="up"?-.08:0),-1,1),
  zoom:clamp(Math.round((value.zoom+(action==="r2"?.05:action==="l2"?-.05:0))*100)/100,1,2)};
}
export function photoImageFrame(width:number|undefined,height:number|undefined,viewWidth:number,viewHeight:number,value:PhotoFraming){
 const w=width&&Number.isFinite(width)&&width>0?width:16,h=height&&Number.isFinite(height)&&height>0?height:9;
 const zoom=Number.isFinite(value.zoom)?Math.max(1,Math.min(2,value.zoom)):1;
 const scale=Math.max(viewWidth/w,viewHeight/h)*zoom;
 const drawWidth=w*scale,drawHeight=h*scale;
 const x=Number.isFinite(value.x)?Math.max(-1,Math.min(1,value.x)):0,y=Number.isFinite(value.y)?Math.max(-1,Math.min(1,value.y)):0;
 return {left:-(drawWidth-viewWidth)*(1-x)/2,top:-(drawHeight-viewHeight)*(1-y)/2,width:drawWidth,height:drawHeight};
}
