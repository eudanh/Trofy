import test from "node:test";
import assert from "node:assert/strict";
import {adjustPhotoFrame,initialPhotoFraming,photoImageFrame} from "../trofy/photo-framing.ts";

test("both poster crops remain covered at every pan/zoom limit, without distorting original aspect",()=>{
 for(const [w,h] of [[1920,1080],[512,512],[900,1600]])for(const vh of [530,800])for(const zoom of [1,1.35,2])for(const x of [-1,0,1])for(const y of [-1,0,1]){
  const frame=photoImageFrame(w,h,450,vh,{x,y,zoom});
  assert.ok(frame.left<=.00001&&frame.top<=.00001);
  assert.ok(frame.left+frame.width>=450-.00001&&frame.top+frame.height>=vh-.00001);
  assert.ok(Math.abs(frame.width/frame.height-w/h)<1e-8);
 }
});
test("expanded editor and final poster use the same crop at different display sizes",()=>{
 const crop={x:.4,y:-.25,zoom:1.6};
 for(const h of [530,800]){
  const final=photoImageFrame(1920,1080,450,h,crop),factor=680/h;
  const edit=photoImageFrame(1920,1080,450*factor,680,crop);
  for(const key of ["left","top","width","height"] as const)assert.ok(Math.abs(edit[key]-final[key]*factor)<1e-8);
 }
});
test("photo controls saturate at 100–200% zoom and bounded pan without changing the source state",()=>{
 for(const action of ["up","down","left","right","l2","r2"]){
  let state={...initialPhotoFraming};for(let i=0;i<100;i++)state=adjustPhotoFrame(state,action);
  assert.ok(state.zoom>=1&&state.zoom<=2&&Math.abs(state.x)<=1&&Math.abs(state.y)<=1);
 }
 assert.deepEqual(initialPhotoFraming,{x:0,y:0,zoom:1});
 assert.ok(Object.values(photoImageFrame(NaN,0,450,530,{x:NaN,y:Infinity,zoom:NaN})).every(Number.isFinite));
});
