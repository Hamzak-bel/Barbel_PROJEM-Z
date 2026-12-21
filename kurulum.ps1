# ============================================================
#  BARBEL - yeni bir Windows bilgisayarda ilk kurulum
#  kurulum.bat uzerinden calistirin (cift tiklama yeterli).
#  Tekrar calistirmak guvenlidir: kurulu olan adimlari atlar.
# ============================================================
$ErrorActionPreference = 'Stop'
$Root  = $PSScriptRoot
$Tools = Join-Path $Root '.tools'
$MavenVersion  = '3.10.3'
$TomcatVersion = '10.1.63'

function Step($text) { Write-Host ""; Write-Host "==> $text" -ForegroundColor Cyan }
function Info($text) { Write-Host "    $text" }
function Has($cmd)   { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }

function Update-SessionPath {
    $machine = [Environment]::GetEnvironmentVariable('Path', 'Machine')
    $user    = [Environment]::GetEnvironmentVariable('Path', 'User')
    $env:Path = "$machine;$user"
}

function Install-WithWinget($id, $name, [switch]$Interactive) {
    Info "$name kuruluyor (winget: $id)..."
    $wingetArgs = @('install', '--id', $id, '-e', '--accept-package-agreements', '--accept-source-agreements')
    if ($Interactive) { $wingetArgs += '--interactive' }
    & winget @wingetArgs
    if ($LASTEXITCODE -ne 0) { throw "$name kurulamadi (winget cikis kodu $LASTEXITCODE)." }
    Update-SessionPath
}

function Find-Mysql {
    if (Has 'mysql') { return (Get-Command mysql).Source }
    $found = Get-ChildItem 'C:\Program Files\MySQL\MySQL Server *\bin\mysql.exe' -ErrorAction SilentlyContinue |
             Sort-Object FullName -Descending | Select-Object -First 1
    if ($found) { return $found.FullName }
    return $null
}

function Get-ApacheZip($name, $url, $targetDir) {
    if (Test-Path $targetDir) { Info "$name zaten var: $targetDir"; return }
    New-Item -ItemType Directory -Force $Tools | Out-Null
    $zip = Join-Path $env:TEMP ([IO.Path]::GetFileName($url))
    Info "$name indiriliyor..."
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
    Expand-Archive -Path $zip -DestinationPath $Tools -Force
    Remove-Item $zip
    Info "$name kuruldu: $targetDir"
}

try {
    if (-not (Has 'winget')) {
        throw "winget bulunamadi. Microsoft Store'dan 'App Installer' uygulamasini kurup tekrar deneyin."
    }

    # ---------------------------------------------------------- 1
    Step "1/5 Java 17, Node.js ve Git"
    if (Has 'java') { Info "Java zaten kurulu." } else { Install-WithWinget 'EclipseAdoptium.Temurin.17.JDK' 'Java 17 (Temurin)' }
    if (Has 'npm')  { Info "Node.js zaten kurulu." } else { Install-WithWinget 'OpenJS.NodeJS.LTS' 'Node.js LTS' }
    if (Has 'git')  { Info "Git zaten kurulu." } else { Install-WithWinget 'Git.Git' 'Git' }

    # ---------------------------------------------------------- 2
    Step "2/5 MySQL Server 8.4"
    $mysql = Find-Mysql
    if ($mysql) {
        Info "MySQL zaten kurulu: $mysql"
    } else {
        Write-Host ""
        Write-Host "    MySQL kurulum penceresi acilacak. Kurulum bitince MySQL Configurator" -ForegroundColor Yellow
        Write-Host "    acilirsa varsayilan ayarlarla devam edin ve bir ROOT SIFRESI belirleyin." -ForegroundColor Yellow
        Write-Host "    Bu sifreyi unutmayin; bir sonraki adimda sorulacak." -ForegroundColor Yellow
        Install-WithWinget 'Oracle.MySQL' 'MySQL Server' -Interactive
        $mysql = Find-Mysql
        if (-not $mysql) { throw "MySQL kuruldu ama mysql.exe bulunamadi. Bilgisayari yeniden baslatip kurulum.bat'i tekrar calistirin." }
    }

    # ---------------------------------------------------------- 3
    Step "3/5 Maven ve Tomcat (.tools klasorune)"
    Get-ApacheZip 'Maven' "https://archive.apache.org/dist/maven/maven-3/$MavenVersion/binaries/apache-maven-$MavenVersion-bin.zip" (Join-Path $Tools "apache-maven-$MavenVersion")
    Get-ApacheZip 'Tomcat' "https://archive.apache.org/dist/tomcat/tomcat-10/v$TomcatVersion/bin/apache-tomcat-$TomcatVersion.zip" (Join-Path $Tools "apache-tomcat-$TomcatVersion")

    # ---------------------------------------------------------- 4
    Step "4/5 Veritabani ayari ve tablolar"
    $config = Join-Path $Root 'backend\database.local.properties'
    $secure = Read-Host "    MySQL root sifresi" -AsSecureString
    $plain  = [Net.NetworkCredential]::new('', $secure).Password

    # Sifre komut satirinda gorunmesin diye gecici bir MySQL ayar dosyasi kullanilir.
    $noBom    = New-Object Text.UTF8Encoding($false)
    $defaults = Join-Path $env:TEMP "barbel-mysql-$PID.cnf"
    $cnfPass  = $plain.Replace('\', '\\').Replace('"', '\"')
    [IO.File]::WriteAllText($defaults, "[client]`r`nuser=root`r`npassword=`"$cnfPass`"`r`n", $noBom)
    try {
        & $mysql "--defaults-extra-file=$defaults" -e "SELECT 1" | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "MySQL'e baglanilamadi. Sifre yanlis olabilir veya MySQL servisi calismiyor olabilir." }
        Info "MySQL baglantisi tamam."

        # Dosyayi mysql kendisi okur; PowerShell borusu Turkce karakterleri bozabilir.
        $schema = (Join-Path $Root 'database\schema.sql').Replace('\', '/')
        & $mysql "--defaults-extra-file=$defaults" --default-character-set=utf8mb4 -e "source $schema"
        if ($LASTEXITCODE -ne 0) { throw "database\schema.sql calistirilamadi." }
        Info "servis_db veritabani ve tablolar hazir."
    } finally {
        Remove-Item $defaults -ErrorAction SilentlyContinue
    }

    if (Test-Path $config) {
        Info "backend\database.local.properties zaten var, degistirilmedi."
    } else {
        # Java properties dosyasinda ters egik cizgi kacis karakteridir.
        $propPass = $plain.Replace('\', '\\')
        $lines = Get-Content (Join-Path $Root 'backend\database.local.properties.example') -Encoding UTF8 |
                 ForEach-Object { if ($_ -like 'db.password=*') { "db.password=$propPass" } else { $_ } }
        [IO.File]::WriteAllLines($config, [string[]]$lines, $noBom)
        Info "backend\database.local.properties olusturuldu (Git'e girmez)."
    }

    # ---------------------------------------------------------- 5
    Step "5/5 Frontend bagimliliklari (npm ci)"
    & npm --prefix (Join-Path $Root 'frontend') ci
    if ($LASTEXITCODE -ne 0) { throw "npm ci basarisiz." }

    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Green
    Write-Host "  Kurulum tamam. Projeyi baslatmak icin: baslat.bat" -ForegroundColor Green
    Write-Host "  Uygulama: http://localhost:5173" -ForegroundColor Green
    Write-Host "============================================================" -ForegroundColor Green
    exit 0
} catch {
    Write-Host ""
    Write-Host "[HATA] $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
