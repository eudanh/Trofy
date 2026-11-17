// Browser-only presentation data; never imported by the console entry.
import {art} from "../../trofy/art";
import {games,allTrophies,memories,sessions,trophiesFor} from "../../trofy/model";
import {demoSnapshot} from "../../trofy/startup";
import atlas from "../../docs/images/atlas-das-nuvens.png";
import dunes from "../../docs/images/dunas-de-ambar.png";
import tides from "../../docs/images/mare-lunar.png";

export function useReadmePreview(english=false){
  const specs=[
    {id:"gow",title:english?"Cloud Atlas":"Atlas das Nuvens",minutes:1680,earned:18,total:36,image:atlas},
    {id:"ghost",title:english?"Amber Dunes":"Dunas de Âmbar",minutes:1080,earned:12,total:28,image:dunes},
    {id:"spider",title:english?"Lunar Tide":"Maré Lunar",minutes:2220,earned:42,total:42,image:tides},
  ];
  const fictional=specs.map(({image,...g},i)=>({...g,platform:"PS5" as const,lastPlayed:english?(i===0?"Today":"Yesterday"):(i===0?"Hoje":"Ontem"),genre:english?"Adventure":"Aventura",description:english?"Fictional game created for the Trofy preview.":"Jogo fictício criado para ilustrar a interface do Trofy."}));
  games.splice(0,games.length,...fictional);
  for(const game of specs)for(const kind of ["cover","hero","memory"])
    (art as Record<string,string>)[`${game.id}_${kind}`]=game.image;
  allTrophies.splice(0,allTrophies.length,...fictional.flatMap(game=>trophiesFor(game).map((t,i)=>english?{...t,title:["Journey Complete","Above the Clouds","The Long Way Home","A New Horizon"][i]??`Journey Milestone ${i+1}`,description:"An illustrative trophy for the Trofy preview."}:t)));
  memories.splice(0,memories.length,...specs.map((g,i)=>({id:`preview-${i}`,gameId:g.id,title:(english?["Above the Clouds","Across the Dunes","Coastal Lights"]:["Acima das nuvens","Travessia das dunas","Luzes da costa"])[i],date:`2026-10-${31-i}T12:00:00Z`,kind:"image" as const,artKey:`${g.id}_memory`})));
  sessions.splice(0,sessions.length,...specs.map(g=>({gameId:g.id,label:english?"Today":"Hoje",date:english?"Oct 31, 2026":"31 out. 2026",minutes:60})));
  demoSnapshot.profile=english?"odan":"Jogador";
}
