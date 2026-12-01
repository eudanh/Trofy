<p align="center">
  <img src="../images/trofy-logo.png" alt="Logo do Trofy" width="112" />
</p>

<h1 align="center">Trofy</h1>
<p align="center">Seus jogos. Seus troféus. Suas capturas.</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <b>Português (BR)</b> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.ja.md">日本語</a>
</p>

Explore sua biblioteca de jogos do PS5, tempo jogado, troféus, platinas e galeria de capturas — e veja ou baixe suas capturas de tela e clipes direto no celular ou PC pela rede local.

![Página inicial do Trofy com jogos fictícios](../images/home-preview.png)
<p align="center"><sub>Prévia ilustrativa. Jogos, artes, conquistas e estatísticas exibidos acima são dados fictícios de demonstração.</sub></p>

## Recursos

- **Biblioteca e tempo jogado:** veja todos os seus jogos de PS5 e quantas horas você jogou em cada título.
- **Troféus e platinas:** acompanhe troféus conquistados, progresso de conclusão e platinas por jogo.
- **Galeria de capturas:** navegue por capturas de tela e prévias de clipes com tela cheia e navegação lateral rápida.
- **Trofy Web (celular e PC):** abra o Trofy no navegador na mesma rede local usando QR Code ou PIN personalizável de 6 dígitos para ver sua coleção e **baixar suas fotos e clipes**.
- **Atualizações no app:** verifique, baixe, valide (SHA-256) e aplique novas versões `.exfat` direto em Configurações.
- **Ocultar jogos:** oculte títulos individuais da coleção e das estatísticas quando quiser.

O Trofy consulta os dados locais do console enquanto está aberto e salva seu índice, preferências e capas em **`/data/trofy/`**. Nunca modifica jogos, saves, capturas ou troféus.

## Instalação

Baixe a versão mais recente em [Releases](https://github.com/eudanh/Trofy/releases):

- **Imagem exFAT (recomendada para instalação manual):** copie `Trofy.exfat` para `/data/homebrew/` no PS5.
- **Pasta do app (`.zip`):** extraia `PPSA09111.zip` e copie a pasta `PPSA09111/` para `/data/homebrew/`.

> **Observação:** o Trofy deve ser instalado no armazenamento interno do console (`/data/homebrew/`).

## Compatibilidade

| Firmware do PS5 | Situação |
| --- | --- |
| **13.60** | Testado |
| Outras versões | Não validadas |

## Perfil do console

Use um **perfil local ativado** e entre nele antes de abrir o Trofy.

No [Prospero Manager oficial](https://github.com/notmaj0r/ProsperoMgr), acesse:

**Settings → Experimental → Offline Activation → Activate**

Pode ser necessário reiniciar o console e entrar novamente no perfil. Sem um perfil ativado, os dados de troféus podem não ser lidos; qualquer falha pode ser consultada na tela de Diagnóstico do Trofy.

[Baixar o Prospero Manager](https://github.com/notmaj0r/ProsperoMgr/releases)

## Idiomas

O Trofy suporta 10 idiomas: português brasileiro, inglês, espanhol, francês, alemão, italiano, russo, coreano, chinês simplificado e japonês. Ele acompanha o idioma do console por padrão e também pode ser alterado em Configurações.

## Suporte e desenvolvimento

Para relatar um problema, abra uma [Issue no GitHub](https://github.com/eudanh/Trofy/issues) informando a versão do Trofy, firmware do PS5, loader usado e uma foto da tela de Diagnóstico.

Quer compilar ou contribuir? Veja o [guia de desenvolvimento](../DEVELOPMENT.md).

## Créditos e licença

**PS5 React**

© 2026 eudanh e colaboradores. Licenciado sob [GPL-3.0-or-later](../../LICENSE). Preserve os avisos de autoria e licença ao redistribuir. Veja [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) para avisos de terceiros.
