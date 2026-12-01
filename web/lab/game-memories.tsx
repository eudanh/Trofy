import { View } from "@ps5-react/core";
import { Button, Icon, Label, MemoryTile } from "../../trofy/ui";
import type { ScreenProps } from "../../trofy/screens";
import type { Game } from "../../trofy/model";

export const memoriesPerPage = 4;
export function GameMemories({ p, s, game, show, index, setIndex }: ScreenProps & { game: Game; index: number; setIndex: (index: number) => void }) {
  const memories = s.memories.filter(item => item.gameId === game.id);
  const pages = Math.max(1, Math.ceil(memories.length / memoriesPerPage));
  const current = Math.min(Math.max(index, 0), pages - 1);
  return <>
    <Label size={30} bold color={p.ink}>Memórias do jogo</Label>
    <Label size={18} color={p.muted} style={{ marginTop: 8 }}>Capturas ilustrativas · L2 / R2 para mudar de página</Label>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 18, marginTop: 16 }}>
      {memories.slice(current * memoriesPerPage, (current + 1) * memoriesPerPage).map(memory => <MemoryTile key={memory.id} memory={memory} p={p} width={634} height={170} onPress={() => show(memory)}/>)}
    </View>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 22, marginTop: 14 }}>
      <Button p={p} label="Página anterior de memórias" onPress={() => setIndex(Math.max(0, current - 1))}><Icon name="left" color={p.accent}/><Label color={p.accent}>L2 · Anterior</Label></Button>
      <Label size={16} color={p.muted}>Página {current + 1} de {pages}</Label>
      <Button p={p} label="Próxima página de memórias" onPress={() => setIndex(Math.min(pages - 1, current + 1))}><Label color={p.accent}>Próxima · R2</Label><Icon name="right" color={p.accent}/></Button>
    </View>
    {!memories.length ? <Label color={p.muted} style={{ marginTop: 24 }}>Ainda sem memórias deste jogo.</Label> : null}
  </>;
}
