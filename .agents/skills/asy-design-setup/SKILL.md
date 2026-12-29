---
name: asy-design-setup
description: 在当前电脑安装、升级、验收或修复 AI 设计大师，按客户端区分内置生图和通用版。只打开时不得重新安装。
---

# 操作规程

1. 先读根目录 AGENTS.md、install/project.md、install/releases.json、architecture.json、clients.json、dependencies.json、repairs.json 及 docs/checks.md、repair.md、services.md、adaptation.md、upgrade.md。从官方仓库最新稳定标签取得与 release 一致的清单和脚本。已知客户端时显式传 Codex、WorkBuddy 或 MCP，不根据已安装应用列表推断。识别冲突时只确认一次。运行 Probe。记录系统、芯片、可用空间、已有安装和实际路径，检查目标位置可写。仅检测时不要下载附件或改动配置。
2. 如果只打开，用正确版本的 run-codex 或 run-agent 执行 start --no-open，使用真实返回链接。不要把默认 3088 当作 Codex 地址。当前版健康时 Install 会复用。旧版、补装客户端和修复前，按升级说明确认所有手稿、临时账户及备份，再停止该安装的服务并传 Saved。不要卸载。Windows 与 Mac 命令见根目录 SKILL.md，优先使用独立用户路径。Mac 兼容包先做 check-only。遇到不支持的平台仅报告缺口。
3. 启动独立试装和正式入口验收。确认退出码、版本、对应 runner、真实工作台地址、报告时间与各测试项。初试、doctor、下载完成、--no-start、仅有链接均不能代替正式验收。检查原作品库及历史是否仍在。若缺少验收结果，使用 Verify。检查主界面和页脚。把软件内的测试和智能体的实际识别能力分开报告。
4. 发生错误，读首条具体报错、报告 step 和 failure，按 repairs.json 处理。允许在本机用户目录做有证据的兼容适配，每个故障至多两种不同处理。修改前备份，记录差异，在隔离环境复现，修复后重测失败项并 Verify。校验失败、未识别目录、权限限制、同名冲突不能靠跳过校验解决。失败保留原件并给出脱敏报告。
5. 当前客户端复测。Codex 使用专用入口 status 查看工作台，再核对当前会话是否实际提供内置生图工具，不引导配置 API。WorkBuddy 同时检查 connector.registered、installedSkill、客户端工具列表并在客户端调用 design_health。只有独立 stdio 通过时，写明等待客户端重载或复测。其他 MCP 需按配置合并后实际调用。不要重写其他连接器。
6. 本地验收通过后打开 workbenchUrl。通用版先在本机账户页核对连接，沿用有效账户，未配置时引导用户自行输入，可跳过。本地、客户端、账户、真实生图四项单列。未授权不发起收费请求，不索取或输出任何密钥。输出一份简短中文报告，含修复内容、遗留项与本地证据路径。
