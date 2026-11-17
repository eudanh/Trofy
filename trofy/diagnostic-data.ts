import type { Snapshot } from "./startup";

export function readingSummary(s: Snapshot): string[] {
  if (s.mode === "unavailable") return ["A coleção local não pôde ser consultada nesta leitura."];
  const rows: string[] = [];
  if(s.diagnostics?.includes("CACHE:SESSION_ONLY"))rows.push("Dados em memória nesta versão. A coleção é relida a cada abertura.");
  const unknownTime = s.games.filter((g) => g.timeKnown === false).length;
  const missingTrophies = s.games.filter((g) => !g.total).length;
  const unknownTrophies = s.games.filter((g) => g.total > 0 && g.trophiesKnown === false).length;
  if (unknownTime) rows.push(`${unknownTime} jogo(s) sem tempo de uso confirmado.`);
  if (missingTrophies) rows.push(`${missingTrophies} jogo(s) sem lista de troféus acessível nesta leitura.`);
  if (unknownTrophies) rows.push(`Em ${unknownTrophies} jogo(s), a leitura não confirmou o estado de todos os troféus.`);
  if (s.detailsDeferred) rows.push("Detalhes adicionais são consultados ao abrir cada jogo.");
  if (s.diagnostics?.some((c) => /:(LIMIT|DEADLINE|TIMEOUT)|:STEP:(9|18)(:|$)/.test(c))) rows.push("A consulta atingiu um limite de registros ou de tempo.");
  if (s.partial && !rows.length) rows.push("Alguma fonte local não pôde ser confirmada. Consulte os códigos abaixo.");
  if (!rows.length) rows.push("Resumo disponível. Imagens e capturas são consultadas separadamente.");
  return rows;
}
export function artFailureLabel(code: string) {
  if (code.includes("ART:ERROR:1")) return "Arquivo ausente, inacessível ou ainda não finalizado.";
  if (code.includes("ART:ERROR:2")) return "Formato, conteúdo ou dimensão recusados pelo decodificador.";
  if (code.includes("ART:ERROR:3") || code.includes("MEMORY_BUDGET")) return "A imagem não coube no limite de memória disponível.";
  if (code.includes("ART:ERROR:4") || code.includes("INCOMPLETE")) return "A leitura não terminou no prazo ou a conexão local foi encerrada.";
  return "Não foi possível disponibilizar esta imagem nesta leitura.";
}
