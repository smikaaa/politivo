package main

import (
	"bytes"
	"encoding/json"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
)

const standardAdresse = "https://raw.githubusercontent.com/smikaaa/politivo/main/update/"

// Brücke zwischen Spiel und Programm. Das Spiel ruft PolitivoNative auf wie in der Handy-App, hier wird daraus eine Anfrage an das Programm.
const bruecke = `<script>(()=>{const w=location.pathname.replace(/[^/]*$/,''),r=(n,b)=>{const x=new XMLHttpRequest();x.open('POST',w+n,false);x.send(b==null?'':b);return x.status===200?x.responseText:''},a=(n,b,gefragt)=>fetch(w+n,{method:'POST',body:b||''}).then(x=>x.text()).then(t=>{const v=+t;if(v>0||gefragt)window.politivoUpdate&&politivoUpdate(v)}).catch(()=>gefragt&&window.politivoUpdate&&politivoUpdate(-1));
window.POLITIVO_PC=1;window.PolitivoNative={lesen:k=>r('lesen?k='+encodeURIComponent(k)),schreiben:(k,v)=>{r('schreiben?k='+encodeURIComponent(k),v||'')},bereit:()=>r('bereit'),startServer:c=>r('server?c='+encodeURIComponent(c||'')),stopServer:()=>{r('serveraus')},vollbild:()=>{a('vollbild')},paket:()=>r('paket'),dateiwahl:1,updateSuchen:()=>{a('suchen','',1)},updateAdresse:u=>{r('adresse',u);a('suchen','',0)},updateInstallieren:p=>{a('installieren',p,0)},neuLaden:()=>{r('neu');location.reload()}};
addEventListener('load',()=>setTimeout(()=>a('suchen','',0),1500));})()</script>`

type app struct {
	ordner, geheim, wirt string
	up                   *aktualisierung
	mu                   sync.Mutex
	server               *wlanServer
	seite                []byte
}

func neueApp(ordner string, paket []byte, geheim string) *app {
	a := &app{ordner: ordner, geheim: geheim, up: neueAktualisierung(filepath.Join(ordner, "spiel"), paket)}
	os.MkdirAll(filepath.Join(ordner, "stand"), 0o755)
	a.seite = a.up.bereitstellen()
	return a
}

var nurName = regexp.MustCompile(`[^a-z.]`)

func (a *app) datei(k string) string { return filepath.Join(a.ordner, "stand", nurName.ReplaceAllString(k, "_")) }

func (a *app) adresse() string {
	if b, err := os.ReadFile(filepath.Join(a.ordner, "adresse")); err == nil && strings.HasPrefix(string(b), "https://") { return string(b) }
	return standardAdresse
}

func (a *app) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	// Nur das eigene Fenster darf herein: richtige Adresse und geheimer Pfad
	teile := strings.SplitN(strings.TrimPrefix(r.URL.Path, "/"), "/", 2)
	if r.Host != a.wirt || len(teile) != 2 || teile[0] != a.geheim { http.NotFound(w, r); return }
	w.Header().Set("Cache-Control", "no-store")
	if teile[1] == "" && r.Method == http.MethodGet {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		a.mu.Lock(); s := a.seite; a.mu.Unlock()
		w.Write(bytes.Replace(s, []byte("<head>"), []byte("<head>"+bruecke), 1))
		return
	}
	if r.Method != http.MethodPost { http.NotFound(w, r); return }
	k := r.URL.Query().Get("k")
	koerper := func() []byte { b, _ := io.ReadAll(io.LimitReader(r.Body, maxPaket+1)); return b }
	switch teile[1] {
	case "lesen":
		b, _ := os.ReadFile(a.datei(k)); w.Write(b)
	case "schreiben":
		b := koerper(); if len(b) == 0 { os.Remove(a.datei(k)); return }
		a.mu.Lock(); defer a.mu.Unlock(); schreib(a.datei(k), b)
	case "bereit":
		a.up.laeuft(); json.NewEncoder(w).Encode(map[string]any{"version": a.up.laufend, "adresse": a.adresse()})
	case "adresse":
		if u := strings.TrimSpace(string(koerper())); strings.HasPrefix(u, "https://") && len(u) <= 300 { os.WriteFile(filepath.Join(a.ordner, "adresse"), []byte(u), 0o644) }
	case "suchen":
		io.WriteString(w, strconv.Itoa(a.up.suchen(a.adresse())))
	case "installieren":
		io.WriteString(w, strconv.Itoa(a.up.installieren(koerper())))
	case "paket":
		w.Write(a.up.paket())
	case "neu":
		a.stopServer(); a.mu.Lock(); a.seite = a.up.bereitstellen(); a.mu.Unlock()
	case "server":
		a.stopServer(); a.mu.Lock(); defer a.mu.Unlock()
		s, err := startWlan(a.seite, r.URL.Query().Get("c"), 8899)
		if err != nil { io.WriteString(w, `{"ok":false,"ips":[]}`); return }
		a.server = s; json.NewEncoder(w).Encode(map[string]any{"ok": true, "port": s.port, "key": s.schluessel, "ips": adressen()})
	case "vollbild":
		umschalten()
	case "serveraus":
		a.stopServer()
	default:
		http.NotFound(w, r)
	}
}

func (a *app) stopServer() { a.mu.Lock(); s := a.server; a.server = nil; a.mu.Unlock(); if s != nil { s.stop() } }

// Adressen im eigenen Netz. Die Karte, über die das Internet läuft, zuerst
func adressen() []string {
	L := []string{}
	if c, err := net.Dial("udp", "192.0.2.1:9"); err == nil { if u, ok := c.LocalAddr().(*net.UDPAddr); ok && u.IP.IsPrivate() { L = append(L, u.IP.String()) }; c.Close() }
	N, _ := net.InterfaceAddrs()
	for _, n := range N { if i, ok := n.(*net.IPNet); ok && i.IP.To4() != nil && i.IP.IsPrivate() && (len(L) == 0 || L[0] != i.IP.String()) { L = append(L, i.IP.String()) } }
	return L
}

func schreib(ziel string, b []byte) error { // erst daneben schreiben, dann tauschen: Ein Absturz kostet nie den Spielstand
	if err := os.WriteFile(ziel+"_neu", b, 0o644); err != nil { return err }
	return os.Rename(ziel+"_neu", ziel)
}
