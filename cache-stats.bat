@echo off
REM =============================================================================
REM AI Financial Modeler - Statistiques du Cache
REM =============================================================================
REM Ce script affiche les statistiques du cache SQLite
REM =============================================================================

echo.
echo ========================================
echo   Statistiques du Cache SQLite
echo ========================================
echo.

REM Vérifier Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Node.js n'est pas installe
    pause
    exit /b 1
)

REM Afficher les stats
call npm run cache:stats

echo.
echo ========================================
echo.
echo Commandes utiles :
echo   npm run cache:clear          - Nettoyer tout le cache
echo   npm run cache:clear llm      - Nettoyer les reponses LLM
echo   npm run cache:clear validation - Nettoyer les validations
echo   npm run cache:clear session  - Nettoyer les sessions
echo.
pause
