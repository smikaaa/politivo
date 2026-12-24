package de.politivo.app;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;

/**
 * Neue Spielversionen ohne Neuinstallation. Ein Paket ist eine Textdatei: erste Zeile "POLITIVO &lt;Version&gt;",
 * zweite Zeile die Unterschrift (Base64), danach die Spielseite. Nur Pakete mit gültiger Unterschrift werden benutzt.
 * Startet eine neue Version zweimal nicht richtig, geht es automatisch mit der mitgelieferten weiter.
 */
public final class Aktualisierung {
    static final String SCHLUESSEL = "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEOU/ObQqS3Ix7s9kzBIA0J7w+TK5joRxqC4tBNegOHY3k32psvi6Xuv6UZ3ueUnyP6qWcj1GSayIR3jHRKmSMxA==";
    static final int MAX = 12 * 1024 * 1024;

    private final File ordner;
    private final byte[] mitgeliefert; // Paket aus der App
    private final int mitgelieferteVersion;
    private int laufend;

    public Aktualisierung(File ordner, byte[] mitgeliefert) throws IOException {
        this.ordner = ordner;
        this.mitgeliefert = mitgeliefert;
        this.mitgelieferteVersion = Math.max(0, version(mitgeliefert));
        ordner.mkdirs();
    }

    /** Bereitet die Seite vor, die jetzt gestartet werden soll, und gibt ihre Datei zurück. */
    public synchronized File bereitstellen() throws IOException {
        byte[] paket = mitgeliefert;
        File p = new File(ordner, "paket"), v = new File(ordner, "versuche");
        if (p.exists()) {
            byte[] neu = lies(p);
            int versuche = v.exists() ? lies(v).length : 0;
            if (version(neu) > mitgelieferteVersion && versuche < 2 && echt(neu)) {
                paket = neu;
                schreib(v, new byte[versuche + 1]);
            } else {
                if (versuche >= 2) schreib(new File(ordner, "kaputt"), String.valueOf(version(neu)).getBytes(StandardCharsets.UTF_8));
                p.delete();
                v.delete();
            }
        }
        laufend = version(paket);
        File ziel = new File(ordner, "index.html");
        schreib(ziel, seite(paket));
        return ziel;
    }

    /** Das Spiel hat sich gemeldet: Diese Version läuft. */
    public synchronized void laeuft() { new File(ordner, "versuche").delete(); }

    public synchronized int laufendeVersion() { return laufend; }

    /** Neueste Version, die auf dem Gerät liegt. */
    public synchronized int neueste() {
        File p = new File(ordner, "paket");
        try { return Math.max(mitgelieferteVersion, p.exists() ? version(lies(p)) : 0); } catch (IOException e) { return mitgelieferteVersion; }
    }

    /** Aktuelles Paket, zum Weitergeben an Mitspieler. */
    public synchronized byte[] paket() throws IOException {
        File p = new File(ordner, "paket");
        return p.exists() ? lies(p) : mitgeliefert;
    }

    /** Prüft und speichert ein Paket. Gibt die Version zurück, 0 wenn es nichts Neues ist, -1 wenn es ungültig ist. */
    public synchronized int installieren(byte[] paket) {
        try {
            int n = version(paket);
            if (n <= 0 || !echt(paket)) return -1;
            File k = new File(ordner, "kaputt");
            if (n <= neueste() || (k.exists() && new String(lies(k), StandardCharsets.UTF_8).trim().equals(String.valueOf(n)))) return 0;
            File neu = new File(ordner, "paket.neu");
            schreib(neu, paket);
            new File(ordner, "versuche").delete();
            File ziel = new File(ordner, "paket");
            if (!neu.renameTo(ziel)) { schreib(ziel, paket); neu.delete(); }
            return n;
        } catch (Exception e) {
            return -1;
        }
    }

    /** Sucht unter der Adresse nach einer neueren Version. adresse zeigt auf den Ordner mit version.txt und politivo.update. */
    public int suchen(String adresse) {
        try {
            String a = adresse.endsWith("/") ? adresse : adresse + "/";
            int n = Integer.parseInt(new String(hole(a + "version.txt", 64), StandardCharsets.UTF_8).trim());
            if (n <= neueste()) return 0;
            return installieren(hole(a + "politivo.update?v=" + n, MAX));
        } catch (Exception e) {
            return -1;
        }
    }

    static byte[] hole(String url, int max) throws IOException {
        URL u = new URL(url);
        HttpURLConnection c = (HttpURLConnection) u.openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(20000);
        c.setUseCaches(false);
        c.setRequestProperty("Cache-Control", "no-cache");
        try {
            if (c.getResponseCode() != 200) throw new IOException("Antwort " + c.getResponseCode());
            InputStream in = c.getInputStream();
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] p = new byte[16384];
            int n;
            while ((n = in.read(p)) > 0) { o.write(p, 0, n); if (o.size() > max) throw new IOException("zu groß"); }
            return o.toByteArray();
        } finally { c.disconnect(); }
    }

    private static int zeile(byte[] b, int von) { for (int i = von; i < b.length && i < von + 400; i++) if (b[i] == '\n') return i; return -1; }

    static int version(byte[] b) {
        int e = zeile(b, 0);
        if (e < 0) return -1;
        String s = new String(b, 0, e, StandardCharsets.UTF_8).trim();
        if (!s.startsWith("POLITIVO ")) return -1;
        try { return Integer.parseInt(s.substring(9)); } catch (NumberFormatException x) { return -1; }
    }

    static byte[] seite(byte[] b) {
        int e = zeile(b, zeile(b, 0) + 1) + 1;
        byte[] s = new byte[b.length - e];
        System.arraycopy(b, e, s, 0, s.length);
        return s;
    }

    /** Unterschrift über erste Zeile (mit Zeilenumbruch) und Seite. */
    static boolean echt(byte[] b) {
        try {
            int a = zeile(b, 0), e = zeile(b, a + 1);
            if (a < 0 || e < 0) return false;
            Signature s = Signature.getInstance("SHA256withECDSA");
            s.initVerify(KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(base64(SCHLUESSEL))));
            s.update(b, 0, a + 1);
            s.update(b, e + 1, b.length - e - 1);
            return s.verify(base64(new String(b, a + 1, e - a - 1, StandardCharsets.US_ASCII).trim()));
        } catch (Exception x) {
            return false;
        }
    }

    static byte[] base64(String t) {
        String a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        int v = 0, n = 0;
        for (int i = 0; i < t.length(); i++) {
            int k = a.indexOf(t.charAt(i));
            if (k < 0) continue;
            v = v << 6 | k;
            n += 6;
            if (n >= 8) { n -= 8; o.write(v >> n & 255); }
        }
        return o.toByteArray();
    }

    private static byte[] lies(File f) throws IOException {
        FileInputStream in = new FileInputStream(f);
        try { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] p = new byte[32768]; int n; while ((n = in.read(p)) > 0) o.write(p, 0, n); return o.toByteArray(); } finally { in.close(); }
    }

    private static void schreib(File f, byte[] d) throws IOException { FileOutputStream o = new FileOutputStream(f); try { o.write(d); o.getFD().sync(); } finally { o.close(); } }
}
