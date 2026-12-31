package fr.encoreune.jeu;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

/** Le jeu plein écran, entièrement contenu dans l'appli : aucune connexion n'est demandée ni possible. */
public class MainActivity extends Activity {
    private static final String HOTE = "appassets.androidplatform.net";
    private WebView web;

    @Override
    @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        web = new WebView(this);
        web.setBackgroundColor(getColorCompat());
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.setWebViewClient(new Client());
        setContentView(web);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::retour);
        }
        web.loadUrl("https://" + HOTE + "/index.html");
    }

    private int getColorCompat() { return getResources().getColor(R.color.bleu, getTheme()); }

    /** Retour : ferme le panneau ouvert ou met en pause ; depuis l'accueil, quitte. */
    private void retour() {
        web.evaluateJavascript("!!(window.encoreUne && encoreUne.retour())", r -> { if (!"true".equals(r)) finish(); });
    }

    @Override
    @SuppressLint("GestureBackNavigation")
    @SuppressWarnings("deprecation")
    public void onBackPressed() { retour(); }

    @Override
    @SuppressWarnings("deprecation")
    public void onWindowFocusChanged(boolean actif) {
        super.onWindowFocusChanged(actif);
        if (!actif) return;
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    /** Sert les fichiers rangés dans l'APK ; tout le reste est refusé. */
    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            String chemin = u.getPath();
            if (HOTE.equals(u.getHost()) && chemin != null && !chemin.contains("..")) {
                try {
                    return new WebResourceResponse(type(chemin), chemin.endsWith(".woff2") || chemin.endsWith(".png") ? null : "utf-8", getAssets().open("www" + chemin));
                } catch (IOException e) { /* absent : 404 ci-dessous */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Absent", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) { return !HOTE.equals(q.getUrl().getHost()); }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }

        private String type(String c) {
            if (c.endsWith(".js")) return "text/javascript";
            if (c.endsWith(".css")) return "text/css";
            if (c.endsWith(".png")) return "image/png";
            if (c.endsWith(".woff2")) return "font/woff2";
            if (c.endsWith(".html")) return "text/html";
            return "text/plain";
        }
    }
}
