# 本机适配

只在用户授权的安装、修复范围内操作。按系统用户和软件版本区分目录。Windows 使用当前用户 LocalAppData/ASY/DesignAdapter/版本，Mac 使用 ~/Library/Application Support/ASY/DesignAdapter/版本。

先核对失败命令和路径，复现后在独立副本中处理。original 保留原配置，patches 保存兼容启动脚本或本机配置差异，history.json 记录原因、改动、撤销方法，verification 保存失败项复测和完整 Verify 结果。仅保留不含敏感信息的记录。优先使用参数调整缓存、工作目录、文字编码、已有字体和启动器路径。可写当前版本独立包装脚本，不直接改已校验的发行包。失败撤销本次适配，升级复查旧适配。

不得修改授权、全局 PATH、安全策略、验收断言或完整性校验。不得将本机修改推送到公共仓库。缺少原生平台组件或硬件不支持时如实报告。
