[CmdletBinding()]
param([ValidateSet('Probe','Install','Verify','Repair','Diagnose')][string]$Action='Probe',
 [ValidateSet('Auto','Codex','WorkBuddy','MCP')][string]$Client='Auto',
 [string]$InstallRoot,[string]$SkillRoot,[string]$WorkBuddyRoot,[string]$CacheDirectory,
 [switch]$Offline,[switch]$NoShortcuts,[switch]$Saved)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$env:NODE_NO_WARNINGS='1'
function Read-JsonFile([string]$p){Get-Content -Raw -Encoding UTF8 -LiteralPath $p | ConvertFrom-Json}
function Plain-Location([string]$p){
 $d=[IO.Path]::GetFullPath($p)
 while($d){
  if((Test-Path -LiteralPath $d) -and ((Get-Item -Force -LiteralPath $d).Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'PATH_LINK: 请选择普通本机目录'}
  $parent=[IO.Directory]::GetParent($d)
  if(!$parent){break}
  $d=$parent.FullName
 }
}
function Local-FileHash([string]$file){(Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash.ToLowerInvariant()}
function Space-Left([string]$dir){try{[IO.DriveInfo]::new([IO.Path]::GetPathRoot($dir)).AvailableFreeSpace}catch{-1}}
function Check-Client{
 $found=@()
 if($env:CODEX_THREAD_ID){$found+='Codex'}
 if($env:WORKBUDDY_SESSION_ID){$found+='WorkBuddy'}
 try{
  $pp=$PID
  for($n=0;$n -lt 10 -and $pp;$n++){
   $proc=Get-CimInstance Win32_Process -Filter "ProcessId=$pp"
   if($proc.Name -match '^(codex|codex-desktop)\.exe$'){$found+='Codex'}
   if($proc.Name -match '^workbuddy\.exe$'){$found+='WorkBuddy'}
   $pp=$proc.ParentProcessId
  }
 }catch{}
 $found=@($found | Select-Object -Unique)
 if($found.Count -eq 1){return $found[0]}
 return 'Unknown'
}
$index=Read-JsonFile (Join-Path $PSScriptRoot 'releases.json')
$pkg=$index.packages.'win32-x64'
$version=$index.version
if($version -notmatch '^\d+\.\d+\.\d+$' -or $index.tag -cne "v$version" -or $pkg.name -cne "asy-design-workbench-$version-win32-x64.zip" -or $pkg.sha256 -notmatch '^[0-9a-f]{64}$' -or $pkg.url -cne "https://github.com/anshuyi/asy-design-workbench/releases/download/v$version/$($pkg.name)"){throw 'MANIFEST: 版本清单不一致'}
if($Client -eq 'Auto'){$Client=Check-Client}
$edition=if($Client -eq 'Codex'){'codex'}elseif($Client -ne 'Unknown'){'agent'}else{'unknown'}
$local=[Environment]::GetFolderPath('LocalApplicationData')
$homeDir=[Environment]::GetFolderPath('UserProfile')
if(!$SkillRoot){$base=if($env:CODEX_HOME){$env:CODEX_HOME}else{Join-Path $homeDir '.codex'};$SkillRoot=Join-Path $base 'skills/codex-design-workbench'}
$SkillRoot=[IO.Path]::GetFullPath($SkillRoot)
$loc=Join-Path $SkillRoot 'location.json'
if(!$InstallRoot){
 $InstallRoot=Join-Path $local 'ASY/CodexDesignWorkbench'
 if(Test-Path -LiteralPath $loc){
  $savedLocation=Read-JsonFile $loc
  if($savedLocation.product -ne 'asy-codex-design-workbench'){throw 'SKILL_CONFLICT'}
  $InstallRoot=$savedLocation.installRoot
 }
}
$InstallRoot=[IO.Path]::GetFullPath($InstallRoot)
if(!$WorkBuddyRoot){$WorkBuddyRoot=Join-Path $homeDir '.workbuddy'}
if(!$CacheDirectory){$CacheDirectory=Join-Path $local 'ASY/DesignCache'}
$CacheDirectory=[IO.Path]::GetFullPath($CacheDirectory)
foreach($p in @($InstallRoot,$SkillRoot,$CacheDirectory)){Plain-Location $p}
$marker=Join-Path $InstallRoot 'installation.json'
$runner=Join-Path $SkillRoot "run-$edition.cmd"
$prior=$null
if(Test-Path -LiteralPath $marker){
 $info=Read-JsonFile $marker
 if($info.product -ne 'asy-codex-design-workbench' -or $info.skillRoot -ne $SkillRoot){throw 'PATH_CONFLICT: 请核对原安装和技能位置'}
 $prior=$info.version
}
$arch=[Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString()
$os=[Environment]::OSVersion.Version
$ready=($arch -eq 'X64' -and $os.Major -ge 10)
$enabled=Test-Path -LiteralPath (Join-Path $InstallRoot "data/.$edition-enabled") -PathType Leaf
$binding=($prior -and $enabled -and (Test-Path -LiteralPath $runner) -and (Test-Path -LiteralPath $loc))
if($binding){
 $l=Read-JsonFile $loc
 $binding=($l.installRoot -eq $InstallRoot -and $l.version -eq $prior -and $l.product -eq $info.product)
}
if($Client -eq 'WorkBuddy'){
 $config=Join-Path $WorkBuddyRoot 'mcp.json'
 $buddySkill=Join-Path $WorkBuddyRoot 'skills/asy-design-workbench/SKILL.md'
 $expected=Join-Path $InstallRoot '.runtime/agent-connection/mcp.json'
 $source=Join-Path $InstallRoot 'app/scripts/workbuddy-skill/SKILL.md'
 if($binding){
  try{
   $binding=((Local-FileHash $buddySkill) -eq (Local-FileHash $source) -and
    ((Read-JsonFile $config).mcpServers.'asy-design-workbench'|ConvertTo-Json -Compress) -eq ((Read-JsonFile $expected).mcpServers.'asy-design-workbench'|ConvertTo-Json -Compress) -and
    (Read-JsonFile $expected).mcpServers.'asy-design-workbench'.args -contains (Join-Path $SkillRoot 'run.ps1'))
  }catch{$binding=$false}
 }
}
$online='unverified'
if(!$Offline -and $Action -in 'Probe','Install','Repair'){
 try{
  [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
  $latest=Invoke-RestMethod 'https://api.github.com/repos/anshuyi/asy-design-workbench/releases/latest' -TimeoutSec 12 -UserAgent 'ASY-Design-Setup'
  $online=$latest.tag_name
 }catch{}
}
$free=Space-Left $InstallRoot
$cacheFree=Space-Left $CacheDirectory
$ram=$null
try{$ram=[math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory/1GB,1)}catch{}
$probe=[ordered]@{platform='Windows';os=$os.ToString();architecture=$arch;supported=$ready;client=$Client;edition=$edition;version=$version;github=$online;installed=$prior;enabled=$enabled;binding=$binding;freeBytes=$free;cacheFreeBytes=$cacheFree;memoryGB=$ram;longPath=($InstallRoot.Length -gt 100);incomplete=Test-Path -LiteralPath ($InstallRoot+'.upgrade.json');library=Test-Path -LiteralPath (Join-Path $InstallRoot 'data/workbench.sqlite')}
if($Action -eq 'Probe'){$probe | ConvertTo-Json;exit 0}
if(!$ready){throw 'PLATFORM: 仅支持 Windows 10/11 x64'}
if($Client -eq 'Unknown'){throw 'CLIENT: 无法确定当前智能体，请明确 -Client Codex、WorkBuddy 或 MCP'}
if($online -ne 'unverified' -and $online -cne $index.tag){throw 'VERSION: 请重新读取 GitHub 最新稳定版对应的完整安装仓库'}
if($prior -and ($prior -notmatch '^\d+\.\d+\.\d+$' -or [version]$prior -gt [version]$version)){throw 'VERSION: 已有不同分支或更新版本，保留原安装'}
if($Action -in 'Install','Repair' -and !$Offline -and $online -eq 'unverified'){throw 'NETWORK: 未能核对最新版本，请重试。可信本地包可用 -Offline，不宣称最新。'}
$cache=Join-Path $CacheDirectory $index.tag
$zip=Join-Path $cache $pkg.name
$runId=[guid]::NewGuid().ToString('N')
$step='PREFLIGHT'
$stage='failed'
function Test-LocalInstallation{
 if(!$binding -or $prior -ne $version){throw 'CLIENT: 安装版本或入口不匹配'}
 $probeRun=& $runner doctor
 if($LASTEXITCODE){throw 'RUNTIME'}
 if($Action -eq 'Diagnose'){$url=$null;$result=& $runner diagnose}
 else{
  $url=& $runner start --no-open
  if($LASTEXITCODE -or $url -notmatch '^http://127\.0\.0\.1:\d+/design/studio$'){throw 'START'}
  $result=& $runner selftest
 }
 if($LASTEXITCODE){throw "SELFTEST $result"}
 $a=$result|ConvertFrom-Json
 if($a.status -ne 'local-passed' -or $a.edition -ne $edition -or $a.version -ne $version){throw 'RESULT'}
 return @{kitVersion=$version;runtimeVersion=$version;edition=$edition;acceptance=$a;workbenchUrl=$url;runner=$runner;client=$Client;reused=$true}
}
function Get-CheckedPackage{
 if((Test-Path -LiteralPath $zip -PathType Leaf) -and (Get-Item -LiteralPath $zip).Length -eq $pkg.bytes -and (Local-FileHash $zip) -eq $pkg.sha256){return}
 if($Offline){throw 'INTEGRITY: 离线安装包缺失或损坏'}
 $part=$zip+'.'+$runId+'.part'
 $curl=Join-Path $env:SystemRoot 'System32/curl.exe'
 if(Test-Path -LiteralPath $curl){
  & $curl --proto '=https' --proto-redir '=https' --retry 2 --max-time 1800 -fsSL -o $part $pkg.url
  if($LASTEXITCODE){throw 'NETWORK: 安装包下载未完成'}
 }else{Invoke-WebRequest -UseBasicParsing -Uri $pkg.url -OutFile $part -TimeoutSec 1800}
 if((Get-Item -LiteralPath $part).Length -ne $pkg.bytes -or (Local-FileHash $part) -ne $pkg.sha256){throw 'INTEGRITY: 下载校验未通过'}
 if(Test-Path -LiteralPath $zip){[IO.File]::Move($zip,$zip+'.invalid-'+$runId)}
 [IO.File]::Move($part,$zip)
}
Plain-Location $cache;Plain-Location $zip
[void][IO.Directory]::CreateDirectory($cache)
$log=Join-Path $cache "report-$runId.json"
$receipt=$null
try{
 if($Action -in 'Verify','Diagnose' -or ($Action -eq 'Install' -and $binding -and $prior -eq $version -and !$probe.incomplete)){
  $step='VERIFY'
  $receipt=Test-LocalInstallation
 }else{
  if(($prior -or $probe.incomplete) -and !$Saved){throw 'SAVE: 保存全部手稿并处理临时账户后，使用 -Saved'}
  if($free -lt 2GB -or $cacheFree -lt 2GB){throw 'SPACE: 需要更多可用空间'}
  if($prior){
   $active=Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object {$_.Path -eq (Join-Path $InstallRoot 'runtime/node/node.exe')}
   if($active){throw 'RUNNING: 请先从原安装入口停止服务，关闭该连接器后重试'}
  }
  $step='PACKAGE'
  Get-CheckedPackage
  $dest=Join-Path $cache ('k-'+$runId.Substring(0,7))
  if($dest.Length -gt 85){throw 'LONG_PATH: 用 -CacheDirectory 指定短路径'}
  if(Test-Path -LiteralPath $dest){throw 'CACHE_CONFLICT'}
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [IO.Compression.ZipFile]::ExtractToDirectory($zip,$dest)
  $boot=Join-Path $dest 'codex-design-skill/windows/bootstrap.cmd'
  $opts=@('-Client',$Client,'-InstallRoot',$InstallRoot,'-SkillRoot',$SkillRoot,'-NoOnboarding')
  if($Client -eq 'WorkBuddy'){$opts+=@('-WorkBuddyRoot',[IO.Path]::GetFullPath($WorkBuddyRoot))}
  if($NoShortcuts){$opts+='-NoShortcuts'}
  if($Action -eq 'Repair'){$opts+='-Repair'}
  $step='INSTALL'
  $content=& $boot @opts
  if($LASTEXITCODE){throw '安装或复测失败，检查上方首条报错和备份状态'}
  $receipt=$content|ConvertFrom-Json
  if($receipt.runtimeVersion -ne $version -or $receipt.kitVersion -ne $version -or $receipt.edition -ne $edition -or $receipt.acceptance.status -ne 'local-passed' -or !$receipt.localToolsReady){throw 'VERSION_OR_TEST'}
  if($Client -eq 'WorkBuddy' -and (!$receipt.connector.registered -or !$receipt.connector.installedSkill)){throw 'CONNECTOR'}
 }
 $step='FINISH'
 if($receipt.workbenchUrl){
  $status=& $receipt.runner status
  if($LASTEXITCODE -or ($status|ConvertFrom-Json).url -ne $receipt.workbenchUrl){throw 'ENTRY: 正式入口不匹配'}
 }
 $stage='local-passed'
 $receipt | Add-Member -NotePropertyName setupReport -NotePropertyValue $log
 $receipt | ConvertTo-Json -Depth 9
}finally{
 $clean=[ordered]@{id=$runId;time=[DateTime]::UtcNow.ToString('o');action=$Action;environment=$probe;status=$stage;step=$step;tests=$receipt.acceptance;online='untested';clientReload='pending'}
 [IO.File]::WriteAllText($log,($clean|ConvertTo-Json -Depth 10),[Text.UTF8Encoding]::new($false))
 if($stage -eq 'failed'){Write-Warning "本机报告 $log"}
}
