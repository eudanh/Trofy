# Fontes de dados e referências de formato

## Fontes de referência

| Informação | Fonte | Evidência e limite |
| --- | --- | --- |
| Sessões, histórico e tempo em primeiro plano | `/system_data/priv/system_logger2/nobackup/database/sl2_log.db` | SQLite `tbl_log`; PS5 Activity Log e TrophySync usam este caminho. Não comprova histórico completo de toda a vida da conta. |
| Estado dos troféus PS5 por perfil/conjunto | `/user/home/<perfil-hex-8>/trophy2/nobackup/data/<NPWRxxxxx_00>/TRPTITLE.DAT` | TrophySync: formato binário T2PD/T2TD, não SQLite. A evidência declarada do projeto é firmware 8.00. |
| Nomes, graus, descrições e arte dos troféus PS5 | `/user/trophy2/nobackup/conf/<NPWRxxxxx_00>/TROPHY.UCP` | Pacote de definições; existência de um troféu no pacote não significa que foi conquistado. |
| Nome e imagens de jogo | `/user/appmeta/<TitleID>/param.json`, `icon0.png`, `pic0.png` | Referências de metadados. Diretório presente não prova jogo instalado, jogado ou pertencente ao perfil. |
| Catálogo instalado | `/system_data/priv/mms/app.db` | Referência PS5 Package Manager, tabela `tbl_appinfo`; não substituir histórico por catálogo instalado. |
| Capturas | `/user/av_contents/photo/` | Porkfolio documenta subpastas AppId/GameId/hash e arquivos JPG. A vinculação ao perfil precisa ser comprovada. |
| Clipes | `/user/av_contents/video/` | Mesmo projeto usa arquivos WebM; formato, codec, permissões e reprodução precisam de validação separada. |
| Troféus de jogos PS4 | `/user/home/<perfil-hex-8>/trophy/db/trophy_local.db` | Referência Apollo **PS4**, apenas candidato para retrocompatibilidade no PS5. Não reutilizar como formato de troféu nativo PS5. |

`<perfil-hex-8>` é o identificador local formatado em hexadecimal com oito dígitos;
não é o nome PSN. Deve ser derivado do usuário em primeiro plano e verificado
novamente antes de publicar o snapshot. `NPWR` e `PPSA` são identificadores
diferentes; a ligação entre conjunto de troféus e jogo ainda precisa ser validada.

## Sessões e horas

O código recente do TrophySync seleciona `ApplicationSessionStart`,
`ApplicationSessionEnd` e `ApplicationSessionCrash`, lê JSON de `log` e
`log_header`, associa `appTitleId`/`appSessionId` e filtra `localUserIds`.
Ele interpreta `fgTime` de encerramentos válidos como segundos em primeiro plano.
Repetições de uma mesma sessão não podem duplicar a duração. Uma sessão incompleta
ou um relógio inconsistente não autoriza inventar horas ou datas.

O Activity Log mais antigo usa buscas textuais e relata bancos malformados e
possíveis sessões perdidas após reinicialização. O Trofy não deve copiar esse
tratamento nem ocultar corrupção: usar JSON validado, parâmetros de consulta,
e indicação de dados parciais/indisponíveis. Validar retenção e unidades no 13.60.

## Troféus nativos

O leitor de referência valida versão, limites, páginas de 1024 bytes com SHA256,
registros e identidade. O formato observado usa T2PD com cabeçalho de 64 bytes
e páginas de 1056 bytes; o conteúdo lógico começa com T2TD. Flags desconhecidas
continuam desconhecidas. Essas observações não autorizam presumir o mesmo
layout ou todas as flags no 13.60.

O Trofy usa um leitor local limitado; os serviços de sincronização das referências não são incorporados.

## Referências fixadas

- [PS5 Activity Log — MainMenu.cs](https://github.com/hotshotz79/PS5-Activity-Log/blob/ef2714d23ea81a1e89bc7c8e3b955bfd8959fd39/MainMenu.cs): MIT; caminho e consulta de atividade.
- [TrophySync — coleta de troféus](https://github.com/Rasenringu/ps5-trophy-sync/blob/15b153467f4b10a3932e566b6657ded7d82d6a36/console/sync/native_collect_assets.c): GPL-3.0-or-later; caminhos e leitura limitada.
- [TrophySync — formato](https://github.com/Rasenringu/ps5-trophy-sync/blob/15b153467f4b10a3932e566b6657ded7d82d6a36/docs/NATIVE_STATE_FORMAT.md), [atividade](https://github.com/Rasenringu/ps5-trophy-sync/blob/15b153467f4b10a3932e566b6657ded7d82d6a36/console/readers/native_activity.c), [VFS](https://github.com/Rasenringu/ps5-trophy-sync/blob/15b153467f4b10a3932e566b6657ded7d82d6a36/console/readers/schema_probe.c).
- [Porkfolio — media.js](https://github.com/StonedModder/Porkfolio/blob/e9133ceb08cd996a97da8a7fcc609645b8be0718/src/ipc/media.js): caminhos de capturas/clipes; pesquisa, código não incorporado.
- [PS5 Package Manager — arquitetura](https://github.com/itsPLK/ps5-pkg-manager/blob/main/ARCHITECTURE.md): catálogo e limites de appmeta; referência não fixada, revisão futura necessária.
- [Apollo PS4 — saves.h](https://github.com/bucanero/apollo-ps4/blob/main/include/saves.h): candidato PS4, sem evidência de layout PS5 13.60.

Arquivos de referência baixados para `output/source-research/` somente para estudo;
não fazem parte do executável. Qualquer incorporação futura precisa preservar
licença, proveniência e revisão, além de testes próprios.
