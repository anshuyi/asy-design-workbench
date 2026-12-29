---
name: asy-design-workbench-install
description: 为当前桌面客户端安装、升级、修复和实际验收 AI 设计大师。Codex 用内置生图，通用版在本机连接绘画账户。
---

# 安装 AI 设计大师

先取得 [GitHub 最新稳定版本](https://github.com/anshuyi/asy-design-workbench/releases/latest) 对应标签的完整仓库。读取 [总规则](AGENTS.md)、[专用安装技能](.agents/skills/asy-design-setup/SKILL.md) 和 [项目结构](install/project.md)。以 install/releases.json 为版本依据，核对发布标签及包内版本。不能只下载本文件。以下命令在完整仓库根目录执行，运行前确认目录。只下载匹配当前电脑的一个附件，脚本已包含校验。若客户端不能操作本机，说明限制。

## Windows 10/11 x64

PowerShell 5.1 或 7。在 Codex 执行以下命令，在 WorkBuddy 将 Codex 换成 WorkBuddy，其他本机客户端用 MCP。

```powershell
.\install\windows.ps1 -Action Probe -Client Codex
.\install\windows.ps1 -Action Install -Client Codex
```

如已有旧版，按 [升级步骤](docs/upgrade.md) 核实备份、保存和停止情况，再追加 -Saved。自定义路径沿用 -InstallRoot、-SkillRoot，WorkBuddy 还可用 -WorkBuddyRoot。支持 -CacheDirectory 与 -Offline。选用短且可写的独立目录。已有同版健康安装默认复测。组织策略禁止脚本时不修改系统策略，不使用第三方镜像。

## macOS

```bash
/bin/bash install/macos.sh --action Probe --client Codex
/bin/bash install/macos.sh --action Install --client Codex
```

WorkBuddy 和 MCP 同样替换客户端名称。旧版保存后加 --saved，自定义位置沿用 --install-root、--skill-root 或 --workbuddy-root。支持 --cache 和 --offline。macOS 12.0 至 13.4.x 先试兼容测试包，13.5 及以上用标准包。通过硬件识别区分 Apple 芯片和 Intel。其他未支持平台只运行 /bin/sh install/probe.sh。

## 使用及复测

- 独立复测将 Install 换成 Verify。故障诊断用 Diagnose。只有明确组件缺失、损坏或入口不完整才使用 Repair。执行前核对原路径和安装范围。优先采用 install/repairs.json 的处理方法，修复后重跑 Verify。参见 [本机适配](docs/adaptation.md) 和 [故障说明](docs/repair.md)。
- 只选择已核实的 edition 和对应 runner。用返回的 workbenchUrl 在当前客户端显示工作台，核对页脚和原作品。没有登录凭据也能测离线功能。用 [验收说明](docs/checks.md) 分开报告产品、本机、客户端和在线测试。仅执行 doctor 或 --no-start 不算验收。
- Codex 仅使用内置生图。通用版先检查连接器和技能，调用 design_health，按 [账户说明](docs/services.md) 引导用户在本机配置。不能让学员把密码或 API 密钥发到对话中。收费调用需要单独授权。
- Windows 和 Mac 安装包内的 bootstrap 为底层入口。在安装仓库脚本无法适配但可安全运行官方包时，可从已校验附件内的 codex-design-skill 直接执行 windows/bootstrap.cmd -Client Codex -NoOnboarding 或 /bin/bash macos/bootstrap.sh --client Codex --no-onboarding。其他客户端替换名称。仍须按正式入口验收，不能绕开兼容性、保存或安全检查。

## 公开下载

根据平台选一个文件，下载后校验 SHA-256，确认一致再解压运行。

| 平台 | 文件 | SHA-256 |
| --- | --- | --- |
| darwin-arm64-compat | [asy-design-workbench-2.2.0-darwin-arm64-compat.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v2.2.0/asy-design-workbench-2.2.0-darwin-arm64-compat.zip) | 9cc9ee0a7ab5cba20155b823984213e6727206a5112f5341201a11c709172f54 |
| darwin-arm64 | [asy-design-workbench-2.2.0-darwin-arm64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v2.2.0/asy-design-workbench-2.2.0-darwin-arm64.zip) | ccfd4601309033b4230904877d0de3128700ca9ea302c6437c38e572fc9aa88d |
| darwin-x64-compat | [asy-design-workbench-2.2.0-darwin-x64-compat.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v2.2.0/asy-design-workbench-2.2.0-darwin-x64-compat.zip) | 104e2a0334fe4893c80c55565ebda5e95779a533b39c4ba716e023fe14c15531 |
| darwin-x64 | [asy-design-workbench-2.2.0-darwin-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v2.2.0/asy-design-workbench-2.2.0-darwin-x64.zip) | 4c81529e23560a43548ebce1199afdd9bf2c2092eb701eb09fdbc5e56a2a57d3 |
| win32-x64 | [asy-design-workbench-2.2.0-win32-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v2.2.0/asy-design-workbench-2.2.0-win32-x64.zip) | b7e71b7d94abf97b4e3bddbfedfd33f7a80aca14b003485c63842c69b5b359bd |
