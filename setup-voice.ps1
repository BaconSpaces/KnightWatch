$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (!(Test-Path '.venv-voice\Scripts\python.exe')) {
    py -3.11 -m venv .venv-voice
    if ($LASTEXITCODE -ne 0) { throw 'Install Python 3.11 and the Python launcher first.' }
}
$python = Join-Path $PSScriptRoot '.venv-voice\Scripts\python.exe'
& $python -m pip install 'faster-whisper>=1.1,<2'
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
& $python prepare-voice.py
if ($LASTEXITCODE -ne 0) { throw 'Model download failed.' }

