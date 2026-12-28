[CmdletBinding()]
param(
  [string]$ContainerName = 'fincore-pg-dev',
  [string]$SourceDatabase = 'fincore_dev',
  [string]$TargetDatabase = 'fincore_restore_ops',
  [string]$DatabaseUser = 'fincore',
  [string]$BackupPath = (Join-Path (Get-Location) 'reports\ops-01-fincore-dev.dump')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

if ($TargetDatabase -eq $SourceDatabase) {
  throw 'TargetDatabase must differ from SourceDatabase; refusing destructive restore.'
}
if ($TargetDatabase -notmatch '^[A-Za-z_][A-Za-z0-9_]*$') {
  throw 'TargetDatabase must be a simple disposable PostgreSQL identifier.'
}
$password = if ($env:PGPASSWORD) { $env:PGPASSWORD } elseif ($env:POSTGRES_PASSWORD) { $env:POSTGRES_PASSWORD } else { $null }
if (-not $password) {
  throw 'Set PGPASSWORD or POSTGRES_PASSWORD in the current shell; the script never prompts or stores credentials.'
}

$backupDirectory = Split-Path -Parent $BackupPath
if ($backupDirectory) { New-Item -ItemType Directory -Force -Path $backupDirectory | Out-Null }

function Invoke-Podman {
  param([Parameter(Mandatory = $true)][string[]]$Arguments)
  & podman @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "Podman command failed with exit code $LASTEXITCODE."
  }
}

Write-Host "Checking disposable container: $ContainerName"
Invoke-Podman @('inspect', '--type', 'container', $ContainerName)

Write-Host "Creating custom-format backup of synthetic source database '$SourceDatabase'."
$env:PGPASSWORD = $password
Write-Host 'Streaming pg_dump output directly to a binary file.'
$dumpCommand = "podman exec --env `"PGPASSWORD=$password`" $ContainerName pg_dump --format=custom --no-owner --no-privileges --username=$DatabaseUser --dbname=$SourceDatabase > `"$BackupPath`""
& cmd.exe /d /c $dumpCommand
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE." }

$hash = (Get-FileHash -Algorithm SHA256 -Path $BackupPath).Hash.ToLowerInvariant()
Write-Host "Backup artifact: $BackupPath"
Write-Host "Backup sha256: $hash"

Write-Host "Checking that disposable target database does not already exist."
$existing = & podman exec --env "PGPASSWORD=$password" $ContainerName psql --username=$DatabaseUser --dbname=postgres --tuples-only --no-align --command="SELECT 1 FROM pg_database WHERE datname = '$TargetDatabase';"
if ($LASTEXITCODE -ne 0) { throw "Target existence check failed with exit code $LASTEXITCODE." }
if (($existing | Out-String).Trim() -eq '1') {
  throw "Target database '$TargetDatabase' already exists; refusing to drop or overwrite it. Choose another TargetDatabase."
}

Write-Host "Creating disposable restore target database '$TargetDatabase'."
Invoke-Podman @('exec', '--env', "PGPASSWORD=$password", $ContainerName, 'createdb', '--username', $DatabaseUser, $TargetDatabase)

Write-Host "Restoring backup into target database '$TargetDatabase'."
$restoreCommand = "type `"$BackupPath`" | podman exec -i --env `"PGPASSWORD=$password`" $ContainerName pg_restore --no-owner --no-privileges --username=$DatabaseUser --dbname=$TargetDatabase"
& cmd.exe /d /c $restoreCommand
if ($LASTEXITCODE -ne 0) { throw "pg_restore failed with exit code $LASTEXITCODE." }

Write-Host 'Verifying restored operational tables and row counts.'
$query = @"
SELECT json_build_object(
  'job_run', (SELECT count(*) FROM job_run),
  'incident', (SELECT count(*) FROM incident),
  'backup_restore_evidence', (SELECT count(*) FROM backup_restore_evidence),
  'scope_keys', (SELECT coalesce(json_agg(DISTINCT scope_key ORDER BY scope_key), '[]'::json) FROM job_run)
);
"@
$result = $query | & podman exec -i --env "PGPASSWORD=$password" $ContainerName psql --username=$DatabaseUser --dbname=$TargetDatabase --tuples-only --no-align
if ($LASTEXITCODE -ne 0) { throw "Restore verification query failed with exit code $LASTEXITCODE." }
Write-Host "Restore verification: $($result.Trim())"

Write-Host 'OPS-01 disposable backup/restore evidence completed without dropping the source database or volume.'
Write-Host "Target database '$TargetDatabase' remains disposable and may be removed manually after evidence review."
