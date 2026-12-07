using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

[assembly: System.Reflection.AssemblyTitle("TypingTyping")]
[assembly: System.Reflection.AssemblyDescription("TypingTyping 中英双语打字训练器")]
[assembly: System.Reflection.AssemblyCompany("yunxie")]
[assembly: System.Reflection.AssemblyProduct("TypingTyping")]
[assembly: System.Reflection.AssemblyCopyright("Copyright © 2026 yunxie")]
[assembly: System.Reflection.AssemblyVersion("1.0.0.0")]
[assembly: System.Reflection.AssemblyFileVersion("1.0.0.0")]

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        string directory = AppDomain.CurrentDomain.BaseDirectory;
        string executable = Path.Combine(directory, "TypingTypingApp.exe");
        string resources = Path.Combine(directory, "resources", "app.asar");

        // 只拿到一个 exe（例如从聊天窗口/压缩包里直接点）时给出明确说明，而不是静默退出
        if (!File.Exists(executable) || !File.Exists(resources))
        {
            MessageBox.Show(
                "没有找到程序文件 TypingTypingApp.exe / resources。\n\n"
                    + "请把整个 TypingTyping 文件夹一起复制（或先解压）后再双击 TypingTyping.exe，"
                    + "不要只复制单个 exe，也不要在压缩包里直接运行。\n\n"
                    + "当前目录：" + directory,
                "TypingTyping",
                MessageBoxButtons.OK,
                MessageBoxIcon.Warning);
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
