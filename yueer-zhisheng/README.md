# 悦耳之声

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg) ![Version](https://img.shields.io/badge/version-1.4.0-brightgreen.svg) ![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Android-6f42c1.svg)

一个基于 [Listen 1](https://github.com/listen1/listen1) 音源引擎重写的现代化聚合音乐播放器，支持 **Windows / macOS / Android**。

界面完全重写（Vue 3 + TypeScript），复用 Listen 1 成熟的**多平台音源解析层**，一次搜索网易云、QQ、酷狗、酷我、咪咕、哔哩哔哩、千寻、Audius 与 Internet Archive，并在缺少版权时自动换源。

1.4 版在 1.3 的收藏 / 历史 / 下载基础上，补齐了**移动端布局**与 **Capacitor Android 工程**，并提供 macOS 打包配置与三端构建脚本（CI 工作流模板见 [docs/ci/build-all.yml](docs/ci/build-all.yml)）。

## 下载

| 平台 | 下载 | 说明 |
| --- | --- | --- |
| Windows 10/11 x64 | [yueer-zhisheng-1.4.0-portable.exe](https://github.com/xinbao-151/xianbao-OPEN/releases/download/yueer-zhisheng-v1.4.0/yueer-zhisheng-1.4.0-portable.exe) | 悦耳之声 v1.4.0 免安装便携版，双击即用（约 107 MB） |
| macOS 12+ / Android 7+ | [按「打包」章节本地构建](#打包) | macOS 用 `npm run dist:mac`，Android 用 `npm run android:apk`；CI 模板见 [docs/ci/build-all.yml](docs/ci/build-all.yml) |

更多版本与更新记录见 [Releases](https://github.com/xinbao-151/xianbao-OPEN/releases)。项目主页：<https://xinbao-151.github.io/xianbao-OPEN/yueer-zhisheng/docs/>

![首页](docs/screenshots/01-home.png)

## 功能

- **聚合搜索**：单曲 / 歌单两个维度，「全部音源」并行请求并合并结果；也可以用下拉菜单按单个音源筛选与翻页。
- **9 个音源**：网易云、QQ、酷狗、酷我、咪咕、B 站、千寻，加上 Audius 与 Internet Archive。
- **发现**：按音源浏览热门歌单、排行榜与分类，点开即播。
- **我的收藏**：歌曲点「心」即可收藏，独立页面支持播放全部、单曲移除与清空；在线歌单可一键收藏，收藏页支持打开与取消。
- **历史播放**：自动记录播放过的歌曲，点击任意一条从该首开始连续播放，也可以一键播放全部或清空。
- **下载到本地**：播放栏下载按钮或歌曲右键菜单即可保存到「音乐/悦耳之声」，按「歌手 - 歌名」命名并自动去重。
- **播放**：队列、上一首/下一首、列表循环 / 单曲循环 / 随机、进度拖拽、音量与静音、自动换源兜底。
- **歌词**：LRC 逐行高亮、双语翻译、点击行跳转，带本地缓存。
- **我的音乐**：本地歌单（新建 / 重命名 / 删除 / 加歌 / 移歌）与本地文件导入（桌面端）。
- **桌面体验**：无边框窗口、深浅色主题、托盘菜单、系统媒体键、MediaSession。
- **移动端**：手机宽度下自动切换为底部导航 + 紧凑播放栏，抽屉全屏，触控操作，配色与桌面一致。
- **设置**：默认音源、换源优先级、代理、下载目录、缓存清理、音源自检。

## 三端支持

| 平台 | 形态 | 状态 | 产物 |
| --- | --- | --- | --- |
| Windows 10/11 x64 | Electron | ✅ 已构建并验收 | `悦耳之声-Setup-1.4.0.exe`、`悦耳之声-1.4.0-portable.exe` |
| macOS 12+（Intel / Apple Silicon） | Electron | ✅ 已构建未签名包（结构 / 架构校验通过，未在 Mac 实机运行） | `悦耳之声-1.4.0-mac-x64.zip`、`悦耳之声-1.4.0-mac-arm64.zip` |
| Android 7+（API 24+） | Capacitor + WebView | ⚙️ 需 Android SDK 或 CI 构建 | `app-debug.apk` / release APK |

macOS 的 zip 是直接用官方 Electron darwin 运行时 + 本项目 `app.asar` 组装的（保留了 framework 符号链接、Info.plist 与可执行权限），**未签名、未公证**，首次打开按压缩包里的《安装说明》操作即可：

```bash
xattr -dr com.apple.quarantine /Applications/悦耳之声.app
codesign --force --deep --sign - /Applications/悦耳之声.app
```

也可以在 macOS 上执行 `npm run dist:mac` 生成正式的 dmg / zip（electron-builder 官方只支持在 macOS 上打 macOS 包）。Android 需要 JDK 21 + Android SDK 36 + Gradle 编译，Windows 环境没有这套工具链，因此提供了 Capacitor 工程与 CI job。

获取 macOS / Android 包的方式：

1. 本地构建：
   ```bash
   # macOS（在 Mac 上）
   npm ci && npm run dist:mac
   # Android（需 JDK 21 + Android SDK 36）
   npm ci && npm run android:apk
   ```
2. CI 构建：仓库附带三端 [CI 工作流模板](docs/ci/build-all.yml)，复制到 `.github/workflows/` 并推送到 GitHub 后，在 Actions 中手动运行 `build-all`，三个平台会各自产出 artifact。

## 音源状态

音频接口由第三方平台提供，可用性会随平台策略变化。当前实测（2026-10，本机网络）：

| 音源 | 搜索 | 播放 | 说明 |
| --- | --- | --- | --- |
| 网易云 | ✅ | ✅ | 依赖匿名 cookie 初始化；VIP 曲目可能无地址 |
| QQ 音乐 | ✅ | ⚠️ | 搜索稳定；播放地址受版权/VIP 限制，失败时自动换源 |
| 酷狗 | ✅ | ✅ | 移动端接口，稳定 |
| 酷我 | ✅ | ⚠️ | 播放接口增加了风控，部分曲目取不到地址，自动换源 |
| 咪咕 | ✅ | ⚠️ | 普通曲目可播，VIP 曲目受限 |
| 哔哩哔哩 | ✅ | ✅ | 需要 buvid3 cookie，已自动处理 |
| 千寻 | ✅ | ⚠️ | 部分曲目可播，其余自动换源 |
| Audius | ✅ | ✅ | 公开 API，独立音乐；自动过滤不可流媒体曲目 |
| Internet Archive | ✅ | ✅ | 公共领域 / 现场录音，自动挑选专辑中的 mp3 |

设置页的「音源自检」可以随时重新验证。

## 截图

| 搜索与播放 | 发现 |
| --- | --- |
| ![搜索](docs/screenshots/03-playing.png) | ![发现](docs/screenshots/10-discover.png) |

| 我的收藏（歌曲） | 我的收藏（歌单） |
| --- | --- |
| ![收藏歌曲](docs/screenshots/15-favorites.png) | ![收藏歌单](docs/screenshots/16-favorites-playlists.png) |

| 历史播放 | 队列 |
| --- | --- |
| ![历史播放](docs/screenshots/13-history.png) | ![队列](docs/screenshots/04-queue.png) |

| 歌词 | 设置 / 下载 |
| --- | --- |
| ![歌词](docs/screenshots/05-lyrics.png) | ![设置](docs/screenshots/14-settings-download.png) |

移动端（390 × 844）：

| 首页 | 搜索 | 播放 / 收藏 |
| --- | --- | --- |
| ![移动首页](docs/screenshots/m01-home.png) | ![移动搜索](docs/screenshots/m02-search.png) | ![移动收藏](docs/screenshots/m05-favorites.png) |

## 开发

要求：Windows 10/11 x64、Node.js ≥ 20。

```powershell
npm install
npm run dev        # Vite + Electron 开发模式（热更新）
npm run typecheck  # vue-tsc
npm run build      # 类型检查 + 构建渲染层到 dist/
npm run smoke:e2e  # 桌面端端到端冒烟 + 截图
npm run smoke:mobile # 手机宽度布局预览 + 截图
```

国内网络建议在安装/打包前设置镜像：

```powershell
$env:ELECTRON_MIRROR='https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR='https://npmmirror.com/mirrors/electron-builder-binaries/'
```

## 打包

### Windows

```powershell
npm run pack   # 仅生成 release/win-unpacked（用于调试）
npm run dist   # 生成 NSIS 安装包 + 免安装便携版
```

产物：

- `release/悦耳之声-Setup-1.4.0.exe`
- `release/悦耳之声-1.4.0-portable.exe`
- `release/win-unpacked/悦耳之声.exe`

### macOS（在 macOS 上执行）

```bash
npm ci
npm run dist:mac
```

产物：`release/悦耳之声-1.4.0-mac-x64.dmg` / `-arm64.dmg` / 对应 `.zip`。

> 默认不签名、不公证（`identity: null`、`hardenedRuntime: false`）。首次打开如遇 Gatekeeper 拦截，右键「打开」，或执行 `xattr -dr com.apple.quarantine /Applications/悦耳之声.app`。

### Android

前置：JDK 21、Android SDK（platform 36、build-tools 36）、Gradle wrapper 会自动下载。

```bash
npm ci
npm run build:web
npx cap sync android
cd android && ./gradlew assembleDebug
# 产物：android/app/build/outputs/apk/debug/app-debug.apk
```

Windows 下可直接 `npm run android:apk`（使用 `gradlew.bat`）。

调试安装：`adb install -r app-debug.apk`。

Android 说明：

- 通过 `CapacitorHttp` 把 XHR/fetch 转到原生网络栈，绕过 WebView 的 CORS 限制。
- `MainActivity` 打开 mixed-content 与免手势播放，兼容各平台 http 音频流。
- `localStorage` 保存收藏、历史、歌单与设置；下载按钮在移动端走浏览器 Blob 下载。
- 部分平台（B 站等）对 Referer 有要求，移动端可能无法播放，会自动换源到可用平台。

## 目录结构

```
electron/            主进程：窗口、托盘、媒体键、Referer 改写、cookie 桥、下载、冒烟驱动
public/engine/       Listen 1 音源引擎（MIT，原样复用，附 NOTICE）
src/                 Vue 3 渲染层：视图、组件、stores、播放/歌词引擎
src/mobile/          Android/浏览器桥接层（cookie jar、下载、平台标记）
src/styles/mobile.css 移动端布局
android/             Capacitor Android 工程（应用名、图标、Manifest、MainActivity）
build/               应用图标（ico / icns / png）
scripts/             开发启动、图标生成、macOS zip 打包辅助
docs/ci/             三端 CI 工作流模板（复制到 .github/workflows/ 即启用 Actions 一键构建）
```

## 技术说明

- 音源 provider 是 Listen 1 的无框架 class，按 classic script 顺序加载；`engine/globals.js` 把 Chrome 扩展 / `@electron/remote` 的 cookie 调用替换成可替换的 cookie 桥（桌面走主进程 session，移动端走 localStorage cookie jar）。
- Audius 与 Internet Archive 是新增 provider（`engine/provider/audius.js`、`archiveorg.js`）。
- 收藏歌曲保存在 `ll.favorites`，收藏歌单保存在 `ll.favorite.playlists`；历史记录保存在 `ll.history`（最多 300 条，按曲目去重）。
- 下载由主进程用 `net.fetch` 流式写入 `<音乐>/悦耳之声`；移动端用 CapacitorHttp + Blob 下载。
- 从旧版「科技小胡」或「Listen Lite」升级时，首次启动会把旧配置目录复制到新目录。

## 已知限制

- 不做网易云 / QQ / 咪咕账号登录，因此没有个人云端歌单、VIP 曲库与更高音质。
- 下载只适用于能直接解析到音频流的曲目；VIP / 受版权保护的曲目仍会走自动换源。
- macOS 包未签名 / 未公证；Android debug APK 未签名发布，正式上架需自行配置签名。
- 移动端为 WebView 封装，部分需要 Referer 或客户端风控的曲目可能无法播放，会自动换源。
- 不支持桌面歌词悬浮窗、GitHub 歌单备份、Last.fm scrobble 与自动更新。

## 许可与致谢

- 本项目：MIT，见 [LICENSE](LICENSE)。
- 音源引擎：[Listen 1](https://github.com/listen1/listen1)（MIT），上游提交与文件清单见 [public/engine/NOTICE.md](public/engine/NOTICE.md)，上游许可证见 [LICENSE.md](LICENSE.md)。
- 所有音乐内容与接口版权归各平台所有，本项目仅供个人学习与自用，不提供任何付费绕过能力。