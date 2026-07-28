@echo off
title AeroLogix Nova - Production Deployment
color 0A

echo.
echo  ===============================================
echo    AeroLogix Nova - Production Deployment
echo  ===============================================
echo.

echo  [1/6] Stopping existing containers...
docker-compose down

echo  [2/6] Building Docker images...
docker-compose build --no-cache

echo  [3/6] Starting production services...
docker-compose up -d

echo  [4/6] Waiting for services to be ready...
timeout /t 30 /nobreak >nul

echo  [5/6] Running database initialization...
docker-compose exec backend node src/init.js

echo  [6/6] Verifying deployment...
curl -f http://localhost/health
if %errorlevel% equ 0 (
    echo.
    echo  ===============================================
    echo    🚀 PRODUCTION DEPLOYMENT SUCCESSFUL!
    echo  ===============================================
    echo    Frontend: http://localhost
    echo    Backend API: http://localhost/api
    echo    Health Check: http://localhost/health
    echo    Login: admin / admin123
    echo  ===============================================
) else (
    echo.
    echo  ❌ DEPLOYMENT FAILED - Check logs:
    echo    docker-compose logs
)

echo.
pause