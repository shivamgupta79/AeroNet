@echo off
echo ========================================
echo AeroNet - Starting All Services
echo ========================================

echo.
echo [1/4] Starting MongoDB...
echo Please run: mongod
echo.

echo [2/4] Starting Backend (Port 5000)...
start "AeroNet Backend" cmd /k "cd backend && npm start"

timeout /t 3 /nobreak >nul

echo [3/4] Starting ML Server (Port 8000)...
start "AeroNet ML Server" cmd /k "cd ml-model && python predict_model.py"

timeout /t 3 /nobreak >nul

echo [4/4] Starting Frontend (Port 3000)...
start "AeroNet Frontend" cmd /k "cd frontend && npm start"

echo.
echo ========================================
echo All services starting...
echo.
echo Backend:    http://localhost:5000
echo ML Server:  http://localhost:8000
echo Frontend:   http://localhost:3000
echo ========================================
echo.
echo Press any key to exit...
pause >nul
