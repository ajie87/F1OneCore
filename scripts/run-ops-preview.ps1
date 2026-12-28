$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

function Test-PortFree([int]$Port) {
  $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $Port)
  try {
    $listener.Start()
    return $true
  } catch {
    return $false
  } finally {
    $listener.Stop()
  }
}

function Find-FreePort([int]$PreferredPort) {
  $port = $PreferredPort
  while (-not (Test-PortFree $port)) {
    $port++
  }
  return $port
}

function Show-LogTail([string]$Path) {
  if (Test-Path $Path) {
    Write-Host "--- log: $Path ---" -ForegroundColor DarkGray
    Get-Content $Path -Tail 30
  }
}

$webPort = $null
$reuseWeb = $false
$existingNextLog = Join-Path $root 'apps\web\.next\dev\logs\next-development.log'
if (Test-Path $existingNextLog) {
  $existingNextText = Get-Content $existingNextLog -Raw
  if ($existingNextText -match 'Local:\s+http://localhost:(\d+)') {
    $candidateWebPort = [int]$Matches[1]
    try {
      $webProbe = Invoke-WebRequest -Uri "http://127.0.0.1:$candidateWebPort" -UseBasicParsing -TimeoutSec 2
      if ($webProbe.StatusCode -ge 200 -and $webProbe.StatusCode -lt 500) {
        $webPort = $candidateWebPort
        $reuseWeb = $true
        Write-Host "Next.js dev server yang sudah aktif akan digunakan pada port $webPort." -ForegroundColor Yellow
      }
    } catch {
      # The log can be stale; start a new instance on a free port below.
    }
  }
}
if (-not $reuseWeb) {
  $webPort = Find-FreePort 3100
}

$mockPort = 3001
$reuseMock = $false
$logDir = Join-Path $root '.preview-logs'
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
$runId = Get-Date -Format 'yyyyMMdd-HHmmss'
$mockOut = Join-Path $logDir "mock-api-$runId.out.log"
$mockErr = Join-Path $logDir "mock-api-$runId.err.log"
$webOut = Join-Path $logDir "next-$runId.out.log"
$webErr = Join-Path $logDir "next-$runId.err.log"

if (-not (Test-PortFree $mockPort)) {
  try {
    $headers = @{ Authorization = 'Bearer demo-system-admin-token-12345' }
    $health = Invoke-RestMethod -Uri "http://127.0.0.1:$mockPort/api/v1/health" -Headers $headers -TimeoutSec 2
    if ($health.service -eq 'fincore-api-mock') {
      $reuseMock = $true
      Write-Host "Mock API yang sudah aktif akan digunakan pada port $mockPort." -ForegroundColor Yellow
    }
  } catch {
    $mockPort = Find-FreePort 3101
  }
}

if (-not $reuseMock -and $mockPort -eq $webPort) {
  $mockPort = Find-FreePort ($mockPort + 1)
}

$mock = $null
if (-not $reuseMock) {
  $mockCommand = "set NODE_ENV=development&& set MOCK_API_ENABLED=true&& set MOCK_API_PORT=$mockPort&& node scripts/mock-ops-api.mjs"
  $mock = Start-Process -FilePath 'cmd.exe' -ArgumentList '/d', '/c', $mockCommand -WorkingDirectory $root -PassThru -NoNewWindow -RedirectStandardOutput $mockOut -RedirectStandardError $mockErr
}
$web = $null
if (-not $reuseWeb) {
  $webCommand = "set NODE_ENV=development&& set NEXT_PUBLIC_API_BASE_URL=http://localhost:$mockPort&& call apps\web\node_modules\.bin\next.cmd dev apps/web -p $webPort"
  $web = Start-Process -FilePath 'cmd.exe' -ArgumentList '/d', '/c', $webCommand -WorkingDirectory $root -PassThru -NoNewWindow -RedirectStandardOutput $webOut -RedirectStandardError $webErr
}

try {
  Write-Host "OPS mock API: http://localhost:$mockPort" -ForegroundColor Cyan
  Write-Host "FinCore web preview: http://localhost:$webPort/operations" -ForegroundColor Green
  Write-Host "Batch Control: http://localhost:$webPort/operations/batches" -ForegroundColor Green
  if ($webPort -ne 3100 -or $mockPort -ne 3101) {
    Write-Host "Port default sedang digunakan; runner memilih port kosong secara otomatis." -ForegroundColor Yellow
  }
  Write-Host "DEMO ONLY - in-memory synthetic data; tekan Ctrl+C untuk berhenti." -ForegroundColor Yellow
  while (($null -eq $mock -or -not $mock.HasExited) -and ($null -eq $web -or -not $web.HasExited)) {
    Start-Sleep -Seconds 1
  }
  if ($null -ne $mock -and $mock.HasExited) {
    $mock.Refresh()
    Show-LogTail $mockOut
    Show-LogTail $mockErr
    throw "Mock API berhenti dengan exit code $($mock.ExitCode). Log: $mockOut dan $mockErr"
  }
  if ($null -ne $web -and $web.HasExited) {
    $web.Refresh()
    Show-LogTail $webOut
    Show-LogTail $webErr
    throw "Next.js berhenti dengan exit code $($web.ExitCode). Log: $webOut dan $webErr"
  }
}
finally {
  foreach ($process in @($mock, $web)) {
    if ($null -ne $process -and -not $process.HasExited) {
      Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
    }
  }
}
