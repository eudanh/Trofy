# Publicação

## Verificações automáticas

O workflow `checks.yml` executa auditoria dos arquivos rastreados, testes de
lógica e formato, TypeScript e builds web. Em Linux, prepara dependências
fixadas, testa os componentes nativos com dados sintéticos, compila o exFAT,
executa a interface compilada e confere integridade e hashes do pacote.
Os artefatos ficam disponíveis na execução do GitHub Actions.

## Release

1. Mantenha package.json, package-lock.json e trofy/app.json na mesma versão.
2. Aguarde as verificações do commit e confira o pacote correspondente.
3. Crie a tag `vX.Y.Z` nesse commit.
4. Execute `release-draft.yml` na revisão correspondente, informando a tag.
5. Confira o rascunho, os arquivos, o SHA256SUMS e as notas antes de publicar.

O workflow manual gera um rascunho experimental; publicar é uma ação separada.
A validação no console deve usar o mesmo arquivo identificado pelo SHA256.

## Conteúdo distribuído

Inclua código correspondente, LICENSE, NOTICE e créditos das dependências.
Não inclua credenciais, arquivos do console, logs privados ou artes sem
permissão de distribuição. `scripts/export-public-source.py` cria uma cópia
por lista de arquivos permitidos; o manifesto registra os hashes.
A auditoria de caminhos não substitui a revisão do conteúdo e das licenças.

## Limitações a informar

A compatibilidade validada está em COMPATIBILITY.md. Clipes têm apenas prévias.
Leituras podem ser parciais; inconsistências de catálogo entre aberturas ainda
estão sob investigação. O cache tem limites e não mantém toda a coleção em RAM.
Documente limitações relevantes sem apresentar a versão experimental como estável.

## Suporte

O diagnóstico reúne versão, contagens, origem dos dados, códigos de leitura e
persistência, memória e falhas. Pode ser pausado para fotografar. Não inclui
nome do perfil ou caminhos privados. Firmware e carregador devem acompanhar o relato.
