# 只观察本次启动的完整发行目录。先核对窗口标题，再独立检查第二次启动与正常退出。
param(
    [Parameter(Mandatory)][string]$Executable,
    [Parameter(Mandatory)][string]$GameTitle
)
$ErrorActionPreference = 'Stop'
$game = Start-Process -FilePath $Executable -PassThru
try {
    $limit = [DateTime]::UtcNow.AddSeconds(45)
    do {
        Start-Sleep -Milliseconds 200
        $game.Refresh()
        if ($game.HasExited) { throw "Game quit during launch, exit code $($game.ExitCode)" }
        if ($game.MainWindowHandle -ne [IntPtr]::Zero -and $game.MainWindowTitle -ceq $GameTitle) { break }
    } while ([DateTime]::UtcNow -lt $limit)
    if ($game.MainWindowHandle -eq [IntPtr]::Zero -or $game.MainWindowTitle -cne $GameTitle) {
        throw "No matching game window. Current title is $($game.MainWindowTitle)"
    }
    Write-Output "PASS packaged window $($game.MainWindowTitle)"
    $second = Start-Process -FilePath $Executable -PassThru
    try {
        if (-not $second.WaitForExit(20000)) { throw 'Second instance did not finish' }
        if ($second.ExitCode -ne 0 -or $game.HasExited) { throw 'Unexpected second instance result' }
    } finally {
        if (-not $second.HasExited) { Stop-Process -InputObject $second -Force }
    }
    $game.Refresh()
    if ($game.MainWindowTitle -cne $GameTitle -or -not $game.CloseMainWindow()) {
        throw 'The main game window did not stay open'
    }
    if (-not $game.WaitForExit(20000)) {
        $game.Refresh()
        throw "Shutdown timed out. Responding=$($game.Responding) Title=$($game.MainWindowTitle) Handle=$($game.MainWindowHandle)"
    }
    if ($game.ExitCode -ne 0) { throw "Game exit code was $($game.ExitCode)" }
    Write-Output 'PASS single instance and clean shutdown'
} finally {
    if (-not $game.HasExited) { Stop-Process -InputObject $game -Force }
}
