@echo off
REM ============================================================
REM  Arranca a App de Auditorias.
REM  Faça duplo-clique neste ficheiro para ligar a aplicacao.
REM  Para desligar, feche esta janela preta.
REM ============================================================
title App de Auditorias - NAO FECHE esta janela enquanto usar a app
cd /d "%~dp0"

echo.
echo  A ligar a App de Auditorias...
echo  Quando aparecer "a ouvir em http://localhost:4500",
echo  abra o browser nesse endereco.
echo.

node src\server.js

echo.
echo  A aplicacao parou. Carregue numa tecla para fechar.
pause >nul
