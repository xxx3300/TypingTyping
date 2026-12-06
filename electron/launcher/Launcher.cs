using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

[assembly: AssemblyTitle("TypingTyping")]
[assembly: AssemblyDescription("TypingTyping 中英双语打字训练器")]
[assembly: AssemblyCompany("yunxie")]
[assembly: AssemblyProduct("TypingTyping")]
[assembly: AssemblyCopyright("Copyright © 2026 yunxie")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        string directory = AppDomain.CurrentDomain.BaseDirectory;
        string executable = Path.Combine(directory, "TypingTypingApp.exe");

        if (!File.Exists(executable))
        {
            MessageBox.Show(
                "找不到 TypingTypingApp.exe，请把整个 TypingTyping 文件夹一起复制。",
                "TypingTyping",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error);
            return;
        }

        try
        {
            ProcessStartInfo startInfo = new ProcessStartInfo(executable)
            {
                WorkingDirectory = directory,
                UseShellExecute = false,
                Arguments = "--no-sandbox"
            };
            Process.Start(startInfo);
        }
        catch (Exception error)
        {
            MessageBox.Show(
                "启动失败：" + error.Message,
                "TypingTyping",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error);
        }
    }
}
