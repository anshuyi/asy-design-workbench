#!/bin/bash
set -euo pipefail
action=Probe; client=Auto; offline=0; saved=0
root="$HOME/Library/Application Support/ASY/CodexDesignWorkbench"
skill="${CODEX_HOME:-$HOME/.codex}/skills/codex-design-workbench"
buddy="$HOME/.workbuddy"
cache="$HOME/Library/Caches/ASY/DesignSetup"
here="$(cd "$(dirname "$0")" && pwd -P)"
die(){ echo "$*" >&2; exit 2; }
while (( $# ));do
 case "$1" in
 --client) client=$2;shift;;
 --action) action=$2;shift;;
 --cache) cache=$2;shift;;
 --install-root) root=$2;shift;;
 --skill-root) skill=$2;shift;;
 --workbuddy-root) buddy=$2;shift;;
 --offline) offline=1;;
 --saved) saved=1;;
 *) die "未知参数 $1";;
 esac
 shift
done
case "$action" in Probe|Install|Verify|Repair|Diagnose) ;; *) die '未知操作';; esac
if [[ $(uname -s) != Darwin ]];then
 echo '当前平台未开放此安装入口，仅支持 macOS。'
 [[ $action == Probe ]] && exit 0
 exit 2
fi
for path in "$root" "$skill" "$buddy" "$cache";do
 [[ $path = /* && $path != / && $path != *'/../'* && ! -L $path ]] || die '需要独立的本机绝对路径，保留现有文件'
done
config="$here/releases.json"
field(){ /usr/bin/plutil -extract "$1" raw -o - "$2"; }
version=$(field version "$config")
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ && $(field tag "$config") == "v$version" ]] || die '版本清单错误'
if [[ $client == Auto ]];then
 c=0;w=0
 [[ -n "${CODEX_THREAD_ID:-}" ]] && c=1
 [[ -n "${WORKBUDDY_SESSION_ID:-}" ]] && w=1
 p=$PPID
 for ((i=0;i<10 && p>1;i++));do
  exe=$(ps -p "$p" -o comm= 2>/dev/null || true)
  case "$exe" in *Codex.app/*|*/codex|codex)c=1;; *WorkBuddy.app/*|*/WorkBuddy|WorkBuddy)w=1;; esac
  p=$(ps -p "$p" -o ppid= 2>/dev/null|tr -d ' ' || true)
  [[ "$p" =~ ^[0-9]+$ ]] || break
 done
 [[ $c$w == 10 ]] && client=Codex
 [[ $c$w == 01 ]] && client=WorkBuddy
fi
case "$client" in Codex) edition=codex;; WorkBuddy|MCP) edition=agent;; Auto) edition=unknown;; *) die '客户端参数无效';; esac
chip=x64
[[ "$(/usr/sbin/sysctl -in hw.optional.arm64 2>/dev/null || true)" == 1 ]] && chip=arm64
[[ $chip == arm64 || "$(uname -m)" == x86_64 ]] || die '暂不支持的芯片'
os=$(SYSTEM_VERSION_COMPAT=0 /usr/bin/sw_vers -productVersion)
IFS=. read -r major minor rest <<< "$os"
[[ "$major" =~ ^[0-9]+$ && "$minor" =~ ^[0-9]+$ ]] || die '无法确认系统版本'
key=darwin-$chip
if ((major<12));then die '当前系统未适配，未安装';fi
if ((major==12 || (major==13 && minor<5)));then key=$key-compat;fi
if [[ -f "$skill/location.json" ]];then
 origin=$(field installRoot "$skill/location.json")
 if [[ "$origin" != "$root" ]];then die '发现自定义安装路径，请核实原安装并传 --install-root';fi
fi
prior=none
if [[ -f "$root/current-release" ]];then
 read -r active < "$root/current-release"
 [[ "$active" =~ ^[a-zA-Z0-9._-]+$ && $active != .* ]] || die '安装记录异常'
 prior="${active%%-*}"
fi
latest=unverified
if [[ $offline == 0 && $action != Verify && $action != Diagnose ]];then
 latest=$(curl --max-time 15 -fsSL 'https://api.github.com/repos/anshuyi/asy-design-workbench/releases/latest'|plutil -extract tag_name raw -o - - 2>/dev/null || echo unverified)
fi
runner="$skill/run-$edition.sh"
enabled=no; [[ -f "$root/data/.$edition-enabled" && -f "$runner" ]] && enabled=yes
printf 'macOS %s  %s  %s  installed=%s enabled=%s target=%s GitHub=%s\n' "$os" "$key" "$client" "$prior" "$enabled" "$version" "$latest" >&2
if [[ $action == Probe ]]; then df -k "$HOME";sysctl -n hw.memsize; exit 0;fi
[[ $client != Auto ]] || die '无法唯一识别当前客户端，请指定 --client Codex、WorkBuddy 或 MCP'
if [[ $action == Install || $action == Repair ]];then
 [[ $offline == 1 || $latest == v"$version" ]] || die '请获取最新稳定版的完整引导，离线使用 --offline'
fi
cache="$cache/v$version"
[[ ! -L "$cache" ]] || die '缓存路径不安全'
mkdir -p "$cache"; umask 077
session=$(mktemp -d "$cache/run-XXXXXXXX")
trap 'rc=$?; if [[ $rc != 0 ]];then printf "action=%s client=%s version=%s status=failed\n" "$action" "$client" "$version" > "$session/failed.txt";echo "本机诊断目录 $session" >&2; fi' EXIT
check_buddy(){
 [[ $client != WorkBuddy ]] && return 0
 local connector="$root/.runtime/agent-connection/mcp.json"
 [[ -f "$buddy/mcp.json" && -f "$connector" ]] || return 1
 cmp -s "$buddy/skills/asy-design-workbench/SKILL.md" "$root/releases/$active/app/scripts/workbuddy-skill/SKILL.md" || return 1
 cmp -s <(plutil -extract mcpServers.asy-design-workbench xml1 -o - "$buddy/mcp.json") <(plutil -extract mcpServers.asy-design-workbench xml1 -o - "$connector") || return 1
 [[ $(field mcpServers.asy-design-workbench.args.0 "$connector") == "$skill/run.sh" ]]
}
if [[ $action == Verify || $action == Diagnose ]] || { [[ $action == Install && $prior == "$version" && $enabled == yes ]] && check_buddy; };then
 [[ $prior == "$version" && $enabled == yes ]] && check_buddy || die '需要先安装或修复当前客户端'
 /bin/bash "$runner" doctor >&2
 if [[ $action == Diagnose ]];then /bin/bash "$runner" diagnose | tee "$session/report.json";exit 0;fi
 url=$(/bin/bash "$runner" start --no-open)
 /bin/bash "$runner" selftest | tee "$session/report.json"
 [[ $(field status "$session/report.json") == local-passed && $(field edition "$session/report.json") == "$edition" ]] || die '验收不完整'
 echo "$url"; exit 0
fi
if [[ $prior != none ]];then
 [[ $prior =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die '请保留自定义版本'
 awk -v a="$prior" -v b="$version" 'BEGIN{split(a,x,/\./);split(b,y,/\./);for(i=1;i<=3;i++)if(x[i]!=y[i])exit (x[i]+0>y[i]+0)}' || die '已安装更高版本，未降级'
 [[ $saved == 1 ]] || die '保存手稿、确认临时账户可恢复并停止本安装后再加 --saved'
 [[ $(/bin/bash "$skill/run.sh" is-running) == no ]] || die '请先停止本安装'
 if [[ -d "$root/data" ]];then /usr/bin/ditto "$root/data" "$session/data-backup";fi
fi
name=$(field "packages.$key.name" "$config")
hash=$(field "packages.$key.sha256" "$config")
[[ $name == "asy-design-workbench-$version-$key.zip" && $hash =~ ^[a-f0-9]{64}$ ]] || die '包名或校验值异常'
url="https://github.com/anshuyi/asy-design-workbench/releases/download/v$version/$name"
[[ $(field "packages.$key.url" "$config") == "$url" ]] || die '下载地址异常'
archive="$cache/$name"
valid(){ [[ -f "$1" && ! -L "$1" && $(shasum -a 256 < "$1"|awk '{print $1}') == "$hash" ]]; }
if ! valid "$archive";then
 [[ $offline == 0 ]] || die '离线包缺失或校验错误'
 curl --proto '=https' --proto-redir '=https' -fsSL --retry 2 --max-time 1800 -o "$session/part" "$url"
 valid "$session/part" || die '校验失败'
 if [[ -e "$archive" || -L "$archive" ]];then mv "$archive" "$session/invalid";fi
 mv "$session/part" "$archive"
fi
ditto -x -k "$archive" "$session/kit"
boot="$session/kit/codex-design-skill/macos/bootstrap.sh"
if [[ "$key" == *-compat ]];then /bin/bash "$boot" --check-only >&2;fi
opts=(--no-onboarding --client "$client" --install-root "$root" --skill-root "$skill")
if [[ "$client" == WorkBuddy ]];then opts+=(--workbuddy-root "$buddy");fi
if [[ "$action" == Repair ]];then opts+=(--repair);fi
/bin/bash "$boot" "${opts[@]}" > "$session/result.json"
r="$session/result.json"
[[ $(field kitVersion "$r") == "$version" && $(field runtimeVersion "$r") == "$version" && $(field edition "$r") == "$edition" && $(field acceptance.status "$r") == local-passed ]] || die '版本或功能复测失败'
read -r active < "$root/current-release"
check_buddy || die 'WorkBuddy 注册不完整'
/bin/bash "$runner" status > "$session/status.json"
[[ $(field url "$session/status.json") == "$(field workbenchUrl "$r")" ]] || die '正式入口不符'
cat "$r"
