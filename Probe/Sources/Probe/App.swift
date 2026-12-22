import AppKit
import SwiftUI

struct Sample: View {
    var body: some View {
        Text("Nothing needs you").font(.system(size: 15, weight: .semibold)).foregroundStyle(.white)
            .frame(width: 520, height: 120).background(.black)
    }
}

final class SamplePanel: NSPanel {
    override var canBecomeKey: Bool { true }
}

@main struct Probe {
    static func main() {}
}
