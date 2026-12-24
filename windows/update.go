package main

import (
	"bytes"
	"crypto/ecdsa"
	"crypto/sha256"
	"crypto/x509"
	"encoding/base64"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"
)

// Neue Spielversionen ohne Neuinstallation, genau wie in der Handy-App: erste Zeile "POLITIVO <Version>", zweite Zeile Unterschrift, dann die Seite.
// Nur Pakete mit gültiger Unterschrift werden benutzt. Startet eine neue Version zweimal nicht richtig, geht es mit der mitgelieferten weiter.
const oeffentlich = "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEOU/ObQqS3Ix7s9kzBIA0J7w+TK5joRxqC4tBNegOHY3k32psvi6Xuv6UZ3ueUnyP6qWcj1GSayIR3jHRKmSMxA=="
const maxPaket = 12 * 1024 * 1024

type aktualisierung struct {
	mu           sync.Mutex
	ordner       string
	mitgeliefert []byte
	laufend      int
}

func neueAktualisierung(ordner string, paket []byte) *aktualisierung { os.MkdirAll(ordner, 0o755); return &aktualisierung{ordner: ordner, mitgeliefert: paket} }

func zerlege(p []byte) (v int, sig, seite []byte) {
	i := bytes.IndexByte(p, '\n'); if i < 0 || i > 40 { return -1, nil, nil }
	j := bytes.IndexByte(p[i+1:], '\n'); if j < 0 || j > 400 { return -1, nil, nil }
	n, err := strconv.Atoi(strings.TrimPrefix(string(p[:i]), "POLITIVO ")); if err != nil || !bytes.HasPrefix(p, []byte("POLITIVO ")) { return -1, nil, nil }
	return n, p[i+1 : i+1+j], p[i+j+2:]
}
func version(p []byte) int { v, _, _ := zerlege(p); return v }
func echt(p []byte) bool {
	v, s, seite := zerlege(p); if v <= 0 { return false }
	der, _ := base64.StdEncoding.DecodeString(oeffentlich); k, err := x509.ParsePKIXPublicKey(der); if err != nil { return false }
	sig, err := base64.StdEncoding.DecodeString(string(s)); if err != nil { return false }
	h := sha256.New(); fmt.Fprintf(h, "POLITIVO %d\n", v); h.Write(seite)
	return ecdsa.VerifyASN1(k.(*ecdsa.PublicKey), h.Sum(nil), sig)
}
func (u *aktualisierung) pfad(n string) string { return filepath.Join(u.ordner, n) }

func (u *aktualisierung) bereitstellen() []byte {
	u.mu.Lock(); defer u.mu.Unlock()
	paket := u.mitgeliefert
	if neu, err := os.ReadFile(u.pfad("paket")); err == nil {
		v, _ := os.ReadFile(u.pfad("versuche"))
		if version(neu) > version(u.mitgeliefert) && len(v) < 2 && echt(neu) { paket = neu; os.WriteFile(u.pfad("versuche"), append(v, 'x'), 0o644) } else {
			if len(v) >= 2 { os.WriteFile(u.pfad("kaputt"), []byte(strconv.Itoa(version(neu))), 0o644) }
			os.Remove(u.pfad("paket")); os.Remove(u.pfad("versuche"))
		}
	}
	u.laufend = version(paket); _, _, s := zerlege(paket); return s
}
func (u *aktualisierung) laeuft() { u.mu.Lock(); defer u.mu.Unlock(); os.Remove(u.pfad("versuche")) }
func (u *aktualisierung) paket() []byte { u.mu.Lock(); defer u.mu.Unlock(); if b, err := os.ReadFile(u.pfad("paket")); err == nil { return b }; return u.mitgeliefert }
func (u *aktualisierung) neueste() int { n := version(u.mitgeliefert); if v := version(u.paket()); v > n { n = v }; return n }

// Gibt die Version zurück, 0 wenn es nichts Neues ist, -1 wenn das Paket ungültig ist
func (u *aktualisierung) installieren(p []byte) int {
	n := version(p); if n <= 0 || len(p) > maxPaket || !echt(p) { return -1 }
	k, _ := os.ReadFile(u.pfad("kaputt")); if n <= u.neueste() || strings.TrimSpace(string(k)) == strconv.Itoa(n) { return 0 }
	u.mu.Lock(); defer u.mu.Unlock(); os.Remove(u.pfad("versuche")); if schreib(u.pfad("paket"), p) != nil { return -1 }
	return n
}
func (u *aktualisierung) suchen(adresse string) int {
	if !strings.HasSuffix(adresse, "/") { adresse += "/" }
	b, err := hole(adresse+"version.txt", 64); if err != nil { return -1 }
	n, err := strconv.Atoi(strings.TrimSpace(string(b))); if err != nil { return -1 }; if n <= u.neueste() { return 0 }
	p, err := hole(fmt.Sprintf("%spolitivo.update?v=%d", adresse, n), maxPaket); if err != nil { return -1 }
	return u.installieren(p)
}
func hole(url string, max int64) ([]byte, error) {
	c := http.Client{Timeout: 40 * time.Second}; r, err := http.NewRequest("GET", url, nil); if err != nil { return nil, err }; r.Header.Set("Cache-Control", "no-cache")
	a, err := c.Do(r); if err != nil { return nil, err }; defer a.Body.Close(); if a.StatusCode != 200 { return nil, fmt.Errorf("Antwort %d", a.StatusCode) }
	b, err := io.ReadAll(io.LimitReader(a.Body, max+1)); if err == nil && int64(len(b)) > max { err = fmt.Errorf("zu groß") }; return b, err
}
