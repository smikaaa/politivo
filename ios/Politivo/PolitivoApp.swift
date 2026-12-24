import SwiftUI

@main
struct PolitivoApp: App {
    var body: some Scene {
        WindowGroup {
            Spielansicht()
                .ignoresSafeArea()
                .background(Color.black.ignoresSafeArea())
                .preferredColorScheme(.dark)
                .statusBarHidden(false)
                .onAppear { UIApplication.shared.isIdleTimerDisabled = true }
                .onOpenURL { Spielbruecke.gemeinsam.link($0) }
        }
    }
}
