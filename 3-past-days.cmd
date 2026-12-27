@echo off
set "day=%~1"
if "%day%"=="" set /p "day=Start from which day? Press Enter for 2026-01-01: "
node "%~dp0scripts\practice.mjs" past %day%
pause
