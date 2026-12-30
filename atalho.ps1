$ErrorActionPreference = "Stop"
$desktop = [Environment]::GetFolderPath("DesktopDirectory")
$link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $desktop "MyPlanner.lnk"))
$link.TargetPath = (Get-Command pythonw.exe).Source
$link.Arguments = '"'+(Join-Path $PSScriptRoot "planner.py")+'" --open'
$link.WorkingDirectory = $PSScriptRoot
$link.IconLocation = (Join-Path $PSScriptRoot "public\planner.ico") + ",0"
$link.Save()
