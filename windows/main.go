// Politivo für Windows. Zeigt dasselbe Spiel wie die Handy-App in einem eigenen Fenster.
// Alles läuft auf diesem Rechner: Das Programm liefert die Spielseite nur an sich selbst aus, speichert den Spielstand in Dateien,
// holt unterschriebene Updates und kann eine Lobby im WLAN eröffnen.
package main

import (
	"crypto/rand"
	_ "embed"
	"encoding/hex"
	"fmt"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"time"
)

//go:embed politivo.update
var mitgeliefert []byte

func zufall() string { b := make([]byte, 16); rand.Read(b); return hex.EncodeToString(b) }

func main() {
	basis, err := os.UserConfigDir()
	if err != nil { basis = "." }
	ordner := filepath.Join(basis, "Politivo")
	os.MkdirAll(ordner, 0o755)
	// Läuft Politivo schon? Zwei Fenster würden sich gegenseitig den Spielstand überschreiben
	sperre, err := net.Listen("tcp", "127.0.0.1:48897")
	if err != nil {
		if c, e := net.DialTimeout("tcp", "127.0.0.1:48897", time.Second); e == nil { c.Close(); if !nachVorn() { hinweis("Politivo läuft schon.") }; return }
	} else { defer sperre.Close() }
	a := neueApp(ordner, mitgeliefert, zufall())
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil { hinweis("Politivo konnte nicht starten: " + err.Error()); return }
	go (&http.Server{Handler: a, ReadHeaderTimeout: 10 * time.Second}).Serve(l)
	url := fmt.Sprintf("http://127.0.0.1:%d/%s/", l.Addr().(*net.TCPAddr).Port, a.geheim)
	a.wirt = l.Addr().String()
	fenster(url, ordner)
	a.stopServer()
}
