# Desenvolvimento

## Prévia no PC

Requer Node.js 22.

```sh
npm ci
npm test
npm run build
npm run preview:lab
```

A prévia React usa mouse, teclado e controle. A apresentação ilustrativa do
README está em `/web-lab.html?preview=readme`, com jogos e artes fictícios.
Esses dados são exclusivos do navegador e não entram na coleta do console.

## Compilação para PS5

Ubuntu 24.04 ou WSL, LLVM/Clang 18, CMake, Ninja, zlib, zstd, exfatprogs e Node.js 22.

```sh
python3 scripts/bootstrap-framework.py
python3 scripts/build-ps5.py --local-reader
```

Dependências têm revisões e hashes fixados. Algumas fontes históricas não estão
mais no endereço original: os arquivos originais licenciados estão na Release
`build-inputs-v1`, com fontes, licenças e SHA256 em
`scripts/build-inputs-lock.json`. Enquanto o repositório estiver privado, essa
preparação exige GitHub CLI e `GH_TOKEN` com leitura do repositório. Não grave
tokens no código. No Actions é usado o token temporário do job.

## Verificações

O GitHub Actions verifica o código, executa testes com dados sintéticos, compila
o pacote e confere hashes e integridade do exFAT. Testes no PC não substituem
a validação física do pacote. O usuário faz a transferência e execução no PS5.

Veja [publicação](PUBLICATION.md), [compatibilidade](COMPATIBILITY.md),
[persistência](PERSISTENCE.md) e [leitura local](LOCAL_READER.md).

Ao contribuir, preserve os avisos de autoria, licença e créditos das dependências.
