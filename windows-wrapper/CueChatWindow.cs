using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Drawing;
using System.Text.Json;

namespace BilliardsTrainer.Windows;

internal sealed class CueChatWindow : Form
{
    private static readonly string Folder = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "Billiards Trainer AI", "Cue Chat");
    private static readonly string EndpointFile = Path.Combine(Folder, "endpoint.txt");
    private readonly WebView2 chat = new() { Dock = DockStyle.Fill };
    private readonly Label status = new() { AutoSize = true, ForeColor = Color.White, Visible = false };
    private Uri? endpoint;

    private CueChatWindow(Uri target)
    {
        endpoint = target;
        Text = "Cue Chat";
        StartPosition = FormStartPosition.CenterParent;
        WindowState = FormWindowState.Maximized;
        BackColor = Color.FromArgb(9, 24, 35);
        MinimizeBox = false;
        var controls = new FlowLayoutPanel { Dock = DockStyle.Top, AutoSize = true, Padding = new Padding(6) };
        void Add(string text, Action action)
        {
            var button = new Button { Text = text, AutoSize = true };
            button.Click += (_, _) => action();
            controls.Controls.Add(button);
        }
        Add("Back to Table", Close);
        Add("Server settings", ChangeEndpoint);
        Add("Retry", Navigate);
        controls.Controls.Add(status);
        Controls.Add(chat);
        Controls.Add(controls);
        Shown += async (_, _) => await InitializeAsync();
    }

    internal static void Open(IWin32Window owner)
    {
        Uri? target = null;
        try { target = CueChatAddress.Normalize(File.ReadAllText(EndpointFile)); }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
        target ??= Prompt(owner, null);
        if (target == null) return;
        using var panel = new CueChatWindow(target);
        panel.ShowDialog(owner);
    }

    private static Uri? Prompt(IWin32Window owner, Uri? current)
    {
        using var setup = new Form {
            Text = "Set up Cue Chat", StartPosition = FormStartPosition.CenterParent,
            FormBorderStyle = FormBorderStyle.FixedDialog, ClientSize = new Size(490, 174),
            MinimizeBox = false, MaximizeBox = false, ShowInTaskbar = false
        };
        var label = new Label { Left = 14, Top = 12, Width = 462, Height = 38,
            Text = "Enter your private Tailscale HTTPS address. Keep Cue Chat running on the server PC." };
        var value = new TextBox { Left = 14, Top = 55, Width = 462,
            Text = current?.AbsoluteUri ?? "", PlaceholderText = "https://computer.example.ts.net:9443/" };
        var message = new Label { Left = 14, Top = 88, Width = 462, Height = 34, ForeColor = Color.DarkRed };
        var open = new Button { Left = 244, Top = 129, Width = 138, Text = "Open Cue Chat" };
        var cancel = new Button { Left = 390, Top = 129, Width = 86, Text = "Cancel", DialogResult = DialogResult.Cancel };
        Uri? result = null;
        open.Click += (_, _) =>
        {
            var validated = CueChatAddress.Normalize(value.Text);
            if (validated == null) { message.Text = "Enter a valid HTTPS server address ending in .ts.net."; return; }
            try { Directory.CreateDirectory(Folder); File.WriteAllText(EndpointFile, validated.AbsoluteUri); }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
            { message.Text = "Could not save the address on this PC."; return; }
            result = validated;
            setup.DialogResult = DialogResult.OK;
        };
        setup.Controls.AddRange(new Control[] { label, value, message, open, cancel });
        setup.AcceptButton = open; setup.CancelButton = cancel;
        return setup.ShowDialog(owner) == DialogResult.OK ? result : null;
    }

    private void ChangeEndpoint()
    {
        var next = Prompt(this, endpoint);
        if (next == null) return;
        endpoint = next;
        Navigate();
    }

    private void Navigate()
    {
        if (chat.CoreWebView2 == null || endpoint == null) return;
        status.Visible = false;
        chat.CoreWebView2.Navigate(new Uri(endpoint, "?from=trainer").AbsoluteUri);
    }

    private bool SameOrigin(string? url) => endpoint != null && url != null && CueChatAddress.SameOrigin(endpoint, url);

    private async Task InitializeAsync()
    {
        try
        {
            var environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Folder, "WebView2"));
            if (IsDisposed) return;
            await chat.EnsureCoreWebView2Async(environment);
            if (IsDisposed) return;
            var core = chat.CoreWebView2;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.NewWindowRequested += (_, e) => e.Handled = true;
            core.NavigationStarting += (_, e) => e.Cancel = !SameOrigin(e.Uri);
            core.FrameNavigationStarting += (_, e) => e.Cancel = !SameOrigin(e.Uri);
            core.NavigationCompleted += (_, e) =>
            {
                if (e.WebErrorStatus == CoreWebView2WebErrorStatus.OperationCanceled) return;
                status.Text = "Could not connect. Check Tailscale and the Cue Chat server, then select Retry.";
                status.Visible = !e.IsSuccess || e.HttpStatusCode >= 400;
            };
            core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All, CoreWebView2WebResourceRequestSourceKinds.All);
            core.WebResourceRequested += (_, e) =>
            {
                if (SameOrigin(e.Request.Uri) || e.Request.Uri.StartsWith("data:", StringComparison.Ordinal) ||
                    e.Request.Uri.StartsWith("blob:", StringComparison.Ordinal)) return;
                e.Response = environment.CreateWebResourceResponse(null, 403, "Blocked", "Content-Length: 0\r\n");
            };
            core.PermissionRequested += (_, e) =>
            {
                e.State = SameOrigin(e.Uri) && e.PermissionKind == CoreWebView2PermissionKind.Microphone
                    ? CoreWebView2PermissionState.Default : CoreWebView2PermissionState.Deny;
            };
            core.WebMessageReceived += (_, e) =>
            {
                if (!SameOrigin(e.Source) || !SameOrigin(core.Source)) return;
                using var data = JsonDocument.Parse(e.WebMessageAsJson);
                if (data.RootElement.ValueKind != JsonValueKind.String) return;
                switch (data.RootElement.GetString())
                {
                    case "return": BeginInvoke((Action)Close); break;
                    case "settings": BeginInvoke((Action)ChangeEndpoint); break;
                }
            };
            await core.AddScriptToExecuteOnDocumentCreatedAsync(
                "if(window.top===window.self&&location.protocol==='https:')window.CueChatHost={postMessage(action){if(action==='return'||action==='settings')window.chrome.webview.postMessage(action);}};");
            Navigate();
        }
        catch
        {
            if (IsDisposed) return;
            status.Text = "Cue Chat could not start. Close Cue Chat and try again.";
            status.Visible = true;
        }
    }
}
