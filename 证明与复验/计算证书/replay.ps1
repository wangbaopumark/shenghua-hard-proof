# Requires a 64-bit Windows environment. Keep the supplied logs untouched.
[CmdletBinding()]
param(
  [string[]]$Name=@(),
  [switch]$All,
  [switch]$CompileOnly,
  [switch]$Damage,
  [string]$Zig='',
  [string]$Nvrtc='',
  [string]$Work=''
)
$ErrorActionPreference='Stop'
if($Zig){$Zig=(Resolve-Path -LiteralPath $Zig).Path}
if($Nvrtc){$Nvrtc=(Resolve-Path -LiteralPath $Nvrtc).Path}
if($Work){$Work=(Resolve-Path -LiteralPath $Work).Path}else{$Work=$PSScriptRoot}
Push-Location -LiteralPath $PSScriptRoot
try {
 if(-not $All -and -not $Name.Count -and -not $CompileOnly -and -not $Damage) {
   if(Test-Path -LiteralPath 'check-latest.cjs'){
     node check-latest.cjs
     if($LASTEXITCODE -ne 0){throw 'Additional solver verification failed'}
   }
   if(Test-Path -LiteralPath 'check-gem-moves.cjs'){
     node check-gem-moves.cjs 12000
     if($LASTEXITCODE -ne 0){throw 'Gem moves check failed'}
     node check-amber.cjs
     if($LASTEXITCODE -ne 0){throw 'Gem table check failed'}
   }
   foreach($j in 'check-archive','check-recordings','route_test','boundary-tests','check-paper','witness','bounds','check-43','check-43-cut','north','northplus','check-air','check-air-tight','check-consecutive','check-locked','bay_check','check-stamp','east_check','check-ledger','check-segments','fig_normal_check','check-core','check-end','check-prune','reserve_check','coverage','check-original') {
     $f=$j+'.cjs'
     if(-not (Test-Path -LiteralPath $f)){throw ('Required check missing '+$j)}
     if($j -eq 'reserve_check'){node $f 12000}
     elseif($j -eq 'check-ledger'){node $f 1200000}
     else {node $f}
     if($LASTEXITCODE -ne 0){throw ('check failed '+$j)}
   }
   if(Test-Path -LiteralPath '..\09-末段费用表对照.csv'){
     node check-fees.cjs
     if($LASTEXITCODE -ne 0){throw 'CPU price comparison failed'}
   }
   if(Test-Path -LiteralPath '..\复算日志\catalog.txt'){
     node compare-runs.cjs
     if($LASTEXITCODE -ne 0){throw 'Cross-run verification failed'}
   }
   exit $LASTEXITCODE
 }
 if(-not $Zig) {
   $try=Join-Path $PSScriptRoot '..\..\analysis\.deps\ziglang\zig.exe'
   $Zig=if(Test-Path -LiteralPath $try){(Resolve-Path -LiteralPath $try).Path}else{(Get-Command zig -CommandType Application).Source}
 }
 $Zig=(Resolve-Path -LiteralPath $Zig).Path
 if($Damage){
   $dir=Join-Path $Work ('check-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
   $null=New-Item -ItemType Directory -Path $dir
   $scan=Join-Path $dir 'damage_scan.exe'
   & $Zig c++ -std=c++20 -O3 -DNDEBUG -march=native 'damage_scan.cpp' -o $scan
   if($LASTEXITCODE -ne 0){throw 'Compile failed damage_scan'}
   node check-damage.cjs $scan
   if($LASTEXITCODE -ne 0){throw 'Damage mismatch'}
   return
 }
 $jobs=@()
 foreach($row in (Get-Content -Encoding utf8 -LiteralPath 'finished.txt')){
    $part=$row.Trim() -split '\s+'
    if($part.Count -le 1){continue}
    if(-not $All -and $Name.Count -and $part[0] -notin $Name){continue}
    if($part[0] -notmatch '^[a-zA-Z0-9_-]+$' -or $part[1] -notin 'ocpu','ecpu','oak','pine','cedar','ccpu','bloom','willow','maple','fig','quartz','garnet','amber','cobalt','plum','dew','mist','rain','scarlet','ruby','spray','ripple','opal','lake','coral','ford','tuna','fern','fjord','reef','shale','sand','skiff','coast','strand','shoal','ferry','ncpu','elm','palm'){throw 'Unknown entry'}
    $numbers=@($part[2..($part.Length-1)])
    foreach($n in $numbers){if($n -notmatch '^-?[0-9]+$'){throw 'Command arguments must be numeric'}}
    $jobs += [PSCustomObject]@{Label=$part[0];Program=$part[1];Numbers=$numbers}
 }
 if($Name.Count -and -not $All){foreach($n in $Name){if($n -notin $jobs.Label){throw ('Missing log label '+$n)}}}
 $here=Join-Path $Work ('replay-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
 $null=New-Item -ItemType Directory -Path $here
 $programs=@('first_box')+@($jobs.Program|Sort-Object -Unique)
 foreach($p in $programs){
   $exe=Join-Path $here ($p+'.exe')
   & $Zig c++ -std=c++20 -O3 -DNDEBUG -march=native ($p+'.cpp') -o $exe
   if($LASTEXITCODE -ne 0){throw ('Compile failed '+$p)}
   if(Test-Path -LiteralPath ($p+'.cu')){Copy-Item -LiteralPath ($p+'.cu') -Destination $here}
 }
 $data= & (Join-Path $here 'first_box.exe') 1
 if($LASTEXITCODE -ne 0){throw 'Initial enumeration failed'}
 if(Compare-Object (Get-Content -Encoding utf8 -LiteralPath '..\已完成日志\catalog.txt') $data -SyncWindow 0){throw 'Initial enumeration mismatch'}
 $data|Set-Content -Encoding utf8 -LiteralPath (Join-Path $here 'catalog.txt')
 Write-Output ('Compiled in '+$here)
 if($CompileOnly){return}
 if($jobs.Program|Where-Object {Test-Path -LiteralPath ($_+'.cu')}){
   if(-not $Nvrtc){$Nvrtc=if(Test-Path -LiteralPath 'nvrtc'){'nvrtc'}else{'..\..\analysis\nvrtc'}}
   $folder=Join-Path $here 'nvrtc'
   $null=New-Item -ItemType Directory -Path $folder
   foreach($dll in 'nvrtc64_120_0.dll','nvrtc-builtins64_128.dll'){
       Copy-Item -LiteralPath (Join-Path $Nvrtc $dll) -Destination $folder
   }
 }
 $null=New-Item -ItemType Directory -Path (Join-Path $here 'logs')
 Push-Location -LiteralPath $here
 try {
   foreach($j in $jobs){
     $out=$j.Label+'.txt'
     $exe=Join-Path $here ($j.Program+'.exe')
     $argv=$j.Numbers
     Write-Output ('Starting '+$j.Label)
     & $exe @argv | Set-Content -LiteralPath $out -Encoding utf8
     $result=Get-Content -Tail 2 -LiteralPath $out
     if($LASTEXITCODE -ne 0 -or $result[-1] -ne 'complete' -or $result[-2] -notmatch 'leaf 0'){throw ('Incomplete result '+$j.Label)}
     Write-Output $result
   }
 } finally {Pop-Location}
 if($All){node coverage.cjs $here;exit $LASTEXITCODE}
} finally {Pop-Location}

