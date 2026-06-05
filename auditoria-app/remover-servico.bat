@echo off
REM ============================================================
REM  Remove o servico da App de Auditorias.
REM  Botao DIREITO -> "Executar como administrador".
REM ============================================================
setlocal
title Remover servico Auditoria

net session >nul 2>&1
if %errorlevel% neq 0 (
  echo  ERRO: execute como ADMINISTRADOR.
  pause
  exit /b 1
)

cd /d "%~dp0"
if not exist "%~dp0nssm.exe" (
  echo  Falta o nssm.exe nesta pasta.
  pause
  exit /b 1
)

"%~dp0nssm.exe" stop AuditoriaFarmacia
"%~dp0nssm.exe" remove AuditoriaFarmacia confirm

echo.
echo  Servico removido.
echo.
pause
endlocal
