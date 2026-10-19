@echo off
rem FIXORA - Lanzador del backend para CMD.
rem Delega en run.ps1, que garantiza el uso de JDK 25.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0run.ps1" %*
