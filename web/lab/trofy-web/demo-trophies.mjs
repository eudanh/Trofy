/** @type {import("./catalog.ts").WebTrophy[]} */
export const demoTrophies = [
  { id: "atlas-vento", gameId: "atlas", tier: "gold", title: "Mestre dos ventos", description: "Conclua a travessia dos observatórios.", earned: true, earnedAt: "2026-10-31" },
  { id: "atlas-rota", gameId: "atlas", tier: "silver", title: "Uma nova rota", description: "Encontre a passagem acima das nuvens.", earned: true, earnedAt: "2026-10-30" },
  { id: "atlas-bordo", gameId: "atlas", tier: "bronze", title: "Tudo a bordo", description: "Faça sua primeira viagem.", earned: true, earnedAt: "2026-10-29" },
  { id: "atlas-cartografo", gameId: "atlas", tier: "bronze", title: "Cartógrafo", description: "Visite todos os arquipélagos.", earned: false },
  { id: "atlas-estrelas", gameId: "atlas", tier: "silver", title: "Mapa das estrelas", description: "Descubra as cinco constelações.", earned: false },
  { id: "dunas-ambar", gameId: "dunas", tier: "silver", title: "Arcos de âmbar", description: "Atravesse o último arco de arenito.", earned: true, earnedAt: "2026-10-29" },
  { id: "dunas-brisa", gameId: "dunas", tier: "bronze", title: "Brisa do deserto", description: "Zarpe com sua embarcação solar.", earned: true, earnedAt: "2026-10-28" },
  { id: "dunas-areia", gameId: "dunas", tier: "gold", title: "Segredos da areia", description: "Encontre todas as cidades escondidas.", earned: false },
  { id: "mare-platina", gameId: "mare", tier: "platinum", title: "Guardião da maré", description: "Conquiste todos os troféus de Maré Lunar.", earned: true, earnedAt: "2026-10-31" },
  { id: "mare-farol", gameId: "mare", tier: "gold", title: "Luz na costa", description: "Acenda o farol da costa.", earned: true, earnedAt: "2026-10-30" },
  { id: "mare-voz", gameId: "mare", tier: "silver", title: "Voz do oceano", description: "Encontre os registros dos faroleiros.", earned: true, earnedAt: "2026-10-29" },
  { id: "mare-chegada", gameId: "mare", tier: "bronze", title: "Primeira maré", description: "Chegue à costa.", earned: true, earnedAt: "2026-10-28" },
];

/** @param {import("./catalog.ts").Game} game */
export function withDemoTrophyCounts(game) {
  const trophies = demoTrophies.filter(trophy => trophy.gameId === game.id);
  return {
    ...game,
    total: trophies.length,
    earned: trophies.filter(trophy => trophy.earned).length,
    platinum: trophies.some(trophy => trophy.earned && trophy.tier === "platinum"),
  };
}
