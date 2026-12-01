<p align="center">
  <img src="docs/images/trofy-logo.png" alt="Trofy Logo" width="112" />
</p>

<h1 align="center">Trofy</h1>
<p align="center">Your games. Your trophies. Your captures.</p>

<p align="center">
  <b>English</b> ·
  <a href="docs/readme/README.pt-BR.md">Português (BR)</a> ·
  <a href="docs/readme/README.es.md">Español</a> ·
  <a href="docs/readme/README.fr.md">Français</a> ·
  <a href="docs/readme/README.de.md">Deutsch</a> ·
  <a href="docs/readme/README.it.md">Italiano</a> ·
  <a href="docs/readme/README.ru.md">Русский</a> ·
  <a href="docs/readme/README.ko.md">한국어</a> ·
  <a href="docs/readme/README.zh-CN.md">简体中文</a> ·
  <a href="docs/readme/README.ja.md">日本語</a>
</p>

Browse your PS5 game library, play time, trophies, platinums, and capture gallery — and view or download your screenshots and clips directly to your phone or PC on your local network.

![Trofy Home preview with fictional demo games](docs/images/home-preview-en.png)
<p align="center"><sub>Illustrative preview. Games, artwork, trophies, and statistics shown above are fictional demo data.</sub></p>

## Features

- **Game library & play time:** browse all your PS5 games and see how long you have played each title.
- **Trophies & platinums:** track earned trophies, completion progress, and unlocked platinums per game.
- **Capture gallery:** browse screenshots and video clip previews with fullscreen view and quick lateral navigation.
- **Trofy Web (phone & PC):** open Trofy in your browser on the same local network using a QR code or custom 6-digit PIN to browse your collection and **download your screenshots and clips**.
- **In-app updates:** check, download, verify (SHA-256), and apply new `.exfat` releases directly from Settings.
- **Hide games:** hide individual titles from your collection and statistics at any time.

Trofy reads local console data while open and stores its own index, preferences, and cached artwork in **`/data/trofy/`**. It never modifies your games, saves, captures, or trophies.

## Installation

Download the latest release from [Releases](https://github.com/eudanh/Trofy/releases):

- **exFAT image (recommended for manual install):** copy `Trofy.exfat` to `/data/homebrew/` on your PS5.
- **App folder (`.zip`):** extract `PPSA09111.zip` and copy the `PPSA09111/` folder to `/data/homebrew/`.

> **Note:** Trofy must be installed on the console's internal storage (`/data/homebrew/`).

## Compatibility

| PS5 Firmware | Status |
| --- | --- |
| **13.60** | Tested |
| Other versions | Unverified |

## Console Profile

Use an **activated local profile** and sign in to it before opening Trofy.

In the official [Prospero Manager](https://github.com/notmaj0r/ProsperoMgr), go to:

**Settings → Experimental → Offline Activation → Activate**

You may need to restart the console and sign in again. Without an activated profile, trophy data may not be readable; you can inspect any read issues in Trofy's Diagnostics screen.

[Download Prospero Manager](https://github.com/notmaj0r/ProsperoMgr/releases)

## Languages

Trofy supports 10 languages: English, Brazilian Portuguese, Spanish, French, German, Italian, Russian, Korean, Simplified Chinese, and Japanese. It follows the console language by default and can also be changed in Settings.

## Support & Development

To report an issue, open a [GitHub Issue](https://github.com/eudanh/Trofy/issues) with your Trofy version, PS5 firmware, loader, and a photo of the Diagnostics screen.

Want to build from source or contribute? See the [Development Guide](docs/DEVELOPMENT.md).

## Credits & License

**PS5 React**

© 2026 eudanh and contributors. Licensed under [GPL-3.0-or-later](LICENSE). Preserve attribution and license notices when redistributing. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for third-party notices.
