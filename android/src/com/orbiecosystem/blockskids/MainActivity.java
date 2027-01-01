package com.orbiecosystem.blockskids;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.DocumentsContract;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** ORBI Blocks Kids · © 2026 ORBI Ecosystem SpA · Creado por Victor Marcel León Pacheco. Todos los derechos reservados.
 *  El juego web empaquetado: los archivos salen de assets/www con una dirección https local. La app no tiene permiso de internet. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int NIGHT = 0xFF0B1046, PICK = 7, SAVE = 8;
    /** Motor web mínimo que entiende los estilos del juego (Chrome 111, marzo de 2023). */
    private static final int OLDEST_ENGINE = 111;
    /** Sin toques durante este rato, la pantalla se apaga como siempre: una tableta olvidada no gasta batería. */
    private static final long AWAKE_MS = 4 * 60 * 1000;

    private FrameLayout frame;
    private WebView web;
    private ValueCallback<Uri[]> picking;
    private String saving;
    private long lastCrash;
    private final Handler clock = new Handler(Looper.getMainLooper());
    private boolean awake;
    private final Runnable sleep = new Runnable() {
        @Override public void run() { awake = false; getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        try { // pantalla completa también junto a la cámara frontal (API 28), por reflexión para compilar con API 23
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.getClass().getField("layoutInDisplayCutoutMode").setInt(lp, 1);
            getWindow().setAttributes(lp);
        } catch (Exception ignored) { }
        frame = new FrameLayout(this);
        frame.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) { keepOffCamera(insets); return insets; }
        });
        setContentView(frame);
        hideSystemUi();
        setupBack();
        stayAwake();
        openGame("");
    }

    /** Crea la página del juego. Hasta que dibuja algo se ve el ícono de inicio. */
    private void openGame(String query) {
        web = new WebView(this);
        web.setBackgroundColor(0);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        // Un dedo que se queda apretando no abre menús ni hace vibrar la tableta
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(new View.OnLongClickListener() { @Override public boolean onLongClick(View v) { return true; } });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setTextZoom(100); // la letra grande del sistema desordenaría los botones
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true); // solo para el archivo de la copia que elija el adulto
        web.addJavascriptInterface(new Bridge(), "OrbiApp");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (picking != null) picking.onReceiveValue(null);
                picking = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*"); // algunos administradores de archivos no reconocen .json
                try { startActivityForResult(i, PICK); } catch (Exception e) { picking = null; return false; }
                return true;
            }
        });
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.requestFocus();
        warnOldEngine(s.getUserAgentString());
        web.loadUrl("https://" + HOST + "/index.html" + query);
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (!HOST.equals(u.getHost())) return empty(403, "Forbidden"); // nada sale de la tableta
            String path = u.getPath();
            if (path == null || path.isEmpty() || path.equals("/")) path = "/index.html";
            String mime = mime(path);
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-cache");
            headers.put("X-Content-Type-Options", "nosniff");
            try {
                InputStream in = getAssets().open("www" + path);
                boolean text = mime.startsWith("text/") || mime.endsWith("json") || mime.endsWith("svg+xml");
                return new WebResourceResponse(mime, text ? "utf-8" : null, 200, "OK", headers, in);
            } catch (IOException e) {
                return empty(404, "Not Found");
            }
        }

        @Override
        public void onPageFinished(WebView view, String url) { view.setBackgroundColor(NIGHT); }

        @Override
        @SuppressWarnings("deprecation")
        public boolean shouldOverrideUrlLoading(WebView view, String url) { return !HOST.equals(Uri.parse(url).getHost()); }

        /** Android 8 o posterior: el proceso que dibuja murió, casi siempre por memoria. Se vuelve a abrir más liviano; lo construido está guardado. */
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            boolean again = System.currentTimeMillis() - lastCrash < 30000;
            lastCrash = System.currentTimeMillis();
            frame.removeAllViews();
            view.destroy();
            web = null;
            if (again) finish(); else openGame("?ligero=1");
            return true;
        }
    }

    private static WebResourceResponse empty(int code, String reason) {
        return new WebResourceResponse("text/plain", "utf-8", code, reason, new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }

    private static String mime(String path) {
        String p = path.toLowerCase(java.util.Locale.ROOT);
        String[][] types = {
            { ".html", "text/html" }, { ".js", "text/javascript" }, { ".css", "text/css" }, { ".txt", "text/plain" },
            { ".json", "application/json" }, { ".webmanifest", "application/manifest+json" }, { ".svg", "image/svg+xml" },
            { ".png", "image/png" }, { ".webp", "image/webp" }, { ".jpg", "image/jpeg" }, { ".woff2", "font/woff2" },
            { ".glb", "model/gltf-binary" }, { ".mp3", "audio/mpeg" }
        };
        for (String[] t : types) if (p.endsWith(t[0])) return t[1];
        return "application/octet-stream";
    }

    /** Lo que el juego puede pedirle a la app. El otro lado está en src/shared/device/nativeApp.ts. */
    public class Bridge {
        @JavascriptInterface
        public void saveFile(final String name, final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    saving = text;
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("application/json");
                    i.putExtra(Intent.EXTRA_TITLE, name);
                    try { startActivityForResult(i, SAVE); } catch (Exception e) { answerSave(false); }
                }
            });
        }
    }

    private void answerSave(boolean saved) {
        saving = null;
        if (web != null) web.evaluateJavascript("window.__orbiSaved && window.__orbiSaved(" + saved + ")", null);
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        Uri u = result == RESULT_OK && data != null ? data.getData() : null;
        if (request == PICK && picking != null) {
            picking.onReceiveValue(u != null ? new Uri[] { u } : null);
            picking = null;
        } else if (request == SAVE) {
            answerSave(u != null && write(u, saving));
        }
    }

    private boolean write(Uri u, String text) {
        if (text != null) {
            try {
                OutputStream out = getContentResolver().openOutputStream(u);
                try { out.write(text.getBytes("UTF-8")); } finally { out.close(); }
                return true;
            } catch (Exception ignored) { }
        }
        try { DocumentsContract.deleteDocument(getContentResolver(), u); } catch (Exception ignored) { } // no dejar una copia vacía
        return false;
    }

    /** Una tableta sin actualizar puede traer un motor web viejo: mejor explicarlo que mostrar una pantalla desarmada. */
    private void warnOldEngine(String agent) {
        Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(agent == null ? "" : agent);
        if (!m.find() || Integer.parseInt(m.group(1)) >= OLDEST_ENGINE) return;
        new AlertDialog.Builder(this)
            .setTitle("Falta una actualización")
            .setMessage("Esta tableta tiene una versión antigua de «Android System WebView» (" + m.group(1) + ") y el juego puede verse mal. Un adulto puede actualizarla gratis en Google Play.")
            .setPositiveButton("Actualizar", new DialogInterface.OnClickListener() {
                @Override public void onClick(DialogInterface d, int w) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.webview"))); } catch (Exception ignored) { }
                }
            })
            .setNegativeButton("Seguir igual", null)
            .show();
    }

    /** Deja libre la zona de la cámara frontal (API 28, por reflexión). */
    private void keepOffCamera(WindowInsets insets) {
        int[] p = new int[4];
        if (Build.VERSION.SDK_INT >= 28) {
            try {
                Object cut = WindowInsets.class.getMethod("getDisplayCutout").invoke(insets);
                String[] sides = { "Left", "Top", "Right", "Bottom" };
                if (cut != null) for (int i = 0; i < 4; i++) p[i] = (Integer) cut.getClass().getMethod("getSafeInset" + sides[i]).invoke(cut);
            } catch (Exception ignored) { }
        }
        frame.setPadding(p[0], p[1], p[2], p[3]);
    }

    /** Pantalla completa: en Android 11 o posterior con el controlador de barras, por reflexión. */
    @SuppressWarnings("deprecation")
    private void hideSystemUi() {
        if (Build.VERSION.SDK_INT >= 30) {
            try {
                Object c = android.view.Window.class.getMethod("getInsetsController").invoke(getWindow());
                Class<?> wic = Class.forName("android.view.WindowInsetsController");
                int bars = (Integer) Class.forName("android.view.WindowInsets$Type").getMethod("systemBars").invoke(null);
                wic.getMethod("setSystemBarsBehavior", int.class).invoke(c, 2); // aparecen un momento al deslizar y se van solas
                wic.getMethod("hide", int.class).invoke(c, bars);
                return;
            } catch (Exception ignored) { }
        }
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    private void stayAwake() {
        // Solo al despertar: pedirlo en cada toque obligaba a Android a rehacer la ventana con el dedo apoyado
        if (!awake) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        awake = true;
        clock.removeCallbacks(sleep);
        clock.postDelayed(sleep, AWAKE_MS);
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        if (e.getActionMasked() == MotionEvent.ACTION_DOWN) stayAwake();
        return super.dispatchTouchEvent(e);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    /** Atrás cierra lo que esté abierto en el juego. Desde la portada deja la app en segundo plano: volver es inmediato. */
    private void handleBack() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(window.__orbiBack ? window.__orbiBack() : false)", new ValueCallback<String>() {
            @Override public void onReceiveValue(String value) { if (!"true".equals(value)) moveTaskToBack(true); }
        });
    }

    /** Android 16 con API objetivo 36 ya no llama a onBackPressed: se registra un OnBackInvokedCallback por reflexión.
     *  En Android 13 a 15 el sistema sigue usando onBackPressed, así que nunca se atiende dos veces. */
    private void setupBack() {
        if (Build.VERSION.SDK_INT < 33) return;
        try {
            final Class<?> cb = Class.forName("android.window.OnBackInvokedCallback");
            final Object proxy = Proxy.newProxyInstance(cb.getClassLoader(), new Class<?>[] { cb }, new InvocationHandler() {
                @Override public Object invoke(Object p, Method m, Object[] a) {
                    String n = m.getName();
                    if ("onBackInvoked".equals(n)) { handleBack(); return null; }
                    if ("hashCode".equals(n)) return System.identityHashCode(p);
                    if ("equals".equals(n)) return a != null && a.length == 1 && p == a[0];
                    if ("toString".equals(n)) return "OrbiBlocksBack";
                    return null;
                }
            });
            Object disp = Activity.class.getMethod("getOnBackInvokedDispatcher").invoke(this);
            Class.forName("android.window.OnBackInvokedDispatcher").getMethod("registerOnBackInvokedCallback", int.class, cb).invoke(disp, 0, proxy);
        } catch (Exception ignored) { }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { handleBack(); }

    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); hideSystemUi(); stayAwake(); }
    @Override protected void onDestroy() {
        clock.removeCallbacks(sleep);
        if (web != null) { frame.removeAllViews(); web.destroy(); web = null; }
        super.onDestroy();
    }
}
