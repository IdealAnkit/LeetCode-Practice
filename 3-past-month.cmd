@echo off
set "month=%~1"
if "%month%"=="" set /p "month=Which month did you solve them in? Example 2026-01: "
node "%~dp0scripts\practice.mjs" new "%month%"
pause
