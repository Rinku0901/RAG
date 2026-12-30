@echo off
start "CyberSathi Backend" cmd /k "cd /d C:\Users\srushti pampat\OneDrive\Documents\CyberSathi && python -m uvicorn api:app --host 127.0.0.1 --port 8000"
start "CyberSathi Frontend" cmd /k "cd /d C:\Users\srushti pampat\OneDrive\Documents\CyberSathi\cybersathi-3d && npm run dev"
timeout /t 6 /nobreak >nul
start http://localhost:5173
