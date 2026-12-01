param(
    [Parameter(Mandatory)][string]$Source,
    [Parameter(Mandatory)][string]$Destination
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName PresentationCore

$null = New-Item -ItemType Directory -Path $destination -Force
$prefix = ''
$titles = @{}
$art = @{}
$captures = @()
$archives = Get-ChildItem -LiteralPath $Source -Filter '*.zip' -File

foreach ($file in $archives) {
    if ($file.Name -notmatch '-(appmeta|(?:PPSA|CUSA)\d+)\.zip$') { continue }
    $archive = [IO.Compression.ZipFile]::OpenRead($file.FullName)
    try {
        foreach ($entry in $archive.Entries) {
            if ($entry.FullName -match '^((?:PPSA|CUSA)\d+)/param\.json$') {
                $gameId = $Matches[1]
                $reader = [IO.StreamReader]::new($entry.Open())
                try {
                    $metadata = $reader.ReadToEnd() | ConvertFrom-Json
                    $title = $metadata.localizedParameters.($metadata.localizedParameters.defaultLanguage).titleName
                    if ($title) { $titles[$gameId] = $title }
                } finally { $reader.Dispose() }
            }
            if ($entry.FullName -match '^((?:PPSA|CUSA)\d+)/icon0\.png$') {
                $gameId = $Matches[1]
                [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, (Join-Path $destination "$gameId.png"), $true)
                $art[$gameId] = "$prefix/$gameId.png"
            }
            if ($file.Name -notmatch '-((?:PPSA|CUSA)\d+)\.zip$') { continue }
            $gameId = $Matches[1]
            if ($entry.Name -notmatch '^(\d{8})_\d{6}_\d+\.(jxr|webm)$') { continue }
            $date = [datetime]::ParseExact($Matches[1], 'yyyyMMdd', [Globalization.CultureInfo]::InvariantCulture)
            $photo = $Matches[2] -eq 'jxr'
            $id = "$gameId-$([IO.Path]::GetFileNameWithoutExtension($entry.Name))"
            $extension = if ($photo) { 'png' } else { 'webm' }
            $original = Join-Path $destination "$id.$extension"
            if ($photo) {
                $inputStream = $entry.Open()
                $buffer = [IO.MemoryStream]::new()
                try {
                    $inputStream.CopyTo($buffer)
                    $buffer.Position = 0
                    $decoder = [Windows.Media.Imaging.WmpBitmapDecoder]::new(
                        $buffer, 'PreservePixelFormat', 'OnLoad')
                    $encoder = [Windows.Media.Imaging.PngBitmapEncoder]::new()
                    $encoder.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($decoder.Frames[0]))
                    $stream = [IO.File]::Create($original)
                    try { $encoder.Save($stream) } finally { $stream.Dispose() }
                } finally {
                    $buffer.Dispose()
                    $inputStream.Dispose()
                }
            } else {
                [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $original, $true)
            }
            $preview = Join-Path $destination "$id.webp"
            & ffmpeg -hide_banner -loglevel error -y -i $original -frames:v 1 -vf 'scale=640:-2' $preview
            if ($LASTEXITCODE -ne 0) { throw "Falha ao gerar miniatura de $id." }
            $captures += @{
                id = $id; gameId = $gameId
                title = $(if ($photo) { 'Captura de tela' } else { 'Clipe de jogo' })
                kind = $(if ($photo) { 'photo' } else { 'video' })
                date = $date.ToString('yyyy-MM-dd')
                preview = "$prefix/$id.webp"; source = "$prefix/$id.$extension"
                fileName = "$id.$extension"
            }
        }
    } finally { $archive.Dispose() }
}

if (!$captures.Count) { throw 'Nenhuma captura compatível foi encontrada.' }
$games = foreach ($gameId in ($captures.gameId | Sort-Object -Unique)) {
    @{
        id = $gameId; title = $(if ($titles[$gameId]) { $titles[$gameId] } else { $gameId })
        art = $art[$gameId]; platform = 'PS5'; genre = ''; description = ''
        hours = 0; timeKnown = $false; earned = 0; total = 0
    }
}
@{ games = @($games); captures = @($captures | Sort-Object date, id -Descending) } |
    ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $destination 'catalog.json') -Encoding utf8
if ($archives.Name -like '*-trofy.zip') {
    & python (Join-Path $PSScriptRoot 'merge-web-local-stats.py') $Source $Destination
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao integrar o cache de trofeus e horas.' }
}
Write-Output "Coleção local preparada: $(@($games).Count) jogos e $($captures.Count) mídias."
