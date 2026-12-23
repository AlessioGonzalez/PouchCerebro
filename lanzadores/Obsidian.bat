@echo off
rem Obsidian portable: la configuracion se guarda en datos\, junto a este archivo.
start "" "%~dp0Obsidian\Obsidian.exe" --user-data-dir="%~dp0datos"
