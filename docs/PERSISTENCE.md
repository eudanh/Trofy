# Armazenamento próprio

## Escopo e proteção

Única raiz: `/data/trofy/`, com marcador `owner`. Subpastas de perfil usam oito
dígitos hexadecimais e guardam `index.json`, `preferences.json` e duas artes por
jogo, `cover-PPSAxxxxx.argb` e `background-PPSAxxxxx.argb` (também para CUSA).
As artes consultadas são salvas em pixels ARGB originais. Temporários ficam no
mesmo diretório. Fotos, vídeos e cache de shaders ficam fora desse armazenamento.

Não adota pasta preexistente sem o marcador esperado. Usa descritores de
diretório, nomes fixos e `O_NOFOLLOW`; recusa links e arquivos especiais.
Só o módulo de persistência do payload tem a exceção de escrita; a interface
nativa mantém RAM e IPC limitado. JavaScript não recebe uma API de caminhos.
Fontes do console seguem somente leitura, sem mudança de permissões de pastas.

Grava em temporário exclusivo, blocos de até 64 KiB, fsync e rename atômico
no mesmo diretório. Falha preserva a versão anterior; temporário próprio
interrompido pode ser substituído. Não há limpeza dos arquivos do sistema.

## Atualização

A abertura pede ao leitor o índice atualizado do mesmo perfil. O leitor reutiliza
o índice anterior e devolve as preferências junto ao primeiro resultado. A interface
espera essas preferências antes de salvar padrões. Não lê disco no thread de UI.
Sem cache, usa a abertura limitada existente;
sem acesso a `/data`, funciona em memória e informa a falha, sem elevar permissões.

Revisão de inode/tamanho/data permite reutilizar atividade inalterada. Quando
muda, compara chaves das sessões e soma somente o acréscimo de duração.
Reconfere metadados e estados; reutiliza descrições de troféus inalteradas.
Detalhes novos ficam sob demanda, começando por um jogo na abertura.
Capas e fundos conferem a revisão dos metadados. Um jogo desinstalado pode
recuperar as duas artes já salvas. O Modo Foto usa a capa quando o fundo está
indisponível. Uma leitura parcial não confirma exclusão de jogos.
Contadores novos conhecidos substituem antigos mesmo com descrições adiadas.
Dados nunca coletados que já desapareceram não são recuperados por criar cache.

## Limites

- 256 MiB por perfil, incluindo espaço do temporário durante a substituição.
  Sem expulsão automática em disco nesta implementação; no limite, recusa novas
  gravações e preserva os arquivos anteriores. Capas e fundos compartilham até 248 MiB para
  reservar espaço ao índice e preferências.
- Índice até 4 MiB, 1024 jogos, 4096 troféus e 4096 chaves de sessões;
  preferências até 4096 bytes. Limites mantêm diagnóstico de leitura parcial.
- Transporte do leitor até 2 MiB; adia detalhes para caber. Não salva a base de
  contabilidade incremental sem suas chaves de deduplicação correspondentes.
- O cache de pixels em RAM segue os limites de LOADING_POLICY.md.
- Preferências: gravação agrupada após 350 ms, mensagem de até 4096 bytes
  (`TFS4`), confirmação explícita. Consultas de índice, imagens e gravação são
  serializadas; cada job tem prazo e o helper mantém expiração de cinco segundos.
  Não há processo residente. Ao fechar, tenta concluir até duas gravações pendentes
  com prazo de três segundos cada, antes de encerrar os recursos do app.

Testes locais: limites, links/hardlinks, marcador inválido, perfil divergente,
fontes com hashes intactos, capa e fundo após desinstalação simulada e hidratação
das preferências no QuickJS. Não equivalem a teste físico no PS5.

O usuário controla a remoção desta única pasta própria ao desinstalar.
Isso não garante ausência de registros de execução criados pelo sistema.
