param([switch]$Stop, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$previewFolder = Join-Path $projectRoot 'output\web-lab'
$processRecord = Join-Path $previewFolder 'server.json'
$previewUrl = 'http://127.0.0.1:5174/web-lab.html'
$viteEntry = Join-Path $projectRoot 'node_modules\vite\bin\vite.js'
$viteConfig = Join-Path $projectRoot 'vite.lab.config.ts'

if ($Stop) {
    if (Test-Path -LiteralPath $processRecord) {
        $record = Get-Content -LiteralPath $processRecord -Raw | ConvertFrom-Json
        $previewProcess = Get-Process -Id $record.processId -ErrorAction SilentlyContinue
        if ($previewProcess -and $previewProcess.StartTime.ToUniversalTime().Ticks.ToString() -eq $record.started -and $previewProcess.Path -eq $record.executable) {
            Stop-Process -Id $previewProcess.Id
            Write-Host 'Previa do PC encerrada.'
        } else { Write-Host 'A previa registrada ja estava encerrada.' }
        Remove-Item -LiteralPath $processRecord
    } else { Write-Host 'Nenhum servidor de previa registrado.' }
    exit 0
}

if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'dist\web-lab\web-lab.html'))) {
    throw 'Compile a previa no PC primeiro: npm run build:lab'
}
$existing = $null
try { $existing = Invoke-WebRequest -Uri $previewUrl -UseBasicParsing -TimeoutSec 2 } catch {}
if ($existing -and $existing.Content -notmatch 'name="trofy-preview" content="lab"') {
    throw 'A porta local 5174 esta em uso por outro programa. Nenhum processo foi alterado.'
}
if (-not $existing) {
    $nodeExecutable = (Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1).Source
    if (-not $nodeExecutable) { throw 'Node.js nao encontrado no PC.' }
    New-Item -ItemType Directory -Force -Path $previewFolder | Out-Null
    $arguments = @('"' + $viteEntry + '"', 'preview', '--config', '"' + $viteConfig + '"', '--host', '127.0.0.1', '--port', '5174', '--strictPort')
    $previewProcess = Start-Process -FilePath $nodeExecutable -ArgumentList $arguments -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $previewFolder 'server.log') -RedirectStandardError (Join-Path $previewFolder 'server-error.log')
    @{ processId = $previewProcess.Id; started = $previewProcess.StartTime.ToUniversalTime().Ticks.ToString(); executable = $previewProcess.Path } | ConvertTo-Json | Set-Content -LiteralPath $processRecord -Encoding UTF8
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        Start-Sleep -Milliseconds 200
        try {
            $response = Invoke-WebRequest -Uri $previewUrl -UseBasicParsing -TimeoutSec 1
            if ($response.Content -match 'name="trofy-preview" content="lab"') { $ready = $true; break }
        } catch {}
        if ($previewProcess.HasExited) { break }
    }
    if (-not $ready) { throw 'A previa nao iniciou. Consulte output\web-lab\server-error.log.' }
}
Write-Host $previewUrl
if (-not $NoBrowser) { Start-Process $previewUrl }
