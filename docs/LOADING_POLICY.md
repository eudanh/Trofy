# Carregamento e memória

## Abertura e navegação

A consulta inicial reúne um índice limitado de jogos, atividade e contagens.
Detalhes completos e imagens são buscados conforme a navegação. A preparação
da primeira tela tem prazo: um arquivo indisponível não pode manter a abertura
esperando indefinidamente. O aplicativo não carrega a galeria inteira ao iniciar.

Pedidos repetidos compartilham resultados. Páginas de metadados usam um cache
limitado; a posição das telas é preservada. Referências mantêm imagens visíveis
ativas e o fundo do último jogo pode ser reutilizado entre telas.
Itens fora da tela podem ser descartados para respeitar o orçamento e relidos
ao serem necessários. Não existe retenção ilimitada de toda a coleção.

Na abertura, o Trofy prepara as duas primeiras fileiras de Jogos, os ícones
visíveis de Conquistas, o destaque do Início, as primeiras prévias da Galeria e
as capas dos jogos mais jogados. A espera por imagens tem prazo de cinco segundos
após receber o catálogo. Em arenas menores, a preparação permanece limitada à
abertura. Ao segurar Quadrado, o fundo entra na fila antes do Modo Foto abrir.

## Cache de imagens

O Trofy tenta reservar uma arena de 512 MiB, com até 256 MiB para pixels.
Se a reserva falhar, tenta arenas de 320, 256 e 192 MiB, com limites de pixels
de 192, 128 e 96 MiB, respectivamente. O restante da arena fica disponível
para outras alocações, como interface, fontes e JavaScript.
O diagnóstico mostra a arena própria e não a RAM total do processo ou do console.

Fontes comprimidas, dimensões, número de pixels, transporte e decodificadores
possuem limites independentes. Formatos inválidos ou originais que excedam os
limites são recusados com diagnóstico. Não há redução silenciosa da resolução
nem compressão adicional das imagens locais. O renderer ajusta o tamanho exibido.

## Mídias e dados parciais

A galeria consulta apenas os grupos e páginas necessários. Abertura de fotos
usa o original sob demanda. Clipes usam somente metadados e prévias.
Limites atingidos e estados desconhecidos são apresentados como dados parciais,
sem transformar valores ausentes em zero confirmado.

## Persistência e execução

O índice, as preferências, as capas e os fundos do Trofy ficam em `/data/trofy/`.
Fotos, vídeos e fontes do console não são modificados. Não há coleta residente
após fechar o aplicativo. Consulte PERSISTENCE.md e LOCAL_READER.md.

Testes cobrem limites, cache, referências visíveis e bibliotecas sintéticas.
Eles não equivalem a um benchmark de memória ou GPU do PS5.
