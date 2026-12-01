param([string]$Distro='GeneralsBuild',[string]$Framework='',[switch]$LocalReader)
$ErrorActionPreference='Stop'
$trofyProject=Split-Path -Parent $PSScriptRoot
if (-not $Framework) { $Framework=Join-Path $trofyProject 'vendor\ps5-react' }
$trofyWsl='C:\Program Files\WSL\wsl.exe'
if (-not (Test-Path -LiteralPath $trofyWsl)) { $trofyWsl='wsl.exe' }
$trofyLinuxRoot=(& $trofyWsl -d $Distro -- wslpath -a $trofyProject).Trim()
$trofyLinuxFramework=(& $trofyWsl -d $Distro -- wslpath -a $Framework).Trim()
$trofyBuildArgs=@('-d',$Distro,'--','python3',"$trofyLinuxRoot/scripts/build-ps5.py",'--framework',$trofyLinuxFramework)
if ($LocalReader) { $trofyBuildArgs+='--local-reader' }
& $trofyWsl @trofyBuildArgs
if ($LASTEXITCODE -ne 0) { throw 'Falha na compilação nativa. Consulte output/native-build.' }
