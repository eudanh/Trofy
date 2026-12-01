import {test} from "node:test";
import assert from "node:assert/strict";
import {hiddenGameIds,visibleCollection} from "../trofy/visibility.ts";
import {collectionMetrics,highlightedTrophy,recentMemories} from "../trofy/home-data.ts";
import type {Snapshot} from "../trofy/startup.ts";
test("hidden IDs stay bounded, unique and cannot be filesystem paths",()=>{
 assert.deepEqual(hiddenGameIds(["PPSA00001","PPSA00001","../file","CUSA00002",null]),["PPSA00001","CUSA00002"]);
 assert.equal(hiddenGameIds(Array.from({length:250},(_,i)=>"PPSA"+String(i).padStart(5,"0"))).length,200);
});

test("hidden games contribute no hours, trophies, platinum, highlights or photos; restoration retains data",()=>{
 const s:Snapshot={profile:"Local",mode:"live",games:[
  {id:"PPSA00001",title:"Hidden",platform:"PS5",minutes:600,earned:30,total:30,lastPlayed:"2026-10-27",genre:"",description:"",timeKnown:true,trophiesKnown:true},
  {id:"PPSA00002",title:"Visible",platform:"PS5",minutes:120,earned:2,total:20,lastPlayed:"2026-10-26",genre:"",description:"",timeKnown:true,trophiesKnown:true}],
  trophies:[{id:"hidden",gameId:"PPSA00001",tier:"platinum",earned:true,title:"Hidden",description:""},{id:"visible",gameId:"PPSA00002",tier:"bronze",earned:true,title:"Visible",description:""}],
  memories:[{id:"hidden-image",gameId:"PPSA00001",kind:"image",date:"2026-10-27T12:00:00Z",title:"Hidden"},{id:"hidden-video",gameId:"PPSA00001",kind:"video",date:"2026-10-27T12:00:01Z",title:"Hidden clip"},{id:"visible-image",gameId:"PPSA00002",kind:"image",date:"2026-10-26T12:00:00Z",title:"Visible"}]};
 const visible=visibleCollection(s,["PPSA00001"]);
 assert.deepEqual(collectionMetrics(visible).map(m=>m.value),["1","2 h","2","0"]);
 assert.equal(highlightedTrophy(visible)?.id,"visible");
 assert.deepEqual(recentMemories(3,visible.memories).map(m=>m.id),["visible-image"]);
 const empty=visibleCollection(s,["PPSA00001","PPSA00002"]);
 assert.equal(empty.games.length,0);assert.equal(empty.memories.length,0);assert.equal(empty.trophies.length,0);
 assert.equal(visibleCollection(s,[]).games[0].minutes,600);assert.equal(s.memories.length,3);
});
test("hiding filters games and linked items without deleting collected source data",()=>{
 const snapshot={games:[{id:"PPSA00001"},{id:"PPSA00002"}],trophies:[{gameId:"PPSA00001"}],memories:[{gameId:"PPSA00001"},{gameId:"PPSA00002"}]} as any;
 const visible=visibleCollection(snapshot,["PPSA00001"]);
 assert.equal(visible.games.length,1);assert.equal(visible.trophies.length,0);assert.equal(visible.memories.length,1);
 assert.equal(snapshot.games.length,2);assert.equal(snapshot.trophies.length,1);assert.equal(snapshot.memories.length,2);
 assert.equal(visibleCollection(snapshot,[]),snapshot);
});
