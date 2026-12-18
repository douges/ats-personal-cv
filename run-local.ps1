$ErrorActionPreference = "Stop"

$environmentPath = Join-Path $PSScriptRoot ".venv"
$environmentPython = Join-Path $environmentPath "Scripts\python.exe"

if (-not (Test-Path $environmentPython)) {
  $pythonCommand = Get-Command python -ErrorAction Stop
  & $pythonCommand.Source -m venv $environmentPath
  if ($LASTEXITCODE -ne 0) {
    throw "Não foi possível criar o ambiente virtual com Python."
  }
}

Write-Host "Servidor local: http://127.0.0.1:8000"
Write-Host "Pressione Ctrl+C para encerrar."

Push-Location $PSScriptRoot
try {
  & $environmentPython -m http.server 8000 --bind 127.0.0.1
} finally {
  Pop-Location
}
