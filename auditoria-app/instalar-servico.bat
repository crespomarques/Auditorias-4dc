@echo off
REM ============================================================
REM  Instala a App de Auditorias como SERVICO do Windows.
REM  - corre em segundo plano (sem janela visivel)
REM  - arranca sozinho com o servidor
REM  - ninguem o fecha por engano
REM
REM  COMO USAR: botao DIREITO neste ficheiro -> "Executar como
REM  administrador". (E preciso ter o nssm.exe nesta pasta.)
REM ============================================================
setlocal
title Instalar Auditoria como servico do Windows

REM --- Confirma que corre como administrador ---
net session >nul 2>&1
if %errorlevel% neq 0 (
  echo.
  echo  ERRO: tem de executar este ficheiro como ADMINISTRADOR.
  echo  Feche, carregue com o botao DIREITO -^> "Executar como administrador".
  echo.
  pause
  exit /b 1
)

cd /d "%~dp0"

REM --- Confirma que o nssm.exe esta presente ---
if not exist "%~dp0nssm.exe" (
  echo.
  echo  Falta o ficheiro nssm.exe nesta pasta.
  echo  1^) Va a https://nssm.cc/download e descarregue o ZIP.
  echo  2^) Abra o ZIP, pasta "win64", e copie o nssm.exe para aqui:
  echo     %~dp0
  echo  3^) Volte a correr este ficheiro como administrador.
  echo.
  pause
  exit /b 1
)

REM --- Descobre onde esta o Node.js ---
set "NODEPATH="
for /f "delims=" %%i in ('where node 2^>nul') do if not defined NODEPATH set "NODEPATH=%%i"
if not defined NODEPATH (
  echo  ERRO: Node.js nao encontrado. Reinstale o Node.js (nodejs.org).
  pause
  exit /b 1
)

REM --- Pasta da app (sem a barra final) ---
set "APPDIR=%~dp0"
if "%APPDIR:~-1%"=="\" set "APPDIR=%APPDIR:~0,-1%"

echo  A instalar o servico "AuditoriaFarmacia"...
"%~dp0nssm.exe" install AuditoriaFarmacia "%NODEPATH%" "src\server.js"
"%~dp0nssm.exe" set AuditoriaFarmacia AppDirectory "%APPDIR%"
"%~dp0nssm.exe" set AuditoriaFarmacia DisplayName "Auditoria Farmacia Viva"
"%~dp0nssm.exe" set AuditoriaFarmacia Description "Auditorias diarias (queries SQL + envio de email)."
"%~dp0nssm.exe" set AuditoriaFarmacia Start SERVICE_AUTO_START
"%~dp0nssm.exe" set AuditoriaFarmacia AppStdout "%APPDIR%\servico.log"
"%~dp0nssm.exe" set AuditoriaFarmacia AppStderr "%APPDIR%\servico.log"
"%~dp0nssm.exe" start AuditoriaFarmacia

echo.
echo  ============================================================
echo   FEITO! O servico esta instalado e a correr.
echo   - Arranca sozinho sempre que o servidor ligar.
echo   - Funciona escondido, sem janela.
echo   - Para gerir as auditorias: abra http://localhost:4500
echo  ============================================================
echo.
pause
endlocal
