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
    try {
        $ver = (& $javac -version 2>&1 | Out-String)
    } catch {
        return $false
    }
    return ($ver -match 'javac 25\b')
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

    # 3) javac del PATH (evita depender de JAVA_HOME)
    $javacCmd = Get-Command javac -ErrorAction SilentlyContinue
    if ($javacCmd -and $javacCmd.Source) {
        $jdkPath = Split-Path (Split-Path $javacCmd.Source -Parent) -Parent
        if (Test-Jdk25 $jdkPath) { return $jdkPath }
    }

    # 4) El java del PATH (si es 25).
    #    OJO: la variable se llama $jdkPath y NO $home porque $HOME es una
    #    variable automatica de PowerShell de solo lectura.
    $javaCmd = Get-Command java -ErrorAction SilentlyContinue
    if ($javaCmd -and $javaCmd.Source) {
        try {
            $jdkPath = Split-Path (Split-Path $javaCmd.Source -Parent) -Parent
        } catch {
            $jdkPath = $null
        }
        if ($jdkPath -and (Test-Jdk25 $jdkPath)) { return $jdkPath }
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

$envFile = Join-Path $PSScriptRoot '.env'
if (-not (Test-Path $envFile)) {
    Write-Host ''
    Write-Host 'Aviso: no existe backend\.env (contiene las credenciales de Supabase).' -ForegroundColor Yellow
    Write-Host 'Crealo antes de arrancar:  Copy-Item .env.example .env' -ForegroundColor Yellow
    Write-Host 'Luego pide DB_PASSWORD y SUPABASE_AUTH_API_KEY al responsable del equipo.' -ForegroundColor Yellow
    Write-Host ''
} elseif ((Get-Content $envFile -Raw) -match 'tu_password_de_supabase|tu_publishable_key_de_supabase') {
    Write-Host ''
    Write-Host 'Aviso: backend\.env todavia tiene los valores de ejemplo.' -ForegroundColor Yellow
    Write-Host 'Reemplaza DB_PASSWORD y SUPABASE_AUTH_API_KEY por las credenciales reales.' -ForegroundColor Yellow
    Write-Host ''
}

Write-Host 'Arrancando backend en http://localhost:8080 ...' -ForegroundColor Green
& "$PSScriptRoot\mvnw.cmd" spring-boot:run
exit $LASTEXITCODE
