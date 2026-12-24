package de.politivo.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Zeigt das Spiel an und stellt ihm Teilen, WLAN-Server und Updates bereit. */
public class MainActivity extends Activity {
    private WebView web;
    private WlanServer server;
    private Aktualisierung update;
    private File seite;
    private ValueCallback<Uri[]> auswahl;
    private volatile String bild = "";

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(0xFF000000);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setTextZoom(100);
        s.setAllowFileAccess(true); // die Seite liegt im privaten Speicher der App
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Bruecke(), "PolitivoNative");
        web.setWebViewClient(new WebViewClient() {
            // überschreibt die Methode aus API 24 (ohne @Override, damit es auch mit älterem SDK baut)
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return fremd(r.getUrl());
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (auswahl != null) auswahl.onReceiveValue(null);
                auswahl = cb;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), 7);
                    return true;
                } catch (Exception e) {
                    auswahl = null;
                    return false;
                }
            }
        });
        setContentView(web);
        try {
            update = new Aktualisierung(new File(getFilesDir(), "spiel"), asset("www/politivo.update"));
            laden();
        } catch (IOException e) {
            web.loadData("Speicher voll", "text/plain", "utf-8");
        }
        link(getIntent());
    }

    private void laden() throws IOException {
        seite = update.bereitstellen();
        web.loadUrl(Uri.fromFile(seite).toString());
        suchen(false);
    }

    @Override
    protected void onActivityResult(int code, int ergebnis, Intent daten) {
        if (code == 8) { bildGewaehlt(ergebnis == RESULT_OK && daten != null ? daten.getData() : null); return; }
        if (code != 7 || auswahl == null) return;
        // Datei selbst lesen und dem Spiel geben, damit die Seite keinen Zugriff auf fremde Dateien braucht
        auswahl.onReceiveValue(null);
        auswahl = null;
        final Uri u = ergebnis == RESULT_OK && daten != null ? daten.getData() : null;
        if (u == null) return;
        new Thread(new Runnable() {
            @Override public void run() {
                int n = -1;
                try { n = update.installieren(alles(getContentResolver().openInputStream(u))); } catch (Exception ignored) { }
                melde(n, true);
            }
        }).start();
    }

    /** Eigenes Bild für eine Partei: verkleinern und als Daten-URL an das Spiel geben. Es bleibt auf dem Gerät. */
    private void bildGewaehlt(final Uri u) {
        new Thread(new Runnable() {
            @Override public void run() {
                String s = "";
                try { if (u != null) s = datenUrl(alles(getContentResolver().openInputStream(u)), getContentResolver().getType(u)); } catch (Throwable ignored) { }
                bild = s;
                runOnUiThread(new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript("window.politivoBild&&politivoBild(PolitivoNative.bildHolen())", null); } });
            }
        }).start();
    }

    private static String datenUrl(byte[] b, String typ) throws IOException {
        if (typ == null || !typ.matches("image/[a-z0-9.+-]+")) typ = "image/png";
        if (b.length < 1200000 && !typ.equals("image/heic") && !typ.equals("image/heif")) return "data:" + typ + ";base64," + Base64.encodeToString(b, Base64.NO_WRAP);
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(b, 0, b.length, o);
        int n = 1;
        while (Math.max(o.outWidth, o.outHeight) / n > 1400) n *= 2;
        o = new BitmapFactory.Options();
        o.inSampleSize = n;
        Bitmap m = BitmapFactory.decodeByteArray(b, 0, b.length, o);
        if (m == null) throw new IOException("kein Bild");
        int grad = 0;
        try { // Fotos liegen oft gedreht in der Datei (Konstruktor gibt es ab Android 7)
            int l = ExifInterface.class.getConstructor(InputStream.class).newInstance(new ByteArrayInputStream(b)).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1);
            grad = l == 6 ? 90 : l == 3 ? 180 : l == 8 ? 270 : 0;
        } catch (Exception ignored) { }
        if (grad != 0) { Matrix d = new Matrix(); d.postRotate(grad); m = Bitmap.createBitmap(m, 0, 0, m.getWidth(), m.getHeight(), d, true); }
        ByteArrayOutputStream a = new ByteArrayOutputStream();
        boolean klar = m.hasAlpha();
        m.compress(klar ? Bitmap.CompressFormat.PNG : Bitmap.CompressFormat.JPEG, 88, a);
        return "data:image/" + (klar ? "png" : "jpeg") + ";base64," + Base64.encodeToString(a.toByteArray(), Base64.NO_WRAP);
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); link(i); }

    /** politivo://update?u=https://… legt fest, woher Updates kommen. Gefährlich ist das nicht: Ohne gültige Unterschrift wird nichts übernommen. */
    private void link(Intent i) {
        Uri u = i == null ? null : i.getData();
        if (u == null || !"politivo".equals(u.getScheme()) || !"update".equals(u.getHost())) return;
        String a = u.getQueryParameter("u");
        if (a != null) adresse(a);
    }

    private String adresse() { return getPreferences(MODE_PRIVATE).getString("update", getString(R.string.update_adresse)); }

    private void adresse(String a) {
        a = a.trim();
        if (!a.startsWith("https://") || a.length() > 300 || a.equals(adresse())) return;
        getPreferences(MODE_PRIVATE).edit().putString("update", a).apply();
        suchen(true);
    }

    private void suchen(final boolean gefragt) {
        final String a = adresse();
        if (a.isEmpty()) { if (gefragt) melde(-1, true); return; }
        new Thread(new Runnable() { @Override public void run() { melde(update.suchen(a), gefragt); } }).start();
    }

    /** n > 0: neue Version liegt bereit, 0: nichts Neues, -1: hat nicht geklappt */
    private void melde(final int n, final boolean gefragt) {
        if (n <= 0 && !gefragt) return;
        runOnUiThread(new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript("window.politivoUpdate&&politivoUpdate(" + n + ")", null); } });
    }

    private boolean fremd(Uri u) {
        if (seite != null && u.toString().startsWith(Uri.fromFile(seite).toString())) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
        return true;
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.politivoZurueck&&window.politivoZurueck())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"true".equals(v)) finish(); }
        });
    }

    @Override protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() {
        if (server != null) { server.stop(); server = null; }
        web.destroy();
        web = null;
        super.onDestroy();
    }

    private byte[] asset(String name) throws IOException { return alles(getAssets().open(name)); }

    private static byte[] alles(InputStream in) throws IOException {
        try {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] p = new byte[32768];
            int n;
            while ((n = in.read(p)) > 0) { o.write(p, 0, n); if (o.size() > Aktualisierung.MAX) throw new IOException("zu groß"); }
            return o.toByteArray();
        } finally { in.close(); }
    }

    /** Adressen im eigenen WLAN oder Hotspot, die wahrscheinlichste zuerst. */
    private static List<String> adressen() {
        List<String> wlan = new ArrayList<String>(), rest = new ArrayList<String>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback()) continue;
                String name = n.getName();
                for (InetAddress a : Collections.list(n.getInetAddresses())) {
                    if (!(a instanceof Inet4Address) || !a.isSiteLocalAddress()) continue;
                    if (name.startsWith("wlan") || name.startsWith("ap") || name.startsWith("swlan") || name.startsWith("softap")) wlan.add(a.getHostAddress());
                    else if (!name.startsWith("rmnet") && !name.startsWith("ccmni") && !name.startsWith("tun")) rest.add(a.getHostAddress());
                }
            }
        } catch (Exception ignored) { }
        wlan.addAll(rest);
        return wlan;
    }

    /** Wird aus dem Spiel heraus aufgerufen (window.PolitivoNative). */
    public final class Bruecke {
        @JavascriptInterface
        public synchronized String startServer(String code) {
            try {
                if (server != null) server.stop();
                List<String> ips = adressen();
                byte[] z = new byte[16];
                new SecureRandom().nextBytes(z);
                StringBuilder key = new StringBuilder();
                for (byte x : z) key.append(String.format("%02x", x));
                server = new WlanServer(alles(new FileInputStream(seite)), key.toString(), code == null ? "" : code);
                int port = server.start(8899);
                StringBuilder j = new StringBuilder("{\"ok\":true,\"port\":" + port + ",\"key\":\"" + key + "\",\"ips\":[");
                for (int i = 0; i < ips.size(); i++) j.append(i > 0 ? "," : "").append('"').append(ips.get(i)).append('"');
                return j.append("]}").toString();
            } catch (Exception e) {
                return "{\"ok\":false,\"ips\":[]}";
            }
        }

        @JavascriptInterface
        public synchronized void stopServer() { if (server != null) { server.stop(); server = null; } }

        private File speicher(String k) { File d = new File(getFilesDir(), "stand"); d.mkdirs(); return new File(d, k.replaceAll("[^a-z.]", "_")); }

        /** Spielstand und Einstellungen als Dateien, unabhängig vom Speicher der Webansicht. */
        @JavascriptInterface
        public synchronized String lesen(String k) { try { return new String(alles(new FileInputStream(speicher(k))), StandardCharsets.UTF_8); } catch (IOException e) { return ""; } }

        @JavascriptInterface
        public synchronized void schreiben(String k, String wert) {
            File ziel = speicher(k), neu = new File(ziel.getPath() + "_neu");
            if (wert == null || wert.isEmpty()) { ziel.delete(); return; }
            try {
                FileOutputStream o = new FileOutputStream(neu);
                try { o.write(wert.getBytes(StandardCharsets.UTF_8)); } finally { o.close(); }
                if (!neu.renameTo(ziel)) neu.delete();
            } catch (IOException ignored) { }
        }

        /** Das Spiel ist gestartet und läuft. */
        @JavascriptInterface
        public String bereit() { update.laeuft(); return "{\"version\":" + update.laufendeVersion() + ",\"adresse\":\"" + adresse().replace("\\", "").replace("\"", "") + "\"}"; }

        @JavascriptInterface
        public void updateSuchen() { suchen(true); }

        @JavascriptInterface
        public void updateAdresse(String a) { if (a != null) adresse(a); }

        /** Paket von einem Mitspieler. Wird wie jedes andere geprüft. */
        @JavascriptInterface
        public void updateInstallieren(final String paket) {
            new Thread(new Runnable() { @Override public void run() { melde(update.installieren(paket.getBytes(StandardCharsets.UTF_8)), false); } }).start();
        }

        @JavascriptInterface
        public String paket() { try { return new String(update.paket(), StandardCharsets.UTF_8); } catch (IOException e) { return ""; } }

        /** Öffnet die Bildauswahl. Das Ergebnis kommt über politivoBild(). */
        @JavascriptInterface
        public void bildWaehlen() {
            runOnUiThread(new Runnable() { @Override public void run() { try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), 8); } catch (Exception e) { bildGewaehlt(null); } } });
        }

        @JavascriptInterface
        public String bildHolen() { String s = bild; bild = ""; return s; }

        @JavascriptInterface
        public void neuLaden() {
            runOnUiThread(new Runnable() { @Override public void run() { try { if (server != null) { server.stop(); server = null; } laden(); } catch (IOException ignored) { } } });
        }

        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
                    startActivity(Intent.createChooser(i, "Lobby teilen"));
                }
            });
        }
    }
}
