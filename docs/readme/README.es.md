<p align="center">
  <img src="../images/trofy-logo.png" alt="Logo de Trofy" width="112" />
</p>

<h1 align="center">Trofy</h1>
<p align="center">Tus juegos. Tus trofeos. Tus capturas.</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.pt-BR.md">Português (BR)</a> ·
  <b>Español</b> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.ja.md">日本語</a>
</p>

Explora tu biblioteca de juegos de PS5, tiempo de juego, trofeos, platinos y galería de capturas, y mira o descarga tus capturas de pantalla y clips directamente en tu teléfono o PC en la red local.

![Vista previa de inicio de Trofy con juegos ficticios](../images/home-preview-en.png)
<p align="center"><sub>Vista previa ilustrativa. Los juegos, artes, trofeos y estadísticas mostrados son datos ficticios de demostración.</sub></p>

## Funciones

- **Biblioteca y tiempo de juego:** consulta todos tus juegos de PS5 y cuántas horas jugaste en cada uno.
- **Trofeos y platinos:** sigue tus trofeos conseguidos, progreso y platinos por juego.
- **Galería de capturas:** explora capturas de pantalla y vistas previas de clips con pantalla completa y navegación lateral rápida.
- **Trofy Web (teléfono y PC):** abre Trofy en el navegador dentro de tu red local con código QR o PIN personalizable de 6 dígitos para ver tu colección y **descargar tus capturas y clips**.
- **Actualizaciones en la app:** busca, descarga, verifica (SHA-256) y aplica nuevas versiones `.exfat` desde Ajustes.
- **Ocultar juegos:** oculta títulos individuales de tu colección y estadísticas en cualquier momento.

Trofy lee los datos locales de la consola mientras está abierto y guarda su propio índice, preferencias y carátulas en **`/data/trofy/`**. Nunca modifica juegos, partidas guardadas, capturas ni trofeos.

## Instalación

Descarga la última versión desde [Releases](https://github.com/eudanh/Trofy/releases):

- **Imagen exFAT (recomendada para instalación manual):** copia `Trofy.exfat` en `/data/homebrew/` en tu PS5.
- **Carpeta de la app (`.zip`):** extrae `PPSA09111.zip` y copia la carpeta `PPSA09111/` en `/data/homebrew/`.

> **Nota:** Trofy debe instalarse en el almacenamiento interno de la consola (`/data/homebrew/`).

## Compatibilidad

| Firmware de PS5 | Estado |
| --- | --- |
| **13.60** | Probado |
| Otras versiones | No verificadas |

## Perfil de la consola

Usa un **perfil local activado** e inicia sesión en él antes de abrir Trofy.

En el [Prospero Manager oficial](https://github.com/notmaj0r/ProsperoMgr), ve a:

**Settings → Experimental → Offline Activation → Activate**

Puede ser necesario reiniciar la consola e iniciar sesión de nuevo. Sin un perfil activado, es posible que no se lean los trofeos; revisa cualquier fallo en la pantalla de Diagnóstico de Trofy.

[Descargar Prospero Manager](https://github.com/notmaj0r/ProsperoMgr/releases)

## Idiomas

Trofy soporta 10 idiomas: inglés, portugués de Brasil, español, francés, alemán, italiano, ruso, coreano, chino simplificado y japonés. Sigue el idioma de la consola por defecto y también puede cambiarse en Ajustes.

## Soporte y desarrollo

Para reportar un problema, abre un [Issue en GitHub](https://github.com/eudanh/Trofy/issues) con tu versión de Trofy, firmware de PS5, loader y una foto de la pantalla de Diagnóstico.

¿Quieres compilar o contribuir? Consulta la [Guía de desarrollo](../DEVELOPMENT.md).

## Créditos y licencia

**PS5 React**

© 2026 eudanh y colaboradores. Bajo licencia [GPL-3.0-or-later](../../LICENSE). Conserva los avisos de autoría y licencia al redistribuir. Consulta [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) para avisos de terceros.
