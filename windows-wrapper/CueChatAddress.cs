using System.Text.RegularExpressions;

namespace BilliardsTrainer.Windows;

internal static class CueChatAddress
{
    private static readonly Regex Address = new(
        @"\Ahttps://(?<host>(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){2,}ts\.net)(?::(?<port>[0-9]{1,5}))?/?\z",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

    internal static Uri? Normalize(string? input)
    {
        if (input == null || input.Length > 320) return null;
        var value = input.Trim();
        var match = Address.Match(value);
        if (!match.Success || match.Groups["host"].Length > 253 ||
            !Uri.TryCreate(value, UriKind.Absolute, out var uri) || uri.Port is < 1 or > 65535) return null;
        return new UriBuilder(Uri.UriSchemeHttps, uri.IdnHost.ToLowerInvariant(), uri.IsDefaultPort ? -1 : uri.Port, "/").Uri;
    }

    internal static bool SameOrigin(Uri endpoint, string requested) =>
        Uri.TryCreate(requested, UriKind.Absolute, out var uri) &&
        uri.Scheme == Uri.UriSchemeHttps && uri.UserInfo.Length == 0 &&
        endpoint.IdnHost.Equals(uri.IdnHost, StringComparison.OrdinalIgnoreCase) && endpoint.Port == uri.Port;
}
