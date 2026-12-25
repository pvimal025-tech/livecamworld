# Runs `npm run maintain` for the scheduled task, keeping Windows awake only while it runs.
# A laptop that drops into (Modern) Standby suspends or kills the check part-way (seen 2026-12-24: Kernel-Power 506
# during a run). SetThreadExecutionState asks Windows not to idle into sleep or turn the display off until the run ends;
# the request ends automatically when this process exits. Closing the lid or choosing Sleep still stops the run; the
# runner then keeps the last good data and the next run catches up.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\run-maintenance.ps1 [-- extra maintain args]
param([Parameter(ValueFromRemainingArguments = $true)][string[]]$MaintainArgs = @())

$Project = Split-Path -Parent $PSScriptRoot
$Log = Join-Path $Project '.cache\maintenance\task-output.log'
New-Item -ItemType Directory -Force (Split-Path $Log) | Out-Null
$Npm = (Get-Command npm.cmd -ErrorAction Stop).Source
$env:PATH = "$(Split-Path (Get-Command node.exe -ErrorAction Stop).Source);$env:PATH"
Set-Location $Project

$k = Add-Type -Namespace GLC -Name Power -PassThru -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint esFlags);'
$ES_CONTINUOUS = [uint32]2147483648; $ES_SYSTEM_REQUIRED = [uint32]1; $ES_DISPLAY_REQUIRED = [uint32]2
[void]$k::SetThreadExecutionState($ES_CONTINUOUS -bor $ES_SYSTEM_REQUIRED -bor $ES_DISPLAY_REQUIRED)

"==== $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz') maintain $($MaintainArgs -join ' ')" | Out-File -Append -Encoding utf8 $Log
try {
  & $Npm run maintain -- @MaintainArgs *>&1 | Out-File -Append -Encoding utf8 $Log
  $code = $LASTEXITCODE
} finally {
  [void]$k::SetThreadExecutionState($ES_CONTINUOUS)
}
"==== exit $code" | Out-File -Append -Encoding utf8 $Log
exit $code
