package main

import (
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"time"
	"unsafe"

	webview2 "github.com/jchv/go-webview2"
)

var user32 = syscall.NewLazyDLL("user32.dll")

func hinweis(t string) {
	a, _ := syscall.UTF16PtrFromString(t); b, _ := syscall.UTF16PtrFromString("Politivo")
	user32.NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(a)), uintptr(unsafe.Pointer(b)), 0x40)
}

// Zuerst ein eigenes Fenster mit der Edge-Technik, die in Windows 10 und 11 steckt. Fehlt sie, dann Edge oder Chrome ohne Leisten, zur Not der normale Browser
func fenster(url, ordner string) {
	if w := eigenes(url, ordner); w { return }
	for _, basis := range []string{os.Getenv("ProgramFiles(x86)"), os.Getenv("ProgramFiles"), os.Getenv("LocalAppData")} {
		for _, p := range []string{`Microsoft\Edge\Application\msedge.exe`, `Google\Chrome\Application\chrome.exe`} {
			f := filepath.Join(basis, p); if _, err := os.Stat(f); basis == "" || err != nil { continue }
			if exec.Command(f, "--app="+url, "--user-data-dir="+filepath.Join(ordner, "fenster"), "--window-size=1360,860", "--no-first-run", "--no-default-browser-check").Run() == nil { return }
		}
	}
	exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
	hinweis("Politivo läuft jetzt in deinem Browser. Schließ dieses Fenster erst, wenn du fertig gespielt hast.")
}

func eigenes(url, ordner string) (ok bool) {
	defer func() { if recover() != nil { ok = false } }()
	w := webview2.NewWithOptions(webview2.WebViewOptions{AutoFocus: true, DataPath: filepath.Join(ordner, "fenster"), WindowOptions: webview2.WindowOptions{Title: "Politivo", Width: 1360, Height: 860, IconId: 2, Center: true}})
	if w == nil { return false }
	defer w.Destroy()
	dunkel(uintptr(w.Window()))
	h := uintptr(w.Window()); w.SetSize(420, 640, webview2.HintMin); w.SetSize(1360, 860, webview2.HintNone)
	einrichten(h, filepath.Join(ordner, "fenster.json"))
	umschalten = func() { w.Dispatch(func() { vollbild(h) }) }
	w.Navigate(url); w.Run(); return true
}

// ---------- Größe merken, Vollbild, nach vorn holen ----------
type rect struct{ L, T, R, B int32 }
type platz struct { Laenge, Flags, Zeigen uint32; MinX, MinY, MaxX, MaxY int32; Normal rect } // WINDOWPLACEMENT

var umschalten = func() {}
var vorher platz
var istVoll bool

func rufe(n string, a ...uintptr) uintptr { r, _, _ := user32.NewProc(n).Call(a...); return r }
func lage(h uintptr) (p platz, ok bool) { p.Laenge = uint32(unsafe.Sizeof(p)); return p, rufe("GetWindowPlacement", h, uintptr(unsafe.Pointer(&p))) != 0 }

func einrichten(h uintptr, datei string) {
	var p platz
	if b, err := os.ReadFile(datei); err == nil && json.Unmarshal(b, &p) == nil && p.Normal.R-p.Normal.L >= 420 && p.Normal.B-p.Normal.T >= 400 && rufe("MonitorFromRect", uintptr(unsafe.Pointer(&p.Normal)), 0) != 0 { // nur, wenn der Bildschirm von damals noch da ist
		p.Laenge = uint32(unsafe.Sizeof(p)); p.Flags = 0; if p.Zeigen != 3 { p.Zeigen = 1 }
		rufe("SetWindowPlacement", h, uintptr(unsafe.Pointer(&p)))
	} else { // erster Start: groß, aber mit Rand, in der Mitte
		var a rect; rufe("SystemParametersInfoW", 0x30, 0, uintptr(unsafe.Pointer(&a)), 0); b, t := a.R-a.L, a.B-a.T
		if b > 600 && t > 500 { x, y := b*86/100, t*92/100; if x > y*24/10 { x = y * 24 / 10 }; rufe("SetWindowPos", h, 0, uintptr(a.L+(b-x)/2), uintptr(a.T+(t-y)/2), uintptr(x), uintptr(y), 0x14) }
	}
	go func() { // Lage alle zwei Sekunden sichern. Beim Schließen wäre es zu spät
		var alt platz
		for { time.Sleep(2 * time.Second); if istVoll { continue }; q, ok := lage(h); if !ok { return }; if q != alt && q.Zeigen != 2 { alt = q; if b, err := json.Marshal(q); err == nil { schreib(datei, b) } } }
	}()
}

func vollbild(h uintptr) {
	const stil = ^uintptr(15) // GWL_STYLE = -16
	s := rufe("GetWindowLongPtrW", h, stil)
	if !istVoll {
		vorher, _ = lage(h); m := struct{ Laenge uint32; Alles, Arbeit rect; Flags uint32 }{}; m.Laenge = uint32(unsafe.Sizeof(m))
		if rufe("GetMonitorInfoW", rufe("MonitorFromWindow", h, 2), uintptr(unsafe.Pointer(&m))) == 0 { return }
		istVoll = true; rufe("SetWindowLongPtrW", h, stil, s&^0xCF0000); a := m.Alles; rufe("SetWindowPos", h, 0, uintptr(a.L), uintptr(a.T), uintptr(a.R-a.L), uintptr(a.B-a.T), 0x224)
	} else {
		rufe("SetWindowLongPtrW", h, stil, s|0xCF0000); rufe("SetWindowPlacement", h, uintptr(unsafe.Pointer(&vorher))); rufe("SetWindowPos", h, 0, 0, 0, 0, 0, 0x227); istVoll = false
	}
}

func nachVorn() bool { // Läuft Politivo schon, holt ein zweiter Start das offene Fenster nach vorn
	t, _ := syscall.UTF16PtrFromString("Politivo"); h := rufe("FindWindowW", 0, uintptr(unsafe.Pointer(t))); if h == 0 { return false }
	if rufe("IsIconic", h) != 0 { rufe("ShowWindow", h, 9) }; rufe("SetForegroundWindow", h); return true
}

func dunkel(h uintptr) { v := uint32(1); syscall.NewLazyDLL("dwmapi.dll").NewProc("DwmSetWindowAttribute").Call(h, 20, uintptr(unsafe.Pointer(&v)), 4) } // dunkle Titelleiste
