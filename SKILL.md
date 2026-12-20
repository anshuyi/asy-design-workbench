---
name: asy-design-workbench-install
description: 制作连续长海报、文章长图与局部重做。为 WorkBuddy、Codex 或其他桌面智能体安装 AI设计大师，识别系统与芯片，配置本机连接器，Codex 使用内置生图，通用版使用学员绘画账户。
---

# 安装 AI设计大师

收到用户的安装或升级请求后，先识别正在执行本次任务的客户端。已确定是 Codex 就传 Codex，WorkBuddy 就传 WorkBuddy，其他能执行本机命令的桌面智能体传 MCP。不要根据电脑上还装过哪些软件来选版，不要让学员先选安装包。

客户端未知时省略客户端参数，让安装器根据当前会话和启动进程自动识别。仍无法判断或信息冲突时，只问一次用户正在用哪个客户端。无法执行本机命令的纯聊天客户端不能自行安装，须说明限制。

识别当前客户端、操作系统、实际 CPU 架构。Windows 用 PowerShell 的 `[Runtime.InteropServices.RuntimeInformation]::OSArchitecture`，仅 X64 选择 win32-x64。Mac 先用 `sw_vers -productVersion` 核对系统版本，13.5 及以上用标准包，12.0 至 13.4.x 用对应名称带 -compat 的兼容测试包，12.0 以下停止安装，再用 `sysctl -in hw.optional.arm64`，得到 1 时选择 darwin-arm64（包括 Rosetta 环境），否则核实 `uname -m` 为 x86_64 后选择 darwin-x64。其他系统和架构请报告实际情况。

按文末下载表的链接只下载匹配的一份安装包。校验 SHA-256 一致后，在新目录完整解压，进入 `codex-design-skill` 目录。Windows 首选在用户 TEMP 下新建短目录。兼容测试包先执行 /bin/bash macos/bootstrap.sh --check-only，检测失败时停止安装。

升级前核对原安装记录与 Skill 位置，确认所有窗口的手稿已保存，用原安装的 runner 执行 stop，备份本机作品、历史与配置，再在原位置升级。自定义路径沿用 Windows -InstallRoot、-SkillRoot 或 Mac --install-root、--skill-root。发现自定义文件或路径冲突时保留原文件，不要卸载、清空作品或另建空库冒充升级成功。

| 当前客户端 | Windows x64 | macOS |
| --- | --- | --- |
| WorkBuddy | `& '.\windows\bootstrap.cmd' -Client WorkBuddy` | `/bin/bash macos/bootstrap.sh --client WorkBuddy` |
| Codex | `& '.\windows\bootstrap.cmd' -Client Codex` | `/bin/bash macos/bootstrap.sh --client Codex` |
| 其他本机 MCP 客户端 | `& '.\windows\bootstrap.cmd' -Client MCP` | `/bin/bash macos/bootstrap.sh --client MCP` |

检查 kitVersion 与 runtimeVersion 均为 2.0.0、localToolsReady、edition、runner 和 workbenchUrl。内嵌浏览器用 Windows -NoOnboarding 或 Mac --no-onboarding，打开返回的本机地址，确认页脚与版本一致。重复安装保留旧作品，切换客户端使用各自 runner，两个版本共用一个本地作品库。核对 Codex 的 edition 为 codex，其他客户端为 agent。若对不上，不要引导填写密钥。升级后打开作品库核对原有作品。检查期间不生成付费图片。

- Codex 返回 codex 与 native。请读 skillFile，使用 run-codex.cmd 或 run-codex.sh。直接在 Codex 会话用内置工具生成，按作品编号登记。无需注册或配置第三方服务。没有内置生图能力时可以导入分段拼接、框选分层和编辑。
- WorkBuddy 返回 agent，并检查 connector.registered 与 Skill 是否已安装。出现冲突时保留原文件，用 connector.configFile 合并指定连接器。其他本机智能体可按 MCP 配置或使用 run-agent.cmd 或 run-agent.sh。仅通用版在线生图和改图需要绘画账户，用户本人在工作台设置，切勿要求发密钥到聊天。已有有效账户沿用，故障通过账户页一键检测排查。

## 公开下载

根据平台选一个文件，下载后校验 SHA-256，确认一致再解压运行。

| 平台 | 文件 | SHA-256 |
| --- | --- | --- |
| darwin-arm64-compat | [asy-design-workbench-2.0.0-darwin-arm64-compat.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v2.0.0/asy-design-workbench-2.0.0-darwin-arm64-compat.zip) | 7432f9a85ea7f730dc8bcb1fa056667a6ba9c46695c345d6b49ccae1e116304a |
| darwin-arm64 | [asy-design-workbench-2.0.0-darwin-arm64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v2.0.0/asy-design-workbench-2.0.0-darwin-arm64.zip) | f3620c8cfb9a76a685e6aec54880c21432166e1ce4d918b988ec7b6db486d90c |
| darwin-x64-compat | [asy-design-workbench-2.0.0-darwin-x64-compat.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v2.0.0/asy-design-workbench-2.0.0-darwin-x64-compat.zip) | 2b04ca6bc7a7ba0c0140c38b7007dab43aaa5d5a01419648602d0b2a098868f0 |
| darwin-x64 | [asy-design-workbench-2.0.0-darwin-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v2.0.0/asy-design-workbench-2.0.0-darwin-x64.zip) | b4ff464d6fc6926e0e936d68d9c449086139f2c92bd7bab3a8d06b0feb85b00c |
| win32-x64 | [asy-design-workbench-2.0.0-win32-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v2.0.0/asy-design-workbench-2.0.0-win32-x64.zip) | f06ed80c76b28c84eef680d77199a6eac43df065b88655a376e5ae71245b70b4 |
