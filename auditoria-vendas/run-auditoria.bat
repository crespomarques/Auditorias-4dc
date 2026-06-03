@echo off
REM =====================================================================
REM  Auditoria de vendas — arranque para o Windows Task Scheduler.
REM  Ajusta o caminho abaixo se mudares a localização do projeto.
REM =====================================================================
setlocal

REM Pasta onde está este .bat (raiz do projeto).
cd /d "%~dp0"

REM Garante que o node está no PATH; ajusta se necessário.
node src\index.js >> auditoria.log 2>&1

endlocal
