# Agenda o monitor para rodar a cada hora (ele mesmo decide se é hora de buscar, conforme o app).
# Rode uma vez no PowerShell, dentro da pasta monitor:  powershell -ExecutionPolicy Bypass -File agendar.ps1
$py = (Get-Command pythonw -ErrorAction SilentlyContinue).Source
if (-not $py) { $py = (Get-Command python).Source }
$script = Join-Path $PSScriptRoot "monitor_precos.py"
$acao = New-ScheduledTaskAction -Execute $py -Argument "`"$script`"" -WorkingDirectory $PSScriptRoot
$gatilho = New-ScheduledTaskTrigger -Once -At (Get-Date).Date -RepetitionInterval (New-TimeSpan -Hours 1)
$logon = New-ScheduledTaskTrigger -AtLogOn
$cfg = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
Register-ScheduledTask -TaskName "Monitor de Precos - Despensa" -Action $acao -Trigger @($gatilho, $logon) -Settings $cfg -Force | Out-Null
Write-Host "Pronto: o monitor confere a cada hora. Horario e dias se ajustam no app (Ajustes > Monitor de precos)."
