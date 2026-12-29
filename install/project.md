# 组件和路径

公开仓库只负责分发和维护指引。每个固定版本有五个安装包，以 releases.json 的 URL、字节数和 SHA-256 为准。安装包内 common 为工作台与技能，windows 和 macos 各有独立安装程序。共享作品库与安装版本分离。数据位于原安装目录 data 和 artifacts，避免将测试素材导入这里。

Windows 默认安装在当前用户的 LocalAppData/ASY/CodexDesignWorkbench。Mac 使用 ~/Library/Application Support/ASY/CodexDesignWorkbench，current-release 选择运行目录。实际路径优先读取技能目录 location.json 及原安装 installation.json。技能默认在 CODEX_HOME 或 ~/.codex 下的 skills/codex-design-workbench。通用版也会有这个目录，不能用它判断已启用 Codex。WorkBuddy 默认在 ~/.workbuddy 下。

安装器复用现有运行时和专用启动器。自检在临时库处理纯本地合成测试数据，工作台使用 127.0.0.1。通用版与原生版是不同的本机入口。不要保存或转发 bootstrap 响应中的会话令牌。
