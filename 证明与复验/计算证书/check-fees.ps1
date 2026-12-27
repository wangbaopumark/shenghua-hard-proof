# CPU-only reconstruction. Run from the certificate directory, with Zig and Node.js available.
[CmdletBinding()]
param(
  [ValidateRange(1,16)][int]$Workers=3,
  [string]$Zig='',
  [string]$Work='',
  [switch]$CompileOnly
)
$ErrorActionPreference='Stop'
$src=$PSScriptRoot
if($Work){$Work=(Resolve-Path -LiteralPath $Work).Path}else{$Work=$src}
if(-not $Zig){
 $try=Join-Path $src '..\..\analysis\.deps\ziglang\zig.exe'
 $Zig=if(Test-Path -LiteralPath $try){$try}else{(Get-Command zig -CommandType Application).Source}
}
$Zig=(Resolve-Path -LiteralPath $Zig).Path
$dir=Join-Path $Work ('fee-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
$null=New-Item -ItemType Directory -Path $dir
Write-Output ('CPU checks in '+$dir)
Push-Location -LiteralPath $src
try {
 foreach($name in 'shoal','fjord'){
   node full-ledger.cjs $name $dir
   if($LASTEXITCODE){throw ('Failed to translate '+$name)}
   $cpp=Join-Path $dir ($name+'-fee.cpp')
   $exe=Join-Path $dir ($name+'-fee.exe')
   & $Zig c++ -O3 -std=c++20 -march=native -I $src $cpp -o $exe
   if($LASTEXITCODE){throw ('Failed to compile '+$name)}
 }
 if($CompileOnly){return}
 node verify-fees.cjs $dir $Workers
 if($LASTEXITCODE){throw 'A comparison failed.'}
 node check-fees.cjs $dir
 if($LASTEXITCODE){throw 'Failed to check coverage of the price tables.'}
} finally {Pop-Location}
