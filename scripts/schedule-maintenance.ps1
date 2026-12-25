# Daily camera check on this Windows PC (Task Scheduler). Nothing is registered unless you pass -Register.
#
#   powershell -ExecutionPolicy Bypass -File scripts\schedule-maintenance.ps1             # show what would be registered
#   powershell -ExecutionPolicy Bypass -File scripts\schedule-maintenance.ps1 -Register   # register (owner approved 2026-12-24)
#   powershell -ExecutionPolicy Bypass -File scripts\schedule-maintenance.ps1 -Unregister # remove it again
#
# The task runs scripts\run-maintenance.ps1 -> `npm run maintain` (check every stream, guard the result, rebuild,
# never deploy). It does not pass --publish or --accept-safe-replacements; those need the owner's approval.
param([switch]$Register, [switch]$Unregister, [string]$Time = '06:00')  # local time of this PC (India Standard Time)

$TaskName = 'GlobeLiveCams daily camera check'
$Project = Split-Path -Parent $PSScriptRoot
$Runner = Join-Path $PSScriptRoot 'run-maintenance.ps1'
$Log = Join-Path $Project '.cache\maintenance\task-output.log'

if ($Unregister) {
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
  "Removed scheduled task '$TaskName'."
  return
}

# conhost --headless: no console window, so nobody can stop the run by closing a window.
$Argument = "--headless powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$Runner`""
$Action = New-ScheduledTaskAction -Execute 'conhost.exe' -Argument $Argument -WorkingDirectory $Project
$Trigger = New-ScheduledTaskTrigger -Daily -At $Time
# One run at a time (the runner also holds a lock); stop after 2 hours; run late if the PC was off or asleep; wake the
# PC for the run; retry up to 3 times, 15 minutes apart, if a run fails (for example when the PC went to sleep).
$Settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 2) `
  -StartWhenAvailable -RunOnlyIfNetworkAvailable -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries -WakeToRun `
  -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 15)

if (-not $Register) {
  "Would register '$TaskName' daily at $Time (current user, only when logged on):"
  "  conhost.exe $Argument"
  "Output: $Log. Re-run with -Register to create it."
  return
}

Register-ScheduledTask -Force -TaskName $TaskName -Action $Action -Trigger $Trigger -Settings $Settings `
  -Description 'Checks every GlobeLiveCams stream, keeps the last good data on failure, rebuilds. Never deploys.' | Out-Null
"Registered '$TaskName' daily at $Time. Output: $Log"
