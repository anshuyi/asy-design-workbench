---
name: asy-design-workbench-install
description: 当用户要求安装安十一设计工作台时识别系统、下载匹配平台的发行文件，校验并启动本机工作台。
---

# 安装安十一的设计工作台

仅在用户要求安装时执行。以下发行文件对应 v1.1.0-rc2 候选版。只下载与当前设备匹配的一个文件。

1. 通过本机命令识别系统和硬件架构。Windows 优先使用 PowerShell 的 `[System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture`；返回 X64 选择 win32-x64。Windows ARM64、32 位 Windows 和 Linux 暂无本版运行包。macOS 先检查 `sw_vers -productVersion` 至少为 13.5，再检查 `sysctl -in hw.optional.arm64`，返回 1 选择 darwin-arm64（包括 Rosetta 环境）；否则 `uname -m` 为 x86_64 时选 darwin-x64。架构不明确时先查清再执行。
2. 下载下表所选 ZIP 到新的用户临时目录，允许 GitHub 正常重定向；HTTP 错误或中断时先修复下载。私有仓库可用已有授权的 GitHub CLI 按文件名执行 `gh release download v1.1.0-rc2 -R anshuyi/asy-design-workbench --pattern <所选文件名> --dir <临时目录>`。
3. Windows 使用 `Get-FileHash -Algorithm SHA256`，Mac 使用 `shasum -a 256`。与表中校验值完全一致后解压到新的普通目录，并进入里面的 codex-design-skill。Windows 可用 Expand-Archive；Mac 可用 /usr/bin/ditto -x -k。保持系统默认安全设置。
4. Windows 运行 `& '.\windows\bootstrap.cmd'`；Mac 运行 `/bin/bash macos/bootstrap.sh`。等待安装脚本退出，确认返回 localToolsReady 为 true，并读取返回的 skillFile 和 runner。按真实 workbenchUrl 在当前聊天右侧打开工作台。遇到权限、校验、自定义 Skill 或登录冲突时，报告具体情况，保留已有作品。
5. 安装后创建/修改海报请使用已安装的设计 Skill。需要可编辑文件时再制作 PSD。安装本身不会调用生图工具。

| 平台 | 发行文件 | SHA-256 |
| --- | --- | --- |
| win32-x64 | [asy-design-workbench-1.1.0-rc2-win32-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.1.0-rc2/asy-design-workbench-1.1.0-rc2-win32-x64.zip) | `4925834478f6945badaa7d83121404e2f880e8005d8e857c84b0212596a57735` |
| darwin-arm64 | [asy-design-workbench-1.1.0-rc2-darwin-arm64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.1.0-rc2/asy-design-workbench-1.1.0-rc2-darwin-arm64.zip) | `5afe76d51e16796dd784ee3c5296ea224625b124c9d123aa0947fa4e4188b791` |
| darwin-x64 | [asy-design-workbench-1.1.0-rc2-darwin-x64.zip](https://github.com/anshuyi/asy-design-workbench/releases/download/v1.1.0-rc2/asy-design-workbench-1.1.0-rc2-darwin-x64.zip) | `3606f347d6a4230f51646e25bb2e4794943e70666e32a1198bfe5a7366d6a916` |
