package com.lovemyfreetime.billiardstrainer;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.Dialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.speech.RecognizerIntent;
import android.text.InputType;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.io.ByteArrayInputStream;
import java.util.ArrayList;
import java.util.Collections;
import org.json.JSONObject;

/** Android-only preview. The remote page never receives Trainer's native bridge. */
final class ChasePreview {
    static final String DICTATION_SCRIPT =
        "(() => {\n" +
        "  const bridge = window.CueChatDictation;\n" +
        "  const byId = id => document.getElementById(id);\n" +
        "  const dialog = byId('private-coach'), thread = byId('coach-thread');\n" +
        "  const input = byId('coach-input'), mic = byId('coach-mic');\n" +
        "  const send = byId('coach-voice-send'), status = byId('coach-voice-status');\n" +
        "  if (!bridge || !dialog || !input || !mic || !send || !status || window.cueChatDictationResult) return;\n" +
        "  let pending = false;\n" +
        "  const visible = () => dialog.open || Boolean(thread && !thread.hidden);\n" +
        "  function sync() {\n" +
        "    if (visible() && !input.disabled && mic.disabled) mic.disabled = false;\n" +
        "    if (visible() && send.disabled) send.disabled = false;\n" +
        "  }\n" +
        "  const obs = new MutationObserver(sync);\n" +
        "  obs.observe(dialog, {attributes:true, attributeFilter:['open','disabled'], subtree:true});\n" +
        "  if (thread) obs.observe(thread, {attributes:true, attributeFilter:['hidden','disabled'], subtree:true});\n" +
        "  sync();\n" +
        "  mic.title = 'Dictate with Android';\n" +
        "  mic.addEventListener('click', event => {\n" +
        "    event.preventDefault();\n" +
        "    event.stopImmediatePropagation();\n" +
        "    if (!event.isTrusted || pending || !visible() || input.disabled) return;\n" +
        "    pending = true;\n" +
        "    byId('coach-audio')?.pause();\n" +
        "    bridge.postMessage('dictate');\n" +
        "  }, true);\n" +
        "  window.cueChatDictationResult = (transcript, unavailable) => {\n" +
        "    if (!pending) return;\n" +
        "    pending = false;\n" +
        "    if (!visible() || input.disabled) return;\n" +
        "    if (unavailable) { status.textContent = 'Android dictation is unavailable. Try your keyboard mic.'; return; }\n" +
        "    if (!transcript.trim()) return;\n" +
        "    const draft = input.value;\n" +
        "    input.value = (draft + (draft && !/\\s$/.test(draft) ? ' ' : '') + transcript.trim()).slice(0, input.maxLength);\n" +
        "    input.dispatchEvent(new Event('input', {bubbles:true}));\n" +
        "    if (send.checked && !draft.trim() && input.value !== draft) input.form?.requestSubmit();\n" +
        "  };\n" +
        "})();\n";

    private final Activity activity;
    private static final int DICTATION_REQUEST = 4202;
    private Dialog dialog;
    private AlertDialog setup;
    private WebView panel;
    private WebView dictationPage;
    private boolean dictationInFlight;

    ChasePreview(Activity activity) { this.activity = activity; }

    boolean attach(WebView trainer) {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return false;
        WebViewCompat.addWebMessageListener(trainer, "TrainerChasePreview",
            Collections.singleton(BundledApp.ORIGIN), (view, message, origin, mainFrame, reply) -> {
                if (view == trainer && mainFrame && BundledApp.ORIGIN.equals(origin.toString())
                        && isTrainerPage(trainer.getUrl()) && "open".equals(message.getData())) open();
            });
        return true;
    }

    static boolean isTrainerPage(String url) {
        if (url == null) return false;
        Uri uri = Uri.parse(url);
        String path = uri.getPath();
        return BundledApp.isAppOrigin(uri) && (BundledApp.PREFIX.equals(path)
            || (BundledApp.PREFIX + "index.html").equals(path)
            || (BundledApp.PREFIX + "play.html").equals(path));
    }

    private android.content.SharedPreferences prefs() {
        return activity.getSharedPreferences("chase-preview", Activity.MODE_PRIVATE);
    }

    private void open() {
        if (dialog != null || setup != null) return;
        String url = ChasePreviewAddress.normalize(prefs().getString("endpoint", ""));
        if (url == null) configure(); else show(url);
    }

    private void configure() {
        if (setup != null) return;
        EditText field = new EditText(activity);
        field.setSingleLine(true);
        field.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        field.setHint("https://computer.example.ts.net:9443/");
        field.setText(prefs().getString("endpoint", ""));
        AlertDialog prompt = new AlertDialog.Builder(activity)
            .setTitle("Set up Cue Chat")
            .setMessage("Paste the private Cue Chat address once. Keep Tailscale connected and Cue Chat running on the PC.")
            .setView(field).setNegativeButton("Cancel", null).setPositiveButton("Open Cue Chat", null).create();
        setup = prompt;
        prompt.setOnDismissListener(ignored -> { if (setup == prompt) setup = null; });
        prompt.setOnShowListener(ignored -> prompt.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            String url = ChasePreviewAddress.normalize(field.getText().toString());
            if (url == null) { field.setError("Enter the HTTPS Cue Chat address ending in .ts.net."); return; }
            prefs().edit().putString("endpoint", url).apply();
            prompt.dismiss();
            close();
            show(url);
        }));
        prompt.show();
    }

    private void show(String url) {
        String conversationUrl = url + "?from=trainer";
        Dialog sheet = new Dialog(activity);
        sheet.requestWindowFeature(Window.FEATURE_NO_TITLE);
        LinearLayout body = new LinearLayout(activity);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setBackgroundColor(Color.rgb(9, 24, 35));
        TextView status = new TextView(activity);
        status.setTextColor(Color.WHITE);
        status.setPadding(14, 8, 14, 8);
        status.setVisibility(View.GONE);
        body.addView(status);
        LinearLayout recovery = new LinearLayout(activity);
        recovery.setVisibility(View.GONE);
        body.addView(recovery);
        Button retry = new Button(activity);
        retry.setText("Retry");
        recovery.addView(retry);
        Button settings = new Button(activity);
        settings.setText("Server settings");
        settings.setOnClickListener(v -> configure());
        recovery.addView(settings);
        Button back = new Button(activity);
        back.setText("Back to Table");
        back.setOnClickListener(v -> sheet.dismiss());
        recovery.addView(back);

        WebView page = new WebView(activity);
        body.addView(page, new LinearLayout.LayoutParams(-1, 0, 1));
        WebSettings web = page.getSettings();
        web.setJavaScriptEnabled(true);
        web.setDomStorageEnabled(true);
        web.setAllowFileAccess(false);
        web.setAllowContentAccess(false);
        web.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setSupportMultipleWindows(false);
        // Cue Chat still asks the player to opt in to automatic replies.
        web.setMediaPlaybackRequiresUserGesture(false);
        boolean dictationBridge = WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER);
        if (dictationBridge) {
            String origin = url.substring(0, url.length() - 1);
            WebViewCompat.addWebMessageListener(page, "CueChatHost", Collections.singleton(origin),
                (view, message, source, mainFrame, reply) -> {
                    if (view != page || panel != page || !mainFrame || !origin.equals(source.toString())
                            || !ChasePreviewAddress.sameOrigin(url, page.getUrl())) return;
                    String action = message.getData();
                    if ("return".equals(action)) sheet.dismiss();
                    else if ("settings".equals(action)) configure();
                });
            WebViewCompat.addWebMessageListener(page, "CueChatDictation", Collections.singleton(origin),
                (view, message, source, mainFrame, reply) -> {
                    if (view == page && panel == page && mainFrame && origin.equals(source.toString())
                            && ChasePreviewAddress.sameOrigin(url, page.getUrl())
                            && "dictate".equals(message.getData())) dictate(page);
                });
        }
        Runnable unavailable = () -> {
            if (panel != page) return;
            status.setText("Can’t open Cue Chat. Check Tailscale and Start-With-Speechify on the PC.");
            status.setVisibility(View.VISIBLE);
            recovery.setVisibility(View.VISIBLE);
        };
        retry.setOnClickListener(v -> {
            status.setVisibility(View.GONE);
            recovery.setVisibility(View.GONE);
            page.loadUrl(conversationUrl);
        });
        page.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView view, String target, android.graphics.Bitmap icon) {
                if (dictationPage == view) dictationPage = null;
            }
            @Override public void onPageFinished(WebView view, String target) {
                if (dictationBridge && panel == view && ChasePreviewAddress.sameOrigin(url, target))
                    view.evaluateJavascript(DICTATION_SCRIPT, null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !ChasePreviewAddress.sameOrigin(url, request.getUrl().toString());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (ChasePreviewAddress.sameOrigin(url, request.getUrl().toString())) return null;
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) unavailable.run();
            }
            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request.isForMainFrame()) unavailable.run();
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                sheet.dismiss();
                android.widget.Toast.makeText(activity, "Cue Chat closed. Your table is still open.", android.widget.Toast.LENGTH_LONG).show();
                return true;
            }
        });
        dialog = sheet;
        panel = page;
        sheet.setContentView(body);
        sheet.setOnDismissListener(ignored -> {
            if (dialog == sheet) { dialog = null; panel = null; }
            if (dictationPage == page) dictationPage = null;
            body.removeView(page);
            page.destroy();
        });
        sheet.show();
        if (sheet.getWindow() != null) {
            sheet.getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.rgb(9, 24, 35)));
            sheet.getWindow().setLayout(-1, -1);
            sheet.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        }
        page.loadUrl(conversationUrl);
    }

    private void dictate(WebView page) {
        if (dictationInFlight) {
            reportDictation(page, "", true);
            return;
        }
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            .putExtra(RecognizerIntent.EXTRA_PROMPT, "Ask Chase");
        dictationPage = page;
        dictationInFlight = true;
        try {
            activity.startActivityForResult(intent, DICTATION_REQUEST);
        } catch (ActivityNotFoundException | SecurityException unavailable) {
            dictationPage = null;
            dictationInFlight = false;
            reportDictation(page, "", true);
        }
    }

    boolean onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode != DICTATION_REQUEST) return false;
        WebView page = dictationPage;
        dictationPage = null;
        dictationInFlight = false;
        if (page != null && page == panel) {
            ArrayList<String> results = resultCode == Activity.RESULT_OK && data != null
                ? data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) : null;
            String text = results == null || results.isEmpty() ? null : results.get(0);
            reportDictation(page, text == null ? "" : text.substring(0, Math.min(text.length(), 1800)), false);
        }
        return true;
    }

    private void reportDictation(WebView page, String transcript, boolean unavailable) {
        page.evaluateJavascript("window.cueChatDictationResult?.(" + JSONObject.quote(transcript)
            + "," + unavailable + ")", null);
    }

    void pause() {
        if (panel == null) return;
        panel.evaluateJavascript("document.querySelectorAll('audio,video').forEach(el=>el.pause())", null);
        panel.onPause();
    }

    void resume() { if (panel != null) panel.onResume(); }

    void close() {
        if (setup != null) setup.dismiss();
        if (dialog != null) dialog.dismiss();
    }
}
