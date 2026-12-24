import SwiftUI
import UIKit
import WebKit

/// Zeigt das Spiel an. Das Spiel selbst ist eine einzige Seite (politivo.update) und auf Android und iPhone gleich.
struct Spielansicht: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView { Spielbruecke.gemeinsam.ansicht() }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

/// Verbindet das Spiel mit dem iPhone: Spielstand, Teilen und Updates.
final class Spielbruecke: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
    static let gemeinsam = Spielbruecke()

    private var web: WKWebView?
    private let ordner = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Politivo", isDirectory: true)
    private lazy var update = Aktualisierung(ordner: ordner.appendingPathComponent("spiel", isDirectory: true))
    private var stand: [String: String] = [:]
    private var standDatei: URL { ordner.appendingPathComponent("stand.json") }
    private var adresse: String {
        get { UserDefaults.standard.string(forKey: "update") ?? (Bundle.main.object(forInfoDictionaryKey: "PolitivoUpdateAdresse") as? String ?? "") }
        set { UserDefaults.standard.set(newValue, forKey: "update") }
    }

    func ansicht() -> WKWebView {
        if let web = web { return web }
        try? FileManager.default.createDirectory(at: ordner, withIntermediateDirectories: true)
        if let d = try? Data(contentsOf: standDatei), let s = try? JSONDecoder().decode([String: String].self, from: d) { stand = s }
        let k = WKWebViewConfiguration()
        k.userContentController.add(self, name: "politivo")
        let w = WKWebView(frame: .zero, configuration: k)
        w.navigationDelegate = self
        w.isOpaque = false
        w.backgroundColor = .black
        w.scrollView.backgroundColor = .black
        w.scrollView.bounces = false
        w.scrollView.isScrollEnabled = false
        w.scrollView.contentInsetAdjustmentBehavior = .never
        web = w
        laden()
        return w
    }

    private func laden() {
        guard let web = web, let seite = update.bereitstellen() else { return }
        let c = web.configuration.userContentController
        c.removeAllUserScripts()
        c.addUserScript(WKUserScript(source: bruecke(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web.loadFileURL(seite, allowingReadAccessTo: seite.deletingLastPathComponent())
        suchen(gefragt: false)
    }

    private func js(_ s: String) -> String {
        guard let d = try? JSONEncoder().encode([s]), let t = String(data: d, encoding: .utf8) else { return "\"\"" }
        return String(t.dropFirst().dropLast())
    }

    private func bruecke() -> String {
        let daten = (try? JSONEncoder().encode(stand)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        return """
        (function () {
          var d = \(daten), s = function (t, x) { window.webkit.messageHandlers.politivo.postMessage(Object.assign({ t: t }, x || {})); };
          window.PolitivoNative = {
            dateiwahl: true,
            lesen: function (k) { return d[k] || ''; },
            schreiben: function (k, v) { if (v) d[k] = v; else delete d[k]; s('schreiben', { k: k, v: v || '' }); },
            bereit: function () { s('bereit'); return JSON.stringify({ version: \(update.laufend), adresse: \(js(adresse)) }); },
            updateSuchen: function () { s('suchen'); },
            updateAdresse: function (a) { s('adresse', { v: a || '' }); },
            updateInstallieren: function (p) { s('installieren', { v: p || '' }); },
            neuLaden: function () { s('neuLaden'); },
            share: function (x) { s('teilen', { v: x || '' }); }
          };
        })();
        """
    }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let o = m.body as? [String: Any], let t = o["t"] as? String else { return }
        let v = o["v"] as? String ?? ""
        switch t {
        case "schreiben":
            guard let k = o["k"] as? String else { return }
            if v.isEmpty { stand[k] = nil } else { stand[k] = v }
            if let d = try? JSONEncoder().encode(stand) { try? d.write(to: standDatei, options: .atomic) }
        case "bereit": update.laeuft()
        case "suchen": suchen(gefragt: true)
        case "adresse": neueAdresse(v)
        case "installieren":
            let n = update.installieren(Data(v.utf8))
            melde(n, gefragt: true)
        case "neuLaden": laden()
        case "teilen": teilen(v)
        default: break
        }
    }

    private func teilen(_ text: String) {
        let a = UIActivityViewController(activityItems: [text], applicationActivities: nil)
        guard let w = web, let start = w.window?.rootViewController else { return }
        a.popoverPresentationController?.sourceView = w
        a.popoverPresentationController?.sourceRect = CGRect(x: w.bounds.midX, y: 80, width: 1, height: 1)
        var oben = start
        while let p = oben.presentedViewController { oben = p }
        oben.present(a, animated: true)
    }

    /// politivo://update?u=https://… legt fest, woher Updates kommen. Ohne gültige Unterschrift wird nichts übernommen.
    func link(_ url: URL) {
        guard url.scheme == "politivo", url.host == "update",
              let a = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "u" })?.value else { return }
        neueAdresse(a)
    }

    private func neueAdresse(_ a: String) {
        let a = a.trimmingCharacters(in: .whitespacesAndNewlines)
        guard a.hasPrefix("https://"), a.count <= 300, a != adresse else { return }
        adresse = a
        suchen(gefragt: true)
    }

    private func suchen(gefragt: Bool) {
        let a = adresse
        guard !a.isEmpty else { return }
        update.suchen(a) { [weak self] n in self?.melde(n, gefragt: gefragt) }
    }

    /// n > 0: neue Version liegt bereit, 0: nichts Neues, -1: hat nicht geklappt
    private func melde(_ n: Int, gefragt: Bool) {
        guard n > 0 || gefragt else { return }
        DispatchQueue.main.async { self.web?.evaluateJavaScript("window.politivoUpdate&&politivoUpdate(\(n))", completionHandler: nil) }
    }

    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let u = a.request.url, !u.isFileURL, u.scheme != "about" {
            UIApplication.shared.open(u)
            decisionHandler(.cancel)
        } else { decisionHandler(.allow) }
    }

    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { laden() }
}
