import type {Game,Trophy} from "./model";
const degrees={platinum:0,gold:1,silver:2,bronze:3};
export function photoHighlights(game:Game,trophies:Trophy[]){
 const earned=trophies.filter(t=>t.gameId===game.id&&t.earned&&t.stateKnown!==false);
 const medals=[...earned].sort((a,b)=>degrees[a.tier]-degrees[b.tier]||(a.id<b.id?-1:a.id>b.id?1:0)).slice(0,3);
 const platinum=earned.some(t=>t.tier==="platinum");
 return {medals,platinum,complete:game.total>0&&game.trophiesKnown!==false&&game.earned===game.total};
}
