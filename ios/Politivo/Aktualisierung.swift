import CryptoKit
import Foundation

/// Neue Spielversionen ohne Neuinstallation. Aufbau eines Pakets: Zeile 1 "POLITIVO <Version>", Zeile 2 die
/// Unterschrift (Base64), danach die Spielseite. Startet eine neue Version zweimal nicht richtig, geht es mit der
/// mitgelieferten weiter.
final class Aktualisierung {
    static let schluessel = "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEOU/ObQqS3Ix7s9kzBIA0J7w+TK5joRxqC4tBNegOHY3k32psvi6Xuv6UZ3ueUnyP6qWcj1GSayIR3jHRKmSMxA=="

    private let ordner: URL
    private let mitgeliefert: Data
    private let mitgelieferteVersion: Int
    private(set) var laufend = 0

    init(ordner: URL) {
        self.ordner = ordner
        try? FileManager.default.createDirectory(at: ordner, withIntermediateDirectories: true)
        mitgeliefert = Bundle.main.url(forResource: "politivo", withExtension: "update").flatMap { try? Data(contentsOf: $0) } ?? Data()
        mitgelieferteVersion = max(0, Aktualisierung.version(mitgeliefert))
    }

    private func datei(_ n: String) -> URL { ordner.appendingPathComponent(n) }
    private func lies(_ n: String) -> Data? { try? Data(contentsOf: datei(n)) }
    private func weg(_ n: String) { try? FileManager.default.removeItem(at: datei(n)) }

    func bereitstellen() -> URL? {
        var paket = mitgeliefert
        if let neu = lies("paket") {
            let versuche = lies("versuche")?.count ?? 0
            if Aktualisierung.version(neu) > mitgelieferteVersion, versuche < 2, Aktualisierung.echt(neu) {
                paket = neu
                try? Data(repeating: 0, count: versuche + 1).write(to: datei("versuche"))
            } else {
                if versuche >= 2 { try? Data(String(Aktualisierung.version(neu)).utf8).write(to: datei("kaputt")) }
                weg("paket")
                weg("versuche")
            }
        }
        laufend = Aktualisierung.version(paket)
        guard let t = Aktualisierung.teile(paket) else { return nil }
        let ziel = datei("index.html")
        do { try t.seite.write(to: ziel, options: .atomic) } catch { return nil }
        return ziel
    }

    func laeuft() { weg("versuche") }

    private var neueste: Int { max(mitgelieferteVersion, lies("paket").map(Aktualisierung.version) ?? 0) }

    /// Gibt die Version zurück, 0 wenn es nichts Neues ist, -1 wenn das Paket ungültig ist.
    func installieren(_ paket: Data) -> Int {
        let n = Aktualisierung.version(paket)
        guard n > 0, Aktualisierung.echt(paket) else { return -1 }
        if n <= neueste { return 0 }
        if let k = lies("kaputt"), String(data: k, encoding: .utf8) == String(n) { return 0 }
        do { try paket.write(to: datei("paket"), options: .atomic) } catch { return -1 }
        weg("versuche")
        return n
    }

    func suchen(_ adresse: String, fertig: @escaping (Int) -> Void) {
        let a = adresse.hasSuffix("/") ? adresse : adresse + "/"
        hole(a + "version.txt") { d in
            guard let d = d, let n = Int(String(decoding: d.prefix(20), as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)) else { return fertig(-1) }
            if n <= self.neueste { return fertig(0) }
            self.hole(a + "politivo.update?v=\(n)") { p in fertig(p.map { self.installieren($0) } ?? -1) }
        }
    }

    private func hole(_ url: String, _ fertig: @escaping (Data?) -> Void) {
        guard let u = URL(string: url) else { return fertig(nil) }
        URLSession.shared.dataTask(with: URLRequest(url: u, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)) { d, r, _ in
            DispatchQueue.main.async { fertig((r as? HTTPURLResponse)?.statusCode == 200 ? d : nil) }
        }.resume()
    }

    static func teile(_ p: Data) -> (kopf: Data, unterschrift: Data, seite: Data)? {
        let nl = UInt8(ascii: "\n")
        guard let a = p.firstIndex(of: nl) else { return nil }
        guard let e = p[p.index(after: a)...].firstIndex(of: nl) else { return nil }
        return (p[p.startIndex...a], p[p.index(after: a)..<e], p[p.index(after: e)...])
    }

    static func version(_ p: Data) -> Int {
        guard let t = teile(p), t.kopf.count < 40 else { return -1 }
        let s = String(decoding: t.kopf, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
        return s.hasPrefix("POLITIVO ") ? Int(s.dropFirst(9)) ?? -1 : -1
    }

    static func echt(_ p: Data) -> Bool {
        guard let t = teile(p), let k = Data(base64Encoded: schluessel), let key = try? P256.Signing.PublicKey(derRepresentation: k),
              let s = Data(base64Encoded: String(decoding: t.unterschrift, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)),
              let sig = try? P256.Signing.ECDSASignature(derRepresentation: s) else { return false }
        return key.isValidSignature(sig, for: Data(t.kopf) + Data(t.seite))
    }
}
