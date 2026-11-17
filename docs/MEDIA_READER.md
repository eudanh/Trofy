# Capturas e prévias

A galeria consulta os diretórios de capturas do jogo selecionado, com paginação,
limites de quantidade e prazo. As imagens são decodificadas conforme necessário.
Clipes possuem prévias quando disponíveis; o aplicativo não reproduz vídeos.

## Associação dos dados

Metadados auxiliares identificam jogo, tipo, perfil e, quando confirmado, o
vínculo com uma conquista. Um vínculo não é inferido apenas por nome ou horário.
Referências opacas chegam à interface; caminhos arbitrários não são expostos.

## Imagens

PNG, JPEG, DDS e JPEG XR reconhecidos usam a resolução da fonte, dentro dos
limites do decodificador e do cache. O tamanho visual é ajustado pela interface.
JPEG XR HDR pode exigir conversão de cor para a saída SDR do renderer.
Uma imagem incompatível ou grande demais gera um diagnóstico; não é reduzida
silenciosamente para contornar o orçamento.

Prévias são preferidas aos originais grandes. Uma foto validada pode ser usada
como alternativa, respeitando os mesmos limites. O corpo de um vídeo não é
aberto para gerar uma thumbnail. Fotos e vídeos não são copiados para o
armazenamento persistente do Trofy.

## Referências de formato

- [airpsx — metadados](https://github.com/barisyild/airpsx/blob/aed9f7b54c45cd606969a6dceda5470528576803/src/hx/well/handler/media/MediaListHandler.hx)
- [airpsx — miniaturas](https://github.com/barisyild/airpsx/blob/aed9f7b54c45cd606969a6dceda5470528576803/src/hx/well/handler/media/MediaThumbnailHandler.hx)
- [Porkfolio — estrutura de capturas](https://github.com/StonedModder/Porkfolio/blob/e9133ceb08cd996a97da8a7fcc609645b8be0718/src/ipc/media.js)

Referências de formato não significam incorporação dos servidores ou das
operações de edição desses projetos. Testes públicos usam dados sintéticos.
