package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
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
	w.SetSize(420, 640, webview2.HintMin); w.SetSize(1360, 860, webview2.HintNone)
	w.Navigate(url); w.Run(); return true
}

func dunkel(h uintptr) { v := uint32(1); syscall.NewLazyDLL("dwmapi.dll").NewProc("DwmSetWindowAttribute").Call(h, 20, uintptr(unsafe.Pointer(&v)), 4) } // dunkle Titelleiste
