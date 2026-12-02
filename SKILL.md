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

核对安装程序返回的 `localToolsReady`、`runner`、`workbenchUrl` 和 `onboarding`。普通桌面安装使用上表的默认命令。状态 `opened` 表示独立配置终端已打开，提醒学员在终端操作，完成后向导会打开工作台。状态 `configured` 表示已有本机凭据，直接打开返回的工作台网址。`manual` 时给学员可双击的 `onboarding.launcher` 路径，也可以打开工作台中的「生图账户」。无人值守测试可用 Windows 的 `-NoOnboarding` 或 Mac 的 `--no-onboarding`。勿让学员把密钥输入智能体聊天、命令行参数或安装日志。

首次配置时，打开终端显示的[安十一邀请注册链接](https://code.heihuzi.ai/register?aff=A44KGZ4H4QNG)。登录后，在[密钥管理](https://code.heihuzi.ai/keys)申请有 GPT Image 2.6 Flare 权限的图片密钥并复制。回到终端粘贴，屏幕不会显示密钥字符，按回车验证并保存。直接按空回车可跳过，稍后双击安装结果中的启动文件，或在工作台的「生图账户」补填或更换密钥。验证只查询模型权限。生图使用学员自己的额度。

WorkBuddy 安装会注册本地连接器及 Skill，自定义目录可用 `-WorkBuddyRoot` 或 `--workbuddy-root` 指定。新对话中检查 `asy-design-workbench` 工具可见。若有同名连接器冲突，用输出的 `connector.configFile` 在“连接器 → 自定义连接器”中合并该条目，保留其他连接器。可通过本地技能导入 `connector.skillFile` 所在目录。其他本机 MCP 客户端用同一配置；仅支持命令行的客户端可用 `runner`。Codex 也可以继续使用内置生图。已有作品支持按需制作分层 PSD。

## 公开下载

当前候选版本为 v1.2.0-rc3。安装前按操作系统与本机芯片选一个文件，下载到新的临时目录，校验 SHA-256，再完整解压。Windows 用户请让解压根目录的绝对路径短于 100 字符。不要在旧解压目录里覆盖文件。

| 平台 | 文件 | SHA-256 |
| --- | --- | --- |
| win32-x64 | [asy-design-workbench-1.2.0-rc3-win32-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.2.0-rc3/asy-design-workbench-1.2.0-rc3-win32-x64.zip) | `7a95f08554c096fb896d396da69e4ddfcef3757c9ed905e533ea7c1bde2c8c6d` |
| darwin-arm64 | [asy-design-workbench-1.2.0-rc3-darwin-arm64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.2.0-rc3/asy-design-workbench-1.2.0-rc3-darwin-arm64.zip) | `803e000e165c19bf1cc67f520225917c196096d38c6bdccd2eae10a3047da341` |
| darwin-x64 | [asy-design-workbench-1.2.0-rc3-darwin-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.2.0-rc3/asy-design-workbench-1.2.0-rc3-darwin-x64.zip) | `fa9b5bec85d88f693c2cb7872031c5178258fcb50477f708a97fde9055bfd362` |
