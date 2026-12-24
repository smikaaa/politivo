package main

import (
	"bufio"
	"crypto/sha1"
	"encoding/base64"
	"encoding/binary"
	"fmt"
	"io"
	"net"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
)

// Kleiner Server für das Spiel im selben WLAN, gleich wie in der Handy-App. Er liefert die Spielseite aus und reicht Nachrichten weiter.
// Gastgeber: ws://127.0.0.1:PORT/host?key=…  "ID\nText", "ID\n_auf", "ID\n_zu". Mitspieler: ws://IP:PORT/play
const maxNachricht, maxGaeste = 4 * 1024 * 1024, 12

type wlanServer struct {
	seite            []byte
	schluessel, code string
	port             int
	l                net.Listener
	mu               sync.Mutex
	host             *leitung
	gaeste           map[int]*leitung
	naechste         int
}
type leitung struct {
	c    net.Conn
	r    *bufio.Reader
	post chan []byte
	aus  chan struct{}
	ein  sync.Once
}

var nurCode = regexp.MustCompile(`[^A-Z0-9]`)

func startWlan(seite []byte, code string, port int) (*wlanServer, error) {
	s := &wlanServer{seite: seite, code: nurCode.ReplaceAllString(code, ""), schluessel: zufall(), gaeste: map[int]*leitung{}, naechste: 1}
	var err error
	for p := port; p < port+5; p++ { if s.l, err = net.Listen("tcp", ":"+strconv.Itoa(p)); err == nil { s.port = p; break } }
	if err != nil { return nil, err }
	go (&http.Server{Handler: s, ReadHeaderTimeout: 15 * time.Second}).Serve(s.l)
	return s, nil
}
func (s *wlanServer) stop() {
	s.l.Close(); s.mu.Lock(); defer s.mu.Unlock()
	if s.host != nil { s.host.zu(); s.host = nil }
	for id, g := range s.gaeste { g.zu(); delete(s.gaeste, id) }
}
func (s *wlanServer) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if k := r.Header.Get("Sec-WebSocket-Key"); k != "" { s.websocket(w, r, k); return }
	switch {
	case r.Method != http.MethodGet: http.Error(w, "", 405)
	case r.URL.Path == "/" || r.URL.Path == "/index.html": w.Header().Set("Content-Type", "text/html; charset=utf-8"); w.Write(s.seite)
	case r.URL.Path == "/politivo.json": w.Header().Set("Content-Type", "application/json"); fmt.Fprintf(w, `{"politivo":1,"code":"%s"}`, s.code)
	default: http.NotFound(w, r)
	}
}
func (s *wlanServer) websocket(w http.ResponseWriter, r *http.Request, key string) {
	alsHost := strings.HasPrefix(r.URL.Path, "/host"); von, _, _ := net.SplitHostPort(r.RemoteAddr)
	s.mu.Lock(); da, voll := s.host != nil, len(s.gaeste) >= maxGaeste; s.mu.Unlock()
	if alsHost && (!net.ParseIP(von).IsLoopback() || r.URL.Query().Get("key") != s.schluessel) { http.Error(w, "", 403); return }
	if !alsHost && (r.URL.Path != "/play" || !da || voll) { http.Error(w, "", 503); return }
	h, ok := w.(http.Hijacker); if !ok { http.Error(w, "", 500); return }
	c, b, err := h.Hijack(); if err != nil { return }
	x := sha1.Sum([]byte(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"))
	c.SetDeadline(time.Time{}); fmt.Fprintf(c, "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: %s\r\n\r\n", base64.StdEncoding.EncodeToString(x[:]))
	l := &leitung{c: c, r: b.Reader, post: make(chan []byte, 200), aus: make(chan struct{})}; go l.schreiben(); defer l.zu()
	if alsHost {
		s.mu.Lock(); if s.host != nil { s.host.zu() }; s.host = l; for id := range s.gaeste { l.sende(strconv.Itoa(id) + "\n_auf") }; s.mu.Unlock()
		for { m, err := l.empfange(0); if err != nil { break }
			i := strings.IndexByte(m, '\n'); if i < 1 { continue }; id, _ := strconv.Atoi(m[:i]); s.mu.Lock(); g := s.gaeste[id]; s.mu.Unlock(); if g != nil { g.sende(m[i+1:]) } }
		s.mu.Lock(); if s.host == l { s.host = nil }; s.mu.Unlock(); return
	}
	s.mu.Lock(); id := s.naechste; s.naechste++; s.gaeste[id] = l; s.mu.Unlock(); s.anHost(id, "_auf")
	for { m, err := l.empfange(45 * time.Second); if err != nil { break }; s.anHost(id, m) }
	s.mu.Lock(); delete(s.gaeste, id); s.mu.Unlock(); s.anHost(id, "_zu")
}
func (s *wlanServer) anHost(id int, m string) { s.mu.Lock(); h := s.host; s.mu.Unlock(); if h != nil { h.sende(strconv.Itoa(id) + "\n" + m) } }

func (l *leitung) zu() { l.ein.Do(func() { close(l.aus); l.c.Close() }) }
func (l *leitung) schreiben() { for { select { case b := <-l.post: l.c.SetWriteDeadline(time.Now().Add(20 * time.Second)); if _, err := l.c.Write(b); err != nil { l.zu(); return }; case <-l.aus: return } } }
func (l *leitung) sende(t string) { l.rahmen(1, []byte(t)) }
func (l *leitung) rahmen(typ byte, d []byte) {
	k := []byte{0x80 | typ}
	switch n := len(d); { case n < 126: k = append(k, byte(n)); case n < 65536: k = binary.BigEndian.AppendUint16(append(k, 126), uint16(n)); default: k = binary.BigEndian.AppendUint64(append(k, 127), uint64(n)) }
	select { case l.post <- append(k, d...): case <-l.aus: default: l.zu() } // Wer nicht hinterherkommt, wird getrennt und verbindet sich neu
}
func (l *leitung) empfange(frist time.Duration) (string, error) {
	var sammel []byte
	for {
		if frist > 0 { l.c.SetReadDeadline(time.Now().Add(frist)) }
		var h [2]byte; if _, err := io.ReadFull(l.r, h[:]); err != nil { return "", err }
		n := uint64(h[1] & 127)
		if n == 126 { var b [2]byte; if _, err := io.ReadFull(l.r, b[:]); err != nil { return "", err }; n = uint64(binary.BigEndian.Uint16(b[:])) } else if n == 127 { var b [8]byte; if _, err := io.ReadFull(l.r, b[:]); err != nil { return "", err }; n = binary.BigEndian.Uint64(b[:]) }
		if n > maxNachricht || uint64(len(sammel))+n > maxNachricht { return "", io.ErrShortBuffer }
		var m [4]byte; if h[1]&128 != 0 { if _, err := io.ReadFull(l.r, m[:]); err != nil { return "", err } }
		d := make([]byte, n); if _, err := io.ReadFull(l.r, d); err != nil { return "", err }; for i := range d { d[i] ^= m[i&3] }
		switch h[0] & 15 { case 8: return "", io.EOF; case 9: l.rahmen(10, d); continue; case 10: continue }
		sammel = append(sammel, d...); if h[0]&128 != 0 { return string(sammel), nil }
	}
}
