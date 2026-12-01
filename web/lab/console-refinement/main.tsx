import {createRoot} from "react-dom/client";
import App from "./App";
import {Preview} from "../../native-adapter";
import "../../preview.css";
import "./preview.css";
import "../../browser-feedback";
import {useReadmePreview} from "../readme-preview";
import {art} from "../../../trofy/art";
import {allTrophies,games,trophiesFor} from "../../../trofy/model";

useReadmePreview();
if(new URLSearchParams(location.search).get("navigation")==="wide"){
  const originals=[...games];
  const pictures:Record<string,string>=art;
  const titles=["Porto de Vidro","Vale das Estrelas","Órbita de Inverno","Farol Boreal","Sinal do Deserto","Estação Aurora"];
  titles.forEach((title,i)=>{
    const original=originals[i%originals.length];
    const id="study-"+i;
    const game={...original,id,title,earned:i===titles.length-1?0:original.earned,total:i===titles.length-1?0:original.total};
    pictures[id+"_cover"]=pictures[original.id+"_cover"];
    pictures[id+"_hero"]=pictures[original.id+"_hero"];
    games.push(game);
    if(game.total)allTrophies.push(...trophiesFor(game));
  });
}
globalThis.__trofyPreview=true;
createRoot(document.getElementById("root")!).render(<Preview lab strictNavigation><App/></Preview>);
