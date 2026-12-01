import {test} from "node:test";
import assert from "node:assert/strict";
import {photoHighlights} from "../trofy/photo-data.ts";
import type {Game,Trophy} from "../trofy/model.ts";
const game:Game={id:"one",title:"Example",platform:"PS5",minutes:60,earned:4,total:4,lastPlayed:"",genre:"",description:""};
const trophy=(id:string,tier:Trophy['tier'],earned=true,stateKnown=true,gameId="one"):Trophy=>({id,gameId,tier,earned,stateKnown,title:id,description:""});
test("photo medals use confirmed earned degrees, not rarity or other games",()=>{
 const rows=[trophy("b","bronze"),trophy("s","silver"),trophy("p","platinum"),trophy("g","gold"),trophy("unknown","platinum",true,false),trophy("locked","platinum",false),trophy("other","platinum",true,true,"two")];
 const result=photoHighlights(game,rows);
 assert.deepEqual(result.medals.map(t=>t.id),["p","g","s"]);assert.equal(result.platinum,true);assert.equal(rows[0].id,"b");
});
test("100 percent and partial counters do not manufacture a platinum",()=>{
 assert.equal(photoHighlights(game,[]).platinum,false);
 assert.equal(photoHighlights({...game,trophiesKnown:false},[]).complete,false);
 assert.equal(photoHighlights({...game,total:0,earned:0},[]).complete,false);
});
