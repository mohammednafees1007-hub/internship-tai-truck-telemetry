Option Explicit
Dim shell, fso, folder, python, command
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
folder = fso.GetParentFolderName(WScript.ScriptFullName)
python = folder & "\.tools\bridge-test-venv\Scripts\pythonw.exe"
If Not fso.FileExists(python) Then python = folder & "\.tools\demo-venv\Scripts\pythonw.exe"
If Not fso.FileExists(python) Then
    MsgBox "Run Setup-Laptop.cmd and Start-College-Demo.cmd once to prepare the Python connection helper.", 48, "Truck Tracking setup"
    WScript.Quit 1
End If
shell.CurrentDirectory = folder
command = Chr(34) & python & Chr(34) & " " & Chr(34) & folder & "\scripts\project-control.py" & Chr(34)
shell.Run command, 0, False
