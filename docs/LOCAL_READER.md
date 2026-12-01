# Leitor local

O leitor consulta atividade, metadados, troféus e referências de capturas em
primeiro plano. A interface envia pedidos limitados por um canal IPv4 loopback
para o carregador local existente. Não há descoberta de IPs, acesso à LAN,
servidor FTP ou serviço de coleta residente.

## Contrato

- Pedidos vinculados ao perfil ativo, com nonce, prazo e tamanho limitados.
- Handshake TFY3 antes do pedido; respostas de outra revisão são recusadas.
- Fontes do console abertas somente para leitura, com formatos validados.
- JavaScript não recebe uma API de caminhos ou comandos arbitrários.
- Estatísticas iniciais e detalhes de páginas são consultas separadas.
- Pedidos de metadados, imagens e preferências são serializados.
- O leitor temporário encerra após o pedido ou o prazo; não acompanha jogos com o app fechado.

## SDK e isolamento

O SDK comunitário fixado inicializa as permissões do próprio processo temporário.
Isso é diferente de alterar permissões de pastas. O build verifica o runtime do
SDK por hash e audita os símbolos do leitor. A escrita em disco fica limitada aos
arquivos próprios de `/data/trofy/`, conforme PERSISTENCE.md.
Nenhuma falha de leitura autoriza modificar fontes, saves, jogos ou troféus.

## Idioma

A interface consulta `sceSystemServiceParamGetInt` e transmite um enum limitado
no pedido. O helper não importa o serviço de idioma. Inglês é a alternativa
quando o parâmetro não está disponível ou o idioma não é suportado.

## Diagnóstico e testes

Respostas e formatos inesperados geram códigos limitados, sem registrar
conteúdo bruto do perfil. Testes usam dados sintéticos, incluindo mensagens
fragmentadas, tamanhos inválidos, prazo esgotado e perfil divergente.
Consulte LOADING_POLICY.md para memória e MEDIA_READER.md para capturas.
