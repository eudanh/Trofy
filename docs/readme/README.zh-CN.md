<p align="center">
  <img src="../images/trofy-logo.png" alt="Trofy 图标" width="112" />
</p>

<h1 align="center">Trofy</h1>
<p align="center">你的游戏。你的奖杯。你的精彩瞬间。</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.pt-BR.md">Português (BR)</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.ru.md">Русский</a> ·
  <a href="README.ko.md">한국어</a> ·
  <b>简体中文</b> ·
  <a href="README.ja.md">日本語</a>
</p>

浏览你的 PS5 游戏库、游玩时长、奖杯、白金进度与媒体画廊，并可通过局域网在手机或电脑上直接查看和下载截图与视频片段。

![包含虚构演示游戏的 Trofy 主界面预览](../images/home-preview-en.png)
<p align="center"><sub>界面示例预览。上方展示的游戏、图片、奖杯和统计均为虚构演示数据。</sub></p>

## 主要功能

- **游戏库与游玩时长：** 浏览所有 PS5 游戏及每个作品的游玩小时数。
- **奖杯与白金：** 按游戏查看已获得奖杯、完成进度和白金奖杯。
- **媒体画廊：** 支持全屏浏览和快速左右切换查看截图与视频预览。
- **Trofy Web（手机与电脑）：** 在同一局域网内通过二维码或自定义 6 位 PIN 码用浏览器访问你的收藏，并**直接下载截图和视频片段**。
- **应用内更新：** 直接在设置中检查、下载、校验（SHA-256）并应用新的 `.exfat` 版本。
- **隐藏游戏：** 随时从收藏与统计中隐藏指定游戏。

Trofy 仅在打开时读取主机本地数据，并将索引、设置与封面缓存保存在 **`/data/trofy/`** 中，绝不会修改你的游戏、存档、截图或奖杯。

## 安装方式

从 [Releases](https://github.com/eudanh/Trofy/releases) 下载最新版本：

- **exFAT 镜像（推荐手动安装）：** 将 `Trofy.exfat` 复制到 PS5 的 `/data/homebrew/` 目录。
- **应用文件夹（`.zip`）：** 解压 `PPSA09111.zip` 并将 `PPSA09111/` 文件夹复制到 `/data/homebrew/`。

> **注意：** Trofy 必须安装在主机内置存储（`/data/homebrew/`）中。

## 兼容性

| PS5 固件 | 状态 |
| --- | --- |
| **13.60** | 已测试 |
| 其他版本 | 未验证 |

## 主机账号

打开 Trofy 前，请使用并登录一个**已激活的本地账号**。

在官方 [Prospero Manager](https://github.com/notmaj0r/ProsperoMgr) 中进入：

**Settings → Experimental → Offline Activation → Activate**

可能需要重启主机并重新登录。未激活账号可能导致无法读取奖杯数据；可在 Trofy 的诊断界面查看具体状态。

[下载 Prospero Manager](https://github.com/notmaj0r/ProsperoMgr/releases)

## 语言支持

Trofy 支持 10 种语言：英语、巴西葡萄牙语、西班牙语、法语、德语、意大利语、俄语、韩语、简体中文和日语。

## 支持与开发

反馈问题请提交 [GitHub Issue](https://github.com/eudanh/Trofy/issues)，附上 Trofy 版本、PS5 固件、加载器及诊断界面照片。

想要自行编译或参与贡献？请查看[开发指南](../DEVELOPMENT.md)。

## 致谢与许可证

**PS5 React**

© 2026 eudanh and contributors。采用 [GPL-3.0-or-later](../../LICENSE) 许可协议。第三方声明见 [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md)。
