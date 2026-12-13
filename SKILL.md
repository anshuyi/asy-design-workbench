---
name: asy-design-workbench-install
description: 为 WorkBuddy、Codex 或其他桌面智能体安装 AI设计大师，识别系统与芯片，配置本机连接器，通过用户自己的图片账户生成图片作品。
---

# 安装 AI设计大师

用户提出安装时，识别当前客户端、操作系统、实际 CPU 架构。Windows 用 PowerShell 的 `[Runtime.InteropServices.RuntimeInformation]::OSArchitecture`，仅 X64 选择 win32-x64。Mac 先用 `sw_vers -productVersion` 核对 13.5 或更高版本，再用 `sysctl -in hw.optional.arm64`，得到 1 时选择 darwin-arm64（包括 Rosetta 环境），否则核实 `uname -m` 为 x86_64 后选择 darwin-x64。其他系统和架构请报告实际情况。

完整解压所选平台包，进入 `codex-design-skill` 目录。Windows 首选在用户 TEMP 下新建短目录。升级前先提醒用户保存编辑，备份作品并停止旧版服务。安装前按文末校验值核验下载文件，失败即停止。

| 当前客户端 | Windows x64 | macOS |
| --- | --- | --- |
| WorkBuddy | `& '.\windows\bootstrap.cmd' -Client WorkBuddy` | `/bin/bash macos/bootstrap.sh --client WorkBuddy` |
| Codex | `& '.\windows\bootstrap.cmd'` | `/bin/bash macos/bootstrap.sh` |
| 其他本机 MCP 客户端 | `& '.\windows\bootstrap.cmd' -Client MCP` | `/bin/bash macos/bootstrap.sh --client MCP` |

检查 localToolsReady、runner、workbenchUrl 和 onboarding。内嵌浏览时安装参数加 Windows -NoOnboarding 或 Mac --no-onboarding，成功后在右侧打开 workbenchUrl。普通安装 web 表示已请求打开系统浏览器，configured 或 manual 时打开返回的本机地址。备用终端可用 onboarding.launcher 手动开启。

打开工作台，点「连接绘画账户」。新学员先[注册黑胡子](https://code.heihuzi.ai/register?aff=A44KGZ4H4QNG)，已有账号可直接去[密钥管理](https://code.heihuzi.ai/keys)。创建有绘画权限的密钥，核对 gpt-image-2.5-flare，复制后回工作台粘贴，点击「验证并连接」。只查询权限，不生成图片。密钥由学员本人输入，禁止发给智能体或写入命令和日志。也可先跳过，之后点右上角账户按钮。

WorkBuddy 安装会注册本地连接器及 Skill，自定义目录可用 `-WorkBuddyRoot` 或 `--workbuddy-root` 指定。新对话中检查 `asy-design-workbench` 工具可见。若有同名连接器冲突，用输出的 `connector.configFile` 在“连接器 → 自定义连接器”中合并该条目，保留其他连接器。可通过本地技能导入 `connector.skillFile` 所在目录。其他本机 MCP 客户端用同一配置；仅支持命令行的客户端可用 `runner`。Codex 也可以继续使用内置生图。已有作品支持按需制作分层 PSD。

## 公开下载

当前版本为 v1.4.1。安装前按操作系统与本机芯片选一个文件，下载到新的临时目录，校验 SHA-256，再完整解压。Windows 用户请让解压根目录的绝对路径短于 100 字符。不要在旧解压目录里覆盖文件。

| 平台 | 文件 | SHA-256 |
| --- | --- | --- |
| win32-x64 | [asy-design-workbench-1.4.1-win32-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.4.1/asy-design-workbench-1.4.1-win32-x64.zip) | `d9d4fe7af5cc53e8c91b5b6cc12c5b7b8e1552d9b9cb8e16831ee240b22ea1f6` |
| darwin-arm64 | [asy-design-workbench-1.4.1-darwin-arm64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.4.1/asy-design-workbench-1.4.1-darwin-arm64.zip) | `874b4d5ab950096a88b7e7dd7217fb5196edd1f83f593260ada30376caa89878` |
| darwin-x64 | [asy-design-workbench-1.4.1-darwin-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.4.1/asy-design-workbench-1.4.1-darwin-x64.zip) | `f70d5d0ac760aa06c662461883d2cd6f64b61624e74cbc4b4117d13c475153ce` |

## 配置与使用

首次配置默认文生图型号为 gpt-image-2.5-flare。检查密钥权限时应确认可用列表包含该编号。原设置会在升级和更换密钥时保留。如需改回 2.5 Flare，在「模型与账户」中选择并保存。不要主动覆盖学员已保存的选项。2.6 Flare 可在具备权限时手动选择。

1. 让用户在本机工作台的「连接绘画账户」中填写密钥。点击「刷新模型并检查连接」可重新查询账号权限，不发图片请求。
2. 原默认模型不可用时，请用户在「模型与账户」选择兼容型号并保存。未验证型号只展示，不调用。若没有适配的型号，请检查账户分组或等待兼容更新。
3. 用户明确要求生图后使用连接器的 generate_image。改图前确认用户同意将所选原图发送到黑胡子，并已在「模型与账户」保存默认改图型号。传入 source 对象（作品 id 和整数 version），勿用本地路径代替。改图结果独立保存。
4. 同一任务重试沿用原 requestId，受理后用原 jobId 调用 get_image_job。展示返回的图片和作品链接。请求状态未知时先核对中转站记录，不要重新下单或切换付费型号。

本地导入无需绘画账户。「图片分层」会准备包含作品编号和版本的要求，请交给能处理 PSD 的助手。只有生图工具时不承诺分层。请先核对版本，保留原图，另存并验证多层文件。


## 在聊天里控制分层，在工作台看结果

在 Codex 收到分层要求后，根据作品编号和版本核对原文件。只在具备实际分层能力时制作并验证多层 PSD，保留原图，按用户要求另存或更新已核对的版本。将登记返回的 viewUrl 与工作台本机地址组合，在右侧打开对应作品。若另存了新作品，请打开新编号的链接。切勿用一个扁平图冒充多层结果。

作品详情自动显示可读取的图层缩略图、名称和文字信息。点缩略图查看单层，点「返回合成图」看整体。预览只读，蒙版、混合模式和图层特效以合成图为准。继续调整可在左侧 Codex 对话中指明具体图层。