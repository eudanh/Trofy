<p align="center">
  <img src="../images/trofy-logo.png" alt="Logo di Trofy" width="112" />
</p>

<h1 align="center">Trofy</h1>
<p align="center">I tuoi giochi. I tuoi trofei. Le tue catture.</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.pt-BR.md">Português (BR)</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <b>Italiano</b> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.ja.md">日本語</a>
</p>

Esplora la tua libreria PS5, ore di gioco, trofei, platini e galleria catture — e visualizza o scarica screenshot e clip direttamente sul telefono o PC nella tua rete locale.

![Anteprima home di Trofy con giochi fittizi](../images/home-preview-en.png)
<p align="center"><sub>Anteprima illustrativa. Giochi, immagini, trofei e statistiche mostrati sono dati dimostrativi fittizi.</sub></p>

## Funzionalità

- **Libreria e tempo di gioco:** consulta tutti i tuoi giochi PS5 e le ore giocate per ciascun titolo.
- **Trofei e platini:** monitora trofei ottenuti, avanzamento e platini sbloccati per gioco.
- **Galleria catture:** sfoglia screenshot e anteprime video con schermo intero e navigazione laterale rapida.
- **Trofy Web (telefono e PC):** apri Trofy nel browser sulla stessa rete locale tramite QR code o PIN personalizzabile a 6 cifre per esplorare la collezione e **scaricare screenshot e clip**.
- **Aggiornamenti in-app:** controlla, scarica, verifica (SHA-256) e applica nuove versioni `.exfat` dalle Impostazioni.
- **Nascondi giochi:** nascondi singoli titoli dalla collezione e dalle statistiche in qualsiasi momento.

Trofy legge i dati locali della console quando è aperto e salva indice, preferenze e copertine in **`/data/trofy/`**. Non modifica mai giochi, salvataggi, catture o trofei.

## Installazione

Scarica l'ultima versione da [Releases](https://github.com/eudanh/Trofy/releases):

- **Immagine exFAT (consigliata per installazione manuale):** copia `Trofy.exfat` in `/data/homebrew/` sulla PS5.
- **Cartella app (`.zip`):** estrai `PPSA09111.zip` e copia la cartella `PPSA09111/` in `/data/homebrew/`.

> **Nota:** Trofy deve essere installato nella memoria interna della console (`/data/homebrew/`).

## Compatibilità

| Firmware PS5 | Stato |
| --- | --- |
| **13.60** | Testato |
| Altre versioni | Non verificate |

## Profilo della console

Usa un **profilo locale attivato** e accedi prima di aprire Trofy.

Nel [Prospero Manager ufficiale](https://github.com/notmaj0r/ProsperoMgr), vai su:

**Settings → Experimental → Offline Activation → Activate**

Potrebbe essere necessario riavviare la console e accedere di nuovo. Senza un profilo attivato i trofei potrebbero non essere leggibili; controlla eventuali errori nella schermata Diagnostica di Trofy.

[Scarica Prospero Manager](https://github.com/notmaj0r/ProsperoMgr/releases)

## Lingue

Trofy supporta 10 lingue: inglese, portoghese brasiliano, spagnolo, francese, tedesco, italiano, russo, coreano, cinese semplificato e giapponese.

## Supporto e sviluppo

Per segnalare un problema, apri una [GitHub Issue](https://github.com/eudanh/Trofy/issues) con versione di Trofy, firmware PS5, loader e una foto della Diagnostica.

Vuoi compilare o contribuire? Consulta la [Guida allo sviluppo](../DEVELOPMENT.md).

## Crediti e licenza

**PS5 React**

© 2026 eudanh e collaboratori. Rilasciato sotto [GPL-3.0-or-later](../../LICENSE). Vedi [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) per gli avvisi di terze parti.
