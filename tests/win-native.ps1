param([string]$Version)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$env:NODE_NO_WARNINGS='1'
$env:ASY_TEST_TRACE='1'
$d=Join-Path $env:RUNNER_TEMP '学员 目录'
$cache=Join-Path $env:RUNNER_TEMP 'cache'
New-Item -ItemType Directory -Path $d,"$cache/v2.2.0"|Out-Null
Copy-Item "./asy-design-workbench-2.2.0-win32-x64.zip" "$cache/v2.2.0"
$old="asy-design-workbench-$Version-win32-x64.zip"
$digests=@{'2.0.0'='f06ed80c76b28c84eef680d77199a6eac43df065b88655a376e5ae71245b70b4';'2.0.1'='dbc91eff7212241d15680ae2fbeb60c030bc8b2ff377fc5307b3b27f39b2f869'}
curl.exe -fsSL --retry 3 -o $old "https://github.com/anshuyi/asy-design-workbench/releases/download/v$Version/$old"
if($LASTEXITCODE -or (Get-FileHash $old).Hash -ne $digests[$Version]){throw 'prior integrity'}
[IO.Compression.ZipFile]::ExtractToDirectory((Resolve-Path $old).Path,"$d/old")
$flags=@('-Client','Codex','-InstallRoot',"$d\app",'-SkillRoot',"$d\skill",'-NoShortcuts')
& "$d\old\codex-design-skill\windows\bootstrap.cmd" @flags -NoStart -NoOnboarding
if($LASTEXITCODE){throw 'old setup failed'}
'retained'|Set-Content "$d\app\data\sentinel"
$setup=(Resolve-Path './install/windows.ps1').Path
function Invoke-StudentSetup($action){
 $out=& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $setup @flags -CacheDirectory $cache -Offline -Saved -Action $action
 if($LASTEXITCODE){throw "Failed $action $out"}
 $r=$out|ConvertFrom-Json
 if($r.edition -ne 'codex' -or $r.acceptance.status -ne 'local-passed' -or $r.kitVersion -ne '2.2.0' -or (Get-Content "$d\app\data\sentinel") -ne 'retained'){throw 'bad receipt'}
 Write-Output "PASS $Version > 2.2.0 $action $($r.acceptance.checks.Count) checks, retained original data"
 & $r.runner stop
}
try{
 Invoke-StudentSetup Install
 if($Version -eq '2.0.0'){
  $testFile="$d\app\app\dist\seg\modnet.onnx"
  $expected=(Get-FileHash $testFile).Hash
  [IO.File]::WriteAllText($testFile,'intentional mock corruption')
  Invoke-StudentSetup Repair
  if((Get-FileHash $testFile).Hash -ne $expected){throw 'repair failed'}
  Write-Output 'PASS isolated model repair'
 }else{
  Invoke-StudentSetup Install
  if(@(Get-ChildItem "$cache/v2.2.0" -Directory).Count -ne 1){throw 'unexpected repeated unpack'}
  Write-Output 'PASS healthy reuse'
 }
}finally{if(Test-Path "$d\skill\run-codex.cmd"){& "$d\skill\run-codex.cmd" stop}}
