import {View} from "@ps5-react/core";
import {Artwork,Box,Button,Empty,Icon,Label,Title} from "./ui";
import type {ScreenProps} from "./screens";
import type {Game} from "./model";
export function GalleryOverview({p,s,choose,page,setPage}:ScreenProps&{choose:(game:Game)=>void;page:number;setPage:(n:number)=>void}){
 const pages=Math.max(1,Math.ceil(s.games.length/6)),current=Math.min(page,pages-1);
 return <>
  <Title p={p}>Sua galeria</Title><Label size={18} color={p.muted}>Escolha um álbum para explorar suas fotos e clipes.</Label>
  {s.games.slice(current*6,current*6+6).map((g,i)=><Button key={g.id} p={p} focusKey={`gallery-album-${g.id}`} label={`Abrir álbum de ${g.title}`} onPress={()=>choose(g)} style={{position:"absolute",left:(i%3)*434,top:100+Math.floor(i/3)*220,width:420,height:202,padding:16,gap:18,backgroundColor:p.card,borderWidth:1,borderColor:p.line}}>
   <Artwork game={g} width={154} height={154} fit="contain" radius={8}/><View style={{width:210,gap:12}}><Label translate={false} size={20} bold color={p.ink} lines={2}>{g.title}</Label><Label size={14} color={p.muted}>Fotos e clipes</Label><View style={{flexDirection:"row",gap:8,alignItems:"center"}}><Label size={16} color={p.accent}>Ver álbum</Label><Icon name="arrow" color={p.accent} size={18}/></View></View>
  </Button>)}
  {!s.games.length?<Box y={140}><Empty p={p} title="Nenhum álbum disponível" subtitle="Os jogos disponíveis na sua coleção aparecerão aqui."/></Box>:null}
  <Box y={550} w={1290}><View style={{flexDirection:"row",gap:20,alignItems:"center"}}><Button p={p} label="Álbuns anteriores" onPress={()=>setPage(Math.max(0,current-1))}><Icon name="left" color={p.accent}/></Button><Label color={p.muted}>Álbuns · {current+1} / {pages}</Label><Button p={p} label="Próximos álbuns" onPress={()=>setPage(Math.min(pages-1,current+1))}><Icon name="right" color={p.accent}/></Button></View></Box>
 </>;
}
