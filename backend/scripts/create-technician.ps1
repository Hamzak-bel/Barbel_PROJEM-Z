# Creates a new BARBEL technician account from the project computer.
#
#   PS> cd C:\path\to\javaproje
#   PS> powershell -ExecutionPolicy Bypass -File backend\scripts\create-technician.ps1
#
# The script builds the backend when needed and starts com.ekip.servis.cli.CreateTechnician.
# The Java program asks every question itself; passwords are typed without echo and are never
# passed as arguments, so they do not reach PowerShell history or logs.
# Database access comes from backend\database.local.properties (not in Git).
$ErrorActionPreference = 'Stop'
# Turkish letters in the questions and answers: use UTF-8 in this console window.
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$root = Resolve-Path (Join-Path $PSScriptRoot '..\..')
Set-Location $root

if (-not (Test-Path 'backend\database.local.properties')) {
    Write-Error 'backend\database.local.properties bulunamadı. Önce veritabanı ayarlarını yapın (README → Kurulum).'
}
$java = Get-Command java -ErrorAction SilentlyContinue
if (-not $java) { Write-Error 'Java bulunamadı. JDK 17 veya üstünü kurup PATH değişkenine ekleyin.' }

$classes = 'backend\target\classes\com\ekip\servis\cli\CreateTechnician.class'
$lib = 'backend\target\servis\WEB-INF\lib'
if (-not (Test-Path $classes) -or -not (Test-Path $lib)) {
    Write-Host 'Backend derleniyor (mvn package)...'
    $mvn = Get-Command mvn -ErrorAction SilentlyContinue
    $mvnPath = if ($mvn) { $mvn.Source } else { Get-ChildItem '.tools' -Recurse -Filter mvn.cmd -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName }
    if (-not $mvnPath) { Write-Error 'Maven bulunamadı. Maven kurun veya .tools klasörünü kullanın.' }
    Push-Location backend
    try { & $mvnPath -q -B package -DskipTests; if ($LASTEXITCODE -ne 0) { Write-Error 'Derleme başarısız oldu.' } }
    finally { Pop-Location }
}

& $java.Source -cp "backend\target\classes;$lib\*" com.ekip.servis.cli.CreateTechnician
exit $LASTEXITCODE
