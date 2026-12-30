# Stop any old stuck Python servers
Get-Process python -ErrorAction SilentlyContinue | Stop-Process -Force

$root = $PSScriptRoot
$frontend = Join-Path $root "cybersathi-3d"

if (-not (Test-Path "$root\api.py")) {
    Write-Host "ERROR: api.py not found in $root" -ForegroundColor Red
    exit 1
}
if (-not (Test-Path "$frontend\package.json")) {
    Write-Host "ERROR: package.json not found in $frontend" -ForegroundColor Red
    exit 1
}

Write-Host "Starting Backend (FastAPI on 8000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root'; python -m uvicorn api:app --host 127.0.0.1 --port 8000"

Write-Host "Starting Frontend (Vite on 5173)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontend'; npm run dev"

Start-Sleep -Seconds 7
Start-Process "http://localhost:5173"
