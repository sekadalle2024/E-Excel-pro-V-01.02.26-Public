@echo off
REM =============================================================================
REM AI Financial Modeler - Arrêt de l'application
REM =============================================================================
REM Ce script arrête tous les processus Node.js liés à l'application
REM =============================================================================

echo.
echo ========================================
echo   Arret de l'application
echo ========================================
echo.

echo [INFO] Recherche des processus Node.js...
echo.

REM Trouver les processus Node.js sur les ports 3000 et 3001
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do (
    echo [INFO] Arret du processus sur le port 3000 (PID: %%a)
    taskkill /PID %%a /F >nul 2>nul
)

for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3001') do (
    echo [INFO] Arret du processus sur le port 3001 (PID: %%a)
    taskkill /PID %%a /F >nul 2>nul
)

echo.
echo [OK] Processus arretes
echo.
echo L'application a ete arretee.
echo.
pause
