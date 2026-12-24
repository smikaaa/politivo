package de.politivo.app;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Kleiner Server für das Spiel im selben WLAN. Liefert die Spielseite aus und reicht Nachrichten zwischen
 * dem Handy des Gastgebers und den Browsern der Mitspieler weiter. Den Spielstand kennt er nicht.
 *
 * Gastgeber:   ws://127.0.0.1:PORT/host?key=…   Nachrichten: "ID\nText", neue Verbindung "ID\n_auf", getrennt "ID\n_zu"
 * Mitspieler:  ws://IP:PORT/play                Nachrichten: reiner Text
 */
public final class WlanServer {
    static final int MAX_NACHRICHT = 4 * 1024 * 1024, MAX_GAESTE = 12;

    private final byte[] seite;
    private final String schluessel;
    private volatile String code;
    private ServerSocket server;
    private volatile boolean laeuft;
    private volatile Leitung host;
    private final Map<Integer, Leitung> gaeste = new HashMap<Integer, Leitung>();
    private int naechste = 1;

    public WlanServer(byte[] seite, String schluessel, String code) {
        this.seite = seite;
        this.schluessel = schluessel;
        this.code = code;
    }

    public void setCode(String c) { code = c; }

    public int start(int port) throws IOException {
        IOException fehler = null;
        for (int p = port; p < port + 5; p++) {
            ServerSocket s = new ServerSocket();
            try {
                s.setReuseAddress(true);
                s.bind(new InetSocketAddress(p));
                server = s;
                break;
            } catch (IOException e) {
                fehler = e;
                s.close();
            }
        }
        if (server == null) throw fehler;
        laeuft = true;
        Thread t = new Thread(new Runnable() { @Override public void run() { annehmen(); } }, "politivo-wlan");
        t.setDaemon(true);
        t.start();
        return server.getLocalPort();
    }

    public void stop() {
        laeuft = false;
        try { if (server != null) server.close(); } catch (IOException ignored) { }
        Leitung h = host;
        if (h != null) h.zu();
        synchronized (gaeste) { for (Leitung g : gaeste.values()) g.zu(); gaeste.clear(); }
    }

    private void annehmen() {
        while (laeuft) {
            final Socket s;
            try { s = server.accept(); } catch (IOException e) { if (!laeuft) return; continue; }
            Thread t = new Thread(new Runnable() { @Override public void run() { bedienen(s); } }, "politivo-verbindung");
            t.setDaemon(true);
            t.start();
        }
    }

    private void bedienen(Socket s) {
        try {
            s.setTcpNoDelay(true);
            s.setSoTimeout(15000);
            BufferedInputStream in = new BufferedInputStream(s.getInputStream(), 16384);
            OutputStream out = s.getOutputStream();
            String zeile = lies(in);
            if (zeile == null) { s.close(); return; }
            String[] teile = zeile.split(" ");
            String pfad = teile.length > 1 ? teile[1] : "/";
            String key = null;
            for (int i = 0; i < 100; i++) {
                String k = lies(in);
                if (k == null || k.isEmpty()) break;
                int d = k.indexOf(':');
                if (d > 0 && k.substring(0, d).trim().toLowerCase(Locale.ROOT).equals("sec-websocket-key")) key = k.substring(d + 1).trim();
            }
            if (key != null) { websocket(s, in, out, pfad, key); return; }
            String p = pfad.contains("?") ? pfad.substring(0, pfad.indexOf('?')) : pfad;
            if (!"GET".equals(teile[0])) antwort(out, "405 Method Not Allowed", "text/plain", new byte[0]);
            else if (p.equals("/") || p.equals("/index.html")) antwort(out, "200 OK", "text/html; charset=utf-8", seite);
            else if (p.equals("/politivo.json")) antwort(out, "200 OK", "application/json", ("{\"politivo\":1,\"code\":\"" + code.replaceAll("[^A-Z0-9]", "") + "\"}").getBytes(StandardCharsets.UTF_8));
            else antwort(out, "404 Not Found", "text/plain", new byte[0]);
            s.close();
        } catch (Exception e) {
            try { s.close(); } catch (IOException ignored) { }
        }
    }

    private static String lies(InputStream in) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        int c;
        while ((c = in.read()) != -1) {
            if (c == '\n') return b.toString("ISO-8859-1").trim();
            if (b.size() > 8192) throw new IOException("Kopfzeile zu lang");
            b.write(c);
        }
        return b.size() > 0 ? b.toString("ISO-8859-1").trim() : null;
    }

    private static void antwort(OutputStream out, String status, String typ, byte[] inhalt) throws IOException {
        out.write(("HTTP/1.1 " + status + "\r\nContent-Type: " + typ + "\r\nContent-Length: " + inhalt.length
                + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.ISO_8859_1));
        out.write(inhalt);
        out.flush();
    }

    private void websocket(Socket s, InputStream in, OutputStream out, String pfad, String key) throws Exception {
        boolean alsHost = pfad.startsWith("/host");
        if (alsHost) {
            InetAddress a = s.getInetAddress();
            if (!a.isLoopbackAddress() || !pfad.equals("/host?key=" + schluessel)) { antwort(out, "403 Forbidden", "text/plain", new byte[0]); s.close(); return; }
        } else if (!pfad.startsWith("/play") || host == null) { antwort(out, "503 Service Unavailable", "text/plain", new byte[0]); s.close(); return; }
        byte[] sha = MessageDigest.getInstance("SHA-1").digest((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes(StandardCharsets.ISO_8859_1));
        out.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + base64(sha) + "\r\n\r\n").getBytes(StandardCharsets.ISO_8859_1));
        out.flush();
        s.setSoTimeout(alsHost ? 0 : 45000); // Mitspieler melden sich alle 4 Sekunden
        Leitung l = new Leitung(s, out);
        if (alsHost) {
            Leitung alt = host;
            host = l;
            if (alt != null) alt.zu();
            synchronized (gaeste) { for (Integer id : gaeste.keySet()) l.sende(id + "\n_auf"); }
            try {
                String m;
                while ((m = l.empfange(in)) != null) {
                    int i = m.indexOf('\n');
                    if (i < 1) continue;
                    Leitung g;
                    synchronized (gaeste) { g = gaeste.get(Integer.parseInt(m.substring(0, i))); }
                    if (g != null) g.sende(m.substring(i + 1));
                }
            } catch (Exception ignored) {
            } finally {
                l.zu();
                if (host == l) host = null;
            }
        } else {
            int id;
            synchronized (gaeste) { if (gaeste.size() >= MAX_GAESTE) { l.zu(); return; } id = naechste++; gaeste.put(id, l); }
            anHost(id + "\n_auf");
            try {
                String m;
                while ((m = l.empfange(in)) != null) anHost(id + "\n" + m);
            } catch (Exception ignored) {
            } finally {
                l.zu();
                synchronized (gaeste) { gaeste.remove(id); }
                anHost(id + "\n_zu");
            }
        }
    }

    private void anHost(String m) { Leitung h = host; if (h != null) h.sende(m); }

    static String base64(byte[] b) {
        String a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        StringBuilder s = new StringBuilder();
        for (int i = 0; i < b.length; i += 3) {
            int n = (b[i] & 255) << 16 | (i + 1 < b.length ? (b[i + 1] & 255) << 8 : 0) | (i + 2 < b.length ? b[i + 2] & 255 : 0);
            s.append(a.charAt(n >> 18)).append(a.charAt(n >> 12 & 63)).append(i + 1 < b.length ? a.charAt(n >> 6 & 63) : '=').append(i + 2 < b.length ? a.charAt(n & 63) : '=');
        }
        return s.toString();
    }

    /** Eine WebSocket-Verbindung. Gesendet wird über einen eigenen Faden, damit ein langsames Handy die anderen nicht aufhält. */
    private static final class Leitung {
        private final Socket s;
        private final OutputStream out;
        private final java.util.concurrent.LinkedBlockingQueue<byte[]> post = new java.util.concurrent.LinkedBlockingQueue<byte[]>(200);
        private volatile boolean offen = true;

        Leitung(Socket s, OutputStream out) {
            this.s = s;
            this.out = out;
            Thread t = new Thread(new Runnable() { @Override public void run() { schreiben(); } }, "politivo-senden");
            t.setDaemon(true);
            t.start();
        }

        private void schreiben() {
            try {
                while (offen) { byte[] b = post.take(); if (b.length == 0) break; out.write(b); if (post.isEmpty()) out.flush(); }
            } catch (Exception ignored) { }
            zu();
        }

        void sende(String text) { rahmen(1, text.getBytes(StandardCharsets.UTF_8)); }

        private void rahmen(int typ, byte[] d) {
            if (!offen) return;
            int k = d.length < 126 ? 2 : d.length < 65536 ? 4 : 10;
            byte[] f = new byte[k + d.length];
            f[0] = (byte) (0x80 | typ);
            if (k == 2) f[1] = (byte) d.length;
            else if (k == 4) { f[1] = 126; f[2] = (byte) (d.length >> 8); f[3] = (byte) d.length; }
            else { f[1] = 127; for (int i = 0; i < 4; i++) f[6 + i] = (byte) (d.length >> (24 - 8 * i)); }
            System.arraycopy(d, 0, f, k, d.length);
            if (!post.offer(f)) zu();
        }

        /** Nächste Textnachricht oder null, wenn die Gegenseite schließt. */
        String empfange(InputStream in) throws IOException {
            ByteArrayOutputStream sammel = new ByteArrayOutputStream();
            while (true) {
                int a = in.read(), b = in.read();
                if (a < 0 || b < 0) return null;
                int typ = a & 15;
                long n = b & 127;
                if (n == 126) n = zahl(in, 2); else if (n == 127) n = zahl(in, 8);
                if (n < 0 || n + sammel.size() > MAX_NACHRICHT) return null;
                byte[] m = (b & 128) != 0 ? voll(in, 4) : null;
                byte[] d = voll(in, (int) n);
                if (m != null) for (int i = 0; i < d.length; i++) d[i] ^= m[i & 3];
                if (typ == 8) return null;
                if (typ == 9) { rahmen(10, d); continue; }
                if (typ == 10) continue;
                sammel.write(d, 0, d.length);
                if ((a & 128) != 0) return new String(sammel.toByteArray(), StandardCharsets.UTF_8);
            }
        }

        private static long zahl(InputStream in, int n) throws IOException { long v = 0; for (byte x : voll(in, n)) v = v << 8 | (x & 255); return v; }

        private static byte[] voll(InputStream in, int n) throws IOException {
            byte[] b = new byte[n];
            int o = 0;
            while (o < n) { int r = in.read(b, o, n - o); if (r < 0) throw new IOException("Verbindung zu"); o += r; }
            return b;
        }

        void zu() {
            if (!offen) return;
            offen = false;
            post.clear();
            post.offer(new byte[0]);
            try { s.close(); } catch (IOException ignored) { }
        }
    }
}
