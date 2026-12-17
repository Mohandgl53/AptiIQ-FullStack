# Creates a timestamped compressed backup of the AptiIQ database.
#
# Usage:
#   $env:DATABASE_URL = '<postgres connection string>'
#   ./scripts/backup-db.ps1
#
# Or pass -DatabaseUrl directly. Never commit the connection string.
# Restore with:
#   pg_restore -d <target database> --no-owner --no-privileges <file>.dump
# Note: a dump taken from Neon contains a Neon-specific column attribute
# (pg_attver) that stock PostgreSQL rejects. Restore a plain-SQL export with
# that line filtered out when restoring Neon dumps into a stock server.
param(
  [string]$DatabaseUrl = $env:DATABASE_URL,
  [string]$OutDir = (Join-Path $PSScriptRoot '..\backups'),
  [int]$Keep = 14
)

if (-not $DatabaseUrl) { throw 'DATABASE_URL is not set (pass -DatabaseUrl or set the environment variable).' }

$pgDump = Get-Command pg_dump -ErrorAction SilentlyContinue
if (-not $pgDump) {
  $candidate = 'C:\Program Files\PostgreSQL\18\bin\pg_dump.exe'
  if (Test-Path $candidate) { $pgDump = @{ Source = $candidate } } else { throw 'pg_dump was not found on PATH.' }
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$out = Join-Path $OutDir "aptiq-$stamp.dump"

& $pgDump.Source -d $DatabaseUrl -Fc --no-owner --no-privileges --file=$out
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE." }

# Keep only the newest backups.
Get-ChildItem $OutDir -Filter 'aptiq-*.dump' | Sort-Object Name | Select-Object -SkipLast $Keep | Remove-Item -Force

$size = [Math]::Round((Get-Item $out).Length / 1MB, 1)
Write-Output "Backup written: $out ($size MB)"
