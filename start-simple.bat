@echo off
REM =============================================================================
REM AI Financial Modeler - Lanceur Simple
REM =============================================================================
REM Ce script lance uniquement l'application (pas de logs séparés)
REM =============================================================================

echo.
echo ========================================
echo   AI Financial Modeler
echo ========================================
echo.

REM Vérifier Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Node.js n'est pas installe
    pause
    exit /b 1
)

REM Installer les dépendances si nécessaire
if not exist "node_modules\" (
    echo [INFO] Installation des dependances...
    call npm install
)

REM Générer les certificats si nécessaire
if not exist "certs\" (
    echo [INFO] Generation des certificats HTTPS...
    call npm run generate-certs
)

echo [INFO] Demarrage de l'application...
echo.
echo Frontend : https://localhost:3000
echo Backend  : https://localhost:3001
echo.
echo Appuyez sur Ctrl+C pour arreter
echo.

REM Lancer l'application
npm run dev
