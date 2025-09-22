param(
  [string]$Product='default',
  [switch]$Install,
  [switch]$KeepOpen
)

$ErrorActionPreference='Stop'

Write-Host '== Harmony 最小打包脚本 ==' -ForegroundColor Cyan

# 定位 hvigor/hdc
$de='C:\Program Files\Huawei\DevEco Studio'
if (Test-Path $de) {
  $env:PATH = "$de\tools\hvigor\bin;$de\tools\hdc;$env:PATH"
  Write-Host '[PATH] 已添加 hvigor/hdc' -ForegroundColor DarkCyan
} else {
  Write-Host '[WARN] 未找到 DevEco Studio 默认路径，如 hvigor 命令不可用请手动添加。' -ForegroundColor Yellow
}

# 切到脚本所在目录
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

if (-not (Test-Path .\build-profile.json5)) {
  Write-Host '未找到 build-profile.json5，请在项目根执行。' -ForegroundColor Red
  if ($KeepOpen) { Read-Host '回车退出'; }
  exit 1
}

Write-Host "[构建] hvigor assemble --product $Product" -ForegroundColor Cyan
hvigor assemble --product $Product
if ($LASTEXITCODE -ne 0) {
  Write-Host "构建失败 ExitCode=$LASTEXITCODE" -ForegroundColor Red
  if ($KeepOpen) { Read-Host '回车退出'; }
  exit 1
}

$hap = Get-ChildItem -Recurse -Filter *.hap .\build\outputs 2>$null | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $hap) {
  Write-Host '未找到 hap 产物，请检查上方输出是否有报错。' -ForegroundColor Red
  if ($KeepOpen) { Read-Host '回车退出'; }
  exit 1
}
Write-Host "[完成] $($hap.FullName)" -ForegroundColor Green

if ($Install) {
  $targets = (& hdc list targets) | Select-String ':' | ForEach-Object { $_.ToString().Trim() }
  if (-not $targets) {
    Write-Host '未检测到设备 (hdc list targets 为空)' -ForegroundColor Yellow
  } else {
    $t = $targets[0]
    Write-Host "[安装] 设备: $t" -ForegroundColor Cyan
    hdc -t $t shell bm install -p "$($hap.FullName)"
  }
}

if ($KeepOpen) { Read-Host '完成，回车关闭窗口'; }
