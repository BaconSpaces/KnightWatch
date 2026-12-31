$ErrorActionPreference='Stop'
[Console]::InputEncoding=New-Object System.Text.UTF8Encoding($false)
Add-Type -AssemblyName System.Speech
$data=[Console]::In.ReadToEnd() | ConvertFrom-Json
if(!$data.text -or $data.text.Length -gt 500){throw 'Invalid speech text'}
$synth=New-Object System.Speech.Synthesis.SpeechSynthesizer
$stream=New-Object System.IO.MemoryStream
try {
 $voices=@($synth.GetInstalledVoices() | Where-Object {$_.Enabled} | ForEach-Object {$_.VoiceInfo.Name})
 $name=$voices | Where-Object {$_ -eq 'Microsoft Sam'} | Select-Object -First 1
 if(!$name){$name=$voices | Where-Object {$_ -like 'Microsoft Sam*'} | Select-Object -First 1}
 if(!$name){$name=$voices | Where-Object {$_ -like 'Microsoft David*'} | Select-Object -First 1}
 if(!$name){throw 'Microsoft Sam or David is required'}
 $synth.SelectVoice($name)
 $synth.SetOutputToWaveStream($stream)
 $synth.Speak([string]$data.text)
 $synth.SetOutputToNull()
 [Console]::Write((@{audio=[Convert]::ToBase64String($stream.ToArray());device=$name} | ConvertTo-Json -Compress))
} finally {$synth.Dispose();$stream.Dispose()}

