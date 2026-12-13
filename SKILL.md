---
name: asy-design-workbench-install
description: 为 WorkBuddy、Codex 或其他桌面智能体安装 AI设计大师，识别系统与芯片，配置本机连接器，通过用户自己的图片账户生成图片作品。
---

# 安装 AI设计大师

用户提出安装时，识别当前客户端、操作系统、实际 CPU 架构。Windows 用 PowerShell 的 `[Runtime.InteropServices.RuntimeInformation]::OSArchitecture`，仅 X64 选择 win32-x64。Mac 先用 `sw_vers -productVersion` 核对 13.5 或更高版本，再用 `sysctl -in hw.optional.arm64`，得到 1 时选择 darwin-arm64（包括 Rosetta 环境），否则核实 `uname -m` 为 x86_64 后选择 darwin-x64。其他系统和架构请报告实际情况。

完整解压所选平台包，进入 `codex-design-skill` 目录。Windows 首选在用户 TEMP 下新建短目录。安装升级前请保存工作并停止这套安装里正在运行的旧版服务。

| 当前客户端 | Windows x64 | macOS |
| --- | --- | --- |
| WorkBuddy | `& '.\windows\bootstrap.cmd' -Client WorkBuddy` | `/bin/bash macos/bootstrap.sh --client WorkBuddy` |
| Codex | `& '.\windows\bootstrap.cmd'` | `/bin/bash macos/bootstrap.sh` |
| 其他本机 MCP 客户端 | `& '.\windows\bootstrap.cmd' -Client MCP` | `/bin/bash macos/bootstrap.sh --client MCP` |

核对安装程序返回的 `localToolsReady`、`runner`、`workbenchUrl` 和 `onboarding`。普通桌面安装使用上表的默认命令。状态 `opened` 表示独立配置终端已打开，提醒学员在终端操作，完成后向导会打开工作台。状态 `configured` 表示已有本机凭据，直接打开返回的工作台网址。`manual` 时给学员可双击的 `onboarding.launcher` 路径，也可以打开工作台中的「模型与账户」。无人值守测试可用 Windows 的 `-NoOnboarding` 或 Mac 的 `--no-onboarding`。勿让学员把密钥输入智能体聊天、命令行参数或安装日志。

首次配置时，打开终端显示的[安十一邀请注册链接](https://code.heihuzi.ai/register?aff=A44KGZ4H4QNG)。登录后，在[密钥管理](https://code.heihuzi.ai/keys)申请有图片权限的图片密钥并复制。回到终端粘贴，屏幕不会显示密钥字符，按回车验证并保存。直接按空回车可跳过，稍后双击安装结果中的启动文件，或在工作台的「模型与账户」补填或更换密钥。验证只查询模型权限。生图使用学员自己的额度。

WorkBuddy 安装会注册本地连接器及 Skill，自定义目录可用 `-WorkBuddyRoot` 或 `--workbuddy-root` 指定。新对话中检查 `asy-design-workbench` 工具可见。若有同名连接器冲突，用输出的 `connector.configFile` 在“连接器 → 自定义连接器”中合并该条目，保留其他连接器。可通过本地技能导入 `connector.skillFile` 所在目录。其他本机 MCP 客户端用同一配置；仅支持命令行的客户端可用 `runner`。Codex 也可以继续使用内置生图。已有作品支持按需制作分层 PSD。

## 公开下载

当前版本为 v1.3.1。安装前按操作系统与本机芯片选一个文件，下载到新的临时目录，校验 SHA-256，再完整解压。Windows 用户请让解压根目录的绝对路径短于 100 字符。不要在旧解压目录里覆盖文件。

| 平台 | 文件 | SHA-256 |
| --- | --- | --- |
| win32-x64 | [asy-design-workbench-1.3.1-win32-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.3.1/asy-design-workbench-1.3.1-win32-x64.zip) | `f1d1c42ae8d37e6d0a8248e61aefde5f61c465207df506546d91ceae73c32144` |
| darwin-arm64 | [asy-design-workbench-1.3.1-darwin-arm64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.3.1/asy-design-workbench-1.3.1-darwin-arm64.zip) | `f2a5fc87761c544d3b907af7bb501157711aaab56c589b881fbeeb7675db829d` |
| darwin-x64 | [asy-design-workbench-1.3.1-darwin-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.3.1/asy-design-workbench-1.3.1-darwin-x64.zip) | `82567967bdbc12d507f12dbc274fa66a4ad51e1e0317c51c6560b8b9093d7b51` |

## 配置与使用

首次配置默认文生图型号为 gpt-image-2.5-flare。检查密钥权限时应确认可用列表包含该编号。原设置会在升级和更换密钥时保留。如需改回 2.5 Flare，在「模型与账户」中选择并保存。不要主动覆盖学员已保存的选项。2.6 Flare 可在具备权限时手动选择。

1. 只在用户本机的隐藏输入终端或「模型与账户」填写密钥。点击「刷新模型并检查连接」可重新查询账号权限，不发图片请求。
2. 原默认模型不可用时，请用户在「模型与账户」选择兼容型号并保存。未验证型号只展示，不调用。若没有适配的型号，请检查账户分组或等待兼容更新。
3. 用户明确要求生图后使用连接器的 generate_image。改图前确认用户同意将所选原图发送到黑胡子，并已在「模型与账户」保存默认改图型号。传入 source 对象（作品 id 和整数 version），勿用本地路径代替。改图结果独立保存。
4. 同一任务重试沿用原 requestId，受理后用原 jobId 调用 get_image_job。展示返回的图片和作品链接。请求状态未知时先核对中转站记录，不要重新下单或切换付费型号。
