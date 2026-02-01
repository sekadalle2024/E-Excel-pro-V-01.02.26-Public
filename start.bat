@echo off
REM =============================================================================
REM AI Financial Modeler - Lanceur Windows
REM =============================================================================
REM Ce script lance l'application en deux terminaux :
REM - Terminal 1 : Frontend + Backend (npm run dev)
REM - Terminal 2 : Logs en temps réel (npm run logs:follow)
REM =============================================================================

echo.
echo ========================================
echo   AI Financial Modeler
echo   Demarrage de l'application...
echo ========================================
echo.

REM Vérifier que Node.js est installé
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Node.js n'est pas installe ou n'est pas dans le PATH
    echo.
    echo Installez Node.js depuis : https://nodejs.org/
    echo.
    pause
    exit /b 1
)

REM Vérifier que npm est installé
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] npm n'est pas installe ou n'est pas dans le PATH
    echo.
    pause
    exit /b 1
)

REM Vérifier que node_modules existe
if not exist "node_modules\" (
    echo [INFO] Installation des dependances...
    echo.
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo.
        echo [ERREUR] L'installation des dependances a echoue
        echo.
        pause
        exit /b 1
    )
)

REM Vérifier que le fichier .env existe
if not exist ".env" (
    echo.
    echo [ATTENTION] Le fichier .env n'existe pas
    echo.
    echo Le fichier .env a ete cree avec vos cles API.
    echo Si vous voyez cette erreur, verifiez que le fichier .env est present.
    echo.
    pause
)

echo [OK] Node.js : %NODE_VERSION%
echo [OK] npm installe
echo [OK] Dependances installees
if exist ".env" echo [OK] Fichier .env present
echo.

REM Générer les certificats HTTPS si nécessaire
if not exist "certs\" (
    echo [INFO] Generation des certificats HTTPS...
    call npm run generate-certs
    echo.
)

echo ========================================
echo   Lancement de l'application
echo ========================================
echo.
echo Terminal 1 : Application (Frontend + Backend)
echo Terminal 2 : Logs en temps reel
echo.
echo Pour arreter l'application :
echo   - Fermez les deux fenetres de terminal
echo   - Ou appuyez sur Ctrl+C dans chaque terminal
echo.

REM Attendre 2 secondes
timeout /t 2 /nobreak >nul

REM Lancer le premier terminal : Application principale
echo [INFO] Lancement du terminal 1 : Application...
start "AI Financial Modeler - Application" cmd /k "echo ======================================== && echo   AI Financial Modeler - Application && echo   Frontend: https://localhost:3000 && echo   Backend:  https://localhost:3001 && echo ======================================== && echo. && npm run dev"

REM Attendre 3 secondes pour laisser l'application démarrer
timeout /t 3 /nobreak >nul

REM Lancer le deuxième terminal : Logs
echo [INFO] Lancement du terminal 2 : Logs...
start "AI Financial Modeler - Logs" cmd /k "echo ======================================== && echo   AI Financial Modeler - Logs && echo   Logs en temps reel && echo ======================================== && echo. && npm run logs:follow"

echo.
echo ========================================
echo   Application lancee !
echo ========================================
echo.
echo Deux terminaux ont ete ouverts :
echo   1. Application (Frontend + Backend)
echo   2. Logs en temps reel
echo.
echo Acces :
echo   - Frontend : https://localhost:3000
echo   - Backend  : https://localhost:3001
echo   - Health   : https://localhost:3001/api/health
echo.
echo Pour charger l'add-in dans Excel :
echo   npm run sideload
echo.
echo Pour voir les stats du cache :
echo   npm run cache:stats
echo.
echo Appuyez sur une touche pour fermer cette fenetre...
pause >nul
