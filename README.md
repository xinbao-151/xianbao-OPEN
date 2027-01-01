# xinbao-OPEN · 胡新宝的开源分享

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg) ![Docs: CC BY 4.0](https://img.shields.io/badge/docs-CC%20BY%204.0-lightgrey.svg) ![Release](https://img.shields.io/badge/release-yueer--zhisheng--v1.4.0-brightgreen.svg)

胡新宝（xinbao-151）的开源项目与文档分享仓库。

[🌐 在线主页](https://xinbao-151.github.io/xianbao-OPEN/) · [📦 全部版本/下载](https://github.com/xinbao-151/xianbao-OPEN/releases) · [🧾 更新日志](CHANGELOG.md) · [📚 文档与文章](#-文档与文章)

---

## 🎵 悦耳之声（yueer-zhisheng）

> 基于 [Listen 1](https://github.com/listen1/listen1) 音源引擎重写的现代化聚合音乐播放器，支持 **Windows / macOS / Android**。

![悦耳之声首页](yueer-zhisheng/docs/screenshots/01-home.png)

Vue 3 + TypeScript + Vite 重写全部界面，复用 Listen 1 的九大音源解析层，桌面端 Electron 44，Android 为 Capacitor 8 工程。

### ✨ 主要特性

- **聚合搜索**：网易云、QQ 音乐、酷狗、酷我、咪咕、哔哩哔哩、千寻、Audius、Internet Archive 九大音源并行搜索
- **自动换源**：缺少版权或音源失效时按优先级自动切换，播放不中断
- **我的音乐**：收藏、播放历史、本地歌单、本地文件导入、下载到本地
- **歌词**：LRC 逐行高亮、双语翻译、点击行跳转，带本地缓存
- **桌面体验**：无边框窗口、深浅色主题、托盘菜单、系统媒体键、MediaSession
- **移动端**：手机宽度自动切换底部导航 + 紧凑播放栏，Capacitor Android 工程

### 📥 下载

| 平台 | 下载 | 说明 |
| --- | --- | --- |
| Windows 10/11 x64 | [yueer-zhisheng-1.4.0-portable.exe](https://github.com/xinbao-151/xianbao-OPEN/releases/download/yueer-zhisheng-v1.4.0/yueer-zhisheng-1.4.0-portable.exe) | 免安装便携版，双击即用（约 107 MB） |
| macOS / Android | [打包说明](yueer-zhisheng/README.md#打包) | 仓库含 macOS 打包配置与 Capacitor Android 工程，可本地构建；CI 模板见 `yueer-zhisheng/docs/ci/build-all.yml` |
| 源码 | [`yueer-zhisheng/`](yueer-zhisheng/) | 项目 README：[yueer-zhisheng/README.md](yueer-zhisheng/README.md) |

更多下载与历史版本见 [Releases](https://github.com/xinbao-151/xianbao-OPEN/releases)。项目主页：<https://xinbao-151.github.io/xianbao-OPEN/yueer-zhisheng/docs/>

### 🖼 界面预览

| 聚合搜索 | 歌词 |
| --- | --- |
| ![聚合搜索](yueer-zhisheng/docs/screenshots/02-search.png) | ![歌词](yueer-zhisheng/docs/screenshots/05-lyrics.png) |

| 发现 | 设置 |
| --- | --- |
| ![发现](yueer-zhisheng/docs/screenshots/10-discover.png) | ![设置](yueer-zhisheng/docs/screenshots/12-settings.png) |

**许可**：MIT（含上游 Listen 1 MIT 归属声明，见 [yueer-zhisheng/LICENSE](yueer-zhisheng/LICENSE)、[yueer-zhisheng/LICENSE.md](yueer-zhisheng/LICENSE.md) 与 `yueer-zhisheng/public/engine/NOTICE.md`）。音乐内容与各平台接口版权归各平台所有，仅供个人学习与自用。

---

## 📚 文档与文章

| 文档 | 简介 | 许可 |
| --- | --- | --- |
| [多功能集成器 · 软件架构说明书 v18.38](多功能集成器-架构说明书_v18.38.html) | 工程部一体化桌面工具箱架构说明：架构速览、可交互思维导图、自动化与消息链路、预览引擎体系（单文件 HTML，可离线打开 / 打印） | CC BY 4.0 |
| [Hermes 产品说明书 V26（脱敏公开版）](Hermes_产品说明书_V26_20260822.html) | Hermes AI 智能助手产品说明书 | CC BY 4.0 |
| [多重保障体系下的智能体 · 论文 V2](多重保障体系下的智能体_论文_V2_20260801.html) | Hermes Agent 实战研究 | CC BY 4.0 |
| [GitHub 中文操作手册](<GitHub 中文操作手册.html>) | GitHub 中文操作手册 | CC BY 4.0 |
| [《武道九思》中英对照版](武道九思/中英对照版/武道九思_中英对照.html) | 长篇小说（笔名：新宝），详见 [`武道九思/`](武道九思/) | CC BY-NC-ND 4.0 |

> 以上 HTML 文档均为单文件自包含，可直接在线浏览；也可进入文件页面后点右上角 **Download raw file** 下载，离线双击打开。

## 📦 版本发布（Releases）

| 发布 | 日期 | 内容 |
| --- | --- | --- |
| [`yueer-zhisheng-v1.4.0`](https://github.com/xinbao-151/xianbao-OPEN/releases/tag/yueer-zhisheng-v1.4.0) | 2027-01-02 | 悦耳之声 v1.4.0：源码 + Windows 便携版安装包 |
| 其余文档 | 持续更新 | 直接点击上方文档表格中的链接浏览或下载 |

## 🧾 更新日志

完整记录见 [CHANGELOG.md](CHANGELOG.md)。

### 2027-01-02
- 新增开源项目「悦耳之声」源码（`yueer-zhisheng/`）及 Windows v1.4.0 便携版下载
- 新增《多功能集成器 · 软件架构说明书 v18.38》（脱敏版）与预览图
- 仓库首页改版：项目介绍、下载入口、更新日志、分层许可；新增 GitHub Pages 门户主页

### 2026-08-23
- Hermes 产品说明书更新至 V26（数据实测修正）

### 2026-08-01
- Hermes 产品说明书更新至 V23；论文更新至 V2
- 确立分层许可与署名规则

## 许可声明（分层许可）

本仓库不同内容采用不同许可，请按下表对应：

| 范围 | 许可 | 允许 | 要求 |
| --- | --- | --- | --- |
| 代码 / 脚本（根 LICENSE、`yueer-zhisheng/` 源码） | MIT | 修改、分发、商用 | 保留版权声明和许可文本 |
| 内容文档（说明书 / 手册 / 论文 HTML） | CC BY 4.0 | 修改、分发、商用 | **必须保留原作者署名**（胡新宝） |
| 《武道九思》小说 | CC BY-NC-ND 4.0 | 阅读、下载、分享 | 必须署名；**禁止修改、禁止商用** |

- MIT：https://opensource.org/licenses/MIT
- CC BY 4.0：https://creativecommons.org/licenses/by/4.0/deed.zh
- CC BY-NC-ND 4.0：https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh

**署名要求**：任何基于本仓库内容文档的修改、分发、商用版本，必须清晰注明"原作：胡新宝（xinbao-151）"，不得抹除或篡改作者信息。**《武道九思》小说除外**：小说署名笔名「新宝」。

## 反馈

问题、建议与勘误欢迎提交 [Issue](https://github.com/xinbao-151/xianbao-OPEN/issues)。
