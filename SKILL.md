---
name: asy-design-workbench-install
description: 为 WorkBuddy、Codex 或其他桌面智能体安装本机设计工作台，识别系统与芯片，配置本机连接器，通过用户自己的图片账户生成 GPT Image 2.6 作品。
---

# 安装安十一的设计工作台

用户提出安装时，识别当前客户端、操作系统、实际 CPU 架构。Windows 用 PowerShell 的 `[Runtime.InteropServices.RuntimeInformation]::OSArchitecture`，仅 X64 选择 win32-x64。Mac 先用 `sw_vers -productVersion` 核对 13.5 或更高版本，再用 `sysctl -in hw.optional.arm64`，得到 1 时选择 darwin-arm64（包括 Rosetta 环境），否则核实 `uname -m` 为 x86_64 后选择 darwin-x64。其他系统和架构请报告实际情况。

完整解压所选平台包，进入 `codex-design-skill` 目录。Windows 首选在用户 TEMP 下新建短目录。安装升级前请保存工作并停止这套安装里正在运行的旧版服务。

| 当前客户端 | Windows x64 | macOS |
| --- | --- | --- |
| WorkBuddy | `& '.\windows\bootstrap.cmd' -Client WorkBuddy` | `/bin/bash macos/bootstrap.sh --client WorkBuddy` |
| Codex | `& '.\windows\bootstrap.cmd'` | `/bin/bash macos/bootstrap.sh` |
| 其他本机 MCP 客户端 | `& '.\windows\bootstrap.cmd' -Client MCP` | `/bin/bash macos/bootstrap.sh --client MCP` |

核对安装程序返回的 `localToolsReady`、`runner` 和 `workbenchUrl`，打开该真实本机网址。WorkBuddy 安装会在当前用户的 WorkBuddy 配置中加入本地连接器及 Skill。发现自定义目录时可通过 `-WorkBuddyRoot` 或 `--workbuddy-root` 指定。新对话中检查 `asy-design-workbench` 工具可见。若客户端实际使用另一配置位置或提示同名连接器冲突，读取输出 `connector.configFile`，在客户端的“连接器 → 自定义连接器”中将其中同名条目合并至现有 `mcpServers`；保留其他连接器。可通过本地技能导入 `connector.skillFile` 所在目录。其他智能体用同一配置注册本机 stdio MCP；仅支持命令行的智能体可用返回的 `runner`。

让学员在打开的工作台网页内配置自己的图片密钥，费用走各自账户。注册入口指向[安十一的黑胡子邀请链接](https://code.heihuzi.ai/register?aff=A44KGZ4H4QNG)。保管密钥的入口在工作台设置内，请勿要求学员把密钥发给智能体。WorkBuddy 和其他客户端按安装的 Skill 发起生成并查询结果；Codex 也可以继续使用内置图像工具。已有作品支持按需制作分层 PSD。

## 公开下载

当前候选版本为 v1.2.0-rc1。安装前按操作系统与本机芯片选一个文件，下载到新的临时目录，校验 SHA-256，再完整解压。Windows 用户请让解压根目录的绝对路径短于 100 字符。不要在旧解压目录里覆盖文件。

| 平台 | 文件 | SHA-256 |
| --- | --- | --- |
| win32-x64 | [asy-design-workbench-1.2.0-rc1-win32-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.2.0-rc1/asy-design-workbench-1.2.0-rc1-win32-x64.zip) | `2b7fbd4607312bff4bac624b884401045b203404369558ef5526fdf90afe9028` |
| darwin-arm64 | [asy-design-workbench-1.2.0-rc1-darwin-arm64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.2.0-rc1/asy-design-workbench-1.2.0-rc1-darwin-arm64.zip) | `79bbeb96daed0c0c89290b868a2955f7d489c3272ea1abd4edc5072dc815d7d7` |
| darwin-x64 | [asy-design-workbench-1.2.0-rc1-darwin-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.2.0-rc1/asy-design-workbench-1.2.0-rc1-darwin-x64.zip) | `7388af3370f6a24c9504d169981034f8310828a50d08b2c0172470e38788ada0` |
