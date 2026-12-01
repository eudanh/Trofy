<p align="center">
  <img src="../images/trofy-logo.png" alt="Logo Trofy" width="112" />
</p>

<h1 align="center">Trofy</h1>
<p align="center">Vos jeux. Vos trophées. Vos captures.</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.pt-BR.md">Português (BR)</a> ·
  <a href="README.es.md">Español</a> ·
  <b>Français</b> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.ja.md">日本語</a>
</p>

Parcourez votre bibliothèque de jeux PS5, temps de jeu, trophées, platines et galerie de captures, et consultez ou téléchargez vos captures d'écran et clips directement sur votre téléphone ou PC sur le réseau local.

![Aperçu de l'accueil Trofy avec des jeux fictifs](../images/home-preview-en.png)
<p align="center"><sub>Aperçu illustratif. Les jeux, visuels, trophées et statistiques affichés sont des données de démonstration fictives.</sub></p>

## Fonctionnalités

- **Bibliothèque et temps de jeu :** consultez tous vos jeux PS5 et votre temps passé sur chaque titre.
- **Trophées et platines :** suivez vos trophées obtenus, votre progression et vos platines par jeu.
- **Galerie de captures :** parcourez vos captures d'écran et aperçus vidéo en plein écran avec navigation latérale rapide.
- **Trofy Web (téléphone et PC) :** ouvrez Trofy dans votre navigateur sur le même réseau local via QR code ou PIN personnalisé à 6 chiffres pour parcourir votre collection et **télécharger vos captures et clips**.
- **Mises à jour intégrées :** vérifiez, téléchargez, validez (SHA-256) et appliquez les nouvelles versions `.exfat` depuis les Paramètres.
- **Masquer des jeux :** masquez individuellement des jeux de votre collection et de vos statistiques à tout moment.

Trofy lit les données locales de la console lorsqu'il est ouvert et enregistre son index, ses préférences et ses jaquettes dans **`/data/trofy/`**. Il ne modifie jamais vos jeux, sauvegardes, captures ou trophées.

## Installation

Téléchargez la dernière version dans [Releases](https://github.com/eudanh/Trofy/releases) :

- **Image exFAT (recommandée en installation manuelle) :** copiez `Trofy.exfat` dans `/data/homebrew/` sur votre PS5.
- **Dossier de l'application (`.zip`) :** extrayez `PPSA09111.zip` et copiez le dossier `PPSA09111/` dans `/data/homebrew/`.

> **Remarque :** Trofy doit être installé sur le stockage interne de la console (`/data/homebrew/`).

## Compatibilité

| Firmware PS5 | Statut |
| --- | --- |
| **13.60** | Testé |
| Autres versions | Non vérifiées |

## Profil de la console

Utilisez un **profil local activé** et connectez-vous dessus avant d'ouvrir Trofy.

Dans le [Prospero Manager officiel](https://github.com/notmaj0r/ProsperoMgr), allez dans :

**Settings → Experimental → Offline Activation → Activate**

Un redémarrage de la console peut être nécessaire. Sans profil activé, la lecture des trophées peut échouer ; consultez l'écran Diagnostics de Trofy en cas de problème.

[Télécharger Prospero Manager](https://github.com/notmaj0r/ProsperoMgr/releases)

## Langues

Trofy prend en charge 10 langues : anglais, portugais brésilien, espagnol, français, allemand, italien, russe, coréen, chinois simplifié et japonais. La langue suit la console par défaut et peut être changée dans les Paramètres.

## Support et développement

Pour signaler un problème, ouvrez une [Issue GitHub](https://github.com/eudanh/Trofy/issues) avec votre version de Trofy, le firmware PS5, le loader et une photo de l'écran Diagnostics.

Vous souhaitez compiler ou contribuer ? Consultez le [Guide de développement](../DEVELOPMENT.md).

## Crédits et licence

**PS5 React**

© 2026 eudanh et contributeurs. Sous licence [GPL-3.0-or-later](../../LICENSE). Conservez les mentions d'auteur et de licence lors de toute redistribution. Voir [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md).
