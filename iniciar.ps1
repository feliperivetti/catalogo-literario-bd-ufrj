$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$python = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $python)) { throw 'Ambiente Python ausente. Siga a instalacao inicial no README.md.' }
if (-not (Test-Path -LiteralPath 'backend\.env')) { throw 'Preencha backend/.env conforme o README antes de iniciar.' }
if (Test-Path -LiteralPath '.runtime\compose.yaml') {
    & docker info --format '{{.ServerVersion}}' *> $null
    if ($LASTEXITCODE -ne 0) {
        Write-Host 'Iniciando o Docker Desktop...'
        & docker desktop start
        if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel iniciar o Docker Desktop.' }
    }
    Write-Host 'Preparando o MySQL local do catalogo (porta 3307)...'
    & docker compose -f .runtime/compose.yaml up -d --wait --wait-timeout 180
    if ($LASTEXITCODE -ne 0) { throw 'O MySQL do catalogo nao iniciou. Confira o Docker Desktop.' }
}
if ((Test-Path -LiteralPath '.runtime\mysql\data\auto.cnf') -and -not (Get-NetTCPConnection -LocalPort 3307 -State Listen -ErrorAction SilentlyContinue)) {
    $mysql = Join-Path $env:ProgramFiles 'MySQL\MySQL Server 8.4\bin\mysqld.exe'
    if (-not (Test-Path -LiteralPath $mysql)) { throw 'MySQL 8.4 nao encontrado no caminho padrao.' }
    Write-Host 'Iniciando o MySQL separado do projeto (porta 3307)...'
    $dataDir = Join-Path $PSScriptRoot '.runtime\mysql\data'
    $logFile = Join-Path $PSScriptRoot '.runtime\mysql\server.log'
    # A porta pode fechar antes de o MySQL terminar de liberar os arquivos.
    # Esperar o processo anterior evita iniciar duas instancias sobre os mesmos dados.
    for ($attempt=0; $attempt -lt 30; $attempt++) {
        $previous = @(Get-CimInstance Win32_Process -Filter "name='mysqld.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($dataDir) })
        if (-not $previous.Count -or (Get-NetTCPConnection -LocalPort 3307 -State Listen -ErrorAction SilentlyContinue)) { break }
        Start-Sleep -Milliseconds 500
    }
    if (-not (Get-NetTCPConnection -LocalPort 3307 -State Listen -ErrorAction SilentlyContinue)) {
        if ($previous.Count) { throw 'O MySQL separado ainda esta encerrando ou iniciando. Aguarde e tente novamente.' }
        Start-Process -FilePath $mysql -WindowStyle Hidden -ArgumentList @('--no-defaults',('"--basedir='+(Split-Path (Split-Path $mysql))+'"'),('"--datadir='+$dataDir+'"'),'--port=3307','--bind-address=127.0.0.1','--mysqlx=0',('"--log-error='+$logFile+'"')) | Out-Null
    }
    $ready=$false
    for ($attempt=0; $attempt -lt 30; $attempt++) {
        if (Get-NetTCPConnection -LocalPort 3307 -State Listen -ErrorAction SilentlyContinue) { $ready=$true; break }
        Start-Sleep -Milliseconds 500
    }
    if (-not $ready) { throw 'O MySQL separado nao iniciou. Consulte .runtime/mysql/server.log.' }
}
& $python -c "from backend.db import query; r=query('SELECT DATABASE() AS banco')[0]; print('Conectado ao banco: '+r['banco'])"
if ($LASTEXITCODE -ne 0) { throw 'Confira o MySQL e backend/.env.' }
if (-not (Test-Path -LiteralPath 'frontend\dist\index.html')) {
    $npm=(Get-Command npm.cmd -ErrorAction SilentlyContinue).Source
    if (-not $npm) { $npm=Join-Path $env:ProgramFiles 'nodejs\npm.cmd' }
    Push-Location frontend
    try {
        & $npm ci
        if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel instalar o frontend.' }
        & $npm run build
        if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel preparar o frontend.' }
    } finally { Pop-Location }
}
try {
    $existing=Invoke-RestMethod 'http://127.0.0.1:5000/api/health' -TimeoutSec 2
} catch { $existing=$null }
if ($existing.status -eq 'ok') {
    Write-Host 'A aplicacao ja esta aberta em http://127.0.0.1:5000'
    Start-Process 'http://127.0.0.1:5000'
    exit 0
}
Write-Host 'Abra http://127.0.0.1:5000 no navegador. Mantenha esta janela aberta.'
Write-Host 'Pressione Ctrl+C para encerrar a aplicacao.'
& $python -m backend.app
