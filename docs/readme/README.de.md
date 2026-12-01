<p align="center">
  <img src="../images/trofy-logo.png" alt="Trofy-Logo" width="112" />
</p>

<h1 align="center">Trofy</h1>
<p align="center">Deine Spiele. Deine Trophäen. Deine Aufnahmen.</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.pt-BR.md">Português (BR)</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <b>Deutsch</b> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.ja.md">日本語</a>
</p>

Durchsuche deine PS5-Spielebibliothek, Spielzeit, Trophäen, Platin-Trophäen und Mediengalerie — und sieh dir deine Screenshots und Clips im lokalen Netzwerk auf dem Handy oder PC an oder lade sie direkt herunter.

![Trofy-Startansicht mit fiktiven Demo-Spielen](../images/home-preview-en.png)
<p align="center"><sub>Beispielvorschau. Die gezeigten Spiele, Cover, Trophäen und Statistiken sind fiktive Demodaten.</sub></p>

## Funktionen

- **Spielebibliothek & Spielzeit:** alle deine PS5-Spiele mit gespielten Stunden auf einen Blick.
- **Trophäen & Platin:** verfolge verdiente Trophäen, Fortschritt und Platin-Trophäen pro Spiel.
- **Mediengalerie:** Screenshots und Clip-Vorschauen mit Vollbildmodus und schneller Navigation.
- **Trofy Web (Handy & PC):** öffne Trofy im Browser im selben lokalen Netzwerk per QR-Code oder eigener 6-stelliger PIN, um deine Sammlung zu durchsuchen und **Screenshots & Clips herunterzuladen**.
- **In-App-Updates:** neue `.exfat`-Releases direkt in den Einstellungen prüfen, laden, per SHA-256 verifizieren und anwenden.
- **Spiele ausblenden:** einzelne Titel jederzeit aus Sammlung und Statistiken ausblenden.

Trofy liest lokale Konsolendaten nur im geöffneten Zustand und speichert Index, Einstellungen und Cover-Cache in **`/data/trofy/`**. Spiele, Spielstände, Aufnahmen und Trophäen werden niemals verändert.

## Installation

Lade das aktuelle Release unter [Releases](https://github.com/eudanh/Trofy/releases) herunter:

- **exFAT-Image (empfohlen für manuelle Installation):** kopiere `Trofy.exfat` nach `/data/homebrew/` auf deiner PS5.
- **App-Ordner (`.zip`):** entpacke `PPSA09111.zip` und kopiere den Ordner `PPSA09111/` nach `/data/homebrew/`.

> **Hinweis:** Trofy muss auf dem internen Speicher der Konsole (`/data/homebrew/`) installiert werden.

## Kompatibilität

| PS5-Firmware | Status |
| --- | --- |
| **13.60** | Getestet |
| Andere Versionen | Nicht geprüft |

## Konsolenprofil

Verwende ein **aktiviertes lokales Profil** und melde dich darin an, bevor du Trofy öffnest.

Öffne im offiziellen [Prospero Manager](https://github.com/notmaj0r/ProsperoMgr):

**Settings → Experimental → Offline Activation → Activate**

Eventuell ist ein Neustart der Konsole erforderlich. Ohne aktiviertes Profil sind Trophäendaten möglicherweise nicht lesbar; Details findest du im Diagnose-Bildschirm von Trofy.

[Prospero Manager herunterladen](https://github.com/notmaj0r/ProsperoMgr/releases)

## Sprachen

Trofy unterstützt 10 Sprachen: Englisch, Brasilianisches Portugiesisch, Spanisch, Französisch, Deutsch, Italienisch, Russisch, Koreanisch, Vereinfachtes Chinesisch und Japanisch.

## Support & Entwicklung

Melde Probleme über ein [GitHub Issue](https://github.com/eudanh/Trofy/issues) mit Trofy-Version, PS5-Firmware, Loader und einem Foto der Diagnose.

Selbst bauen oder beitragen? Siehe den [Entwicklungsleitfaden](../DEVELOPMENT.md).

## Credits & Lizenz

**PS5 React**

© 2026 eudanh und Mitwirkende. Lizenziert unter [GPL-3.0-or-later](../../LICENSE). Siehe [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) für Hinweise zu Drittanbietern.
