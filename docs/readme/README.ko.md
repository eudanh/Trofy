<p align="center">
  <img src="../images/trofy-logo.png" alt="Trofy 로고" width="112" />
</p>

<h1 align="center">Trofy</h1>
<p align="center">내 게임. 내 트로피. 내 캡처.</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.pt-BR.md">Português (BR)</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.it.md">Italiano</a> ·
  <a href="README.ru.md">Русский</a> ·
  <b>한국어</b> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.ja.md">日本語</a>
</p>

PS5 게임 라이브러리, 플레이 시간, 트로피, 플래티넘, 캡처 갤러리를 한눈에 보고 로컬 네트워크의 스마트폰이나 PC에서 스크린샷과 클립을 바로 보거나 다운로드하세요.

![가상 데모 게임이 표시된 Trofy 홈 미리보기](../images/home-preview-en.png)
<p align="center"><sub>예시 미리보기입니다. 표시된 게임, 아트워크, 트로피 및 통계는 가상의 데모 데이터입니다.</sub></p>

## 주요 기능

- **게임 라이브러리 및 플레이 시간:** PS5 게임 목록과 각 타이틀의 플레이 시간을 확인합니다.
- **트로피 및 플래티넘:** 게임별 획득 트로피, 달성률, 플래티넘을 추적합니다.
- **캡처 갤러리:** 전체 화면 보기와 빠른 좌우 탐색으로 스크린샷과 클립 미리보기를 확인합니다.
- **Trofy Web (스마트폰 및 PC):** 같은 로컬 네트워크에서 QR 코드 또는 사용자 지정 6자리 PIN으로 브라우저에 접속해 컬렉션을 보고 **스크린샷과 클립을 다운로드**할 수 있습니다.
- **앱 내 업데이트:** 설정에서 새 `.exfat` 릴리스를 확인, 다운로드, SHA-256 검증 후 바로 적용합니다.
- **게임 숨기기:** 원하는 타이틀을 컬렉션과 통계에서 언제든 숨길 수 있습니다.

Trofy는 실행 중에만 콘솔의 로컬 데이터를 읽으며 인덱스, 설정, 아트워크 캐시를 **`/data/trofy/`**에 저장합니다. 게임, 저장 데이터, 캡처, 트로피는 수정하지 않습니다.

## 설치 방법

[Releases](https://github.com/eudanh/Trofy/releases)에서 최신 버전을 다운로드하세요:

- **exFAT 이미지 (수동 설치 권장):** `Trofy.exfat` 파일을 PS5의 `/data/homebrew/`에 복사합니다.
- **앱 폴더 (`.zip`):** `PPSA09111.zip`의 압축을 풀어 `PPSA09111/` 폴더를 `/data/homebrew/`에 복사합니다.

> **참고:** Trofy는 콘솔 내부 저장소(`/data/homebrew/`)에 설치해야 합니다.

## 호환성

| PS5 펌웨어 | 상태 |
| --- | --- |
| **13.60** | 테스트 완료 |
| 기타 버전 | 미확인 |

## 콘솔 프로필

Trofy를 열기 전에 **활성화된 로컬 프로필**로 로그인하세요.

공식 [Prospero Manager](https://github.com/notmaj0r/ProsperoMgr)에서 아래 경로로 이동하세요:

**Settings → Experimental → Offline Activation → Activate**

콘솔을 재시작하고 다시 로그인해야 할 수 있습니다. 프로필이 활성화되지 않으면 트로피 데이터를 읽지 못할 수 있으며, 진단 화면에서 상태를 확인할 수 있습니다.

[Prospero Manager 다운로드](https://github.com/notmaj0r/ProsperoMgr/releases)

## 지원 언어

Trofy는 영어, 브라질 포르투갈어, 스페인어, 프랑스어, 독일어, 이탈리아어, 러시아어, 한국어, 중국어 간체, 일본어 등 10개 언어를 지원합니다.

## 지원 및 개발

문제를 제보하려면 Trofy 버전, PS5 펌웨어, 로더 및 진단 화면 사진과 함께 [GitHub Issue](https://github.com/eudanh/Trofy/issues)를 열어주세요.

직접 빌드하거나 기여하려면 [개발 가이드](../DEVELOPMENT.md)를 참고하세요.

## 크레딧 및 라이선스

**PS5 React**

© 2026 eudanh and contributors. [GPL-3.0-or-later](../../LICENSE) 라이선스. 서드파티 고지는 [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md)를 참고하세요.
