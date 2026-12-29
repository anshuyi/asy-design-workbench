#!/bin/sh
set -eu
printf '平台 %s，处理器 %s\n' "$(uname -s)" "$(uname -m)"
case "$(uname -s)" in
 Darwin) exec /bin/bash "$(dirname "$0")/macos.sh" --action Probe ;;
 *) printf '未安装。Windows 10/11 x64 请使用 PowerShell。其他系统暂时仅提供检测。\n' ;;
esac
