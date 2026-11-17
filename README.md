<p align="center">
  <img src="docs/images/trofy-logo.png" alt="Trofy logo" width="112" />
</p>

<h1 align="center">Trofy</h1>
<p align="center">Your games. Your trophies. Your memories.</p>

Browse your PS5 games, play time, trophies, and captures in an interface designed for a TV and controller.

![Trofy home screen with fictional games](docs/images/home-preview.png)
<p align="center"><strong>Illustrative preview of the interface. The games, artwork, achievements, and statistics are fictional and do not represent real games or user data.</strong></p>

## Features

- Game library with play time.
- Earned trophies, progress, and platinum trophies.
- Screenshot gallery and clip previews.
- Photo Mode for sharing your collection.
- Hide games from the collection and statistics.

Trofy reads local data while it is open. It stores its own index, preferences, covers, and backgrounds in **`/data/trofy/`**. It leaves game files, saves, captures, trophies, and folder permissions intact.

## Compatibility

| PS5 firmware | Status |
| --- | --- |
| **13.60** | Tested |
| Other versions | Unverified |

## Console profile

Sign in to an **activated local profile** before opening Trofy. In [Prospero Manager](https://github.com/notmaj0r/ProsperoMgr), go to **Settings → Experimental → Offline Activation → Activate**.

You may need to restart your console and sign in to the profile again. Profile activation can affect trophy reads. Use the read diagnostics in Trofy to investigate collection issues.

[Download Prospero Manager](https://github.com/notmaj0r/ProsperoMgr/releases)

## Languages

English, Brazilian Portuguese, Spanish, and French. Trofy follows the console language by default and falls back to English for unsupported languages. You can also choose a language in Settings. Game and trophy names and descriptions come from the console.

## Download and support

Download Trofy from [Releases](https://github.com/eudanh/Trofy/releases). To report a problem, open an [issue](https://github.com/eudanh/Trofy/issues) with your Trofy version, firmware, loader, and a photo of the diagnostics screen.

## Credits and license

**PS5 React**

© 2026 eudanh and contributors. [GPL-3.0-or-later](LICENSE). Preserve copyright and license notices when redistributing. See [third-party notices](THIRD_PARTY_NOTICES.md) for dependency credits.
