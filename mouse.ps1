param([ValidateSet('capture','move')][string]$Mode, [int]$X1, [int]$Y1, [int]$X2, [int]$Y2)
$ErrorActionPreference='Stop'
Add-Type @'
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class ChessMouse {
 [StructLayout(LayoutKind.Sequential)] public struct Point {public int X;public int Y;}
 [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")] public static extern bool GetCursorPos(out Point p);
 [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
 [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int k);
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h,StringBuilder s,int n);
 [DllImport("user32.dll")] public static extern int GetSystemMetrics(int i);
 [DllImport("user32.dll")] public static extern void mouse_event(uint f,uint x,uint y,uint d,UIntPtr e);
 public static bool Game(){var s=new StringBuilder(512);GetWindowText(GetForegroundWindow(),s,512);return s.ToString().IndexOf("Chess Roulette",StringComparison.OrdinalIgnoreCase)>=0;}
 public static bool Stop(){return (GetAsyncKeyState(0x77)&0x8000)!=0;}
 public static void Click(int x,int y){SetCursorPos(x,y);System.Threading.Thread.Sleep(100);mouse_event(2,0,0,0,UIntPtr.Zero);try{System.Threading.Thread.Sleep(60);}finally{mouse_event(4,0,0,0,UIntPtr.Zero);}}
}
'@
[void][ChessMouse]::SetProcessDPIAware()
try {
 if($Mode -eq 'capture'){
  $until=(Get-Date).AddSeconds(60)
  while((Get-Date) -lt $until){
   if([ChessMouse]::Stop()){throw 'Stopped with F8'}
   if(([ChessMouse]::GetAsyncKeyState(0x75) -band 0x8000) -and [ChessMouse]::Game()){
    $p=New-Object ChessMouse+Point
    [void][ChessMouse]::GetCursorPos([ref]$p)
    @{ok=$true;x=$p.X;y=$p.Y}|ConvertTo-Json -Compress
    exit 0
   }
   Start-Sleep -Milliseconds 20
  }
  throw 'Calibration timed out'
 }
 $width=[ChessMouse]::GetSystemMetrics(0)
 $height=[ChessMouse]::GetSystemMetrics(1)
 if($X1 -lt 0 -or $X2 -lt 0 -or $Y1 -lt 0 -or $Y2 -lt 0 -or $X1 -ge $width -or $X2 -ge $width -or $Y1 -ge $height -or $Y2 -ge $height){throw 'Points must be on the primary screen'}
 for($i=0;$i -lt 50;$i++){if([ChessMouse]::Stop()){throw 'Stopped with F8'};Start-Sleep -Milliseconds 100}
 if(![ChessMouse]::Game()){throw 'Chess Roulette must be the foreground window'}
 [ChessMouse]::Click($X1,$Y1)
 Start-Sleep -Milliseconds 450
 if([ChessMouse]::Stop() -or ![ChessMouse]::Game()){throw 'Stopped before destination click'}
 [ChessMouse]::Click($X2,$Y2)
 @{ok=$true}|ConvertTo-Json -Compress
} catch {
 @{ok=$false;error=$_.Exception.Message}|ConvertTo-Json -Compress
 exit 1
}
