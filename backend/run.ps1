# ---------------------------------------------------------------------------
#  FIXORA - Lanzador del backend
#
#  Garantiza que se use un JDK 25 (el pom.xml compila con "release 25") y
#  arranca Spring Boot. Busca el JDK 25 sin depender de la configuracion
#  del sistema (JAVA_HOME / PATH).
#
#  Uso:   .\run.ps1
# ---------------------------------------------------------------------------
$ErrorActionPreference = 'Stop'

function Test-Jdk25 {
    param([string]$Path)
    if ([string]::IsNullOrWhiteSpace($Path)) { return $false }
    $javac = Join-Path $Path 'bin\javac.exe'
    if (-not (Test-Path $javac)) { return $false }
    $ver = & $javac -version 2>&1
    return ($ver -join ' ' -match 'javac 25')
}

function Find-Jdk25 {
    # 1) JAVA_HOME actual, si ya es 25
    if (Test-Jdk25 $env:JAVA_HOME) { return $env:JAVA_HOME }

    # 2) Instalaciones tipicas
    $roots = @(
        'C:\Program Files\Java',
        'C:\Program Files\Eclipse Adoptium',
        'C:\Program Files\Microsoft',
        'C:\Program Files\Amazon Corretto',
        'C:\Program Files\Zulu',
        'C:\Program Files\BellSoft',
        'C:\Program Files\Azul',
        (Join-Path $env:LOCALAPPDATA 'Programs\Eclipse Adoptium')
    )
    foreach ($root in $roots) {
        if (-not (Test-Path $root)) { continue }
        $candidates = Get-ChildItem -Path $root -Directory -ErrorAction SilentlyContinue |
                      Where-Object { $_.Name -match '25' } |
                      Sort-Object Name -Descending
        foreach ($c in $candidates) {
            if (Test-Jdk25 $c.FullName) { return $c.FullName }
        }
    }

    # 3) El java del PATH (si es 25)
    $javaCmd = Get-Command java -ErrorAction SilentlyContinue
    if ($javaCmd) {
        $jdkHome = Split-Path (Split-Path $javaCmd.Source -Parent) -Parent
        if (Test-Jdk25 $jdkHome) { return $jdkHome }
    }

    return $null
}

$jdk = Find-Jdk25
if (-not $jdk) {
    Write-Host ''
    Write-Host 'No se encontro un JDK 25 en esta maquina.' -ForegroundColor Red
    Write-Host 'El backend compila con "release 25", por lo que necesita JDK 25.' -ForegroundColor Yellow
    Write-Host 'Descargalo en: https://adoptium.net/temurin/releases/?version=25' -ForegroundColor Yellow
    Write-Host 'Luego fijalo con:  setx JAVA_HOME "C:\ruta\al\jdk-25"' -ForegroundColor Yellow
    Write-Host ''
    exit 1
}

$env:JAVA_HOME = $jdk
Write-Host "JDK 25: $jdk" -ForegroundColor Green
Write-Host 'Arrancando backend en http://localhost:8080 ...' -ForegroundColor Green
& "$PSScriptRoot\mvnw.cmd" spring-boot:run
