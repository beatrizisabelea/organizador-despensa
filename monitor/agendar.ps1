# Agenda o monitor para rodar a cada hora (ele mesmo decide se é hora de buscar, conforme o app).
# Rode uma vez no PowerShell, dentro da pasta monitor:  powershell -ExecutionPolicy Bypass -File agendar.ps1
# Acha o Python mesmo quando ele não está no PATH (usa o lançador "py" do Windows).
$py = (Get-Command pythonw -ErrorAction SilentlyContinue).Source
if (-not $py) {
  $exe = (& py -c "import sys; print(sys.executable)").Trim()
  $w = Join-Path (Split-Path $exe) "pythonw.exe"
  $py = if (Test-Path $w) { $w } else { $exe }
}
$script = Join-Path $PSScriptRoot "monitor_precos.py"
$acao = New-ScheduledTaskAction -Execute $py -Argument "`"$script`"" -WorkingDirectory $PSScriptRoot
$gatilho = New-ScheduledTaskTrigger -Once -At (Get-Date).Date -RepetitionInterval (New-TimeSpan -Hours 1)
$logon = New-ScheduledTaskTrigger -AtLogOn
$cfg = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
Register-ScheduledTask -TaskName "Monitor de Precos - Despensa" -Action $acao -Trigger @($gatilho, $logon) -Settings $cfg -Force | Out-Null
Write-Host "Pronto: o monitor confere a cada hora. Horario e dias se ajustam no app (Ajustes > Monitor de precos)."
