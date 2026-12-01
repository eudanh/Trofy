<p align="center">
  <img src="../images/trofy-logo.png" alt="Trofy ロゴ" width="112" />
</p>

<h1 align="center">Trofy</h1>
<p align="center">あなたのゲーム。あなたのトロフィー。あなたのキャプチャー。</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.pt-BR.md">Português (BR)</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <b>日本語</b>
</p>

PS5のゲームライブラリ、プレイ時間、トロフィー、プラチナ、キャプチャーギャラリーを閲覧し、ローカルネットワーク経由でスマホやPCからスクリーンショットやクリップを表示・ダウンロードできます。

![架空のデモゲームを使った Trofy ホーム画面プレビュー](../images/home-preview-en.png)
<p align="center"><sub>イメージプレビューです。表示されているゲーム、アートワーク、トロフィー、統計は架空のデモデータです。</sub></p>

## 主な機能

- **ゲームライブラリとプレイ時間：** PS5ゲーム一覧と各タイトルのプレイ時間を確認できます。
- **トロフィーとプラチナ：** 獲得済みトロフィー、達成率、プラチナをゲームごとに管理できます。
- **キャプチャーギャラリー：** フルスクリーン表示と左右の素早い切り替えでスクリーンショットやクリップを確認できます。
- **Trofy Web（スマホ・PC）：** 同じローカルネットワーク上でQRコードまたは6桁のカスタムPINからブラウザーでアクセスし、コレクションの閲覧や**スクリーンショット・クリップのダウンロード**ができます。
- **アプリ内アップデート：** 設定から新しい `.exfat` リリースを確認・ダウンロード・SHA-256検証して適用できます。
- **ゲームの非表示：** 任意のタイトルをコレクションや統計からいつでも非表示にできます。

Trofy は起動中にコンソールのローカルデータのみを読み取り、インデックス・設定・アートワークキャッシュを **`/data/trofy/`** に保存します。ゲーム、セーブデータ、キャプチャー、トロフィーは一切変更しません。

## インストール

[Releases](https://github.com/eudanh/Trofy/releases) から最新版をダウンロードしてください：

- **exFAT イメージ（手動インストール推奨）：** `Trofy.exfat` を PS5 の `/data/homebrew/` にコピーします。
- **アプリフォルダー（`.zip`）：** `PPSA09111.zip` を解凍し、`PPSA09111/` フォルダーを `/data/homebrew/` にコピーします。

> **注意：** Trofy は本体の内蔵ストレージ（`/data/homebrew/`）にインストールする必要があります。

## 互換性

| PS5 ファームウェア | 状況 |
| --- | --- |
| **13.60** | 動作確認済み |
| その他バージョン | 未検証 |

## 本体プロフィール

Trofy を開く前に、**アクティベート済みのローカルプロフィール**でサインインしてください。

公式 [Prospero Manager](https://github.com/notmaj0r/ProsperoMgr) で以下を実行します：

**Settings → Experimental → Offline Activation → Activate**

本体の再起動と再サインインが必要になる場合があります。未アクティベートの場合、トロフィーを読み取れないことがあります。詳細は Trofy の診断画面で確認できます。

[Prospero Manager をダウンロード](https://github.com/notmaj0r/ProsperoMgr/releases)

## 対応言語

Trofy は英語、ブラジルポルトガル語、スペイン語、フランス語、ドイツ語、イタリア語、ロシア語、韓国語、簡体字中国語、日本語の10言語に対応しています。

## サポートと開発

不具合の報告は、Trofy のバージョン、PS5 ファームウェア、ローダー、診断画面の写真を添えて [GitHub Issue](https://github.com/eudanh/Trofy/issues) を作成してください。

ソースからのビルドや貢献については [開発ガイド](../DEVELOPMENT.md) をご覧ください。

## クレジットとライセンス

**PS5 React**

© 2026 eudanh and contributors. [GPL-3.0-or-later](../../LICENSE) ライセンス。サードパーティの表記は [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) をご覧ください。
