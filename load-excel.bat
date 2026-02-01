@echo off
REM =============================================================================
REM AI Financial Modeler - Chargement dans Excel
REM =============================================================================
REM Ce script charge l'add-in dans Excel Desktop
REM =============================================================================

echo.
echo ========================================
echo   Chargement dans Excel
echo ========================================
echo.

REM Vérifier Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Node.js n'est pas installe
    pause
    exit /b 1
)

REM Vérifier que l'application est démarrée
echo [INFO] Verification que l'application est demarree...
curl -k -s https://localhost:3001/api/health >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ATTENTION] L'application ne semble pas demarree
    echo.
    echo Veuillez d'abord lancer l'application avec :
    echo   start.bat
    echo   ou
    echo   start-simple.bat
    echo.
    echo Voulez-vous continuer quand meme ? (O/N)
    set /p continue=
    if /i not "%continue%"=="O" (
        exit /b 0
    )
)

echo.
echo [INFO] Chargement de l'add-in dans Excel...
echo.

REM Charger l'add-in
call npm run sideload

echo.
echo ========================================
echo   Add-in charge !
echo ========================================
echo.
echo L'add-in a ete charge dans Excel.
echo.
echo Prochaines etapes :
echo   1. Ouvrez Excel Desktop
echo   2. Allez dans Insertion ^> Mes complements
echo   3. L'add-in devrait apparaitre
echo   4. Cliquez dessus pour l'ouvrir
echo.
echo Pour retirer l'add-in :
echo   npm run sideload:clear
echo.
pause
