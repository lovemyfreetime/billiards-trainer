# Cue Play invite routes on Android

The shared URL is the short HTTPS project link ending in `j/#invite=…`. Keep
the invitation capability in the fragment. The page hands desktop and other
web users to the existing Trainer join flow. On Android it presents Open in
Android app and Continue in browser. The Android button explicitly targets the
full Trainer package, not the preview app or installer. The Trainer APK
validates the route on startup and when already open, then loads the existing
join flow at its unchanged WebView origin.

For a tap on the original HTTPS invite to open the installed Trainer without
that extra button, serve a Digital Asset Links association at
`https://lovemyfreetime.github.io/.well-known/assetlinks.json`. The association
must be at the domain root, not under the Billiards Trainer project. Use the
package name `com.lovemyfreetime.billiardstrainer` and the current permanent
release APK signing certificate's SHA-256 fingerprint. Follow the existing APK
signing and release process. Browsers or devices without the app association
continue to have the Android button and browser fallback.

Before publishing the APK, test the native share sheet, a Messages and Email
invite, QR scans, cold and warm app starts, unchanged saved seats after a
restart, and App Links verification on real Android hardware. The plain Java
route test does not exercise the WebView or Android link ownership.
